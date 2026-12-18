import { create } from 'zustand';
import type { GameAction, PlayerView } from '@shesh-chal/engine';
import { getMyView, sendGameAction } from '../services/onlineApi';
import { ensureAuth, supabase } from '../services/supabase';
import { useProfileStore } from './profileStore';

interface MatchReward {
  xpGained: number;
  achievements: string[];
}

interface OnlineGameStore {
  gameId: string | null;
  view: PlayerView | null;
  myId: string | null;
  error: string | null;
  busy: boolean;
  matchReward: MatchReward | null;
  subscribe: (gameId: string) => Promise<void>;
  send: (action: GameAction) => Promise<void>;
  leave: () => void;
}

let gameChannel: ReturnType<typeof supabase.channel> | null = null;

export const useOnlineGameStore = create<OnlineGameStore>((set, get) => ({
  gameId: null,
  view: null,
  myId: null,
  error: null,
  busy: false,
  matchReward: null,

  subscribe: async (gameId) => {
    try {
      const myId = await ensureAuth();
      const initial = await getMyView(gameId);
      if (!initial) throw new Error('game_view_not_found');
      set({
        gameId,
        view: initial,
        myId,
        error: null,
        busy: false,
        matchReward: null,
      });
      useProfileStore.getState().setMatchReward(null);
      if (gameChannel) await supabase.removeChannel(gameChannel);
      gameChannel = supabase
        .channel(`gameview:${gameId}:${myId}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'game_views',
            filter: `game_id=eq.${gameId}`,
          },
          (payload) => {
            const updated = payload.new as {
              player_id?: string;
              view?: PlayerView;
            };
            if (updated.player_id === myId && updated.view) {
              set({ view: updated.view });
            }
          },
        )
        .subscribe((status, error) => {
          if (error) set({ error: error.message });
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            set({ error: 'game_subscription_failed' });
          }
        });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : String(error) });
    }
  },

  send: async (action) => {
    const { gameId, view } = get();
    if (!gameId || !view) return;
    set({ busy: true, error: null });
    try {
      const response = await sendGameAction(gameId, action);
      set({
        view: response.view,
        busy: false,
        matchReward: response.stats ?? get().matchReward,
      });
      if (response.stats) {
        useProfileStore.getState().setMatchReward(response.stats);
        void useProfileStore.getState().refreshProfile();
        void useProfileStore.getState().refreshAchievements();
        void useProfileStore.getState().refreshHistory();
      }
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : String(error),
        busy: false,
      });
    }
  },

  leave: () => {
    if (gameChannel) {
      void supabase.removeChannel(gameChannel);
      gameChannel = null;
    }
    set({
      gameId: null,
      view: null,
      myId: null,
      error: null,
      busy: false,
      matchReward: null,
    });
  },
}));
