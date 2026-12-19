import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface TutorialState {
  hasSeenIntro: boolean;
  coachMode: boolean;
  hasHydrated: boolean;
  setHasSeenIntro: (seen: boolean) => void;
  setCoachMode: (enabled: boolean) => void;
  setHasHydrated: (hydrated: boolean) => void;
  reset: () => void;
}

export const useTutorialStore = create<TutorialState>()(
  persist(
    (set) => ({
      hasSeenIntro: false,
      coachMode: false,
      hasHydrated: false,
      setHasSeenIntro: (hasSeenIntro) => set({ hasSeenIntro }),
      setCoachMode: (coachMode) => set({ coachMode }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      reset: () => set({ hasSeenIntro: false, coachMode: false }),
    }),
    {
      name: 'shesh-chal-tutorial',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hasSeenIntro, coachMode }) => ({ hasSeenIntro, coachMode }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
