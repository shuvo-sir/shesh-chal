import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { xpProgress } from '@shesh-chal/shared';
import { useProfileStore } from '../src/state/profileStore';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

export default function LeaderboardScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const profile = useProfileStore((state) => state.profile);
  const leaderboard = useProfileStore((state) => state.leaderboard);
  const refreshLeaderboard = useProfileStore((state) => state.refreshLeaderboard);

  useEffect(() => {
    void refreshLeaderboard();
  }, [refreshLeaderboard]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('leaderboard.title')}</Text>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>{t('game.home')}</Text></Pressable>
      </View>
      {leaderboard.length === 0 ? (
        <Text style={styles.empty}>{t('leaderboard.empty')}</Text>
      ) : (
        leaderboard.map((player, index) => {
          const current = player.id === profile?.id;
          const level = xpProgress(player.xp).level;
          return (
            <View key={player.id} style={[styles.row, current && styles.current]}>
              <Text style={styles.rank}>{index + 1}</Text>
              <Text style={styles.avatar}>{player.avatar}</Text>
              <View style={styles.player}>
                <Text style={styles.name}>{player.username}</Text>
                <Text style={styles.details}>
                  {t('progression.level', { level })} · {t('leaderboard.wins', { count: player.wins })}
                </Text>
              </View>
              <Text style={styles.xp}>{player.xp} XP</Text>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgDeep },
  content: { padding: spacing.lg, paddingTop: spacing.xl, gap: spacing.sm },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl },
  back: { color: colors.accent },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgCard, borderRadius: 14, padding: spacing.md, gap: spacing.sm },
  current: { borderWidth: 2, borderColor: colors.accent },
  rank: { width: 28, color: colors.textSecondary, fontFamily: typography.fontFamilyEn, fontWeight: '700' },
  avatar: { fontSize: 28 },
  player: { flex: 1 },
  name: { color: colors.textPrimary, fontWeight: '700' },
  details: { color: colors.textSecondary, fontSize: typography.sizes.xs, marginTop: 3 },
  xp: { color: colors.accent, fontFamily: typography.fontFamilyEn, fontWeight: '700' },
  empty: { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xxl },
});
