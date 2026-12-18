export type CardColor = 'red' | 'blue' | 'green' | 'yellow';

export type NumberValue = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type ActionKind = 'reverse' | 'skip' | 'draw2';

export type WildKind = 'handswap' | 'storm' | 'riddle';

export type NumberCard = {
  id: string;
  kind: 'number';
  color: CardColor;
  value: NumberValue;
};

export type ActionCard = {
  id: string;
  kind: 'action';
  color: CardColor;
  action: ActionKind;
};

export type WildCard = {
  id: string;
  kind: 'wild';
  action: WildKind;
};

export type Card = NumberCard | ActionCard | WildCard;

export const COLORS: readonly CardColor[] = [
  'red',
  'blue',
  'green',
  'yellow',
];

export const ACTION_KINDS: readonly ActionKind[] = [
  'reverse',
  'skip',
  'draw2',
];

export const WILD_KINDS: readonly WildKind[] = [
  'handswap',
  'storm',
  'riddle',
];

export const COLOR_META: Record<
  CardColor,
  { bn: string; en: string; hex: string }
> = {
  red: { bn: 'শক্তি', en: 'Power', hex: '#E53935' },
  blue: { bn: 'জল', en: 'Water', hex: '#2475D5' },
  green: { bn: 'প্রকৃতি', en: 'Nature', hex: '#219B59' },
  yellow: { bn: 'আনন্দ', en: 'Joy', hex: '#E8AC16' },
};

export const DECK_SIZE = 106;
