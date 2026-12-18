import { ensureAuth, supabase } from './supabase';
import { invokeFn, quickMatch as quickMatchOnline } from './onlineApi';

export interface PlayerProfile {
  id: string;
  username: string;
  avatar: string;
  xp: number;
  online_xp: number;
  practice_xp: number;
  matches_played: number;
  online_matches_played: number;
  wins: number;
  online_wins: number;
  losses: number;
  current_streak: number;
  best_streak: number;
}

export interface DailyChallenge {
  day: string;
  code: string;
  progress: number;
  target: number;
  claimed: boolean;
  claimed_at: string | null;
  reward_xp: number;
  title_bn: string;
  title_en: string;
  desc_bn: string;
  desc_en: string;
}

export interface Achievement {
  code: string;
  title_bn: string;
  title_en: string;
  desc_bn: string;
  desc_en: string;
  icon: string;
  unlocked_at: string | null;
}

export interface MatchHistoryItem {
  game_id: string;
  room_id: string | null;
  mode: string;
  winner_id: string | null;
  player_ids: string[];
  summary: { turn_count?: number; quick_match?: boolean };
  verified: boolean;
  played_at: string;
}

export interface ResumeRoom {
  id: string;
  code: string;
  status: 'lobby' | 'playing';
  game_id: string | null;
  is_public: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseProfile(value: unknown): PlayerProfile | null {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.username !== 'string' ||
    typeof value.avatar !== 'string' ||
    typeof value.xp !== 'number' ||
    typeof value.online_xp !== 'number' ||
    typeof value.practice_xp !== 'number' ||
    typeof value.matches_played !== 'number' ||
    typeof value.online_matches_played !== 'number' ||
    typeof value.wins !== 'number' ||
    typeof value.online_wins !== 'number' ||
    typeof value.losses !== 'number' ||
    typeof value.current_streak !== 'number' ||
    typeof value.best_streak !== 'number'
  ) {
    return null;
  }
  return {
    id: value.id,
    username: value.username,
    avatar: value.avatar,
    xp: value.xp,
    online_xp: value.online_xp,
    practice_xp: value.practice_xp,
    matches_played: value.matches_played,
    online_matches_played: value.online_matches_played,
    wins: value.wins,
    online_wins: value.online_wins,
    losses: value.losses,
    current_streak: value.current_streak,
    best_streak: value.best_streak,
  };
}

function parseDailyChallenge(value: unknown): DailyChallenge | null {
  if (
    !isRecord(value) ||
    typeof value.day !== 'string' ||
    typeof value.code !== 'string' ||
    typeof value.progress !== 'number' ||
    typeof value.target !== 'number' ||
    typeof value.claimed !== 'boolean' ||
    typeof value.reward_xp !== 'number' ||
    typeof value.title_bn !== 'string' ||
    typeof value.title_en !== 'string' ||
    typeof value.desc_bn !== 'string' ||
    typeof value.desc_en !== 'string'
  ) {
    return null;
  }
  return {
    day: value.day,
    code: value.code,
    progress: value.progress,
    target: value.target,
    claimed: value.claimed,
    claimed_at: typeof value.claimed_at === 'string' ? value.claimed_at : null,
    reward_xp: value.reward_xp,
    title_bn: value.title_bn,
    title_en: value.title_en,
    desc_bn: value.desc_bn,
    desc_en: value.desc_en,
  };
}

export async function getMyProfile(): Promise<PlayerProfile> {
  const playerId = await ensureAuth();
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, username, avatar, xp, online_xp, practice_xp, matches_played, online_matches_played, wins, online_wins, losses, current_streak, best_streak',
    )
    .eq('id', playerId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const profile = parseProfile(data);
  if (!profile) throw new Error('profile_not_found');
  return profile;
}

export async function updateMyProfile(
  username: string,
  avatar: string,
): Promise<PlayerProfile> {
  await ensureAuth();
  const { data, error } = await supabase.rpc('update_my_profile', {
    p_username: username,
    p_avatar: avatar,
  });
  if (error) throw new Error(error.message);
  const profile = parseProfile(data);
  if (!profile) throw new Error('profile_update_failed');
  return profile;
}

export async function getLeaderboard(limit = 50): Promise<PlayerProfile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, username, avatar, xp, online_xp, practice_xp, matches_played, online_matches_played, wins, online_wins, losses, current_streak, best_streak',
    )
    .order('xp', { ascending: false })
    .order('wins', { ascending: false })
    .limit(Math.min(50, Math.max(1, limit)));
  if (error) throw new Error(error.message);
  return (data ?? []) as PlayerProfile[];
}

export async function getMyAchievements(): Promise<Achievement[]> {
  const playerId = await ensureAuth();
  const [{ data: catalog, error: catalogError }, { data: unlocked, error: unlockedError }] =
    await Promise.all([
      supabase
        .from('achievements')
        .select('code, title_bn, title_en, desc_bn, desc_en, icon')
        .order('code'),
      supabase
        .from('player_achievements')
        .select('code, unlocked_at')
        .eq('player_id', playerId),
    ]);
  if (catalogError) throw new Error(catalogError.message);
  if (unlockedError) throw new Error(unlockedError.message);
  const unlockedByCode = new Map(
    (unlocked ?? []).map((item) => [item.code, item.unlocked_at as string]),
  );
  return (catalog ?? []).map((item) => ({
    ...item,
    unlocked_at: unlockedByCode.get(item.code) ?? null,
  })) as Achievement[];
}

export async function getDailyChallenge(): Promise<DailyChallenge> {
  const playerId = await ensureAuth();
  const { data, error } = await supabase.rpc('get_or_create_daily_challenge', {
    p_player_id: playerId,
  });
  if (error) throw new Error(error.message);
  const challenge = parseDailyChallenge(data);
  if (!challenge) throw new Error('invalid_daily_challenge_response');
  return challenge;
}

export async function claimDailyChallenge(): Promise<{
  claimed: boolean;
  reward_xp: number;
}> {
  await ensureAuth();
  return invokeFn('claim-daily-challenge', {});
}

export async function recordPracticeMatch(input: {
  gameId: string;
  won: boolean;
  turnCount: number;
}): Promise<{ xpGained: number; achievements: string[] }> {
  await ensureAuth();
  const result: unknown = await invokeFn('record-practice-match', {
    game_id: input.gameId,
    mode: 'practice',
    won: input.won,
    turn_count: input.turnCount,
  });
  if (!isRecord(result) || !isRecord(result.result)) {
    throw new Error('invalid_practice_record_response');
  }
  const players = result.result.players;
  if (result.result.already_finalized === true && Array.isArray(players)) {
    return { xpGained: 0, achievements: [] };
  }
  if (!Array.isArray(players)) {
    throw new Error('invalid_practice_record_response');
  }
  const reward = players.find((player: unknown) => isRecord(player));
  if (!isRecord(reward)) throw new Error('invalid_practice_record_response');
  return {
    xpGained: typeof reward.xp_gained === 'number' ? reward.xp_gained : 0,
    achievements: Array.isArray(reward.unlocked_achievements)
      ? reward.unlocked_achievements.filter(
          (code: unknown): code is string => typeof code === 'string',
        )
      : [],
  };
}

export async function getMyMatchHistory(limit = 20): Promise<MatchHistoryItem[]> {
  const playerId = await ensureAuth();
  const { data, error } = await supabase
    .from('match_history')
    .select('game_id, room_id, mode, winner_id, player_ids, summary, verified, played_at')
    .contains('player_ids', [playerId])
    .order('played_at', { ascending: false })
    .limit(Math.min(50, Math.max(1, limit)));
  if (error) throw new Error(error.message);
  return (data ?? []) as MatchHistoryItem[];
}

export async function findActiveRoom(): Promise<ResumeRoom | null> {
  const playerId = await ensureAuth();
  const { data: memberships, error: membershipError } = await supabase
    .from('room_players')
    .select('room_id, joined_at')
    .eq('player_id', playerId)
    .order('joined_at', { ascending: false })
    .limit(20);
  if (membershipError) throw new Error(membershipError.message);
  const roomIds = (memberships ?? []).map((membership) => membership.room_id);
  if (roomIds.length === 0) return null;

  const { data: rooms, error: roomsError } = await supabase
    .from('rooms')
    .select('id, code, status, game_id, is_public, created_at')
    .in('id', roomIds)
    .in('status', ['lobby', 'playing'])
    .order('created_at', { ascending: false })
    .limit(1);
  if (roomsError) throw new Error(roomsError.message);
  const room = rooms?.[0];
  if (!room) return null;
  return {
    id: room.id,
    code: room.code,
    status: room.status,
    game_id: room.game_id,
    is_public: room.is_public,
  };
}

export async function quickMatch(name?: string) {
  return quickMatchOnline(name);
}
