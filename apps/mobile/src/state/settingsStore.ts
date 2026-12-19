import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { BotDifficulty } from '@shesh-chal/engine';

export type Locale = 'bn' | 'en';
export type BotSpeed = 'slow' | 'normal' | 'fast';

export interface SettingsState {
  difficulty: BotDifficulty;
  botSpeed: BotSpeed;
  botCount: number;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  language: Locale;
  setDifficulty: (difficulty: BotDifficulty) => void;
  setBotSpeed: (speed: BotSpeed) => void;
  setBotCount: (count: number) => void;
  setSound: (enabled: boolean) => void;
  setVibration: (enabled: boolean) => void;
  setLanguage: (language: Locale) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      difficulty: 'medium',
      botSpeed: 'normal',
      botCount: 2,
      soundEnabled: true,
      vibrationEnabled: true,
      language: 'bn',
      setDifficulty: (difficulty) => set({ difficulty }),
      setBotSpeed: (botSpeed) => set({ botSpeed }),
      setBotCount: (count) =>
        set({ botCount: Math.max(2, Math.min(5, count)) }),
      setSound: (soundEnabled) => set({ soundEnabled }),
      setVibration: (vibrationEnabled) => set({ vibrationEnabled }),
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'shesh-chal-settings',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
