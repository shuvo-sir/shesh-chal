import { serve } from 'std/http/server.ts';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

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

function randomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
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
    const input = body as Record<string, unknown>;
    const requestedCount = Number(input.max_players);
    const maxPlayers = Number.isFinite(requestedCount)
      ? Math.max(2, Math.min(6, Math.trunc(requestedCount)))
      : 4;
    const name =
      typeof input.name === 'string'
        ? input.name.trim().slice(0, 30) || 'Player'
        : 'Player';

    let room: { id: string; code: string } | null = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = randomCode();
      const { data, error } = await auth.admin
        .from('rooms')
        .insert({ code, host_id: auth.user.id, max_players: maxPlayers })
        .select('id, code')
        .maybeSingle();
      if (!error && data) {
        room = data;
        break;
      }
      if (error?.code !== '23505') {
        return json({ error: 'room_create_failed' }, 500);
      }
    }
    if (!room) return json({ error: 'code_generation_failed' }, 500);

    const { error: playerError } = await auth.admin.from('room_players').insert({
      room_id: room.id,
      player_id: auth.user.id,
      name,
      ready: true,
      seat: 0,
    });
    if (playerError) {
      await auth.admin.from('rooms').delete().eq('id', room.id);
      return json({ error: 'player_insert_failed' }, 500);
    }
    return json({ room_id: room.id, code: room.code });
  } catch {
    return json({ error: 'internal_error' }, 500);
  }
});
