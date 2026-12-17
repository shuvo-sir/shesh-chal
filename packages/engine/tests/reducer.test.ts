import { describe, expect, it } from 'vitest';
import { DECK_SIZE } from '@shesh-chal/shared';
import { applyAction, createGame } from '../src/reducer';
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

describe('createGame', () => {
  it('deals 7 cards to each player', () => {
    const state = createGame(
      {
        gameId: 'g1',
        roomId: 'r1',
        mode: 'classic',
        players: [
          { id: 'p1', name: 'A' },
          { id: 'p2', name: 'B' },
        ],
      },
      seededRng(1),
    );
    expect(state.players[0]?.hand.length).toBe(7);
    expect(state.players[1]?.hand.length).toBe(7);
  });

  it('initial discard is a number card', () => {
    const state = createGame(
      {
        gameId: 'g2',
        roomId: 'r2',
        mode: 'classic',
        players: [
          { id: 'p1', name: 'A' },
          { id: 'p2', name: 'B' },
        ],
      },
      seededRng(42),
    );
    expect(state.discardPile[state.discardPile.length - 1]?.kind).toBe('number');
  });

  it('activeColor matches initial discard', () => {
    const state = createGame(
      {
        gameId: 'g3',
        roomId: 'r3',
        mode: 'classic',
        players: [
          { id: 'p1', name: 'A' },
          { id: 'p2', name: 'B' },
        ],
      },
      seededRng(99),
    );
    const top = state.discardPile[state.discardPile.length - 1];
    if (top?.kind === 'number') {
      expect(state.activeColor).toBe(top.color);
    }
  });

  it('conserves all 106 cards', () => {
    const state = createGame(
      {
        gameId: 'g4',
        roomId: 'r4',
        mode: 'classic',
        players: [
          { id: 'p1', name: 'A' },
          { id: 'p2', name: 'B' },
          { id: 'p3', name: 'C' },
          { id: 'p4', name: 'D' },
        ],
      },
      seededRng(5),
    );
    const total =
      state.players.reduce((sum, player) => sum + player.hand.length, 0) +
      state.drawPile.length +
      state.discardPile.length;
    expect(total).toBe(DECK_SIZE);
  });

  it('supports 2 to 6 players', () => {
    for (let count = 2; count <= 6; count++) {
      const players = Array.from({ length: count }, (_, index) => ({
        id: `p${index}`,
        name: `P${index}`,
      }));
      const state = createGame(
        {
          gameId: `g-${count}`,
          roomId: `r-${count}`,
          mode: 'classic',
          players,
        },
        seededRng(count * 7),
      );
      expect(state.players).toHaveLength(count);
    }
  });

  it('throws outside 2 to 6 players', () => {
    expect(() =>
      createGame({
        gameId: 'x',
        roomId: 'x',
        mode: 'classic',
        players: [{ id: 'p1', name: 'A' }],
      }),
    ).toThrow();
    expect(() =>
      createGame({
        gameId: 'x',
        roomId: 'x',
        mode: 'classic',
        players: Array.from({ length: 7 }, (_, index) => ({
          id: `p${index}`,
          name: `P${index}`,
        })),
      }),
    ).toThrow();
  });
});

describe('PLAY_CARD - legal moves', () => {
  it('allows a different number of the same color', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [card('red-3', 'red', 3)], connected: true },
        { id: 'p2', name: 'B', hand: [], connected: true },
      ],
      discardPile: [card('disc-red-5', 'red', 5)],
      activeColor: 'red',
    });
    expect(applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'red-3',
    }).ok).toBe(true);
  });

  it('allows the same number in a different color', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [card('blue-5', 'blue', 5)], connected: true },
        { id: 'p2', name: 'B', hand: [], connected: true },
      ],
      discardPile: [card('disc-red-5', 'red', 5)],
      activeColor: 'red',
    });
    expect(applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'blue-5',
    }).ok).toBe(true);
  });

  it('rejects an illegal number card', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [card('blue-3', 'blue', 3)], connected: true },
        { id: 'p2', name: 'B', hand: [], connected: true },
      ],
    });
    const result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'blue-3',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('CARD_NOT_LEGAL');
  });

  it('rejects an out-of-turn play', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [card('red-3', 'red', 3)], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-4', 'red', 4)], connected: true },
      ],
    });
    const result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p2',
      cardId: 'red-4',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('NOT_YOUR_TURN');
  });

  it('rejects unknown players and cards', () => {
    const state = makeTestState();
    expect(applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'unknown',
      cardId: 'red-3',
    })).toEqual({ ok: false, error: 'UNKNOWN_PLAYER' });
  });
});

describe('Reverse', () => {
  it('flips direction in 3+ player games', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [actionCard('rev-red', 'red', 'reverse'), card('red-1', 'red', 1)], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-2', 'red', 2)], connected: true },
        { id: 'p3', name: 'C', hand: [card('red-3', 'red', 3)], connected: true },
      ],
    });
    const result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'rev-red',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.direction).toBe(-1);
      expect(result.state.currentPlayerIndex).toBe(2);
    }
  });

  it('acts as skip in a 2-player game', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [actionCard('rev-red', 'red', 'reverse')], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-2', 'red', 2)], connected: true },
      ],
    });
    const result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'rev-red',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.direction).toBe(1);
      expect(result.state.currentPlayerIndex).toBe(0);
    }
  });
});

describe('Skip', () => {
  it('skips the next player', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [actionCard('skip-red', 'red', 'skip')], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-2', 'red', 2)], connected: true },
        { id: 'p3', name: 'C', hand: [card('red-3', 'red', 3)], connected: true },
      ],
    });
    const result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'skip-red',
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.currentPlayerIndex).toBe(2);
  });
});

describe('Draw Two', () => {
  it('gives the next player 2 cards and skips them', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [actionCard('d2-red', 'red', 'draw2')], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-2', 'red', 2)], connected: true },
        { id: 'p3', name: 'C', hand: [card('red-3', 'red', 3)], connected: true },
      ],
      drawPile: [
        card('d1', 'blue', 1),
        card('d2', 'blue', 2),
        card('d3', 'blue', 3),
      ],
    });
    const result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'd2-red',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.currentPlayerIndex).toBe(2);
      expect(result.state.players[1]?.hand.length).toBe(3);
    }
  });
});

describe('Hand Swap', () => {
  it('exchanges hands with a chosen opponent', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [wildCard('hs1', 'handswap'), card('red-1', 'red', 1)], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-2', 'red', 2), card('red-3', 'red', 3), card('red-4', 'red', 4)], connected: true },
      ],
    });
    let result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'hs1',
    });
    if (!result.ok) return;
    result = applyAction(result.state, {
      type: 'CHOOSE_COLOR',
      playerId: 'p1',
      color: 'blue',
    });
    if (!result.ok) return;
    result = applyAction(result.state, {
      type: 'CHOOSE_HANDSWAP_TARGET',
      playerId: 'p1',
      targetId: 'p2',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.players[0]?.hand.length).toBe(3);
      expect(result.state.players[1]?.hand.map((item) => item.id)).toEqual(['red-1']);
    }
  });
});

describe('Storm', () => {
  it('passes one card to the next player in both directions', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [wildCard('st1', 'storm'), card('a-1', 'red', 1)], connected: true },
        { id: 'p2', name: 'B', hand: [card('b-1', 'blue', 1), card('b-2', 'blue', 2)], connected: true },
        { id: 'p3', name: 'C', hand: [card('c-1', 'green', 1)], connected: true },
      ],
    });
    let result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'st1',
    });
    if (!result.ok) return;
    result = applyAction(result.state, {
      type: 'CHOOSE_COLOR',
      playerId: 'p1',
      color: 'blue',
    });
    if (!result.ok) return;
    result = applyAction(result.state, { type: 'STORM_SELECT', playerId: 'p1', cardId: 'a-1' });
    if (!result.ok) return;
    result = applyAction(result.state, { type: 'STORM_SELECT', playerId: 'p2', cardId: 'b-1' });
    if (!result.ok) return;
    result = applyAction(result.state, { type: 'STORM_SELECT', playerId: 'p3', cardId: 'c-1' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.players[0]?.hand.map((item) => item.id).sort()).toEqual(['c-1']);
      expect(result.state.players[1]?.hand.map((item) => item.id).sort()).toEqual(['a-1', 'b-2']);
      expect(result.state.players[2]?.hand.map((item) => item.id).sort()).toEqual(['b-1']);
    }
  });

  it('excludes zero-card players from selections', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [wildCard('st1', 'storm')], connected: true },
        { id: 'p2', name: 'B', hand: [card('b-1', 'blue', 1)], connected: true },
        { id: 'p3', name: 'C', hand: [card('c-1', 'green', 1)], connected: true },
      ],
    });
    let result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'st1',
    });
    if (!result.ok) return;
    result = applyAction(result.state, {
      type: 'CHOOSE_COLOR',
      playerId: 'p1',
      color: 'blue',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.pending.storm?.canSelect).toEqual(['p2', 'p3']);
      const bad = applyAction(result.state, {
        type: 'STORM_SELECT',
        playerId: 'p1',
        cardId: 'anything',
      });
      expect(bad.ok).toBe(false);
      if (!bad.ok) expect(bad.error).toBe('NOT_STORM_PLAYER');
    }
  });
});

describe('Riddle', () => {
  it('allows the next player to take a turn on a correct answer', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [wildCard('rd1', 'riddle')], connected: true },
        { id: 'p2', name: 'B', hand: [card('b-1', 'blue', 1)], connected: true },
        { id: 'p3', name: 'C', hand: [card('c-1', 'green', 1)], connected: true },
      ],
    });
    const provider = { next: () => ({ id: 'q1', correctIndex: 2 }) };
    let result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'rd1',
    });
    if (!result.ok) return;
    result = applyAction(
      result.state,
      { type: 'CHOOSE_COLOR', playerId: 'p1', color: 'green' },
      { riddleProvider: provider },
    );
    if (!result.ok) return;
    result = applyAction(result.state, {
      type: 'ANSWER_RIDDLE',
      playerId: 'p2',
      optionIndex: 2,
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.currentPlayerIndex).toBe(1);
  });

  it('penalizes a wrong answer and skips the answer player', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [wildCard('rd1', 'riddle')], connected: true },
        { id: 'p2', name: 'B', hand: [card('b-1', 'blue', 1)], connected: true },
        { id: 'p3', name: 'C', hand: [card('c-1', 'green', 1)], connected: true },
      ],
      drawPile: [card('d1', 'yellow', 1), card('d2', 'yellow', 2)],
    });
    const provider = { next: () => ({ id: 'q1', correctIndex: 2 }) };
    let result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'rd1',
    });
    if (!result.ok) return;
    result = applyAction(
      result.state,
      { type: 'CHOOSE_COLOR', playerId: 'p1', color: 'green' },
      { riddleProvider: provider },
    );
    if (!result.ok) return;
    result = applyAction(result.state, {
      type: 'ANSWER_RIDDLE',
      playerId: 'p2',
      optionIndex: 0,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.players[1]?.hand.length).toBe(3);
      expect(result.state.currentPlayerIndex).toBe(2);
    }
  });

  it('treats timeout as a wrong answer', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [wildCard('rd1', 'riddle')], connected: true },
        { id: 'p2', name: 'B', hand: [card('b-1', 'blue', 1)], connected: true },
        { id: 'p3', name: 'C', hand: [card('c-1', 'green', 1)], connected: true },
      ],
      drawPile: [card('d1', 'yellow', 1), card('d2', 'yellow', 2)],
    });
    const provider = { next: () => ({ id: 'q1', correctIndex: 2 }) };
    let result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'rd1',
    });
    if (!result.ok) return;
    result = applyAction(
      result.state,
      { type: 'CHOOSE_COLOR', playerId: 'p1', color: 'green' },
      { riddleProvider: provider },
    );
    if (!result.ok) return;
    result = applyAction(result.state, {
      type: 'TIMEOUT',
      playerId: 'p2',
      phase: 'awaiting_riddle_answer',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.players[1]?.hand.length).toBe(3);
      expect(result.state.currentPlayerIndex).toBe(2);
    }
  });
});

describe('Shesh window', () => {
  it('opens when a play reduces the player to 1 card', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [card('red-3', 'red', 3), card('red-4', 'red', 4)], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-5', 'red', 5)], connected: true },
      ],
    });
    const result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'red-3',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.phase).toBe('shesh_window');
      expect(result.state.pending.shesh?.playerId).toBe('p1');
    }
  });

  it('announce closes the window without penalty', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [card('red-3', 'red', 3), card('red-4', 'red', 4)], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-5', 'red', 5)], connected: true },
      ],
    });
    let result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'red-3',
    });
    if (!result.ok) return;
    result = applyAction(result.state, {
      type: 'ANNOUNCE_SHESH',
      playerId: 'p1',
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.players[0]?.hand.length).toBe(1);
  });

  it('catch applies a 2-card penalty and closes the window', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [card('red-3', 'red', 3), card('red-4', 'red', 4)], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-5', 'red', 5)], connected: true },
      ],
      drawPile: [card('d1', 'blue', 1), card('d2', 'blue', 2)],
    });
    let result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'red-3',
    });
    if (!result.ok) return;
    result = applyAction(result.state, {
      type: 'CATCH_SHESH',
      playerId: 'p2',
      targetPlayerId: 'p1',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.phase).toBe('playing');
      expect(result.state.players[0]?.hand.length).toBe(3);
    }
  });

  it('timeout closes the window without penalty', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [card('red-3', 'red', 3), card('red-4', 'red', 4)], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-5', 'red', 5)], connected: true },
      ],
    });
    let result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'red-3',
    });
    if (!result.ok) return;
    result = applyAction(result.state, {
      type: 'TIMEOUT',
      playerId: 'p1',
      phase: 'shesh_window',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.phase).toBe('playing');
      expect(result.state.players[0]?.hand.length).toBe(1);
    }
  });
});

describe('Win detection', () => {
  it('a last number card wins', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [card('red-3', 'red', 3)], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-5', 'red', 5)], connected: true },
      ],
    });
    const result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'red-3',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.phase).toBe('ended');
      expect(result.state.winnerId).toBe('p1');
    }
  });

  it('does not win immediately after playing Hand Swap', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [wildCard('hs1', 'handswap')], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-2', 'red', 2), card('red-3', 'red', 3)], connected: true },
      ],
    });
    let result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'hs1',
    });
    if (!result.ok) return;
    result = applyAction(result.state, {
      type: 'CHOOSE_COLOR',
      playerId: 'p1',
      color: 'blue',
    });
    if (!result.ok) return;
    result = applyAction(result.state, {
      type: 'CHOOSE_HANDSWAP_TARGET',
      playerId: 'p1',
      targetId: 'p2',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.phase).not.toBe('ended');
      expect(result.state.winnerId).toBeNull();
    }
  });

  it('wins after resolving a final Riddle card', () => {
    const state = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [wildCard('rd1', 'riddle')], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-5', 'red', 5)], connected: true },
      ],
    });
    const provider = { next: () => ({ id: 'q1', correctIndex: 0 }) };
    let result = applyAction(state, {
      type: 'PLAY_CARD',
      playerId: 'p1',
      cardId: 'rd1',
    });
    if (!result.ok) return;
    result = applyAction(
      result.state,
      { type: 'CHOOSE_COLOR', playerId: 'p1', color: 'blue' },
      { riddleProvider: provider },
    );
    if (!result.ok) return;
    result = applyAction(result.state, {
      type: 'ANSWER_RIDDLE',
      playerId: 'p2',
      optionIndex: 0,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.phase).toBe('ended');
      expect(result.state.winnerId).toBe('p1');
    }
  });
});

describe('Draw pile recycling', () => {
  it('keeps the top discard and recycles the remaining cards', () => {
    const stateNoMove = makeTestState({
      players: [
        { id: 'p1', name: 'A', hand: [card('green-1', 'green', 1)], connected: true },
        { id: 'p2', name: 'B', hand: [card('red-5', 'red', 5)], connected: true },
      ],
      drawPile: [],
      discardPile: [
        card('d1', 'red', 1),
        card('d2', 'red', 2),
        card('d3', 'red', 3),
        card('d4', 'red', 4),
        card('top', 'red', 9),
      ],
      activeColor: 'red',
    });
    const result = applyAction(
      stateNoMove,
      { type: 'DRAW_CARD', playerId: 'p1' },
      { rng: seededRng(1) },
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.discardPile[result.state.discardPile.length - 1]?.id).toBe('top');
      expect(result.state.players[0]?.hand.length).toBe(2);
      expect(result.state.drawPile.length).toBe(3);
    }
  });
});
