export const XP_RULES = {
  onlineWin: 100,
  onlineLoss: 30,
  practiceWin: 15,
  practiceLoss: 5,
  dailyChallengeClaim: 50,
  maxPracticeMatchesPerDay: 5,
} as const;

export const ACHIEVEMENT_CODES = [
  'first_win',
  'five_wins',
  'ten_wins',
  'online_winner',
  'quick_match_winner',
  'win_streak_3',
  'daily_challenger',
  'profile_customized',
] as const;

export type AchievementCode = (typeof ACHIEVEMENT_CODES)[number];

export const DAILY_CHALLENGE_CODES = [
  'play_3_matches',
  'win_2_matches',
  'win_1_online',
  'play_1_quick_match',
  'win_1_practice',
] as const;

export type DailyChallengeCode = (typeof DAILY_CHALLENGE_CODES)[number];

export interface DailyChallengeDef {
  code: DailyChallengeCode;
  target: number;
  rewardXp: number;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
}

export const DAILY_CHALLENGE_CATALOG: readonly DailyChallengeDef[] = [
  {
    code: 'play_3_matches',
    target: 3,
    rewardXp: 50,
    titleBn: '৩টি ম্যাচ খেলো',
    titleEn: 'Play 3 matches',
    descBn: 'যেকোনো মোডে ৩টি ম্যাচ সম্পন্ন করো',
    descEn: 'Complete 3 matches in any mode',
  },
  {
    code: 'win_2_matches',
    target: 2,
    rewardXp: 50,
    titleBn: '২টি ম্যাচ জিতো',
    titleEn: 'Win 2 matches',
    descBn: 'আজ ২টি ম্যাচ জিতো',
    descEn: 'Win 2 matches today',
  },
  {
    code: 'win_1_online',
    target: 1,
    rewardXp: 60,
    titleBn: '১টি অনলাইন ম্যাচ জিতো',
    titleEn: 'Win 1 online match',
    descBn: 'প্রাইভেট বা কুইক ম্যাচে জিতো',
    descEn: 'Win an online private or quick match',
  },
  {
    code: 'play_1_quick_match',
    target: 1,
    rewardXp: 60,
    titleBn: 'কুইক ম্যাচ খেলো',
    titleEn: 'Play a Quick Match',
    descBn: 'কুইক ম্যাচে ১টি গেম সম্পন্ন করো',
    descEn: 'Complete 1 Quick Match game',
  },
  {
    code: 'win_1_practice',
    target: 1,
    rewardXp: 40,
    titleBn: 'অনুশীলনে জিতো',
    titleEn: 'Win in Practice',
    descBn: 'বটদের বিরুদ্ধে ১টি ম্যাচ জিতো',
    descEn: 'Beat the bots in Practice',
  },
];

export function dailyChallengeForDate(utcDate: string): DailyChallengeDef {
  const parsed = new Date(`${utcDate}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== utcDate) {
    throw new Error('invalid_utc_date');
  }
  const dayNumber = Math.floor(parsed.getTime() / 86400000);
  const sortedCatalog = [...DAILY_CHALLENGE_CATALOG].sort((a, b) =>
    a.code < b.code ? -1 : a.code > b.code ? 1 : 0,
  );
  const challengeIndex =
    ((dayNumber % sortedCatalog.length) + sortedCatalog.length) %
    sortedCatalog.length;
  return sortedCatalog[challengeIndex]!;
}

export function todayUtcDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function levelFromXp(xp: number): number {
  if (!Number.isFinite(xp) || xp <= 0) return 1;
  let level = 1;
  while (xp >= (100 * level * (level + 1)) / 2) {
    level += 1;
  }
  return level;
}

export function xpForLevel(level: number): number {
  if (!Number.isFinite(level) || level <= 1) return 0;
  return (100 * (level - 1) * level) / 2;
}

export function xpProgress(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  ratio: number;
} {
  const safeXp = Number.isFinite(xp) ? Math.max(0, xp) : 0;
  const level = levelFromXp(safeXp);
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const span = Math.max(1, nextLevelXp - currentLevelXp);
  return {
    level,
    currentLevelXp,
    nextLevelXp,
    ratio: Math.min(1, Math.max(0, (safeXp - currentLevelXp) / span)),
  };
}
