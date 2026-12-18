import {
  ACTION_KINDS,
  COLORS,
  WILD_KINDS,
  type ActionCard,
  type Card,
  type NumberCard,
  type WildCard,
} from '../shared/index.ts';

export type Rng = () => number;

export function createDeck(): Card[] {
  const deck: Card[] = [];

  for (const color of COLORS) {
    deck.push({ id: `${color}-num-0`, kind: 'number', color, value: 0 });

    for (let v = 1; v <= 9; v++) {
      const value = v as NumberCard['value'];
      deck.push({ id: `${color}-num-${v}-a`, kind: 'number', color, value });
      deck.push({ id: `${color}-num-${v}-b`, kind: 'number', color, value });
    }

    for (const action of ACTION_KINDS) {
      deck.push({
        id: `${color}-${action}-a`,
        kind: 'action',
        color,
        action,
      } as ActionCard);
      deck.push({
        id: `${color}-${action}-b`,
        kind: 'action',
        color,
        action,
      } as ActionCard);
    }
  }

  for (const action of WILD_KINDS) {
    deck.push({
      id: `wild-${action}-a`,
      kind: 'wild',
      action,
    } as WildCard);
    deck.push({
      id: `wild-${action}-b`,
      kind: 'wild',
      action,
    } as WildCard);
  }

  return deck;
}

export function shuffleDeck<T>(deck: readonly T[], rng: Rng = Math.random): T[] {
  const result = [...deck];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = result[i];
    const b = result[j];
    if (a === undefined || b === undefined) continue;
    result[i] = b;
    result[j] = a;
  }
  return result;
}
