import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { leaveRoom } from '../src/services/onlineApi';
import { quickMatch } from '../src/services/profileApi';
import { useProfileStore } from '../src/state/profileStore';
import { useRoomStore } from '../src/state/roomStore';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

export default function QuickMatchScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const username = useProfileStore((state) => state.profile?.username);
  const subscribe = useRoomStore((state) => state.subscribe);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const cancelled = useRef(false);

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
    return () => {
      cancelled.current = true;
    };
  }, []);

  const cancel = () => {
    cancelled.current = true;
    router.replace('/home');
  };

  return (
    <View style={styles.container}>
      {busy && <ActivityIndicator size="large" color={colors.accent} />}
      <Text style={styles.title}>{t('quickMatch.title')}</Text>
      <Text style={styles.message}>{error ?? t('quickMatch.searching')}</Text>
      {error ? (
        <Pressable style={styles.primary} onPress={() => void findMatch()}>
          <Text style={styles.primaryText}>{t('quickMatch.retry')}</Text>
        </Pressable>
      ) : (
        <Pressable style={styles.secondary} onPress={cancel}>
          <Text style={styles.secondaryText}>{t('quickMatch.cancel')}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep, padding: spacing.xl },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl, marginTop: spacing.lg },
  message: { color: colors.textSecondary, fontSize: typography.sizes.md, marginVertical: spacing.xl, textAlign: 'center' },
  primary: { backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  primaryText: { color: colors.bgDeep, fontWeight: '700' },
  secondary: { backgroundColor: colors.bgCard, borderRadius: 999, paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  secondaryText: { color: colors.textPrimary },
});
