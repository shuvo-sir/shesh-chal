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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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
    if (!isRecord(body)) return json({ error: 'invalid_request' }, 400);
    const requestedName = typeof body.name === 'string' ? body.name.trim() : '';
    const { data: profile, error: profileError } = await auth.admin
      .from('profiles')
      .select('username')
      .eq('id', auth.user.id)
      .maybeSingle();
    if (profileError) return json({ error: 'profile_load_failed' }, 500);
    const name = (requestedName || profile?.username || 'Player').slice(0, 30);
    if (name.length === 0) return json({ error: 'invalid_name' }, 400);

    const { data: joined, error: joinError } = await auth.admin.rpc(
      'quick_match_join',
      { p_player_id: auth.user.id, p_name: name },
    );
    if (joinError) {
      if (joinError.message.includes('already_in_private_room')) {
        return json({ error: 'already_in_private_room' }, 409);
      }
      if (joinError.message.includes('invalid_name')) {
        return json({ error: 'invalid_name' }, 400);
      }
      console.error('quick-match room allocation failed', joinError.code);
      return json({ error: 'quick_match_failed' }, 500);
    }
    if (!isRecord(joined) || typeof joined.room_id !== 'string') {
      return json({ error: 'quick_match_failed' }, 500);
    }

    let gameId =
      typeof joined.game_id === 'string' ? joined.game_id : null;
    const playerCount =
      typeof joined.player_count === 'number' ? joined.player_count : 0;
    const roomId = joined.room_id;
    const code = typeof joined.code === 'string' ? joined.code : '';

    if (!gameId && playerCount >= 2) {
      const { data: room, error: roomError } = await auth.admin
        .from('rooms')
        .select('id, host_id, status, game_id')
        .eq('id', roomId)
        .maybeSingle();
      if (roomError || !room) {
        return json({ error: 'quick_match_room_load_failed' }, 500);
      }
      if (room.game_id) {
        gameId = room.game_id;
      } else if (room.status === 'lobby') {
        const { data: players, error: playersError } = await auth.admin
          .from('room_players')
          .select('player_id, name')
          .eq('room_id', roomId)
          .order('seat', { ascending: true });
        if (playersError || !players || players.length < 2) {
          return json({ error: 'quick_match_players_load_failed' }, 500);
        }

        const state = createGame({
          gameId: crypto.randomUUID(),
          roomId,
          mode: 'quick',
          players: players.map((player) => ({
            id: player.player_id,
            name: player.name,
          })),
        });
        const views = players.map((player) => ({
          player_id: player.player_id,
          view: getPlayerView(state, player.player_id),
        }));
        const { error: startError } = await auth.admin.rpc(
          'start_private_game',
          {
            p_room_id: roomId,
            p_host_id: room.host_id,
            p_game_id: state.gameId,
            p_state: state,
            p_views: views,
          },
        );
        if (startError && !startError.message.includes('already_started')) {
          console.error('quick-match game start failed', startError.code);
          return json({ error: 'quick_match_start_failed' }, 500);
        }

        const { data: refreshedRoom, error: refreshedRoomError } =
          await auth.admin
            .from('rooms')
            .select('game_id')
            .eq('id', roomId)
            .maybeSingle();
        if (refreshedRoomError || !refreshedRoom?.game_id) {
          return json({ error: 'quick_match_start_failed' }, 500);
        }
        gameId = refreshedRoom.game_id;
      }
    }

    return json({ room_id: roomId, code, game_id: gameId });
  } catch (error) {
    console.error('quick-match request failed', error);
    return json({ error: 'internal_error' }, 500);
  }
});
