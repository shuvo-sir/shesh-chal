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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  try {
    const auth = await authenticate(req);
    if (auth instanceof Response) return auth;
    const body: unknown = await req.json();
    if (!isRecord(body) || typeof body.room_id !== 'string') {
      return json({ error: 'invalid_request' }, 400);
    }

    const { error } = await auth.admin.rpc('leave_private_room', {
      p_room_id: body.room_id,
      p_player_id: auth.user.id,
    });
    if (error) {
      if (error.message.includes('game_in_progress')) {
        return json({ error: 'game_in_progress' }, 409);
      }
      return json({ error: 'leave_failed' }, 500);
    }
    return json({ ok: true });
  } catch (error) {
    console.error('leave-room failed', error);
    return json({ error: 'internal_error' }, 500);
  }
});
