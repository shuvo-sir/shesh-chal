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

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  try {
    const auth = await authenticate(req);
    if (auth instanceof Response) return auth;
    const body: unknown = await req.json();
    if (
      !isRecord(body) ||
      typeof body.game_id !== 'string' ||
      !UUID_PATTERN.test(body.game_id) ||
      body.mode !== 'practice' ||
      typeof body.won !== 'boolean' ||
      !Number.isInteger(body.turn_count) ||
      (body.turn_count as number) < 0 ||
      (body.turn_count as number) > 10000
    ) {
      return json({ error: 'invalid_request' }, 400);
    }

    const { data: profile, error: profileError } = await auth.admin
      .from('profiles')
      .select('username')
      .eq('id', auth.user.id)
      .maybeSingle();
    if (profileError) return json({ error: 'profile_load_failed' }, 500);
    const { data, error } = await auth.admin.rpc('finalize_game_stats', {
      p_game_id: body.game_id,
      p_room_id: null,
      p_winner_id: body.won ? auth.user.id : null,
      p_mode: 'practice',
      p_turn_count: body.turn_count,
      p_players: [
        {
          id: auth.user.id,
          name: profile?.username ?? 'Player',
          cards_left: 0,
        },
      ],
      p_verified: false,
      p_is_quick_match: false,
    });
    if (error) {
      console.error('practice match recording failed', error.code);
      return json({ error: 'practice_record_failed' }, 500);
    }
    return json({ ok: true, recorded: true, result: data });
  } catch (error) {
    console.error('record-practice-match request failed', error);
    return json({ error: 'internal_error' }, 500);
  }
});
