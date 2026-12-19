import type { Card, CardColor } from '@shesh-chal/shared';
import type { PlayerView } from './view';

export type ViewEvent =
  | {
      type: 'played';
      actorId: string;
      card: Card;
      effect:
        | 'number'
        | 'skip'
        | 'reverse'
        | 'draw2'
        | 'handswap'
        | 'storm'
        | 'riddle';
      targetId?: string;
      directionFlipped?: boolean;
      sheshWindow?: boolean;
      source:
        | 'play'
        | 'wild_color'
        | 'wild_target'
        | 'wild_storm'
        | 'wild_riddle';
    }
  | { type: 'drew'; actorId: string }
  | { type: 'turn_changed'; actorId: string }
  | {
      type: 'color_chosen';
      actorId: string;
      color: CardColor;
      riddleTargetId?: string;
    }
  | {
      type: 'handswap_resolved';
      chooserId: string;
      handCounts: Record<string, number>;
    }
  | { type: 'storm_resolved' }
  | { type: 'riddle_result'; answerPlayerId: string; correct: boolean }
  | { type: 'shesh_window'; playerId: string }
  | { type: 'shesh_closed'; playerId: string; caught: boolean }
  | { type: 'game_ended'; winnerId: string }
  | { type: 'viewer_penalty'; cards: number }
  | { type: 'sync' };

function currentPlayerId(view: PlayerView): string | undefined {
  return view.players[view.currentPlayerIndex]?.id;
}

function nextPlayerId(
  view: PlayerView,
  actorId: string,
  direction = view.direction,
): string | undefined {
  const actorIndex = view.players.findIndex((player) => player.id === actorId);
  if (actorIndex < 0 || view.players.length < 2) return undefined;
  const targetIndex =
    (actorIndex + direction + view.players.length) % view.players.length;
  return view.players[targetIndex]?.id;
}

export function deriveViewEvent(
  prev: PlayerView,
  next: PlayerView,
  viewerId: string,
): ViewEvent | null {
  if (
    prev.players.length !== next.players.length ||
    prev.players.some((player, index) => player.id !== next.players[index]?.id)
  ) {
    return { type: 'sync' };
  }

  if (prev.phase !== 'ended' && next.phase === 'ended' && next.winnerId) {
    return { type: 'game_ended', winnerId: next.winnerId };
  }

  const discardDelta = next.discardPile.length - prev.discardPile.length;
  if (discardDelta > 1 || discardDelta < 0) return { type: 'sync' };
  if (discardDelta === 1) {
    const card = next.discardPile[next.discardPile.length - 1];
    if (!card) return { type: 'sync' };
    const actorId =
      currentPlayerId(prev) ??
      (prev.phase === 'awaiting_color'
        ? next.pending.color?.chooserId
        : undefined);
    if (!actorId) return { type: 'sync' };

    let effect: Extract<ViewEvent, { type: 'played' }>['effect'] =
      card.kind === 'number' ? 'number' : card.action;
    let source: Extract<ViewEvent, { type: 'played' }>['source'] = 'play';
    let targetId: string | undefined;
    let directionFlipped: boolean | undefined;

    if (card.kind === 'wild' && prev.phase === 'playing') {
      const sourceKind = next.pending.color?.sourceKind ?? card.action;
      effect = sourceKind;
      source =
        sourceKind === 'handswap'
          ? 'wild_target'
          : sourceKind === 'storm'
            ? 'wild_storm'
            : 'wild_riddle';
    } else if (card.kind === 'wild') {
      source =
        card.action === 'handswap'
          ? 'wild_target'
          : card.action === 'storm'
            ? 'wild_storm'
            : 'wild_riddle';
    }

    if (effect === 'skip' || effect === 'draw2') {
      targetId = nextPlayerId(prev, actorId);
    } else if (effect === 'reverse') {
      directionFlipped = prev.direction !== next.direction;
      if (prev.players.length === 2) {
        targetId = nextPlayerId(prev, actorId);
      }
    } else if (effect === 'riddle') {
      targetId = next.pending.riddle?.answerPlayerId;
    }

    return {
      type: 'played',
      actorId,
      card,
      effect,
      ...(targetId ? { targetId } : {}),
      ...(directionFlipped === undefined ? {} : { directionFlipped }),
      ...(next.pending.shesh?.playerId === actorId ? { sheshWindow: true } : {}),
      source,
    };
  }

  if (prev.phase === 'awaiting_color' && next.phase !== 'awaiting_color') {
    const actorId = prev.pending.color?.chooserId ?? currentPlayerId(prev);
    return actorId
      ? {
          type: 'color_chosen',
          actorId,
          color: next.activeColor,
          ...(next.pending.riddle?.answerPlayerId
            ? { riddleTargetId: next.pending.riddle.answerPlayerId }
            : {}),
        }
      : { type: 'sync' };
  }

  if (
    prev.phase === 'awaiting_handswap_target' &&
    next.phase !== 'awaiting_handswap_target'
  ) {
    const chooserId =
      prev.pending.handSwap?.chooserId ?? currentPlayerId(prev);
    return chooserId
      ? {
          type: 'handswap_resolved',
          chooserId,
          handCounts: Object.fromEntries(
            next.players.map((player) => [player.id, player.handCount]),
          ),
        }
      : { type: 'sync' };
  }

  if (prev.phase === 'awaiting_storm' && next.phase !== 'awaiting_storm') {
    return { type: 'storm_resolved' };
  }

  if (
    prev.phase === 'awaiting_riddle_answer' &&
    next.phase !== 'awaiting_riddle_answer'
  ) {
    const answerPlayerId = prev.pending.riddle?.answerPlayerId;
    return answerPlayerId
      ? {
          type: 'riddle_result',
          answerPlayerId,
          correct: next.pending.riddle?.answerWasCorrect === true,
        }
      : { type: 'sync' };
  }

  if (prev.phase !== 'shesh_window' && next.phase === 'shesh_window') {
    const playerId = next.pending.shesh?.playerId ?? currentPlayerId(next);
    return playerId ? { type: 'shesh_window', playerId } : { type: 'sync' };
  }

  if (prev.phase === 'shesh_window' && next.phase !== 'shesh_window') {
    const playerId = prev.pending.shesh?.playerId;
    return playerId
      ? {
          type: 'shesh_closed',
          playerId,
          caught: prev.pending.shesh?.caught === true,
        }
      : { type: 'sync' };
  }

  if (
    prev.phase === 'playing' &&
    next.phase === 'playing' &&
    prev.discardPile.length === next.discardPile.length
  ) {
    const actorId = currentPlayerId(prev);
    if (!actorId) return { type: 'sync' };
    const previousActor = prev.players.find((player) => player.id === actorId);
    const nextActor = next.players.find((player) => player.id === actorId);
    if (
      previousActor &&
      nextActor &&
      nextActor.handCount === previousActor.handCount + 1
    ) {
      return { type: 'drew', actorId };
    }
  }

  if (
    prev.phase === 'playing' &&
    next.phase === 'playing' &&
    next.currentPlayerIndex !== prev.currentPlayerIndex
  ) {
    const actorId = currentPlayerId(next);
    if (!actorId) return { type: 'sync' };
    return { type: 'turn_changed', actorId };
  }

  const prevViewer = prev.players.find((player) => player.id === viewerId);
  const nextViewer = next.players.find((player) => player.id === viewerId);
  if (prevViewer && nextViewer) {
    const penalty = nextViewer.handCount - prevViewer.handCount;
    if (penalty >= 2) return { type: 'viewer_penalty', cards: penalty };
  }

  if (next.turnCount !== prev.turnCount) {
    const actorId = currentPlayerId(next);
    return actorId ? { type: 'turn_changed', actorId } : { type: 'sync' };
  }

  return null;
}
