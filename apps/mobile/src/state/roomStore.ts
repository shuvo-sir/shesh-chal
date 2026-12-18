import { create } from 'zustand';
import { leaveRoom as leaveRoomApi } from '../services/onlineApi';
import { ensureAuth, supabase } from '../services/supabase';

export interface RoomPlayer {
  player_id: string;
  name: string;
  ready: boolean;
  connected: boolean;
  seat: number;
}

export interface RoomState {
  roomId: string | null;
  code: string | null;
  hostId: string | null;
  status: 'lobby' | 'playing' | 'ended' | null;
  gameId: string | null;
  players: RoomPlayer[];
  myId: string | null;
  error: string | null;
  subscribe: (roomId: string) => Promise<void>;
  setReady: (ready: boolean) => Promise<void>;
  leave: () => Promise<void>;
}

let roomChannel: ReturnType<typeof supabase.channel> | null = null;

export const useRoomStore = create<RoomState>((set, get) => ({
  roomId: null,
  code: null,
  hostId: null,
  status: null,
  gameId: null,
  players: [],
  myId: null,
  error: null,

  subscribe: async (roomId) => {
    const myId = await ensureAuth();
    const [
      { data: room, error: roomError },
      { data: players, error: playersError },
    ] = await Promise.all([
      supabase
        .from('rooms')
        .select('id, code, host_id, status, game_id')
        .eq('id', roomId)
        .maybeSingle(),
      supabase
        .from('room_players')
        .select('player_id, name, ready, connected, seat')
        .eq('room_id', roomId)
        .order('seat', { ascending: true }),
    ]);
    if (roomError) throw new Error(roomError.message);
    if (playersError) throw new Error(playersError.message);
    if (!room) throw new Error('room_not_found');
    set({
      roomId,
      code: room.code,
      hostId: room.host_id,
      status: room.status as RoomState['status'],
      gameId: room.game_id,
      players: (players ?? []) as RoomPlayer[],
      myId,
      error: null,
    });

    if (roomChannel) await supabase.removeChannel(roomChannel);
    roomChannel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_players',
          filter: `room_id=eq.${roomId}`,
        },
        async () => {
          const { data, error } = await supabase
            .from('room_players')
            .select('player_id, name, ready, connected, seat')
            .eq('room_id', roomId)
            .order('seat', { ascending: true });
          if (error) {
            set({ error: error.message });
            return;
          }
          set({ players: (data ?? []) as RoomPlayer[] });
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        (payload) => {
          const updated = payload.new as {
            status?: 'lobby' | 'playing' | 'ended';
            game_id?: string | null;
          };
          set({
            status: updated.status ?? get().status,
            gameId: updated.game_id ?? get().gameId,
          });
        },
      )
      .subscribe((status, error) => {
        if (error) set({ error: error.message });
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          set({ error: 'room_subscription_failed' });
        }
      });
  },

  setReady: async (ready) => {
    const { roomId, myId } = get();
    if (!roomId || !myId) throw new Error('not_in_room');
    const { error } = await supabase
      .from('room_players')
      .update({ ready })
      .eq('room_id', roomId)
      .eq('player_id', myId);
    if (error) throw new Error(error.message);
  },

  leave: async () => {
    const { roomId } = get();
    if (roomId) await leaveRoomApi(roomId);
    if (roomChannel) {
      await supabase.removeChannel(roomChannel);
      roomChannel = null;
    }
    set({
      roomId: null,
      code: null,
      hostId: null,
      status: null,
      gameId: null,
      players: [],
      myId: null,
      error: null,
    });
  },
}));
