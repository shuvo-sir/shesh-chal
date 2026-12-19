import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenBackground } from '../src/components/game/TableBackground';
import { GlassPanel } from '../src/components/ui/GlassPanel';
import { GhostLink } from '../src/components/ui/GhostLink';
import { IconBadge } from '../src/components/ui/IconBadge';
import { PrimaryButton } from '../src/components/ui/PrimaryButton';
import { leaveRoom } from '../src/services/onlineApi';
import { quickMatch } from '../src/services/profileApi';
import { useGameStore } from '../src/state/gameStore';
import { useProfileStore } from '../src/state/profileStore';
import { useRoomStore } from '../src/state/roomStore';
import { useSettingsStore } from '../src/state/settingsStore';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

export default function QuickMatchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const username = useProfileStore((state) => state.profile?.username);
  const subscribe = useRoomStore((state) => state.subscribe);
  const startNewGame = useGameStore((state) => state.startNewGame);
  const settings = useSettingsStore();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const [showFallback, setShowFallback] = useState(false);
  const cancelled = useRef(false);
  const radar = useRef(new Animated.Value(0)).current;

  const findMatch = async () => {
    cancelled.current = false;
    setError(null);
    setBusy(true);
    try {
      const match = await quickMatch(username);
      if (cancelled.current) {
        try {
          await leaveRoom(match.room_id);
          return;
        } catch (leaveError) {
          if (
            leaveError instanceof Error &&
            leaveError.message.includes('game_in_progress')
          ) {
            await subscribe(match.room_id);
            router.replace({
              pathname: '/online/game',
              params: { gameId: match.game_id ?? '' },
            });
            return;
          }
          throw leaveError;
        }
      }

      await subscribe(match.room_id);
      if (match.game_id) {
        router.replace({
          pathname: '/online/game',
          params: { gameId: match.game_id },
        });
      } else {
        router.replace('/online/lobby');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void findMatch();
    const startedAt = Date.now();
    const elapsedTimer = setInterval(
      () => setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000)),
      1000,
    );
    const tipTimer = setInterval(() => setTipIndex((index) => (index + 1) % 3), 4200);
    const fallbackTimer = setTimeout(() => setShowFallback(true), 20000);
    const radarAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(radar, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(radar, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    radarAnimation.start();
    return () => {
      cancelled.current = true;
      clearInterval(elapsedTimer);
      clearInterval(tipTimer);
      clearTimeout(fallbackTimer);
      radarAnimation.stop();
    };
  }, [radar]);

  const cancel = () => {
    cancelled.current = true;
    router.replace('/home');
  };

  const playOffline = () => {
    cancelled.current = true;
    startNewGame('practice', settings.botCount, settings.difficulty);
    router.replace('/game');
  };

  const tips = [t('quickMatch.tipOne'), t('quickMatch.tipTwo'), t('quickMatch.tipThree')];

  return (
    <View style={styles.container}>
      <ScreenBackground variant="home" />
      <View style={[styles.content, { paddingTop: Math.max(spacing.xl, insets.top + spacing.md), paddingBottom: Math.max(spacing.xl, insets.bottom + spacing.md) }]}>
        <View style={styles.radar}>
          <Animated.View
            style={[
              styles.radarWave,
              {
                opacity: radar.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
                transform: [{ scale: radar.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1.65] }) }],
              },
            ]}
          />
          <IconBadge name="magnify" size={76} iconSize={34} />
        </View>
        <Text style={styles.title}>{t('quickMatch.title')}</Text>
        <Text style={styles.message}>{error ?? t('quickMatch.searchingRoom')}</Text>
        <Text style={styles.elapsed}>{t('quickMatch.elapsed', { seconds: elapsedSeconds })}</Text>
        {!error && <Text style={styles.tip}>{tips[tipIndex]}</Text>}
        {error ? (
          <PrimaryButton icon="refresh" label={t('quickMatch.retry')} onPress={() => void findMatch()} />
        ) : null}
        {showFallback && !error ? (
          <GlassPanel style={styles.fallback} contentStyle={styles.fallbackContent}>
            <Text style={styles.fallbackTitle}>{t('quickMatch.fallbackTitle')}</Text>
            <Text style={styles.fallbackBody}>{t('quickMatch.fallbackBody')}</Text>
            <PrimaryButton icon="robot-outline" label={t('quickMatch.fallbackPlay')} onPress={playOffline} />
            <GhostLink label={t('quickMatch.fallbackStay')} icon="timer-sand" onPress={() => setShowFallback(false)} />
          </GlassPanel>
        ) : null}
        <GhostLink label={t('quickMatch.cancel')} onPress={cancel} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep, padding: spacing.xl },
  content: { width: '100%', maxWidth: 480, alignItems: 'center', gap: spacing.md },
  radar: { width: 120, height: 120, alignItems: 'center', justifyContent: 'center' },
  radarWave: { position: 'absolute', width: 96, height: 96, borderRadius: 48, borderWidth: 2, borderColor: colors.gold, backgroundColor: 'rgba(242,193,78,0.08)' },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl, marginTop: spacing.sm },
  message: { color: colors.textSecondary, fontSize: typography.sizes.md, textAlign: 'center' },
  elapsed: { color: colors.gold, fontFamily: typography.fontFamilyEn, fontWeight: '700', fontSize: typography.sizes.sm },
  tip: { color: colors.textMuted, fontFamily: typography.fontFamilyBn, fontSize: typography.sizes.sm, textAlign: 'center', minHeight: 40, marginVertical: spacing.md },
  fallback: { width: '100%', marginTop: spacing.sm },
  fallbackContent: { alignItems: 'center', gap: spacing.sm },
  fallbackTitle: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.lg, fontWeight: '700' },
  fallbackBody: { color: colors.textSecondary, fontFamily: typography.fontFamilyBn, textAlign: 'center', marginBottom: spacing.sm },
});
