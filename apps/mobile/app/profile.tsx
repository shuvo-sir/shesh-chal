import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { xpProgress } from '@shesh-chal/shared';
import { ScreenBackground } from '../src/components/game/TableBackground';
import { Toast } from '../src/components/game/Toast';
import { GlassPanel } from '../src/components/ui/GlassPanel';
import { GhostLink } from '../src/components/ui/GhostLink';
import { IconBadge } from '../src/components/ui/IconBadge';
import { PrimaryButton } from '../src/components/ui/PrimaryButton';
import { useProfileStore } from '../src/state/profileStore';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

const AVATARS = ['🃏', '😀', '😎', '🤩', '🐯', '🐼', '🦊', '🐸', '🐉', '⚡', '🌟', '🎯'];

export default function ProfileScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const language = i18n.language;
  const profile = useProfileStore((state) => state.profile);
  const achievements = useProfileStore((state) => state.achievements);
  const dailyChallenge = useProfileStore((state) => state.dailyChallenge);
  const matchHistory = useProfileStore((state) => state.matchHistory);
  const error = useProfileStore((state) => state.error);
  const loading = useProfileStore((state) => state.loading);
  const refreshAll = useProfileStore((state) => state.refreshAll);
  const saveProfile = useProfileStore((state) => state.saveProfile);
  const claimDaily = useProfileStore((state) => state.claimDaily);
  const [username, setUsername] = useState('');
  const [avatar, setAvatar] = useState('🃏');
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username);
      setAvatar(profile.avatar);
    }
  }, [profile]);

  if (!profile) {
    return (
      <View style={styles.center}>
        <ScreenBackground variant="plain" />
        <IconBadge name="account-circle-outline" size={66} iconSize={32} />
        <Text style={styles.body}>{error ?? t('common.loading')}</Text>
      </View>
    );
  }

  const progress = xpProgress(profile.xp);
  const winRate = profile.matches_played
    ? Math.round((profile.wins / profile.matches_played) * 100)
    : 0;
  const challengeTitle =
    language === 'bn' ? dailyChallenge?.title_bn : dailyChallenge?.title_en;
  const challengeDescription =
    language === 'bn' ? dailyChallenge?.desc_bn : dailyChallenge?.desc_en;

  const save = async () => {
    setSaved(false);
    try {
      await saveProfile(username.trim(), avatar);
      setSaved(true);
    } catch {
      setSaved(false);
      setToast(t('common.error'));
    }
  };

  const onClaim = async () => {
    try {
      const claimed = await claimDaily();
      if (claimed) setToast(t('profile.claimed'));
    } catch {
      setToast(t('common.error'));
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenBackground variant="plain" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(spacing.xl, insets.top + spacing.md) },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>{t('profile.title')}</Text>
          <GhostLink
            label={t('game.home')}
            icon="arrow-left"
            onPress={() => router.back()}
          />
        </View>

        <GlassPanel contentStyle={styles.hero}>
          <View style={styles.avatarHalo}>
            <Text style={styles.heroAvatar}>{profile.avatar}</Text>
          </View>
          <Text style={styles.heroName}>{profile.username}</Text>
          <Text style={styles.level}>
            {t('progression.level', { level: progress.level })}
          </Text>
          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${progress.ratio * 100}%` }]}
            />
          </View>
          <Text style={styles.muted}>
            {t('progression.xp', { xp: profile.xp })} ·{' '}
            {progress.nextLevelXp - profile.xp} XP
          </Text>
        </GlassPanel>

        <View style={styles.statsGrid}>
          <Stat label={t('profile.matches')} value={profile.matches_played} />
          <Stat label={t('profile.wins')} value={profile.wins} />
          <Stat label={t('profile.losses')} value={profile.losses} />
          <Stat label={t('profile.winRate')} value={`${winRate}%`} />
          <Stat label={t('profile.bestStreak')} value={profile.best_streak} />
          <Stat label={t('profile.onlineWins')} value={profile.online_wins} />
        </View>

        <Section title={t('profile.edit')}>
          <Text style={styles.label}>{t('profile.username')}</Text>
          <TextInput
            value={username}
            onChangeText={setUsername}
            maxLength={24}
            placeholder={t('profile.username')}
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
          <Text style={styles.label}>{t('profile.avatar')}</Text>
          <View style={styles.avatarGrid}>
            {AVATARS.map((item) => (
              <Pressable
                key={item}
                onPress={() => setAvatar(item)}
                style={[
                  styles.avatarOption,
                  avatar === item && styles.avatarSelected,
                ]}
              >
                <Text style={styles.avatarText}>{item}</Text>
              </Pressable>
            ))}
          </View>
          {error && <Text style={styles.error}>{error}</Text>}
          {saved && <Text style={styles.success}>{t('profile.saved')}</Text>}
          <ActionButton
            label={t('profile.save')}
            disabled={loading}
            onPress={() => void save()}
          />
        </Section>

        {dailyChallenge && (
          <Section title={t('profile.dailyChallenge')}>
            <Text style={styles.sectionTitle}>{challengeTitle}</Text>
            <Text style={styles.body}>{challengeDescription}</Text>
            <Text style={styles.muted}>
              {t('profile.progress', {
                progress: dailyChallenge.progress,
                target: dailyChallenge.target,
              })}
            </Text>
            <Text style={styles.reward}>
              {t('profile.reward', { xp: dailyChallenge.reward_xp })}
            </Text>
            {dailyChallenge.claimed ? (
              <Text style={styles.success}>{t('profile.claimed')}</Text>
            ) : dailyChallenge.progress >= dailyChallenge.target ? (
              <ActionButton
                label={t('profile.claim')}
                disabled={loading}
                onPress={() => void onClaim()}
              />
            ) : (
              <Text style={styles.muted}>{t('profile.notComplete')}</Text>
            )}
          </Section>
        )}

        <Section title={t('profile.achievements')}>
          <View style={styles.achievementGrid}>
            {achievements.map((item) => {
              const unlocked = item.unlocked_at !== null;
              return (
                <View
                  key={item.code}
                  style={[styles.achievement, !unlocked && styles.locked]}
                >
                  <Text style={styles.achievementIcon}>{item.icon}</Text>
                  <Text style={styles.achievementTitle}>
                    {language === 'bn' ? item.title_bn : item.title_en}
                  </Text>
                  <Text style={styles.muted}>
                    {unlocked
                      ? language === 'bn'
                        ? item.desc_bn
                        : item.desc_en
                      : t('profile.locked')}
                  </Text>
                </View>
              );
            })}
          </View>
        </Section>

        <Section title={t('profile.matchHistory')}>
          {matchHistory.length === 0 ? (
            <Text style={styles.muted}>{t('profile.noHistory')}</Text>
          ) : (
            matchHistory.map((match) => (
              <View key={match.game_id} style={styles.historyRow}>
                <View>
                  <Text style={styles.body}>
                    {match.verified
                      ? t('profile.online')
                      : t('profile.practice')}
                  </Text>
                  <Text style={styles.muted}>
                    {new Date(match.played_at).toLocaleDateString(
                      language === 'bn' ? 'bn-BD' : 'en-US',
                    )}{' '}
                    · {t('profile.turns', {
                      count: match.summary.turn_count ?? 0,
                    })}
                  </Text>
                </View>
                <Text
                  style={
                    match.winner_id === profile.id
                      ? styles.success
                      : styles.error
                  }
                >
                  {match.winner_id === profile.id
                    ? t('profile.win')
                    : t('profile.loss')}
                </Text>
              </View>
            ))
          )}
        </Section>
        <PrimaryButton
          icon="podium-gold"
          label={t('profile.viewLeaderboard')}
          onPress={() => router.push('/leaderboard')}
        />
      </ScrollView>
      <Toast
        message={toast}
        kind={toast === t('profile.claimed') ? 'success' : 'error'}
        onDismiss={() => setToast(null)}
      />
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <GlassPanel style={styles.section} contentStyle={styles.sectionContent}>
      <Text style={styles.sectionHeading}>{title}</Text>
      {children}
    </GlassPanel>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <GlassPanel style={styles.stat} contentStyle={styles.statContent}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </GlassPanel>
  );
}

function ActionButton({
  label,
  disabled,
  onPress,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return <PrimaryButton label={label} disabled={disabled} onPress={onPress} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgDeep },
  content: { padding: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.md },
  center: { flex: 1, backgroundColor: colors.bgDeep, justifyContent: 'center', alignItems: 'center', padding: spacing.xl, gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl },
  hero: { alignItems: 'center', padding: spacing.lg },
  avatarHalo: { width: 82, height: 82, borderRadius: 41, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(242,193,78,0.12)', borderWidth: 1, borderColor: 'rgba(255,211,106,0.32)', marginBottom: spacing.xs },
  heroAvatar: { fontSize: 54 },
  heroName: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.lg },
  level: { color: colors.accent, fontWeight: '700', marginVertical: spacing.xs },
  progressTrack: { height: 10, width: '100%', backgroundColor: colors.bgElevated, borderRadius: 8, overflow: 'hidden', marginVertical: spacing.sm },
  progressFill: { height: '100%', backgroundColor: colors.accent, borderRadius: 8 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stat: { width: '31%', minHeight: 74 },
  statContent: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.sm },
  statValue: { color: colors.textPrimary, fontFamily: typography.fontFamilyEn, fontSize: typography.sizes.lg, fontWeight: '700' },
  section: { width: '100%' },
  sectionContent: { padding: spacing.md, gap: spacing.sm },
  sectionHeading: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, marginBottom: spacing.xs },
  sectionTitle: { color: colors.accent, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md },
  label: { color: colors.textSecondary, marginBottom: spacing.xs },
  input: { color: colors.textPrimary, backgroundColor: colors.bgDeep, borderRadius: 10, padding: spacing.md, fontSize: typography.sizes.md },
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  avatarOption: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.bgDeep },
  avatarSelected: { borderWidth: 2, borderColor: colors.accent },
  avatarText: { fontSize: 25 },
  achievementGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  achievement: { width: '48%', backgroundColor: colors.bgDeep, borderRadius: 12, padding: spacing.sm },
  locked: { opacity: 0.48 },
  achievementIcon: { fontSize: 26 },
  achievementTitle: { color: colors.textPrimary, fontWeight: '700', marginVertical: spacing.xs },
  historyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  body: { color: colors.textPrimary, fontSize: typography.sizes.sm },
  muted: { color: colors.textSecondary, fontSize: typography.sizes.xs },
  reward: { color: colors.accent, fontWeight: '700' },
  success: { color: colors.success, fontWeight: '700' },
  error: { color: colors.danger },
});
