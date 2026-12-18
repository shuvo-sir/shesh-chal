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
    const code =
      typeof input.code === 'string' ? input.code.trim().toUpperCase() : '';
    if (!/^[A-HJ-NP-Z]{6}$/.test(code)) {
      return json({ error: 'invalid_code' }, 400);
    }
    const name =
      typeof input.name === 'string'
        ? input.name.trim().slice(0, 30) || 'Player'
        : 'Player';
    const { data, error } = await auth.admin.rpc('join_private_room', {
      p_code: code,
      p_player_id: auth.user.id,
      p_name: name,
    });
    if (error) {
      if (error.message.includes('room_not_found')) {
        return json({ error: 'room_not_found' }, 404);
      }
      if (error.message.includes('room_not_joinable')) {
        return json({ error: 'room_not_joinable' }, 409);
      }
      if (error.message.includes('room_full')) {
        return json({ error: 'room_full' }, 409);
      }
      return json({ error: 'join_failed' }, 500);
    }
    return json(data);
  } catch {
    return json({ error: 'internal_error' }, 500);
  }
});
