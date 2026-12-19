import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { xpProgress } from '@shesh-chal/shared';
import { useGameStore } from '../src/state/gameStore';
import { useProfileStore } from '../src/state/profileStore';
import { useRoomStore } from '../src/state/roomStore';
import { useSettingsStore } from '../src/state/settingsStore';
import { useTutorialStore } from '../src/state/tutorialStore';
import { useResponsive } from '../src/hooks/useResponsive';
import { ScreenBackground } from '../src/components/game/TableBackground';
import { Toast } from '../src/components/game/Toast';
import { GlassPanel } from '../src/components/ui/GlassPanel';
import { IconBadge } from '../src/components/ui/IconBadge';
import { PrimaryButton } from '../src/components/ui/PrimaryButton';
import { SecondaryButton } from '../src/components/ui/SecondaryButton';
import { SectionLabel } from '../src/components/ui/SectionLabel';
import { triggerFeedback } from '../src/services/feedback';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

export default function HomeScreenRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();
  const { width, horizontalPadding } = useResponsive();
  const [toast, setToast] = useState<string | null>(null);
  const settings = useSettingsStore();
  const tutorialHydrated = useTutorialStore((store) => store.hasHydrated);
  const profile = useProfileStore((state) => state.profile);
  const dailyChallenge = useProfileStore((state) => state.dailyChallenge);
  const resumeTarget = useProfileStore((state) => state.resumeTarget);
  const refreshProfile = useProfileStore((state) => state.refreshProfile);
  const refreshDaily = useProfileStore((state) => state.refreshDaily);
  const refreshResume = useProfileStore((state) => state.refreshResume);
  const claimDaily = useProfileStore((state) => state.claimDaily);
  const startNewGame = useGameStore((store) => store.startNewGame);
  const lang = i18n.language;
  const [toastKind, setToastKind] = useState<'error' | 'success'>('error');

  useFocusEffect(
    useCallback(() => {
      void refreshProfile();
      void refreshDaily();
      void refreshResume();
    }, [refreshProfile, refreshDaily, refreshResume]),
  );

  const quickStart = () => {
    triggerFeedback('click', 'selection');
    if (!useTutorialStore.getState().hasSeenIntro) {
      router.push({
        pathname: '/tutorial/intro',
        params: { from: 'practice' },
      });
      return;
    }
    startNewGame('practice', settings.botCount, settings.difficulty);
    router.push('/game');
  };
  const claimReward = async () => {
    try {
      const claimed = await claimDaily();
      if (claimed) {
        setToastKind('success');
        setToast(t('home.rewardClaimed'));
      }
    } catch {
      setToastKind('error');
      setToast(t('common.error'));
    }
  };

  const resume = async () => {
    if (!resumeTarget) return;
    try {
      triggerFeedback('click', 'selection');
      await useRoomStore.getState().subscribe(resumeTarget.id);
      if (resumeTarget.status === 'playing' && resumeTarget.game_id) {
        router.push({
          pathname: '/online/game',
          params: { gameId: resumeTarget.game_id },
        });
      } else {
        router.push('/online/lobby');
      }
    } catch (error) {
      useProfileStore.getState().setError(
        error instanceof Error ? error.message : String(error),
      );
      setToast(t('online.error'));
    }
  };
  const dismissToast = useCallback(() => setToast(null), []);

  const progress = profile ? xpProgress(profile.xp) : null;
  const dailyTitle = dailyChallenge
    ? lang === 'bn'
      ? dailyChallenge.title_bn
      : dailyChallenge.title_en
    : null;

  return (
    <View style={styles.screen}>
      <ScreenBackground variant="home" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.container,
          {
            width: Math.min(width, 640),
            paddingHorizontal: horizontalPadding,
            paddingTop: Math.max(spacing.xl, insets.top + spacing.md),
            paddingBottom: Math.max(spacing.xl, insets.bottom + spacing.md),
          },
        ]}
      >
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.profile')}
          style={styles.profile}
          onPress={() => router.push('/profile')}
        >
          <View style={styles.avatarWrap}>
            <Text style={styles.avatar}>{profile?.avatar ?? '🃏'}</Text>
          </View>
          <View style={styles.profileText}>
            <Text style={styles.name}>{profile?.username ?? t('profile.title')}</Text>
            {progress && (
              <>
                <Text style={styles.level}>
                  {t('progression.level', { level: progress.level })} · {t('progression.xp', { xp: profile?.xp ?? 0 })}
                </Text>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${progress.ratio * 100}%` }]} />
                </View>
              </>
            )}
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.rules')}
          style={styles.rules}
          onPress={() => router.push('/rules')}
        >
          <IconBadge name="help-circle-outline" size={44} iconSize={22} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.settings')}
          style={styles.settings}
          onPress={() => router.push('/settings')}
        >
          <IconBadge name="cog-outline" size={48} iconSize={24} />
        </Pressable>
      </View>

      <Text style={styles.title}>{t('app.name')}</Text>
      <Text style={styles.tagline}>{t('app.tagline')}</Text>

      {resumeTarget && (
        <GlassPanel
          style={styles.resume}
          contentStyle={styles.panelContent}
          onPress={() => void resume()}
          accessibilityLabel={t('home.resumeMatch')}
        >
          <View style={styles.panelRow}>
            <IconBadge name={resumeTarget.status === 'playing' ? 'play-circle-outline' : 'account-group-outline'} size={44} iconSize={21} />
            <View style={styles.panelCopy}>
          <Text style={styles.resumeTitle}>{t('home.resumeMatch')}</Text>
          <Text style={styles.resumeText}>
            {resumeTarget.status === 'playing'
              ? t('home.resumePlaying')
              : t('home.resumeLobby', { code: resumeTarget.code })}
          </Text>
            </View>
          </View>
        </GlassPanel>
      )}

      {dailyChallenge && (
        <GlassPanel style={styles.daily} contentStyle={styles.panelContent}>
          <View style={styles.dailyHeader}>
            <IconBadge name="calendar-star" size={42} iconSize={20} />
            <Text style={styles.dailyTitle}>{t('home.dailyChallenge')}</Text>
          </View>
          <Text style={styles.dailyChallenge}>{dailyTitle}</Text>
          <Text style={styles.dailyProgress}>
            {t('home.challengeProgress', {
              progress: dailyChallenge.progress,
              target: dailyChallenge.target,
            })}
            {dailyChallenge.claimed ? ` · ${t('profile.claimed')}` : ''}
          </Text>
          <View style={styles.challengeProgressTrack}>
            <View
              style={[
                styles.challengeProgressFill,
                { width: `${Math.min(1, dailyChallenge.progress / Math.max(1, dailyChallenge.target)) * 100}%` },
              ]}
            />
          </View>
          {dailyChallenge.progress >= dailyChallenge.target && !dailyChallenge.claimed ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                triggerFeedback('click', 'selection');
                void claimReward();
              }}
              style={styles.claimButton}
            >
              <Text style={styles.claimButtonText}>{t('home.claimReward')}</Text>
            </Pressable>
          ) : null}
        </GlassPanel>
      )}

      <SectionLabel>{t('home.chooseMode')}</SectionLabel>
      <PrimaryButton
        icon="sword-cross"
        style={styles.primary}
        label={t('home.quickMatch')}
        onPress={() => router.push('/quick-match')}
      />
      <View style={styles.modeGrid}>
        <View style={styles.modeCell}>
          <SecondaryButton
            icon="account-multiple-outline"
            label={t('home.privateRoom')}
            subtitle={t('rooms.createDescription')}
            onPress={() => router.push('/online')}
          />
        </View>
        <View style={styles.modeCell}>
          <SecondaryButton
            icon="cards-playing-outline"
            label={t('home.play')}
            subtitle={t('practice.subtitle')}
            onPress={quickStart}
            disabled={!tutorialHydrated}
          />
        </View>
        <View style={styles.modeCell}>
          <SecondaryButton
            icon="school-outline"
            label={t('home.practice')}
            subtitle={t('practice.difficulty')}
            onPress={() => router.push('/practice')}
            disabled={!tutorialHydrated}
          />
        </View>
        <View style={styles.modeCell}>
          <SecondaryButton
            icon="podium-gold"
            label={t('home.leaderboard')}
            subtitle={t('leaderboard.topPlayers')}
            onPress={() => router.push('/leaderboard')}
          />
        </View>
      </View>
      <View style={styles.bottomActions}>
        <Pressable style={styles.smallButton} onPress={() => router.push('/profile')}>
          <IconBadge name="account-circle-outline" size={40} iconSize={21} />
          <Text style={styles.secondaryText}>{t('home.profile')}</Text>
        </Pressable>
      </View>
      </ScrollView>
      <Toast
        message={toast}
        kind={toastKind}
        onDismiss={dismissToast}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgDeep },
  scroll: { flex: 1 },
  container: { flexGrow: 1, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', paddingTop: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.sm },
  top: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xl },
  profile: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 18, padding: spacing.md, marginRight: spacing.sm },
  avatarWrap: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(242,193,78,0.12)', marginRight: spacing.md },
  avatar: { fontSize: 34, marginRight: spacing.md },
  profileText: { flex: 1 },
  name: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md },
  level: { color: colors.textSecondary, fontSize: typography.sizes.xs, marginTop: 2 },
  track: { height: 6, backgroundColor: colors.bgElevated, borderRadius: 5, marginTop: spacing.xs, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.accent },
  settings: { width: 50, height: 50, alignItems: 'center', justifyContent: 'center' },
  rules: { width: 48, height: 50, alignItems: 'center', justifyContent: 'center', marginRight: spacing.xs },
  title: { fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xxl, color: colors.textPrimary, fontWeight: '700' },
  tagline: { marginTop: spacing.xs, marginBottom: spacing.lg, fontFamily: typography.fontFamilyBn, fontSize: typography.sizes.md, color: colors.textSecondary },
  resume: { width: '100%' },
  panelContent: { padding: spacing.md },
  panelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  panelCopy: { flex: 1 },
  resumeTitle: { color: colors.gold, fontWeight: '700', fontFamily: typography.fontFamilyBnBold },
  resumeText: { color: colors.textPrimary, marginTop: spacing.xs },
  daily: { width: '100%' },
  dailyHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dailyTitle: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontWeight: '700' },
  dailyChallenge: { color: colors.textPrimary, fontSize: typography.sizes.md, marginTop: spacing.xs },
  dailyProgress: { color: colors.textSecondary, fontSize: typography.sizes.xs, marginTop: spacing.xs },
  challengeProgressTrack: { height: 5, borderRadius: 4, backgroundColor: colors.bgDeep, marginTop: spacing.sm, overflow: 'hidden' },
  challengeProgressFill: { height: '100%', backgroundColor: colors.gold, borderRadius: 4 },
  claimButton: { alignSelf: 'flex-start', marginTop: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 999, backgroundColor: colors.gold },
  claimButtonText: { color: colors.bgDeep, fontFamily: typography.fontFamilyBnBold, fontWeight: '700' },
  primary: { width: '100%', marginTop: spacing.xs },
  modeGrid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  modeCell: { width: '48%', flexGrow: 1 },
  secondaryText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '700', fontSize: typography.sizes.sm },
  bottomActions: { width: '100%', flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  smallButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.sm, borderRadius: 999, backgroundColor: colors.glass },
});
