import { serve } from 'std/http/server.ts';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import {
  applyAction,
  getPlayerView,
  type GameAction,
  type GamePhase,
  type GameState,
} from '../_shared/engine/index.ts';
import { COLORS, type CardColor } from '../_shared/shared/index.ts';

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

function parseAction(input: unknown, playerId: string): GameAction | null {
  if (!isRecord(input) || typeof input.type !== 'string') return null;
  switch (input.type) {
    case 'PLAY_CARD':
      return typeof input.cardId === 'string'
        ? { type: 'PLAY_CARD', playerId, cardId: input.cardId }
        : null;
    case 'DRAW_CARD':
      return { type: 'DRAW_CARD', playerId };
    case 'PASS_TURN':
      return { type: 'PASS_TURN', playerId };
    case 'CHOOSE_COLOR':
      return typeof input.color === 'string' &&
        COLORS.includes(input.color as CardColor)
        ? { type: 'CHOOSE_COLOR', playerId, color: input.color as CardColor }
        : null;
    case 'CHOOSE_HANDSWAP_TARGET':
      return typeof input.targetId === 'string'
        ? { type: 'CHOOSE_HANDSWAP_TARGET', playerId, targetId: input.targetId }
        : null;
    case 'STORM_SELECT':
      return typeof input.cardId === 'string'
        ? { type: 'STORM_SELECT', playerId, cardId: input.cardId }
        : null;
    case 'ANSWER_RIDDLE':
      return typeof input.optionIndex === 'number'
        ? { type: 'ANSWER_RIDDLE', playerId, optionIndex: input.optionIndex }
        : null;
    case 'ANNOUNCE_SHESH':
      return { type: 'ANNOUNCE_SHESH', playerId };
    case 'CATCH_SHESH':
      return typeof input.targetPlayerId === 'string'
        ? {
            type: 'CATCH_SHESH',
            playerId,
            targetPlayerId: input.targetPlayerId,
          }
        : null;
    case 'TIMEOUT':
      return typeof input.phase === 'string' &&
        [
          'playing',
          'awaiting_color',
          'awaiting_handswap_target',
          'awaiting_storm',
          'awaiting_riddle_answer',
          'shesh_window',
          'ended',
        ].includes(input.phase)
        ? {
            type: 'TIMEOUT',
            playerId,
            phase: input.phase as GamePhase,
          }
        : null;
    default:
      return null;
  }
}

async function finalizeStats(
  admin: SupabaseClient,
  state: GameState,
  gameId: string,
  playerId: string,
): Promise<{ xpGained: number; achievements: string[] } | null> {
  const { data: room, error: roomError } = await admin
    .from('rooms')
    .select('is_public')
    .eq('id', state.roomId)
    .maybeSingle();
  if (roomError) {
    console.error('match stats room lookup failed', roomError.code);
    return null;
  }

  const { data, error } = await admin.rpc('finalize_game_stats', {
    p_game_id: gameId,
    p_room_id: state.roomId,
    p_winner_id: state.winnerId,
    p_mode: state.mode,
    p_turn_count: state.turnCount,
    p_players: state.players.map((player) => ({
      id: player.id,
      name: player.name,
      cards_left: player.hand.length,
    })),
    p_verified: state.mode !== 'practice',
    p_is_quick_match: state.mode === 'quick' || room?.is_public === true,
  });
  if (error) {
    console.error('match stats finalization failed', error.code);
    return null;
  }

  if (!isRecord(data) || !Array.isArray(data.players)) return null;
  const playerResult = data.players.find(
    (item: unknown) =>
      isRecord(item) && item.player_id === playerId,
  );
  if (!isRecord(playerResult)) return null;

  const achievements = Array.isArray(playerResult.unlocked_achievements)
    ? playerResult.unlocked_achievements.filter(
        (code: unknown): code is string => typeof code === 'string',
      )
    : [];
  return {
    xpGained:
      typeof playerResult.xp_gained === 'number' ? playerResult.xp_gained : 0,
    achievements,
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  try {
    const auth = await authenticate(req);
    if (auth instanceof Response) return auth;
    const body: unknown = await req.json();
    if (!isRecord(body) || typeof body.game_id !== 'string') {
      return json({ error: 'invalid_request' }, 400);
    }
    const action = parseAction(body.action, auth.user.id);
    if (!action) return json({ error: 'invalid_action' }, 400);

    const { data: gameRow, error: gameError } = await auth.admin
      .from('games')
      .select('id, state, version, stats_finalized')
      .eq('id', body.game_id)
      .maybeSingle();
    if (gameError || !gameRow) return json({ error: 'game_not_found' }, 404);

    const currentState = gameRow.state as GameState;
    if (!currentState.players.some((player) => player.id === auth.user.id)) {
      return json({ error: 'not_a_player' }, 403);
    }
    if (currentState.phase === 'ended') {
      const stats = gameRow.stats_finalized
        ? null
        : await finalizeStats(
            auth.admin,
            currentState,
            body.game_id,
            auth.user.id,
          );
      return json({
        view: getPlayerView(currentState, auth.user.id),
        ...(stats ? { stats } : {}),
      });
    }

    const result = applyAction(currentState, action);
    if (!result.ok) return json({ error: result.error }, 400);

    const newVersion = Number(gameRow.version) + 1;
    const updatedState: GameState = { ...result.state, version: newVersion };
    const views = updatedState.players.map((player) => ({
      player_id: player.id,
      view: getPlayerView(updatedState, player.id),
    }));
    const { data: committed, error: commitError } = await auth.admin.rpc(
      'commit_game_action',
      {
        p_game_id: body.game_id,
        p_expected_version: Number(gameRow.version),
        p_state: updatedState,
        p_version: newVersion,
        p_views: views,
      },
    );
    if (commitError) return json({ error: 'update_failed' }, 500);
    if (!committed) return json({ error: 'state_conflict' }, 409);
    const stats =
      currentState.phase !== 'ended' && updatedState.phase === 'ended'
        ? await finalizeStats(
            auth.admin,
            updatedState,
            body.game_id,
            auth.user.id,
          )
        : null;
    return json({
      view: getPlayerView(updatedState, auth.user.id),
      ...(stats ? { stats } : {}),
    });
  } catch (error) {
    console.error('game-action request failed', error);
    return json({ error: 'internal_error' }, 500);
  }
});
