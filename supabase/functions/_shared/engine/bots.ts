import { COLORS, type Card, type CardColor } from '../shared/index.ts';
import { isCardLegal } from './legal.ts';
import type { GameAction, GameState, PlayerState } from './state.ts';

export type BotDifficulty = 'easy' | 'medium' | 'hard';
export type BotRng = () => number;

const RIDDLE_CORRECT_RATE: Record<BotDifficulty, number> = {
  easy: 0.25,
  medium: 0.6,
  hard: 0.85,
};

const SHESH_FORGET_RATE: Record<BotDifficulty, number> = {
  easy: 0.4,
  medium: 0,
  hard: 0,
};

export function pickBotAction(
  state: GameState,
  playerId: string,
  difficulty: BotDifficulty,
  rng: BotRng = Math.random,
): GameAction | null {
  switch (state.phase) {
    case 'playing':
      return pickPlaying(state, playerId, difficulty, rng);
    case 'awaiting_color':
      return pickColor(state, playerId, difficulty, rng);
    case 'awaiting_handswap_target':
      return pickHandSwap(state, playerId, difficulty, rng);
    case 'awaiting_storm':
      return pickStorm(state, playerId, difficulty, rng);
    case 'awaiting_riddle_answer':
      return pickRiddle(state, playerId, difficulty, rng);
    case 'shesh_window':
      return pickShesh(state, playerId, difficulty, rng);
    case 'ended':
      return null;
  }
}

function pickPlaying(
  state: GameState,
  playerId: string,
  difficulty: BotDifficulty,
  rng: BotRng,
): GameAction | null {
  const player = state.players.find((item) => item.id === playerId);
  if (!player) return null;
  if (state.players[state.currentPlayerIndex]?.id !== playerId) return null;
  const top = state.discardPile[state.discardPile.length - 1];
  if (!top) return null;
  const legal = player.hand.filter((card) =>
    isCardLegal(card, top, state.activeColor),
  );
  if (legal.length === 0) {
    if (state.drewThisTurn) return { type: 'PASS_TURN', playerId };
    return { type: 'DRAW_CARD', playerId };
  }
  const chosen = chooseCard(state, player, legal, difficulty, rng);
  return { type: 'PLAY_CARD', playerId, cardId: chosen.id };
}

function chooseCard(
  state: GameState,
  player: PlayerState,
  legal: Card[],
  difficulty: BotDifficulty,
  rng: BotRng,
): Card {
  if (difficulty === 'easy') {
    return legal[Math.floor(rng() * legal.length)] ?? legal[0]!;
  }
  const nextIndex = nextPlayerIndex(state);
  const nextPlayer = state.players[nextIndex];
  if (difficulty === 'medium') {
    return chooseMedium(player, legal, nextPlayer);
  }
  return chooseHard(state, player, legal, nextPlayer);
}

function chooseMedium(
  player: PlayerState,
  legal: Card[],
  nextPlayer: PlayerState | undefined,
): Card {
  if (player.hand.length === 1) return legal[0]!;
  if (nextPlayer && nextPlayer.hand.length <= 2) {
    const draw2 = legal.find(
      (card) => card.kind === 'action' && card.action === 'draw2',
    );
    if (draw2) return draw2;
    const skip = legal.find(
      (card) => card.kind === 'action' && card.action === 'skip',
    );
    if (skip) return skip;
  }
  const nonWild = legal.filter((card) => card.kind !== 'wild');
  const pool = nonWild.length > 0 ? nonWild : legal;
  const numbers = pool.filter((card) => card.kind === 'number');
  if (numbers.length > 0) {
    return numbers.reduce((a, b) => {
      if (a.kind !== 'number' || b.kind !== 'number') return a;
      return a.value >= b.value ? a : b;
    });
  }
  return pool[0]!;
}

function chooseHard(
  state: GameState,
  player: PlayerState,
  legal: Card[],
  nextPlayer: PlayerState | undefined,
): Card {
  if (player.hand.length === 1) return legal[0]!;
  const scored = legal.map((card) => ({
    card,
    score: scoreCardForPlay(state, player, card, nextPlayer),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored[0]!.card;
}

function scoreCardForPlay(
  state: GameState,
  _player: PlayerState,
  card: Card,
  nextPlayer: PlayerState | undefined,
): number {
  let score = 0;
  if (nextPlayer) {
    if (nextPlayer.hand.length === 1) {
      if (card.kind === 'action' && card.action === 'draw2') score += 500;
      if (card.kind === 'action' && card.action === 'skip') score += 400;
      if (
        card.kind === 'action' &&
        card.action === 'reverse' &&
        state.players.length === 2
      ) {
        score += 400;
      }
      if (
        card.kind === 'action' &&
        card.action === 'reverse' &&
        state.players.length > 2
      ) {
        score += 60;
      }
    } else if (nextPlayer.hand.length === 2) {
      if (card.kind === 'action' && card.action === 'draw2') score += 220;
      if (card.kind === 'action' && card.action === 'skip') score += 160;
    }
  }
  if (card.kind === 'wild') score -= 60;
  if (card.kind === 'number') score += card.value * 5;
  if (card.kind === 'action') {
    if (card.action === 'draw2') score += 30;
    else if (card.action === 'skip') score += 25;
    else score += 15;
  }
  return score;
}

function pickColor(
  state: GameState,
  playerId: string,
  difficulty: BotDifficulty,
  rng: BotRng,
): GameAction | null {
  if (!state.pending.color) return null;
  if (state.pending.color.chooserId !== playerId) return null;
  const player = state.players.find((item) => item.id === playerId);
  if (!player) return null;
  if (difficulty === 'easy') {
    const color = COLORS[Math.floor(rng() * COLORS.length)] ?? 'red';
    return { type: 'CHOOSE_COLOR', playerId, color };
  }
  const counts: Record<CardColor, number> = {
    red: 0,
    blue: 0,
    green: 0,
    yellow: 0,
  };
  for (const card of player.hand) {
    if ('color' in card) counts[card.color] += 1;
  }
  const best = [...COLORS].sort((a, b) => counts[b] - counts[a])[0] ?? 'red';
  return { type: 'CHOOSE_COLOR', playerId, color: best };
}

function pickHandSwap(
  state: GameState,
  playerId: string,
  difficulty: BotDifficulty,
  rng: BotRng,
): GameAction | null {
  if (!state.pending.handSwap) return null;
  if (state.pending.handSwap.chooserId !== playerId) return null;
  const others = state.players.filter((item) => item.id !== playerId);
  if (others.length === 0) return null;
  if (difficulty === 'easy') {
    const target = others[Math.floor(rng() * others.length)] ?? others[0]!;
    return {
      type: 'CHOOSE_HANDSWAP_TARGET',
      playerId,
      targetId: target.id,
    };
  }
  const target = [...others].sort(
    (a, b) => a.hand.length - b.hand.length,
  )[0]!;
  return {
    type: 'CHOOSE_HANDSWAP_TARGET',
    playerId,
    targetId: target.id,
  };
}

function pickStorm(
  state: GameState,
  playerId: string,
  difficulty: BotDifficulty,
  rng: BotRng,
): GameAction | null {
  if (!state.pending.storm) return null;
  const storm = state.pending.storm;
  if (!storm.canSelect.includes(playerId)) return null;
  if (storm.selected[playerId] !== undefined) return null;
  const player = state.players.find((item) => item.id === playerId);
  if (!player || player.hand.length === 0) return null;
  if (difficulty === 'easy') {
    const card =
      player.hand[Math.floor(rng() * player.hand.length)] ?? player.hand[0]!;
    return { type: 'STORM_SELECT', playerId, cardId: card.id };
  }
  const scored = player.hand.map((card) => ({
    card,
    priority: keepPriority(card),
  }));
  scored.sort((a, b) => a.priority - b.priority);
  return { type: 'STORM_SELECT', playerId, cardId: scored[0]!.card.id };
}

function pickRiddle(
  state: GameState,
  playerId: string,
  difficulty: BotDifficulty,
  rng: BotRng,
): GameAction | null {
  const riddle = state.pending.riddle;
  if (!riddle) return null;
  if (riddle.answerPlayerId !== playerId) return null;
  if (riddle.answered) return null;
  if (rng() < RIDDLE_CORRECT_RATE[difficulty]) {
    return {
      type: 'ANSWER_RIDDLE',
      playerId,
      optionIndex: riddle.correctIndex,
    };
  }
  const wrongOptions = [0, 1, 2, 3].filter(
    (index) => index !== riddle.correctIndex,
  );
  const index =
    wrongOptions[Math.floor(rng() * wrongOptions.length)] ?? 0;
  return { type: 'ANSWER_RIDDLE', playerId, optionIndex: index };
}

function pickShesh(
  state: GameState,
  playerId: string,
  difficulty: BotDifficulty,
  rng: BotRng,
): GameAction | null {
  const shesh = state.pending.shesh;
  if (!shesh) return null;
  if (shesh.playerId !== playerId) return null;
  if (shesh.announced || shesh.caught) return null;
  if (rng() < SHESH_FORGET_RATE[difficulty]) return null;
  return { type: 'ANNOUNCE_SHESH', playerId };
}

function nextPlayerIndex(state: GameState): number {
  const count = state.players.length;
  return (
    ((state.currentPlayerIndex + state.direction) % count + count) % count
  );
}

function keepPriority(card: Card): number {
  if (card.kind === 'wild') return 100;
  if (card.kind === 'action') {
    if (card.action === 'draw2') return 55;
    if (card.action === 'skip') return 45;
    return 35;
  }
  return 20 - card.value;
}
