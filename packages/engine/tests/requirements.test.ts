import { describe, expect, it } from 'vitest';
import type { Card } from '@shesh-chal/shared';
import { getIllegalReason, getPlayRequirements } from '../src/requirements';

describe('getPlayRequirements', () => {
  it('returns the active color and number from a number discard', () => {
    expect(
      getPlayRequirements(
        { id: 'top', kind: 'number', color: 'blue', value: 6 },
        'red',
      ),
    ).toEqual({
      activeColor: 'red',
      matchNumber: 6,
      topIsWild: false,
      wildAllowed: true,
    });
  });

  it.each(['skip', 'reverse', 'draw2'] as const)(
    'returns the action to match for a %s discard',
    (action) => {
      expect(
        getPlayRequirements(
          { id: 'top', kind: 'action', color: 'green', action },
          'yellow',
        ),
      ).toEqual({
        activeColor: 'yellow',
        matchAction: action,
        topIsWild: false,
        wildAllowed: true,
      });
    },
  );

  it('marks wild discards without adding a number or action match', () => {
    expect(
      getPlayRequirements({ id: 'top', kind: 'wild', action: 'riddle' }, 'green'),
    ).toEqual({
      activeColor: 'green',
      topIsWild: true,
      wildAllowed: true,
    });
  });
});

describe('getIllegalReason', () => {
  const topNumber: Card = { id: 'top', kind: 'number', color: 'red', value: 6 };

  it('returns null for color, number, and wild matches', () => {
    expect(
      getIllegalReason(
        { id: 'color', kind: 'number', color: 'blue', value: 2 },
        topNumber,
        'blue',
      ),
    ).toBeNull();
    expect(
      getIllegalReason(
        { id: 'number', kind: 'number', color: 'green', value: 6 },
        topNumber,
        'blue',
      ),
    ).toBeNull();
    expect(
      getIllegalReason(
        { id: 'wild', kind: 'wild', action: 'storm' },
        topNumber,
        'blue',
      ),
    ).toBeNull();
  });

  it('explains a mismatch against a number discard', () => {
    expect(
      getIllegalReason(
        { id: 'wrong', kind: 'number', color: 'green', value: 3 },
        topNumber,
        'blue',
      ),
    ).toEqual({
      kind: 'color_or_number',
      activeColor: 'blue',
      matchNumber: 6,
    });
  });

  it('explains a mismatch against an action discard', () => {
    expect(
      getIllegalReason(
        { id: 'wrong', kind: 'number', color: 'green', value: 3 },
        { id: 'top', kind: 'action', color: 'red', action: 'skip' },
        'blue',
      ),
    ).toEqual({
      kind: 'color_or_action',
      activeColor: 'blue',
      matchAction: 'skip',
    });
  });

  it('explains a mismatch against a wild discard', () => {
    expect(
      getIllegalReason(
        { id: 'wrong', kind: 'number', color: 'green', value: 3 },
        { id: 'top', kind: 'wild', action: 'handswap' },
        'blue',
      ),
    ).toEqual({ kind: 'color_or_wild', activeColor: 'blue' });
  });
});
