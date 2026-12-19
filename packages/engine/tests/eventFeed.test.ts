import { describe, expect, it } from 'vitest';
import type { Card, CardColor } from '@shesh-chal/shared';
import type { PlayerView } from '../src/view';
import { deriveViewEvent } from '../src/eventFeed';

const players = [
  { id: 'p1', name: 'One', connected: true, handCount: 5, hand: [] },
  { id: 'p2', name: 'Two', connected: true, handCount: 5, hand: [] },
  { id: 'p3', name: 'Three', connected: true, handCount: 5, hand: [] },
];

function makeView(overrides: Partial<PlayerView> = {}): PlayerView {
  return {
    gameId: 'game-1',
    roomId: 'room-1',
    mode: 'practice',
    settings: {
      startingCards: 7,
      drawTwoStacking: false,
      riddleTimerMs: 10000,
      sheshWindowMs: 3000,
      requiredSheshAnnouncement: true,
      failurePenalty: 2,
    },
    players: players.map((player) => ({ ...player })),
    currentPlayerIndex: 0,
    direction: 1,
    drawPileCount: 40,
    discardPile: [
      { id: 'old', kind: 'number', color: 'red', value: 3 },
    ],
    activeColor: 'red',
    phase: 'playing',
    pending: {},
    drewThisTurn: false,
    winnerId: null,
    turnCount: 1,
    version: 1,
    ...overrides,
  };
}

function addedCard(card: Card, overrides: Partial<PlayerView> = {}): PlayerView {
  const prev = makeView();
  return {
    ...prev,
    discardPile: [...prev.discardPile, card],
    version: 2,
    ...overrides,
  };
}

describe('deriveViewEvent', () => {
  it('reports a number card play by the current player', () => {
    const card: Card = { id: 'number', kind: 'number', color: 'blue', value: 7 };
    expect(deriveViewEvent(makeView(), addedCard(card), 'p1')).toMatchObject({
      type: 'played',
      actorId: 'p1',
      effect: 'number',
      card: { id: 'number' },
      source: 'play',
    });
  });

  it('identifies the next player as the target of Skip and Draw Two', () => {
    for (const action of ['skip', 'draw2'] as const) {
      const card: Card = { id: action, kind: 'action', color: 'red', action };
      expect(deriveViewEvent(makeView(), addedCard(card), 'p1')).toMatchObject({
        type: 'played',
        effect: action,
        targetId: 'p2',
      });
    }
  });

  it('reports direction flip for Reverse with three players', () => {
    const card: Card = { id: 'reverse', kind: 'action', color: 'blue', action: 'reverse' };
    expect(
      deriveViewEvent(makeView(), addedCard(card, { direction: -1 }), 'p1'),
    ).toMatchObject({
      type: 'played',
      effect: 'reverse',
      directionFlipped: true,
    });
  });

  it('targets the other player for Reverse with two players', () => {
    const twoPlayers = players.slice(0, 2).map((player) => ({ ...player }));
    const prev = makeView({ players: twoPlayers });
    const next = {
      ...prev,
      discardPile: [
        ...prev.discardPile,
        { id: 'reverse', kind: 'action', color: 'blue', action: 'reverse' } as const,
      ],
      direction: -1 as const,
    };
    expect(deriveViewEvent(prev, next, 'p1')).toMatchObject({
      type: 'played',
      effect: 'reverse',
      directionFlipped: true,
      targetId: 'p2',
    });
  });

  it('uses the wild source kind for a wild card awaiting color', () => {
    const card: Card = { id: 'wild', kind: 'wild', action: 'storm' };
    expect(
      deriveViewEvent(
        makeView(),
        addedCard(card, {
          phase: 'awaiting_color',
          pending: { color: { chooserId: 'p1', sourceKind: 'storm' } },
        }),
        'p1',
      ),
    ).toMatchObject({ type: 'played', effect: 'storm', source: 'wild_storm' });
  });

  it('includes the answerer when a Riddle card starts the prompt', () => {
    const card: Card = { id: 'riddle', kind: 'wild', action: 'riddle' };
    expect(
      deriveViewEvent(
        makeView(),
        addedCard(card, {
          phase: 'awaiting_riddle_answer',
          pending: {
            riddle: {
              answerPlayerId: 'p2',
              questionId: 'q1',
              correctIndex: 0,
              answered: false,
              answerWasCorrect: null,
            },
          },
        }),
        'p1',
      ),
    ).toMatchObject({
      type: 'played',
      effect: 'riddle',
      targetId: 'p2',
      source: 'wild_riddle',
    });
  });

  it('reports a chosen color', () => {
    const prev = makeView({
      phase: 'awaiting_color',
      pending: { color: { chooserId: 'p2', sourceKind: 'handswap' } },
    });
    expect(
      deriveViewEvent(prev, makeView({ activeColor: 'blue', version: 2 }), 'p1'),
    ).toEqual({ type: 'color_chosen', actorId: 'p2', color: 'blue' });
  });

  it('identifies the riddle answerer when color choice starts a Riddle', () => {
    const prev = makeView({
      phase: 'awaiting_color',
      pending: { color: { chooserId: 'p1', sourceKind: 'riddle' } },
    });
    const next = makeView({
      activeColor: 'green',
      phase: 'awaiting_riddle_answer',
      pending: {
        riddle: {
          answerPlayerId: 'p2',
          questionId: 'q1',
          correctIndex: 0,
          answered: false,
          answerWasCorrect: null,
        },
      },
      version: 2,
    });
    expect(deriveViewEvent(prev, next, 'p1')).toEqual({
      type: 'color_chosen',
      actorId: 'p1',
      color: 'green',
      riddleTargetId: 'p2',
    });
  });

  it('reports a resolved hand swap with current hand counts', () => {
    const prev = makeView({
      phase: 'awaiting_handswap_target',
      pending: { handSwap: { chooserId: 'p1', targetId: 'p2' } },
    });
    const next = makeView({
      players: [
        { ...players[0]!, handCount: 8 },
        { ...players[1]!, handCount: 2 },
        { ...players[2]! },
      ],
      version: 2,
    });
    expect(deriveViewEvent(prev, next, 'p1')).toMatchObject({
      type: 'handswap_resolved',
      chooserId: 'p1',
      handCounts: { p1: 8, p2: 2, p3: 5 },
    });
  });

  it('reports resolved storms', () => {
    const prev = makeView({ phase: 'awaiting_storm', pending: { storm: { canSelect: ['p1'], selected: {}, incomingFrom: {} } } });
    expect(deriveViewEvent(prev, makeView({ version: 2 }), 'p1')).toEqual({
      type: 'storm_resolved',
    });
  });

  it.each([true, false])('reports riddle result as correct=%s', (correct) => {
    const prev = makeView({
      phase: 'awaiting_riddle_answer',
      pending: {
        riddle: {
          answerPlayerId: 'p2',
          questionId: 'q1',
          correctIndex: -1,
          answered: false,
          answerWasCorrect: null,
        },
      },
    });
    const next = makeView({
      pending: {
        riddle: {
          answerPlayerId: 'p2',
          questionId: 'q1',
          correctIndex: -1,
          answered: true,
          answerWasCorrect: correct,
        },
      },
      version: 2,
    });
    expect(deriveViewEvent(prev, next, 'p1')).toEqual({
      type: 'riddle_result',
      answerPlayerId: 'p2',
      correct,
    });
  });

  it('prefers the played card event when a Shesh window opens simultaneously', () => {
    const card: Card = { id: 'last', kind: 'number', color: 'green', value: 1 };
    expect(
      deriveViewEvent(
        makeView(),
        addedCard(card, {
          phase: 'shesh_window',
          pending: {
            shesh: {
              playerId: 'p1',
              announced: false,
              caught: false,
              skipCount: 0,
              directionFlipped: false,
            },
          },
        }),
        'p1',
      ),
    ).toMatchObject({
      type: 'played',
      actorId: 'p1',
      card: { id: 'last' },
      sheshWindow: true,
    });
  });

  it('reports a closed Shesh window', () => {
    const prev = makeView({
      phase: 'shesh_window',
      pending: {
        shesh: {
          playerId: 'p2',
          announced: false,
          caught: true,
          skipCount: 0,
          directionFlipped: false,
        },
      },
    });
    expect(deriveViewEvent(prev, makeView({ version: 2 }), 'p1')).toEqual({
      type: 'shesh_closed',
      playerId: 'p2',
      caught: true,
    });
  });

  it('reports a draw when the current player draws and stays in the turn', () => {
    expect(
      deriveViewEvent(
        makeView(),
        makeView({
          drewThisTurn: true,
          players: [{ ...players[0]!, handCount: 6 }, ...players.slice(1).map((player) => ({ ...player }))],
          version: 2,
        }),
        'p1',
      ),
    ).toEqual({ type: 'drew', actorId: 'p1' });
  });

  it('reports a draw even when it ends the current player turn', () => {
    expect(
      deriveViewEvent(
        makeView(),
        makeView({
          currentPlayerIndex: 1,
          turnCount: 2,
          players: [{ ...players[0]!, handCount: 6 }, ...players.slice(1).map((player) => ({ ...player }))],
          version: 2,
        }),
        'p1',
      ),
    ).toEqual({ type: 'drew', actorId: 'p1' });
  });

  it('reports the new player when a turn advances without a draw', () => {
    expect(
      deriveViewEvent(makeView(), makeView({ currentPlayerIndex: 1, version: 2 }), 'p1'),
    ).toEqual({ type: 'turn_changed', actorId: 'p2' });
  });

  it('reports viewer penalties of two or more cards', () => {
    const next = makeView({
      players: [
        { ...players[0]!, handCount: 7 },
        { ...players[1]! },
        { ...players[2]! },
      ],
      version: 2,
    });
    expect(deriveViewEvent(makeView(), next, 'p1')).toEqual({
      type: 'viewer_penalty',
      cards: 2,
    });
  });

  it('returns sync when the discard pile jumps by two', () => {
    const prev = makeView();
    const next = makeView({
      discardPile: [
        ...prev.discardPile,
        { id: 'two', kind: 'number', color: 'blue', value: 2 },
        { id: 'three', kind: 'number', color: 'blue', value: 3 },
      ],
    });
    expect(deriveViewEvent(prev, next, 'p1')).toEqual({ type: 'sync' });
  });

  it('reports game end with the winner id', () => {
    expect(
      deriveViewEvent(
        makeView(),
        makeView({ phase: 'ended', winnerId: 'p3', version: 2 }),
        'p1',
      ),
    ).toEqual({ type: 'game_ended', winnerId: 'p3' });
  });

  it('returns sync if player identities changed', () => {
    const next = makeView({
      players: [{ ...players[0]!, id: 'other' }, ...players.slice(1).map((player) => ({ ...player }))],
    });
    expect(deriveViewEvent(makeView(), next, 'p1')).toEqual({ type: 'sync' });
  });

  it('reports the current player when the turn count changes without another event', () => {
    expect(
      deriveViewEvent(
        makeView(),
        makeView({ turnCount: 2, version: 2 }),
        'p1',
      ),
    ).toEqual({ type: 'turn_changed', actorId: 'p1' });
  });

  it('returns null when the view did not produce an event', () => {
    expect(deriveViewEvent(makeView(), makeView({ version: 2 }), 'p1')).toBeNull();
  });

  it('uses the active color type in the chosen-color event', () => {
    const color: CardColor = 'yellow';
    const prev = makeView({
      phase: 'awaiting_color',
      pending: { color: { chooserId: 'p1', sourceKind: 'riddle' } },
    });
    expect(
      deriveViewEvent(prev, makeView({ activeColor: color }), 'p1'),
    ).toEqual({ type: 'color_chosen', actorId: 'p1', color });
  });
});
