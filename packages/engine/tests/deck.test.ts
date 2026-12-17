import { describe, expect, it } from 'vitest';
import {
  ACTION_KINDS,
  COLORS,
  DECK_SIZE,
  WILD_KINDS,
} from '@shesh-chal/shared';
import { createDeck } from '../src/deck';

describe('createDeck', () => {
  const deck = createDeck();

  it('contains exactly 106 cards', () => {
    expect(deck).toHaveLength(DECK_SIZE);
    expect(deck).toHaveLength(106);
  });

  it('has unique ids across all cards', () => {
    expect(new Set(deck.map((c) => c.id)).size).toBe(DECK_SIZE);
  });

  it('has 19 number cards per color (0 x1, 1-9 x2)', () => {
    for (const color of COLORS) {
      const nums = deck.filter(
        (c) => c.kind === 'number' && c.color === color,
      );
      expect(nums).toHaveLength(19);

      const zeros = nums.filter(
        (c) => c.kind === 'number' && c.value === 0,
      );
      expect(zeros).toHaveLength(1);

      for (let v = 1; v <= 9; v++) {
        const match = nums.filter(
          (c) => c.kind === 'number' && c.value === v,
        );
        expect(match).toHaveLength(2);
      }
    }
  });

  it('has 6 colored action cards per color (2 each of reverse, skip, draw2)', () => {
    for (const color of COLORS) {
      const acts = deck.filter(
        (c) => c.kind === 'action' && c.color === color,
      );
      expect(acts).toHaveLength(6);

      for (const action of ACTION_KINDS) {
        const match = acts.filter(
          (c) => c.kind === 'action' && c.action === action,
        );
        expect(match).toHaveLength(2);
      }
    }
  });

  it('has 2 of each wild card', () => {
    const wilds = deck.filter((c) => c.kind === 'wild');
    expect(wilds).toHaveLength(6);

    for (const action of WILD_KINDS) {
      const match = wilds.filter(
        (c) => c.kind === 'wild' && c.action === action,
      );
      expect(match).toHaveLength(2);
    }
  });

  it('has 25 cards per color including colored actions', () => {
    for (const color of COLORS) {
      const match = deck.filter(
        (c) => 'color' in c && c.color === color,
      );
      expect(match).toHaveLength(25);
    }
  });

  it('per-color total plus wilds equals deck size', () => {
    const colored = deck.filter((c) => 'color' in c).length;
    const wilds = deck.filter((c) => c.kind === 'wild').length;
    expect(colored + wilds).toBe(DECK_SIZE);
  });
});
