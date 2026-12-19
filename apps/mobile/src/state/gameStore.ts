import { create } from 'zustand';
import {
  applyAction,
  createGame,
  pickBotAction,
  type BotDifficulty,
  type GameAction,
  type GameMode,
  type GameState,
  type PendingShesh,
  type RiddleProvider,
} from '@shesh-chal/engine';
import { RIDDLES } from '../data/riddles';
import { recordPracticeMatch } from '../services/profileApi';
import { useHistoryStore } from './historyStore';
import { useProfileStore } from './profileStore';
import { useSettingsStore } from './settingsStore';

interface GameStore {
  state: GameState | null;
  humanPlayerId: string;
  difficulty: BotDifficulty;
  startNewGame: (
    mode?: GameMode,
    botCount?: number,
    difficulty?: BotDifficulty,
  ) => void;
  apply: (action: GameAction) => { ok: boolean; error?: string };
  reset: () => void;
}

let riddleCounter = 0;
function createUuid(): string {
  const cryptoApi = globalThis.crypto;
  if (typeof cryptoApi?.randomUUID === 'function') return cryptoApi.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    const value = character === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

const riddleProvider: RiddleProvider = {
  next: () => {
    const riddle = RIDDLES[riddleCounter % RIDDLES.length];
    riddleCounter += 1;
    if (!riddle) return { id: 'q-fallback', correctIndex: 0 };
    return { id: riddle.id, correctIndex: riddle.correctIndex };
  },
};

let botTimer: ReturnType<typeof setTimeout> | null = null;
let lastScheduledShesh: PendingShesh | null = null;

function clearBotTimer(): void {
  if (botTimer !== null) {
    clearTimeout(botTimer);
    botTimer = null;
  }
}

function getDelay(
  actionType: GameAction['type'],
  difficulty: BotDifficulty,
): number {
  if (actionType === 'ANNOUNCE_SHESH') {
    return difficulty === 'hard'
      ? 200
      : difficulty === 'medium'
        ? 800
        : 1500;
  }
  if (actionType === 'CHOOSE_COLOR') return 300;
  if (actionType === 'STORM_SELECT') return 450;
  if (actionType === 'ANSWER_RIDDLE') {
    return difficulty === 'hard'
      ? 900
      : difficulty === 'medium'
        ? 1500
        : 2000;
  }
  return difficulty === 'hard' ? 800 : difficulty === 'medium' ? 600 : 500;
}

function getBotSpeedMultiplier(): number {
  const speed = useSettingsStore.getState().botSpeed;
  return speed === 'slow' ? 1.6 : speed === 'fast' ? 0.55 : 1;
}

function pickNextBotAction(
  state: GameState,
  humanPlayerId: string,
  difficulty: BotDifficulty,
): GameAction | null {
  if (state.phase === 'ended') return null;
  const botIds = new Set(
    state.players
      .filter((player) => player.id !== humanPlayerId)
      .map((player) => player.id),
  );
  if (botIds.size === 0) return null;
  if (state.phase === 'playing') {
    const current = state.players[state.currentPlayerIndex];
    if (!current || !botIds.has(current.id)) return null;
    return pickBotAction(state, current.id, difficulty);
  }
  if (state.phase === 'awaiting_color' && state.pending.color) {
    const chooser = state.pending.color.chooserId;
    if (botIds.has(chooser)) {
      return pickBotAction(state, chooser, difficulty);
    }
  }
  if (
    state.phase === 'awaiting_handswap_target' &&
    state.pending.handSwap
  ) {
    const chooser = state.pending.handSwap.chooserId;
    if (botIds.has(chooser)) {
      return pickBotAction(state, chooser, difficulty);
    }
  }
  if (state.phase === 'awaiting_storm' && state.pending.storm) {
    const storm = state.pending.storm;
    const nextBot = storm.canSelect.find(
      (id) => botIds.has(id) && storm.selected[id] === undefined,
    );
    if (nextBot) return pickBotAction(state, nextBot, difficulty);
  }
  if (
    state.phase === 'awaiting_riddle_answer' &&
    state.pending.riddle &&
    !state.pending.riddle.answered
  ) {
    const answerer = state.pending.riddle.answerPlayerId;
    if (botIds.has(answerer)) {
      return pickBotAction(state, answerer, difficulty);
    }
  }
  return null;
}

function scheduleNextStep(
  getState: () => GameState | null,
  getHumanId: () => string,
  getDifficulty: () => BotDifficulty,
  apply: (action: GameAction) => void,
): void {
  const state = getState();
  if (!state || state.phase === 'ended') {
    clearBotTimer();
    lastScheduledShesh = null;
    return;
  }
  const humanId = getHumanId();
  const difficulty = getDifficulty();

  if (state.phase === 'shesh_window' && state.pending.shesh) {
    const shesh = state.pending.shesh;
    if (shesh === lastScheduledShesh) return;
    clearBotTimer();
    lastScheduledShesh = shesh;
    if (shesh.playerId === humanId) {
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
    const action = pickBotAction(state, shesh.playerId, difficulty);
    if (action) {
      const delay = getDelay('ANNOUNCE_SHESH', difficulty) * getBotSpeedMultiplier();
      botTimer = setTimeout(() => {
        botTimer = null;
        apply(action);
      }, delay);
    } else {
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
          type: 'TIMEOUT',
          playerId: current.pending.shesh.playerId,
          phase: 'shesh_window',
        });
      }, 2500);
    }
    return;
  }

  lastScheduledShesh = null;
  clearBotTimer();
  const action = pickNextBotAction(state, humanId, difficulty);
  if (!action) return;
  const delay = getDelay(action.type, difficulty) * getBotSpeedMultiplier();
  botTimer = setTimeout(() => {
    botTimer = null;
    apply(action);
  }, delay);
}

export const useGameStore = create<GameStore>((set, get) => ({
  state: null,
  humanPlayerId: 'human',
  difficulty: 'medium',
  startNewGame: (
    mode = 'practice',
    botCount = 2,
    difficulty = 'medium',
  ) => {
    clearBotTimer();
    lastScheduledShesh = null;
    riddleCounter = 0;
    useProfileStore.getState().setMatchReward(null);
    useProfileStore.getState().setPracticeSyncError(null);
    const players = [
      { id: 'human', name: 'You' },
      ...Array.from({ length: botCount }, (_, index) => ({
        id: `bot${index + 1}`,
        name: `Bot ${index + 1}`,
      })),
    ];
    const state = createGame({
      gameId: createUuid(),
      roomId: 'local',
      mode,
      players,
    });
    set({ state, difficulty });
    scheduleNextStep(
      () => get().state,
      () => get().humanPlayerId,
      () => get().difficulty,
      (action) => get().apply(action),
    );
  },
  apply: (action) => {
    const current = get().state;
    if (!current) return { ok: false };
    const result = applyAction(current, action, { riddleProvider });
    if (!result.ok) return { ok: false, error: result.error };
    set({ state: result.state });
    if (current.phase !== 'ended' && result.state.phase === 'ended') {
      const winner = result.state.players.find(
        (player) => player.id === result.state.winnerId,
      );
      const human = result.state.players.find(
        (player) => player.id === get().humanPlayerId,
      );
      if (winner && human) {
        useHistoryStore.getState().addMatch({
          id: result.state.gameId,
          date: Date.now(),
          difficulty: get().difficulty,
          playerCount: result.state.players.length,
          winnerName: winner.name,
          winnerIsHuman: winner.id === human.id,
          humanFinalCards: human.hand.length,
          turnsPlayed: result.state.turnCount,
        });
        if (result.state.mode === 'practice') {
          void recordPracticeMatch({
            gameId: result.state.gameId,
            won: winner.id === human.id,
            turnCount: result.state.turnCount,
          })
            .then((reward) => {
              useProfileStore.getState().setMatchReward(reward);
              void useProfileStore.getState().refreshProfile();
              void useProfileStore.getState().refreshAchievements();
              void useProfileStore.getState().refreshHistory();
              void useProfileStore.getState().refreshDaily();
            })
            .catch((error: unknown) => {
              useProfileStore.getState().setPracticeSyncError(
                error instanceof Error ? error.message : String(error),
              );
            });
        }
      }
    }
    scheduleNextStep(
      () => get().state,
      () => get().humanPlayerId,
      () => get().difficulty,
      (nextAction) => get().apply(nextAction),
    );
    return { ok: true };
  },
  reset: () => {
    clearBotTimer();
    lastScheduledShesh = null;
    set({ state: null });
  },
}));
