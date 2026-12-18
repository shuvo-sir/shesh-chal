import { describe, expect, it } from 'vitest';
import {
  applyAction,
  createDeck,
  createGame,
  pickBotAction,
  type BotDifficulty,
  type GameAction,
  type GameState,
} from '../src';

function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function nextAction(
  state: GameState,
  difficulty: BotDifficulty,
  rng: () => number,
): GameAction {
  if (state.phase === 'playing') {
    const current = state.players[state.currentPlayerIndex];
    if (!current) throw new Error('missing_current_player');
    const action = pickBotAction(state, current.id, difficulty, rng);
    if (action) return action;
  } else if (state.phase === 'awaiting_color' && state.pending.color) {
    const action = pickBotAction(state, state.pending.color.chooserId, difficulty, rng);
    if (action) return action;
  } else if (
    state.phase === 'awaiting_handswap_target' &&
    state.pending.handSwap
  ) {
    const action = pickBotAction(
      state,
      state.pending.handSwap.chooserId,
      difficulty,
      rng,
    );
    if (action) return action;
  } else if (state.phase === 'awaiting_storm' && state.pending.storm) {
    for (const playerId of state.pending.storm.canSelect) {
      if (state.pending.storm.selected[playerId] !== undefined) continue;
      const action = pickBotAction(state, playerId, difficulty, rng);
      if (action) return action;
    }
  } else if (
    state.phase === 'awaiting_riddle_answer' &&
    state.pending.riddle &&
    !state.pending.riddle.answered
  ) {
    const action = pickBotAction(
      state,
      state.pending.riddle.answerPlayerId,
      difficulty,
      rng,
    );
    if (action) return action;
  } else if (state.phase === 'shesh_window' && state.pending.shesh) {
    const action = pickBotAction(
      state,
      state.pending.shesh.playerId,
      difficulty,
      rng,
    );
    if (action) return action;
    return {
      type: 'TIMEOUT',
      playerId: state.pending.shesh.playerId,
      phase: 'shesh_window',
    };
  }
  throw new Error(`no_action_for_${state.phase}`);
}

function expectCardConservation(state: GameState, deckIds: Set<string>): void {
  const cards = [
    ...state.players.flatMap((player) => player.hand),
    ...state.drawPile,
    ...state.discardPile,
  ];
  const ids = cards.map((card) => card.id);
  expect(ids).toHaveLength(106);
  expect(new Set(ids).size).toBe(106);
  expect(ids.every((id) => deckIds.has(id))).toBe(true);
}

describe('full-game bot simulations', () => {
  const difficulties: BotDifficulty[] = ['easy', 'medium', 'hard'];

  for (let playerCount = 2; playerCount <= 6; playerCount += 1) {
    for (const [difficultyIndex, difficulty] of difficulties.entries()) {
      it(`finishes a ${playerCount}-player ${difficulty} game with all cards accounted for`, () => {
        const rng = seededRng(playerCount * 100 + difficultyIndex + 1);
        const state = createGame(
          {
            gameId: `simulation-${playerCount}-${difficulty}`,
            roomId: 'simulation',
            mode: 'classic',
            players: Array.from({ length: playerCount }, (_, index) => ({
              id: `p${index + 1}`,
              name: `Player ${index + 1}`,
            })),
          },
          rng,
        );
        const deckIds = new Set(createDeck().map((card) => card.id));
        let current = state;
        let steps = 0;

        expectCardConservation(current, deckIds);
        while (current.phase !== 'ended' && steps < 5000) {
          const action = nextAction(current, difficulty, rng);
          const result = applyAction(current, action, {
            rng,
            riddleProvider: {
              next: () => ({ id: 'simulation-riddle', correctIndex: 1 }),
            },
          });
          if (!result.ok) {
            throw new Error(
              `simulation action ${action.type} failed: ${result.error}`,
            );
          }
          current = result.state;
          steps += 1;
          expectCardConservation(current, deckIds);
        }

        expect(current.phase).toBe('ended');
        expect(current.turnCount).toBeGreaterThan(0);
        expect(current.turnCount).toBeLessThan(5000);
        expect(current.winnerId).not.toBeNull();
        expect(
          current.players.find((player) => player.id === current.winnerId)?.hand,
        ).toHaveLength(0);
      });
    }
  }
});
