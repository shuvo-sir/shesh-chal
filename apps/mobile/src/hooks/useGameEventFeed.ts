import { useEffect, useRef, useState } from 'react';
import type { PlayerView, ViewEvent } from '@shesh-chal/engine';
import { deriveViewEvent } from '@shesh-chal/engine';

export interface FeedEntry {
  id: number;
  event: Exclude<ViewEvent, { type: 'sync' }>;
}

export function getViewEventActorId(event: FeedEntry['event']): string | undefined {
  switch (event.type) {
    case 'played':
    case 'drew':
    case 'turn_changed':
    case 'color_chosen':
      return event.actorId;
    case 'handswap_resolved':
      return event.chooserId;
    case 'riddle_result':
      return event.answerPlayerId;
    case 'shesh_window':
    case 'shesh_closed':
      return event.playerId;
    case 'storm_resolved':
    case 'game_ended':
    case 'viewer_penalty':
      return undefined;
  }
}

interface GameEventFeed {
  latest: FeedEntry | null;
  entries: FeedEntry[];
}

export function useGameEventFeed(
  view: PlayerView | null,
  viewerId: string,
  gameKey: string,
): GameEventFeed {
  const previousView = useRef<PlayerView | null>(null);
  const previousGameKey = useRef(gameKey);
  const nextId = useRef(0);
  const [entries, setEntries] = useState<FeedEntry[]>([]);
  const [latest, setLatest] = useState<FeedEntry | null>(null);

  useEffect(() => {
    if (previousGameKey.current !== gameKey) {
      previousGameKey.current = gameKey;
      previousView.current = view;
      nextId.current = 0;
      setEntries([]);
      setLatest(null);
      return;
    }

    const previous = previousView.current;
    previousView.current = view;
    if (!previous || !view || previous === view) return;

    const event = deriveViewEvent(previous, view, viewerId);
    if (!event || event.type === 'sync') return;

    const entry: FeedEntry = {
      id: ++nextId.current,
      event,
    };
    setLatest(entry);
    setEntries((current) => [...current, entry].slice(-30));
  }, [gameKey, viewerId, view]);

  return { latest, entries };
}
