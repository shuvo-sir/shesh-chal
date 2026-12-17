import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { BotDifficulty } from '@shesh-chal/engine';

export interface MatchRecord {
  id: string;
  date: number;
  difficulty: BotDifficulty;
  playerCount: number;
  winnerName: string;
  winnerIsHuman: boolean;
  humanFinalCards: number;
  turnsPlayed: number;
}

interface HistoryState {
  matches: MatchRecord[];
  addMatch: (record: MatchRecord) => void;
  clearHistory: () => void;
}

const MAX_MATCHES = 50;

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set) => ({
      matches: [],
      addMatch: (record) =>
        set((state) => ({
          matches: [record, ...state.matches].slice(0, MAX_MATCHES),
        })),
      clearHistory: () => set({ matches: [] }),
    }),
    {
      name: 'shesh-chal-history',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
