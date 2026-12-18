import {
  type GameAction,
  type GameState,
  type PlayerView,
} from '@shesh-chal/engine';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { ensureAuth, supabase } from './supabase';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function invokeFn<T>(
  name: string,
  body: Record<string, unknown>,
): Promise<T> {
  const { data, error } = await supabase.functions.invoke<unknown>(name, {
    body,
  });
  if (error instanceof FunctionsHttpError && error.context instanceof Response) {
    const response = error.context;
    let serverMessage: string | null = null;
    try {
      const payload: unknown = await response.clone().json();
      if (isRecord(payload) && typeof payload.error === 'string') {
        serverMessage = payload.error;
      }
    } catch {
      serverMessage = null;
    }
    throw new Error(
      serverMessage
        ? `${name}: ${serverMessage} (HTTP ${response.status})`
        : `${name} failed (HTTP ${response.status})`,
    );
  }
  if (error) throw new Error(error.message || `${name} failed`);
  if (isRecord(data) && typeof data.error === 'string') {
    throw new Error(data.error);
  }
  if (data === null) throw new Error(`${name} returned no data`);
  return data as T;
}

export async function createRoom(
  name: string,
  maxPlayers: number,
): Promise<{ room_id: string; code: string }> {
  await ensureAuth();
  return invokeFn('create-room', { name, max_players: maxPlayers });
}

export async function joinRoom(
  code: string,
  name: string,
): Promise<{ room_id: string; code: string }> {
  await ensureAuth();
  return invokeFn('join-room', { code, name });
}

export async function startGame(
  roomId: string,
): Promise<{ game_id: string }> {
  await ensureAuth();
  return invokeFn('start-game', { room_id: roomId });
}

export async function quickMatch(
  name?: string,
): Promise<{ room_id: string; code: string; game_id: string | null }> {
  await ensureAuth();
  return invokeFn('quick-match', name ? { name } : {});
}

export async function leaveRoom(roomId: string): Promise<void> {
  await ensureAuth();
  await invokeFn<{ ok: true }>('leave-room', { room_id: roomId });
}

export async function sendGameAction(
  gameId: string,
  action: GameAction,
): Promise<{
  view: PlayerView;
  stats?: { xpGained: number; achievements: string[] };
}> {
  await ensureAuth();
  return invokeFn('game-action', { game_id: gameId, action });
}

export async function getMyView(gameId: string): Promise<PlayerView | null> {
  const userId = await ensureAuth();
  const { data, error } = await supabase
    .from('game_views')
    .select('view')
    .eq('game_id', gameId)
    .eq('player_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.view as PlayerView | undefined) ?? null;
}

export type { GameState };
