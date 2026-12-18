import { create } from 'zustand';
import {
  claimDailyChallenge,
  findActiveRoom,
  getDailyChallenge,
  getLeaderboard,
  getMyAchievements,
  getMyMatchHistory,
  getMyProfile,
  updateMyProfile,
  type Achievement,
  type DailyChallenge,
  type MatchHistoryItem,
  type PlayerProfile,
  type ResumeRoom,
} from '../services/profileApi';

interface MatchReward {
  xpGained: number;
  achievements: string[];
}

interface ProfileStore {
  profile: PlayerProfile | null;
  achievements: Achievement[];
  dailyChallenge: DailyChallenge | null;
  leaderboard: PlayerProfile[];
  matchHistory: MatchHistoryItem[];
  resumeTarget: ResumeRoom | null;
  matchReward: MatchReward | null;
  loading: boolean;
  error: string | null;
  practiceSyncError: string | null;
  refreshProfile: () => Promise<void>;
  refreshDaily: () => Promise<void>;
  refreshLeaderboard: () => Promise<void>;
  refreshHistory: () => Promise<void>;
  refreshAchievements: () => Promise<void>;
  refreshResume: () => Promise<void>;
  refreshAll: () => Promise<void>;
  saveProfile: (username: string, avatar: string) => Promise<void>;
  claimDaily: () => Promise<boolean>;
  setMatchReward: (reward: MatchReward | null) => void;
  setPracticeSyncError: (message: string | null) => void;
  setError: (message: string | null) => void;
}

export const useProfileStore = create<ProfileStore>((set, get) => ({
  profile: null,
  achievements: [],
  dailyChallenge: null,
  leaderboard: [],
  matchHistory: [],
  resumeTarget: null,
  matchReward: null,
  loading: false,
  error: null,
  practiceSyncError: null,

  refreshProfile: async () => {
    set({ error: null });
    try {
      const profile = await getMyProfile();
      set({ profile });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : String(error) });
    }
  },

  refreshDaily: async () => {
    set({ error: null });
    try {
      const dailyChallenge = await getDailyChallenge();
      set({ dailyChallenge });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : String(error) });
    }
  },

  refreshLeaderboard: async () => {
    set({ error: null });
    try {
      const leaderboard = await getLeaderboard();
      set({ leaderboard });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : String(error) });
    }
  },

  refreshHistory: async () => {
    set({ error: null });
    try {
      const matchHistory = await getMyMatchHistory();
      set({ matchHistory });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : String(error) });
    }
  },

  refreshAchievements: async () => {
    set({ error: null });
    try {
      const achievements = await getMyAchievements();
      set({ achievements });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : String(error) });
    }
  },

  refreshResume: async () => {
    set({ error: null });
    try {
      const resumeTarget = await findActiveRoom();
      set({ resumeTarget });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : String(error) });
    }
  },

  refreshAll: async () => {
    set({ loading: true, error: null });
    await Promise.all([
      get().refreshProfile(),
      get().refreshDaily(),
      get().refreshAchievements(),
      get().refreshHistory(),
      get().refreshResume(),
    ]);
    set({ loading: false });
  },

  saveProfile: async (username, avatar) => {
    set({ loading: true, error: null });
    try {
      const profile = await updateMyProfile(username, avatar);
      set({ profile });
      await get().refreshAchievements();
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  claimDaily: async () => {
    set({ loading: true, error: null });
    try {
      const result = await claimDailyChallenge();
      await Promise.all([
        get().refreshProfile(),
        get().refreshDaily(),
        get().refreshAchievements(),
      ]);
      return result.claimed;
    } catch (error) {
      set({ error: error instanceof Error ? error.message : String(error) });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  setMatchReward: (matchReward) => set({ matchReward }),
  setPracticeSyncError: (practiceSyncError) => set({ practiceSyncError }),
  setError: (error) => set({ error }),
}));
