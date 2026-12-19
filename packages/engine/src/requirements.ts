import type {
  ActionKind,
  Card,
  CardColor,
  NumberValue,
} from '@shesh-chal/shared';
import { isCardLegal } from './legal';

export interface PlayRequirement {
  activeColor: CardColor;
  matchNumber?: NumberValue;
  matchAction?: ActionKind;
  topIsWild: boolean;
  wildAllowed: true;
}

export function getPlayRequirements(
  topDiscard: Card,
  activeColor: CardColor,
): PlayRequirement {
  return {
    activeColor,
    ...(topDiscard.kind === 'number' ? { matchNumber: topDiscard.value } : {}),
    ...(topDiscard.kind === 'action' ? { matchAction: topDiscard.action } : {}),
    topIsWild: topDiscard.kind === 'wild',
    wildAllowed: true,
  };
}

export type IllegalReason =
  | {
      kind: 'color_or_number';
      activeColor: CardColor;
      matchNumber: NumberValue;
    }
  | {
      kind: 'color_or_action';
      activeColor: CardColor;
      matchAction: ActionKind;
    }
  | { kind: 'color_or_wild'; activeColor: CardColor };

export function getIllegalReason(
  card: Card,
  topDiscard: Card,
  activeColor: CardColor,
): IllegalReason | null {
  if (isCardLegal(card, topDiscard, activeColor)) return null;
  if (topDiscard.kind === 'wild') {
    return { kind: 'color_or_wild', activeColor };
  }
  if (topDiscard.kind === 'number') {
    return {
      kind: 'color_or_number',
      activeColor,
      matchNumber: topDiscard.value,
    };
  }
  return {
    kind: 'color_or_action',
    activeColor,
    matchAction: topDiscard.action,
  };
}
