import type { TFunction } from 'i18next';
import type { Card, CardColor } from '@shesh-chal/shared';
import { getIllegalReason } from '@shesh-chal/engine';

export function localizeNumber(value: number, language: string): string {
  if (!language.startsWith('bn')) return String(value);
  const bengaliDigits = '০১২৩৪৫৬৭৮৯';
  return String(value).replace(/\d/g, (digit) => bengaliDigits[Number(digit)] ?? digit);
}

export function getActionLabel(
  action: 'reverse' | 'skip' | 'draw2',
  t: TFunction,
): string {
  return t(`cards.${action === 'draw2' ? 'drawTwo' : action}`);
}

export function getCardLabel(card: Card, t: TFunction): string {
  if (card.kind === 'number') {
    return t('game.cardNameNumberColor', {
      color: t(`cards.${card.color}`),
      number: localizeNumber(card.value, t('gameFeed.locale')),
    });
  }
  if (card.kind === 'action') {
    return t('game.cardNameAction', { action: getActionLabel(card.action, t) });
  }
  return t('game.cardNameWild', { name: t(`cards.${card.action}`) });
}

export function getIllegalCardMessage(
  card: Card,
  topDiscard: Card,
  activeColor: CardColor,
  t: TFunction,
): string | null {
  const reason = getIllegalReason(card, topDiscard, activeColor);
  if (!reason) return null;

  const options = {
    card: getCardLabel(card, t),
    color: t(`cards.${reason.activeColor}`),
  };
  switch (reason.kind) {
    case 'color_or_number':
      return t('game.illegalColorOrNumber', {
        ...options,
        number: localizeNumber(reason.matchNumber, t('gameFeed.locale')),
      });
    case 'color_or_action':
      return t('game.illegalColorOrAction', {
        ...options,
        action: getActionLabel(reason.matchAction, t),
      });
    case 'color_or_wild':
      return t('game.illegalColorOrWild', options);
  }
}
