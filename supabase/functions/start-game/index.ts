import { serve } from 'std/http/server.ts';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { createGame, getPlayerView } from '../_shared/engine/index.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

interface AuthContext {
  admin: SupabaseClient;
  user: User;
}

async function authenticate(req: Request): Promise<AuthContext | Response> {
  const token = req.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return json({ error: 'no_auth' }, 401);
  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) {
    return json({ error: 'server_configuration_error' }, 500);
  }
  const authClient = createClient(url, anonKey);
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data.user) return json({ error: 'unauthorized' }, 401);
  return { admin: createClient(url, serviceKey), user: data.user };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  try {
    const auth = await authenticate(req);
    if (auth instanceof Response) return auth;
    const body: unknown = await req.json();
    if (!body || typeof body !== 'object') {
      return json({ error: 'invalid_request' }, 400);
    }
    const roomId =
      typeof (body as Record<string, unknown>).room_id === 'string'
        ? String((body as Record<string, unknown>).room_id)
        : '';
    if (!roomId) return json({ error: 'room_id_required' }, 400);

    const { data: room, error: roomError } = await auth.admin
      .from('rooms')
      .select('id, host_id, status')
      .eq('id', roomId)
      .maybeSingle();
    if (roomError || !room) return json({ error: 'room_not_found' }, 404);
    if (room.host_id !== auth.user.id) return json({ error: 'not_host' }, 403);
    if (room.status !== 'lobby') {
      return json({ error: 'already_started' }, 409);
    }

    const { data: roomPlayers, error: playersError } = await auth.admin
      .from('room_players')
      .select('player_id, name')
      .eq('room_id', roomId)
      .order('seat', { ascending: true });
    if (playersError || !roomPlayers) {
      return json({ error: 'players_load_failed' }, 500);
    }
    if (roomPlayers.length < 2) {
      return json({ error: 'need_at_least_2_players' }, 409);
    }

    const gameState = createGame({
      gameId: crypto.randomUUID(),
      roomId: room.id,
      mode: 'private',
      players: roomPlayers.map((player) => ({
        id: player.player_id,
        name: player.name,
      })),
    });
    const views = roomPlayers.map((player) => ({
      player_id: player.player_id,
      view: getPlayerView(gameState, player.player_id),
    }));

    const { error: startError } = await auth.admin.rpc('start_private_game', {
      p_room_id: room.id,
      p_host_id: auth.user.id,
      p_game_id: gameState.gameId,
      p_state: gameState,
      p_views: views,
    });
    if (startError) {
      if (startError.message.includes('not_host')) {
        return json({ error: 'not_host' }, 403);
      }
      if (startError.message.includes('already_started')) {
        return json({ error: 'already_started' }, 409);
      }
      if (startError.message.includes('players_not_ready')) {
        return json({ error: 'players_not_ready' }, 409);
      }
      if (startError.message.includes('need_at_least_2_players')) {
        return json({ error: 'need_at_least_2_players' }, 409);
      }
      return json({ error: 'game_create_failed' }, 500);
    }
    return json({ game_id: gameState.gameId });
  } catch {
    return json({ error: 'internal_error' }, 500);
  }
});
