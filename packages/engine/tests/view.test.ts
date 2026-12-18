import { describe, expect, it } from 'vitest';
import { getPlayerView } from '../src/view';
import { card, makeTestState, wildCard } from './state-helpers';

describe('getPlayerView', () => {
  it('reveals only the viewer hand and retains other hand counts', () => {
    const state = makeTestState({
      players: [
        {
          id: 'p1',
          name: 'A',
          hand: [card('private-card', 'red', 2)],
          connected: true,
        },
        {
          id: 'p2',
          name: 'B',
          hand: [card('hidden-one', 'blue', 3), card('hidden-two', 'green', 4)],
          connected: true,
        },
        {
          id: 'p3',
          name: 'C',
          hand: [card('hidden-three', 'yellow', 8)],
          connected: true,
        },
      ],
    });

    const view = getPlayerView(state, 'p1');
    expect(view.players[0]?.hand.map((item) => item.id)).toEqual([
      'private-card',
    ]);
    expect(view.players[1]?.hand).toEqual([]);
    expect(view.players[1]?.handCount).toBe(2);
    expect(JSON.stringify(view)).not.toContain('hidden-one');
  });

  it('does not expose other players’ Storm selections or Riddle answers', () => {
    const state = makeTestState({
      phase: 'awaiting_riddle_answer',
      players: [
        {
          id: 'p1',
          name: 'A',
          hand: [wildCard('wild', 'riddle')],
          connected: true,
        },
        {
          id: 'p2',
          name: 'B',
          hand: [card('secret', 'blue', 3)],
          connected: true,
        },
        {
          id: 'p3',
          name: 'C',
          hand: [card('hidden-third', 'yellow', 7)],
          connected: true,
        },
      ],
      pending: {
        storm: {
          canSelect: ['p1', 'p2', 'p3'],
          selected: {
            p1: 'secret-wild',
            p2: 'secret',
            p3: 'hidden-storm-choice',
          },
          incomingFrom: {
            p1: 'other-secret',
            p3: 'hidden-incoming-card',
          },
        },
        riddle: {
          answerPlayerId: 'p2',
          questionId: 'q1',
          correctIndex: 2,
          answered: false,
          answerWasCorrect: null,
        },
      },
    });

    const view = getPlayerView(state, 'p1');
    expect(view.pending.storm?.selected).toEqual({ p1: 'secret-wild' });
    expect(view.pending.storm?.incomingFrom).toEqual({});
    expect(view.pending.riddle?.correctIndex).toBe(-1);
    expect(view.players[1]?.hand).toEqual([]);
    expect(view.players[2]?.hand).toEqual([]);
    expect(JSON.stringify(view)).not.toContain('hidden-third');

    const answererView = getPlayerView(state, 'p2');
    expect(answererView.pending.storm?.selected).toEqual({ p2: 'secret' });
    expect(answererView.pending.riddle?.correctIndex).toBe(2);
    expect(answererView.players[1]?.hand.map((item) => item.id)).toEqual([
      'secret',
    ]);
  });

  it('keeps phase context while withholding draw pile cards', () => {
    const state = makeTestState({
      phase: 'awaiting_handswap_target',
      drawPile: [card('draw-secret', 'green', 6)],
      pending: {
        color: { chooserId: 'p1', sourceKind: 'handswap' },
        handSwap: { chooserId: 'p1', targetId: null },
        shesh: {
          playerId: 'p1',
          announced: false,
          caught: false,
          skipCount: 0,
          directionFlipped: false,
        },
      },
    });

    const view = getPlayerView(state, 'p2');
    expect(view.pending.color?.chooserId).toBe('p1');
    expect(view.pending.handSwap?.chooserId).toBe('p1');
    expect(view.pending.shesh?.playerId).toBe('p1');
    expect(view.drawPileCount).toBe(1);
    expect(JSON.stringify(view)).not.toContain('draw-secret');
  });
});
