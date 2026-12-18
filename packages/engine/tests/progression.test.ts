import { describe, expect, it } from 'vitest';
import {
  DAILY_CHALLENGE_CATALOG,
  dailyChallengeForDate,
  levelFromXp,
  xpForLevel,
  xpProgress,
} from '@shesh-chal/shared';

describe('progression helpers', () => {
  it('keeps level one below the first threshold', () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(99)).toBe(1);
  });

  it('advances levels at the configured XP thresholds', () => {
    expect(levelFromXp(100)).toBe(2);
    expect(levelFromXp(299)).toBe(2);
    expect(levelFromXp(300)).toBe(3);
    expect(levelFromXp(600)).toBe(4);
  });

  it('calculates the inverse level thresholds', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(100);
    expect(xpForLevel(3)).toBe(300);
    expect(xpForLevel(4)).toBe(600);
  });

  it('returns progress within the current level', () => {
    const progress = xpProgress(150);
    expect(progress.level).toBe(2);
    expect(progress.ratio).toBe(0.25);
  });

  it('selects a deterministic daily challenge from the catalog', () => {
    const first = dailyChallengeForDate('2026-12-18');
    const second = dailyChallengeForDate('2026-12-18');
    expect(first.code).toBe(second.code);
    expect(DAILY_CHALLENGE_CATALOG.some(({ code }) => code === first.code)).toBe(true);
  });

  it('uses the same UTC epoch-day cycle as the server assignment', () => {
    expect(dailyChallengeForDate('1970-01-01').code).toBe('play_1_quick_match');
    expect(dailyChallengeForDate('1970-01-02').code).toBe('play_3_matches');
  });

  it('rejects invalid UTC dates', () => {
    expect(() => dailyChallengeForDate('2026-02-30')).toThrow('invalid_utc_date');
  });
});
