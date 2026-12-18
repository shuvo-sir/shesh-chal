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
      ],
      pending: {
        storm: {
          canSelect: ['p1', 'p2'],
          selected: { p1: 'secret-wild', p2: 'secret' },
          incomingFrom: { p1: 'other-secret' },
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
    expect(getPlayerView(state, 'p2').pending.riddle?.correctIndex).toBe(2);
  });
});
