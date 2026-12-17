import { COLORS, type CardColor } from '@shesh-chal/shared';
import { isCardLegal } from './legal';
import type { GameAction, GameState } from './state';

export function pickBotAction(
  state: GameState,
  playerId: string,
): GameAction | null {
  if (state.phase === 'playing') {
    const current = state.players[state.currentPlayerIndex];
    if (!current || current.id !== playerId) return null;
    const top = state.discardPile[state.discardPile.length - 1];
    if (!top) return null;
    const legal = current.hand.filter((card) =>
      isCardLegal(card, top, state.activeColor),
    );
    const nonWild = legal.find((card) => card.kind !== 'wild');
    const pick = nonWild ?? legal[0];
    if (pick) return { type: 'PLAY_CARD', playerId, cardId: pick.id };
    if (state.drewThisTurn) return { type: 'PASS_TURN', playerId };
    return { type: 'DRAW_CARD', playerId };
  }

  if (
    state.phase === 'awaiting_color' &&
    state.pending.color?.chooserId === playerId
  ) {
    const player = state.players.find((item) => item.id === playerId);
    if (!player) return null;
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

  if (
    state.phase === 'awaiting_handswap_target' &&
    state.pending.handSwap?.chooserId === playerId
  ) {
    const target = state.players
      .filter((item) => item.id !== playerId)
      .sort((a, b) => a.hand.length - b.hand.length)[0];
    if (!target) return null;
    return {
      type: 'CHOOSE_HANDSWAP_TARGET',
      playerId,
      targetId: target.id,
    };
  }

  if (state.phase === 'awaiting_storm' && state.pending.storm) {
    const storm = state.pending.storm;
    if (!storm.canSelect.includes(playerId)) return null;
    if (storm.selected[playerId] !== undefined) return null;
    const player = state.players.find((item) => item.id === playerId);
    if (!player || player.hand.length === 0) return null;
    const numbers = player.hand.filter((card) => card.kind === 'number');
    const pick =
      numbers.length > 0
        ? numbers.reduce((highest, card) =>
            card.kind === 'number' &&
            highest.kind === 'number' &&
            card.value > highest.value
              ? card
              : highest,
          )
        : player.hand[player.hand.length - 1];
    if (!pick) return null;
    return { type: 'STORM_SELECT', playerId, cardId: pick.id };
  }

  if (
    state.phase === 'awaiting_riddle_answer' &&
    state.pending.riddle &&
    state.pending.riddle.answerPlayerId === playerId &&
    !state.pending.riddle.answered
  ) {
    const correct = Math.random() < 0.4;
    const riddle = state.pending.riddle;
    const optionIndex = correct
      ? riddle.correctIndex
      : (riddle.correctIndex + 1) % 4;
    return { type: 'ANSWER_RIDDLE', playerId, optionIndex };
  }

  if (
    state.phase === 'shesh_window' &&
    state.pending.shesh &&
    state.pending.shesh.playerId === playerId &&
    !state.pending.shesh.announced &&
    !state.pending.shesh.caught
  ) {
    return { type: 'ANNOUNCE_SHESH', playerId };
  }
  return null;
}
