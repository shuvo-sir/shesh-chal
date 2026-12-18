import type { Card, CardColor } from '../shared/index.ts';

export function isCardLegal(
  card: Card,
  topDiscard: Card,
  activeColor: CardColor,
): boolean {
  if (card.kind === 'wild') return true;
  if (card.color === activeColor) return true;
  if (card.kind === 'number' && topDiscard.kind === 'number') {
    return card.value === topDiscard.value;
  }
  if (card.kind === 'action' && topDiscard.kind === 'action') {
    return card.action === topDiscard.action;
  }
  return false;
}

export function hasAnyLegalMove(
  hand: readonly Card[],
  topDiscard: Card,
  activeColor: CardColor,
): boolean {
  return hand.some((card) => isCardLegal(card, topDiscard, activeColor));
}
