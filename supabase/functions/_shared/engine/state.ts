import type { Card, CardColor, WildKind } from '../shared/index.ts';
import type { Rng } from './deck.ts';

export type GamePhase =
  | 'playing'
  | 'awaiting_color'
  | 'awaiting_handswap_target'
  | 'awaiting_storm'
  | 'awaiting_riddle_answer'
  | 'shesh_window'
  | 'ended';

export type GameMode = 'classic' | 'crazy' | 'private' | 'practice' | 'quick';

export interface GameSettings {
  startingCards: number;
  drawTwoStacking: boolean;
  riddleTimerMs: number;
  sheshWindowMs: number;
  requiredSheshAnnouncement: boolean;
  failurePenalty: number;
}

export const DEFAULT_SETTINGS: GameSettings = {
  startingCards: 7,
  drawTwoStacking: false,
  riddleTimerMs: 10000,
  sheshWindowMs: 3000,
  requiredSheshAnnouncement: true,
  failurePenalty: 2,
};

export interface PlayerState {
  id: string;
  name: string;
  hand: Card[];
  connected: boolean;
}

export interface PendingColor {
  chooserId: string;
  sourceKind: WildKind;
}

export interface PendingHandSwap {
  chooserId: string;
  targetId: string | null;
}

export interface PendingStorm {
  canSelect: string[];
  selected: Record<string, string>;
  incomingFrom: Record<string, string | null>;
}

export interface PendingRiddle {
  answerPlayerId: string;
  questionId: string;
  correctIndex: number;
  answered: boolean;
  answerWasCorrect: boolean | null;
}

export interface PendingShesh {
  playerId: string;
  announced: boolean;
  caught: boolean;
  skipCount: number;
  directionFlipped: boolean;
}

export interface GameState {
  gameId: string;
  roomId: string;
  mode: GameMode;
  settings: GameSettings;
  players: PlayerState[];
  currentPlayerIndex: number;
  direction: 1 | -1;
  drawPile: Card[];
  discardPile: Card[];
  activeColor: CardColor;
  phase: GamePhase;
  pending: {
    color?: PendingColor;
    handSwap?: PendingHandSwap;
    storm?: PendingStorm;
    riddle?: PendingRiddle;
    shesh?: PendingShesh;
  };
  drewThisTurn: boolean;
  winnerId: string | null;
  turnCount: number;
  version: number;
}

export type ActionError =
  | 'GAME_ENDED'
  | 'WRONG_PHASE'
  | 'NOT_YOUR_TURN'
  | 'UNKNOWN_PLAYER'
  | 'CARD_NOT_IN_HAND'
  | 'CARD_NOT_LEGAL'
  | 'CANNOT_DRAW_WHEN_LEGAL_MOVE_EXISTS'
  | 'NO_DRAW_AVAILABLE'
  | 'INVALID_COLOR'
  | 'INVALID_TARGET'
  | 'SELF_TARGET'
  | 'INVALID_ANSWER'
  | 'NOT_APPLICABLE'
  | 'ALREADY_SUBMITTED'
  | 'NOT_STORM_PLAYER'
  | 'NOT_RIDDLE_PLAYER';

export type GameAction =
  | { type: 'PLAY_CARD'; playerId: string; cardId: string }
  | { type: 'DRAW_CARD'; playerId: string }
  | { type: 'PASS_TURN'; playerId: string }
  | { type: 'CHOOSE_COLOR'; playerId: string; color: CardColor }
  | { type: 'CHOOSE_HANDSWAP_TARGET'; playerId: string; targetId: string }
  | { type: 'STORM_SELECT'; playerId: string; cardId: string }
  | { type: 'ANSWER_RIDDLE'; playerId: string; optionIndex: number }
  | { type: 'ANNOUNCE_SHESH'; playerId: string }
  | { type: 'CATCH_SHESH'; playerId: string; targetPlayerId: string }
  | { type: 'TIMEOUT'; playerId: string; phase: GamePhase };

export type ActionResult =
  | { ok: true; state: GameState }
  | { ok: false; error: ActionError };

export interface RiddleQuestion {
  id: string;
  correctIndex: number;
}

export interface RiddleProvider {
  next(): RiddleQuestion;
}

export const DEFAULT_RIDDLE_PROVIDER: RiddleProvider = {
  next: () => ({ id: 'q-default', correctIndex: 0 }),
};

export interface ActionContext {
  rng?: Rng;
  riddleProvider?: RiddleProvider;
}

export interface CreateGameConfig {
  gameId: string;
  roomId: string;
  mode: GameMode;
  settings?: Partial<GameSettings>;
  players: { id: string; name: string }[];
  rng?: Rng;
}
