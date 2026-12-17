import { describe, expect, it } from 'vitest';
import { pickBotAction, type BotDifficulty } from '../src/bots';
import { applyAction } from '../src/reducer';
import {
  actionCard,
  card,
  makeTestState,
  wildCard,
} from './state-helpers';

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const difficulties: BotDifficulty[] = ['easy', 'medium', 'hard'];

describe('bots - rule compliance', () => {
  for (const difficulty of difficulties) {
    it(`${difficulty} bot returns actions accepted by applyAction`, () => {
      const state = makeTestState({
        players: [
          {
            id: 'bot1',
            name: 'Bot',
            hand: [card('red-3', 'red', 3), wildCard('hs1', 'handswap')],
            connected: true,
          },
          {
            id: 'human',
            name: 'You',
            hand: [card('red-5', 'red', 5)],
            connected: true,
          },
        ],
        currentPlayerIndex: 0,
        drawPile: [card('d1', 'blue', 1)],
      });
      const action = pickBotAction(
        state,
        'bot1',
        difficulty,
        seededRng(1),
      );
      expect(action).not.toBeNull();
      if (!action) return;
      expect(applyAction(state, action).ok).toBe(true);
    });
  }

  it('returns null when not the bot turn', () => {
    const state = makeTestState({
      players: [
        { id: 'human', name: 'You', hand: [card('red-3', 'red', 3)], connected: true },
        { id: 'bot1', name: 'Bot', hand: [card('red-5', 'red', 5)], connected: true },
      ],
      currentPlayerIndex: 0,
    });
    expect(pickBotAction(state, 'bot1', 'hard', seededRng(1))).toBeNull();
  });

  it('returns null on ended games', () => {
    const state = makeTestState({ phase: 'ended', winnerId: 'human' });
    expect(pickBotAction(state, 'bot1', 'hard')).toBeNull();
  });
});

describe('bots - difficulty behaviors', () => {
  it('medium bot prefers non-wild cards', () => {
    const state = makeTestState({
      players: [
        {
          id: 'bot1',
          name: 'Bot',
          hand: [wildCard('hs1', 'handswap'), card('red-3', 'red', 3)],
          connected: true,
        },
        { id: 'human', name: 'You', hand: [card('red-5', 'red', 5)], connected: true },
      ],
      discardPile: [card('disc', 'red', 5)],
      activeColor: 'red',
      currentPlayerIndex: 0,
    });
    for (let index = 0; index < 20; index++) {
      const action = pickBotAction(
        state,
        'bot1',
        'medium',
        seededRng(index + 1),
      );
      expect(action?.type).toBe('PLAY_CARD');
      if (action?.type === 'PLAY_CARD') {
        expect(action.cardId).toBe('red-3');
      }
    }
  });

  it('hard bot saves wild cards', () => {
    const state = makeTestState({
      players: [
        {
          id: 'bot1',
          name: 'Bot',
          hand: [wildCard('hs1', 'handswap'), card('red-9', 'red', 9)],
          connected: true,
        },
        { id: 'human', name: 'You', hand: [card('red-5', 'red', 5)], connected: true },
      ],
      discardPile: [card('disc', 'red', 5)],
      activeColor: 'red',
      currentPlayerIndex: 0,
    });
    for (let index = 0; index < 10; index++) {
      const action = pickBotAction(
        state,
        'bot1',
        'hard',
        seededRng(index + 1),
      );
      if (action?.type === 'PLAY_CARD') {
        expect(action.cardId).toBe('red-9');
      }
    }
  });

  it('hard bot uses Draw Two against a 1-card opponent', () => {
    const state = makeTestState({
      players: [
        {
          id: 'bot1',
          name: 'Bot',
          hand: [actionCard('d2', 'red', 'draw2'), card('red-3', 'red', 3)],
          connected: true,
        },
        { id: 'human', name: 'You', hand: [card('blue-1', 'blue', 1)], connected: true },
        { id: 'bot2', name: 'Bot 2', hand: [card('green-1', 'green', 1)], connected: true },
      ],
      discardPile: [card('disc', 'red', 5)],
      activeColor: 'red',
      currentPlayerIndex: 0,
    });
    const action = pickBotAction(state, 'bot1', 'hard', seededRng(1));
    expect(action?.type).toBe('PLAY_CARD');
    if (action?.type === 'PLAY_CARD') {
      expect(action.cardId).toBe('d2');
    }
  });

  it('hard bot picks its most common color', () => {
    const state = makeTestState({
      phase: 'awaiting_color',
      pending: { color: { chooserId: 'bot1', sourceKind: 'handswap' } },
      players: [
        {
          id: 'bot1',
          name: 'Bot',
          hand: [
            card('r1', 'red', 1),
            card('r2', 'red', 2),
            card('r3', 'red', 3),
            card('b1', 'blue', 1),
          ],
          connected: true,
        },
        { id: 'human', name: 'You', hand: [card('g1', 'green', 1)], connected: true },
      ],
      currentPlayerIndex: 0,
    });
    const action = pickBotAction(state, 'bot1', 'hard', seededRng(1));
    expect(action?.type).toBe('CHOOSE_COLOR');
    if (action?.type === 'CHOOSE_COLOR') expect(action.color).toBe('red');
  });

  it('hard bot targets the opponent with fewest cards', () => {
    const state = makeTestState({
      phase: 'awaiting_handswap_target',
      pending: { handSwap: { chooserId: 'bot1', targetId: null } },
      players: [
        { id: 'bot1', name: 'Bot', hand: [card('r1', 'red', 1)], connected: true },
        {
          id: 'human',
          name: 'You',
          hand: [card('b1', 'blue', 1), card('b2', 'blue', 2), card('b3', 'blue', 3)],
          connected: true,
        },
        { id: 'bot2', name: 'Bot 2', hand: [card('g1', 'green', 1)], connected: true },
      ],
      currentPlayerIndex: 0,
    });
    const action = pickBotAction(state, 'bot1', 'hard', seededRng(1));
    expect(action?.type).toBe('CHOOSE_HANDSWAP_TARGET');
    if (action?.type === 'CHOOSE_HANDSWAP_TARGET') {
      expect(action.targetId).toBe('bot2');
    }
  });

  it('hard bot sends a high number and keeps wild cards in Storm', () => {
    const state = makeTestState({
      phase: 'awaiting_storm',
      pending: {
        storm: {
          canSelect: ['bot1', 'human'],
          selected: {},
          incomingFrom: {},
        },
      },
      players: [
        {
          id: 'bot1',
          name: 'Bot',
          hand: [
            wildCard('w1', 'storm'),
            card('r9', 'red', 9),
            card('r1', 'red', 1),
          ],
          connected: true,
        },
        { id: 'human', name: 'You', hand: [card('g1', 'green', 1)], connected: true },
      ],
      currentPlayerIndex: 0,
    });
    const action = pickBotAction(state, 'bot1', 'hard', seededRng(1));
    expect(action?.type).toBe('STORM_SELECT');
    if (action?.type === 'STORM_SELECT') {
      expect(action.cardId).toBe('r9');
    }
  });
});

describe('bots - riddle accuracy', () => {
  it('hard bots answer correctly more often than easy bots', () => {
    const state = makeTestState({
      phase: 'awaiting_riddle_answer',
      pending: {
        riddle: {
          answerPlayerId: 'bot1',
          questionId: 'q1',
          correctIndex: 2,
          answered: false,
          answerWasCorrect: null,
        },
      },
      players: [
        { id: 'bot1', name: 'Bot', hand: [card('r1', 'red', 1)], connected: true },
        { id: 'human', name: 'You', hand: [card('b1', 'blue', 1)], connected: true },
      ],
      currentPlayerIndex: 0,
    });
    const runTrials = (difficulty: BotDifficulty): number => {
      let correct = 0;
      const rng = seededRng(42);
      for (let index = 0; index < 200; index++) {
        const action = pickBotAction(state, 'bot1', difficulty, rng);
        if (
          action?.type === 'ANSWER_RIDDLE' &&
          action.optionIndex === 2
        ) {
          correct += 1;
        }
      }
      return correct;
    };
    const easyCorrect = runTrials('easy');
    const hardCorrect = runTrials('hard');
    expect(hardCorrect).toBeGreaterThan(easyCorrect + 50);
  });
});

describe('bots - shesh forgetting', () => {
  it('easy bots forget sometimes and hard bots never forget', () => {
    const state = makeTestState({
      phase: 'shesh_window',
      pending: {
        shesh: {
          playerId: 'bot1',
          announced: false,
          caught: false,
          skipCount: 0,
          directionFlipped: false,
        },
      },
      players: [
        { id: 'bot1', name: 'Bot', hand: [card('r1', 'red', 1)], connected: true },
        { id: 'human', name: 'You', hand: [card('b1', 'blue', 1)], connected: true },
      ],
      currentPlayerIndex: 0,
    });
    let easyForgot = 0;
    const easyRng = seededRng(7);
    for (let index = 0; index < 100; index++) {
      if (pickBotAction(state, 'bot1', 'easy', easyRng) === null) {
        easyForgot += 1;
      }
    }
    expect(easyForgot).toBeGreaterThan(20);
    expect(easyForgot).toBeLessThan(70);
    let hardForgot = 0;
    const hardRng = seededRng(7);
    for (let index = 0; index < 100; index++) {
      if (pickBotAction(state, 'bot1', 'hard', hardRng) === null) {
        hardForgot += 1;
      }
    }
    expect(hardForgot).toBe(0);
  });
});
