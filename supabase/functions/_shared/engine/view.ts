import type { Card } from '../shared/index.ts';
import type { GameState } from './state.ts';

export interface PlayerView {
  gameId: string;
  roomId: string;
  mode: GameState['mode'];
  settings: GameState['settings'];
  players: Array<{
    id: string;
    name: string;
    connected: boolean;
    handCount: number;
    hand: Card[];
  }>;
  currentPlayerIndex: number;
  direction: 1 | -1;
  drawPileCount: number;
  discardPile: Card[];
  activeColor: GameState['activeColor'];
  phase: GameState['phase'];
  pending: GameState['pending'];
  drewThisTurn: boolean;
  winnerId: string | null;
  turnCount: number;
  version: number;
}

export function getPlayerView(state: GameState, viewerId: string): PlayerView {
  const pending = {
    ...state.pending,
    storm: state.pending.storm
      ? {
          ...state.pending.storm,
          selected: Object.fromEntries(
            Object.entries(state.pending.storm.selected).filter(
              ([playerId]) => playerId === viewerId,
            ),
          ),
          incomingFrom: {},
        }
      : undefined,
    riddle: state.pending.riddle
      ? {
          ...state.pending.riddle,
          correctIndex:
            state.pending.riddle.answerPlayerId === viewerId
              ? state.pending.riddle.correctIndex
              : -1,
        }
      : undefined,
  };
  return {
    gameId: state.gameId,
    roomId: state.roomId,
    mode: state.mode,
    settings: state.settings,
    players: state.players.map((player) => ({
      id: player.id,
      name: player.name,
      connected: player.connected,
      handCount: player.hand.length,
      hand: player.id === viewerId ? player.hand : [],
    })),
    currentPlayerIndex: state.currentPlayerIndex,
    direction: state.direction,
    drawPileCount: state.drawPile.length,
    discardPile: state.discardPile,
    activeColor: state.activeColor,
    phase: state.phase,
    pending,
    drewThisTurn: state.drewThisTurn,
    winnerId: state.winnerId,
    turnCount: state.turnCount,
    version: state.version,
  };
}
