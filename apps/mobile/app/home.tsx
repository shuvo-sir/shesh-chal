import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { xpProgress } from '@shesh-chal/shared';
import { useGameStore } from '../src/state/gameStore';
import { useProfileStore } from '../src/state/profileStore';
import { useRoomStore } from '../src/state/roomStore';
import { useSettingsStore } from '../src/state/settingsStore';
import { useResponsive } from '../src/hooks/useResponsive';
import { TableBackground } from '../src/components/game/TableBackground';
import { Toast } from '../src/components/game/Toast';
import { triggerFeedback } from '../src/services/feedback';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

export default function HomeScreenRoute() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const { width, horizontalPadding } = useResponsive();
  const [toast, setToast] = useState<string | null>(null);
  const settings = useSettingsStore();
  const profile = useProfileStore((state) => state.profile);
  const dailyChallenge = useProfileStore((state) => state.dailyChallenge);
  const resumeTarget = useProfileStore((state) => state.resumeTarget);
  const refreshProfile = useProfileStore((state) => state.refreshProfile);
  const refreshDaily = useProfileStore((state) => state.refreshDaily);
  const refreshResume = useProfileStore((state) => state.refreshResume);
  const startNewGame = useGameStore((store) => store.startNewGame);
  const lang = i18n.language;

  useFocusEffect(
    useCallback(() => {
      void refreshProfile();
      void refreshDaily();
      void refreshResume();
    }, [refreshProfile, refreshDaily, refreshResume]),
  );

  const quickStart = () => {
    triggerFeedback('click', 'selection');
    startNewGame('practice', settings.botCount, settings.difficulty);
    router.push('/game');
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
      <TableBackground />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.container,
          {
            width: Math.min(width, 640),
            paddingHorizontal: horizontalPadding,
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
          <Text style={styles.avatar}>{profile?.avatar ?? '🃏'}</Text>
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
          accessibilityLabel={t('home.settings')}
          style={styles.settings}
          onPress={() => router.push('/settings')}
        >
          <Text style={styles.settingsText}>⚙</Text>
        </Pressable>
      </View>

      <Text style={styles.title}>{t('app.name')}</Text>
      <Text style={styles.tagline}>{t('app.tagline')}</Text>

      {resumeTarget && (
        <Pressable style={styles.resume} onPress={() => void resume()}>
          <Text style={styles.resumeTitle}>{t('home.resumeMatch')}</Text>
          <Text style={styles.resumeText}>
            {resumeTarget.status === 'playing'
              ? t('home.resumePlaying')
              : t('home.resumeLobby', { code: resumeTarget.code })}
          </Text>
        </Pressable>
      )}

      {dailyChallenge && (
        <Pressable style={styles.daily} onPress={() => router.push('/profile')}>
          <Text style={styles.dailyTitle}>{t('home.dailyChallenge')}</Text>
          <Text style={styles.dailyChallenge}>{dailyTitle}</Text>
          <Text style={styles.dailyProgress}>
            {t('home.challengeProgress', {
              progress: dailyChallenge.progress,
              target: dailyChallenge.target,
            })}
            {dailyChallenge.claimed ? ` · ${t('profile.claimed')}` : ''}
          </Text>
        </Pressable>
      )}

      <Pressable
        accessibilityRole="button"
        style={styles.primary}
        onPress={() => router.push('/quick-match')}
      >
        <Text style={styles.primaryText}>{t('home.quickMatch')}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        style={styles.secondary}
        onPress={() => router.push('/online')}
      >
        <Text style={styles.secondaryText}>{t('home.privateRoom')}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" style={styles.secondary} onPress={quickStart}>
        <Text style={styles.secondaryText}>{t('home.play')}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        style={styles.secondary}
        onPress={() => router.push('/practice')}
      >
        <Text style={styles.secondaryText}>{t('home.practice')}</Text>
      </Pressable>
      <View style={styles.bottomActions}>
        <Pressable style={styles.smallButton} onPress={() => router.push('/leaderboard')}>
          <Text style={styles.secondaryText}>{t('home.leaderboard')}</Text>
        </Pressable>
        <Pressable style={styles.smallButton} onPress={() => router.push('/profile')}>
          <Text style={styles.secondaryText}>{t('home.profile')}</Text>
        </Pressable>
      </View>
      </ScrollView>
      <Toast
        message={toast}
        kind="error"
        onDismiss={dismissToast}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgDeep },
  scroll: { flex: 1 },
  container: { flexGrow: 1, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xl },
  top: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xl },
  profile: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgCard, borderRadius: 16, padding: spacing.md, marginRight: spacing.sm },
  avatar: { fontSize: 34, marginRight: spacing.md },
  profileText: { flex: 1 },
  name: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md },
  level: { color: colors.textSecondary, fontSize: typography.sizes.xs, marginTop: 2 },
  track: { height: 6, backgroundColor: colors.bgElevated, borderRadius: 5, marginTop: spacing.xs, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.accent },
  settings: { width: 50, height: 50, backgroundColor: colors.bgCard, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  settingsText: { color: colors.textPrimary, fontSize: 24 },
  title: { fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xxl, color: colors.textPrimary, fontWeight: '700' },
  tagline: { marginTop: spacing.xs, marginBottom: spacing.lg, fontFamily: typography.fontFamilyBn, fontSize: typography.sizes.md, color: colors.textSecondary },
  resume: { width: '100%', backgroundColor: colors.bgElevated, borderRadius: 14, padding: spacing.md, marginBottom: spacing.sm },
  resumeTitle: { color: colors.accent, fontWeight: '700', fontFamily: typography.fontFamilyBnBold },
  resumeText: { color: colors.textPrimary, marginTop: spacing.xs },
  daily: { width: '100%', backgroundColor: colors.bgCard, borderRadius: 14, padding: spacing.md, marginBottom: spacing.md },
  dailyTitle: { color: colors.accent, fontFamily: typography.fontFamilyBnBold, fontWeight: '700' },
  dailyChallenge: { color: colors.textPrimary, fontSize: typography.sizes.md, marginTop: spacing.xs },
  dailyProgress: { color: colors.textSecondary, fontSize: typography.sizes.xs, marginTop: spacing.xs },
  primary: { width: '100%', alignItems: 'center', backgroundColor: colors.accent, paddingVertical: spacing.lg, borderRadius: 999, marginBottom: spacing.sm },
  primaryText: { color: '#1A1A1A', fontFamily: typography.fontFamilyBnBold, fontWeight: '800', fontSize: typography.sizes.lg },
  secondary: { width: '100%', paddingVertical: spacing.md, borderRadius: 999, backgroundColor: colors.bgCard, marginTop: spacing.xs, alignItems: 'center' },
  secondaryText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '700', fontSize: typography.sizes.sm },
  bottomActions: { width: '100%', flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  smallButton: { flex: 1, alignItems: 'center', paddingVertical: spacing.md, borderRadius: 999, backgroundColor: colors.bgCard },
});
