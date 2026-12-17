import { create } from 'zustand';
import {
  applyAction,
  createGame,
  pickBotAction,
  type GameAction,
  type GameMode,
  type GameState,
  type RiddleProvider,
} from '@shesh-chal/engine';
import { RIDDLES } from '../data/riddles';

interface GameStore {
  state: GameState | null;
  humanPlayerId: string;
  startNewGame: (mode?: GameMode, botCount?: number) => void;
  apply: (action: GameAction) => { ok: boolean; error?: string };
  reset: () => void;
}

let riddleCounter = 0;
const riddleProvider: RiddleProvider = {
  next: () => {
    const riddle = RIDDLES[riddleCounter % RIDDLES.length];
    riddleCounter += 1;
    if (!riddle) return { id: 'q-fallback', correctIndex: 0 };
    return { id: riddle.id, correctIndex: riddle.correctIndex };
  },
};

let botTimer: ReturnType<typeof setTimeout> | null = null;

function clearBotTimer(): void {
  if (botTimer !== null) {
    clearTimeout(botTimer);
    botTimer = null;
  }
}

function pickNextBotAction(
  state: GameState,
  humanPlayerId: string,
): GameAction | null {
  if (state.phase === 'ended') return null;
  const botIds = new Set(
    state.players
      .filter((player) => player.id !== humanPlayerId)
      .map((player) => player.id),
  );
  if (botIds.size === 0) return null;

  if (state.phase === 'shesh_window' && state.pending.shesh) {
    const shesh = state.pending.shesh;
    if (
      botIds.has(shesh.playerId) &&
      !shesh.announced &&
      !shesh.caught
    ) {
      return pickBotAction(state, shesh.playerId);
    }
    return null;
  }
  if (state.phase === 'playing') {
    const current = state.players[state.currentPlayerIndex];
    if (!current || !botIds.has(current.id)) return null;
    return pickBotAction(state, current.id);
  }
  if (state.phase === 'awaiting_color' && state.pending.color) {
    const chooser = state.pending.color.chooserId;
    if (botIds.has(chooser)) return pickBotAction(state, chooser);
  }
  if (
    state.phase === 'awaiting_handswap_target' &&
    state.pending.handSwap
  ) {
    const chooser = state.pending.handSwap.chooserId;
    if (botIds.has(chooser)) return pickBotAction(state, chooser);
  }
  if (state.phase === 'awaiting_storm' && state.pending.storm) {
    const storm = state.pending.storm;
    const nextBot = storm.canSelect.find(
      (id) => botIds.has(id) && storm.selected[id] === undefined,
    );
    if (nextBot) return pickBotAction(state, nextBot);
  }
  if (
    state.phase === 'awaiting_riddle_answer' &&
    state.pending.riddle &&
    !state.pending.riddle.answered
  ) {
    const answerer = state.pending.riddle.answerPlayerId;
    if (botIds.has(answerer)) return pickBotAction(state, answerer);
  }
  return null;
}

function scheduleNextStep(
  getState: () => GameState | null,
  getHumanId: () => string,
  apply: (action: GameAction) => void,
): void {
  clearBotTimer();
  const state = getState();
  if (!state || state.phase === 'ended') return;
  const humanId = getHumanId();

  if (
    state.phase === 'shesh_window' &&
    state.pending.shesh &&
    state.pending.shesh.playerId === humanId &&
    !state.pending.shesh.announced &&
    !state.pending.shesh.caught
  ) {
    const botCatcher = state.players.find((player) => player.id !== humanId);
    if (botCatcher) {
      botTimer = setTimeout(() => {
        botTimer = null;
        const current = getState();
        if (
          !current ||
          current.phase !== 'shesh_window' ||
          !current.pending.shesh
        ) return;
        if (
          current.pending.shesh.announced ||
          current.pending.shesh.caught
        ) return;
        apply({
          type: 'CATCH_SHESH',
          playerId: botCatcher.id,
          targetPlayerId: humanId,
        });
      }, 2500);
    }
    return;
  }

  const action = pickNextBotAction(state, humanId);
  if (!action) return;
  const delay =
    action.type === 'CHOOSE_COLOR'
      ? 350
      : action.type === 'STORM_SELECT'
        ? 500
        : action.type === 'ANSWER_RIDDLE'
          ? 1200
          : action.type === 'ANNOUNCE_SHESH'
            ? 200
            : 700;
  botTimer = setTimeout(() => {
    botTimer = null;
    apply(action);
  }, delay);
}

export const useGameStore = create<GameStore>((set, get) => ({
  state: null,
  humanPlayerId: 'human',
  startNewGame: (mode = 'practice', botCount = 2) => {
    clearBotTimer();
    riddleCounter = 0;
    const players = [
      { id: 'human', name: 'You' },
      ...Array.from({ length: botCount }, (_, index) => ({
        id: `bot${index + 1}`,
        name: `Bot ${index + 1}`,
      })),
    ];
    const state = createGame({
      gameId: `local-${Date.now()}`,
      roomId: 'local',
      mode,
      players,
    });
    set({ state });
    scheduleNextStep(
      () => get().state,
      () => get().humanPlayerId,
      (action) => get().apply(action),
    );
  },
  apply: (action) => {
    const current = get().state;
    if (!current) return { ok: false };
    const result = applyAction(current, action, { riddleProvider });
    if (!result.ok) return { ok: false, error: result.error };
    set({ state: result.state });
    scheduleNextStep(
      () => get().state,
      () => get().humanPlayerId,
      (nextAction) => get().apply(nextAction),
    );
    return { ok: true };
  },
  reset: () => {
    clearBotTimer();
    set({ state: null });
  },
}));
