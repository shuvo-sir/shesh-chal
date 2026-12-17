import type { Card, CardColor } from '@shesh-chal/shared';
import {
  DEFAULT_SETTINGS,
  type GameState,
  type PlayerState,
} from '../src/state';

export function card(id: string, color: CardColor, value: number): Card {
  return {
    id,
    kind: 'number',
    color,
    value: value as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9,
  };
}

export function actionCard(
  id: string,
  color: CardColor,
  action: 'reverse' | 'skip' | 'draw2',
): Card {
  return { id, kind: 'action', color, action };
}

export function wildCard(
  id: string,
  action: 'handswap' | 'storm' | 'riddle',
): Card {
  return { id, kind: 'wild', action };
}

export function makeTestState(overrides: Partial<GameState> = {}): GameState {
  const players: PlayerState[] = overrides.players ?? [
    { id: 'p1', name: 'Player 1', hand: [], connected: true },
    { id: 'p2', name: 'Player 2', hand: [], connected: true },
  ];
  return {
    gameId: 'test-game',
    roomId: 'test-room',
    mode: 'classic',
    settings: DEFAULT_SETTINGS,
    players,
    currentPlayerIndex: 0,
    direction: 1,
    drawPile: [],
    discardPile: [card('discard-red-5', 'red', 5)],
    activeColor: 'red',
    phase: 'playing',
    pending: {},
    drewThisTurn: false,
    winnerId: null,
    turnCount: 0,
    version: 1,
    ...overrides,
  };
}
