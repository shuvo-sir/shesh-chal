import { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { xpProgress } from '@shesh-chal/shared';
import { ScreenBackground } from '../src/components/game/TableBackground';
import { GlassPanel } from '../src/components/ui/GlassPanel';
import { GhostLink } from '../src/components/ui/GhostLink';
import { IconBadge, type AppIconName } from '../src/components/ui/IconBadge';
import { SectionLabel } from '../src/components/ui/SectionLabel';
import { useProfileStore } from '../src/state/profileStore';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

export default function LeaderboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const profile = useProfileStore((state) => state.profile);
  const leaderboard = useProfileStore((state) => state.leaderboard);
  const error = useProfileStore((state) => state.error);
  const refreshLeaderboard = useProfileStore((state) => state.refreshLeaderboard);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    void refreshLeaderboard();
  }, [refreshLeaderboard]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await refreshLeaderboard();
    setRefreshing(false);
  }, [refreshLeaderboard]);

  return (
    <View style={styles.screen}>
      <ScreenBackground variant="plain" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(spacing.xl, insets.top + spacing.md) },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={colors.gold}
            colors={[colors.gold]}
            title={t('leaderboard.pullToRefresh')}
            titleColor={colors.textSecondary}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerTitle}>
            <IconBadge name="podium-gold" size={48} iconSize={24} />
            <Text style={styles.title}>{t('leaderboard.title')}</Text>
          </View>
          <GhostLink label={t('game.home')} icon="arrow-left" onPress={() => router.back()} />
        </View>
        <SectionLabel>{t('leaderboard.topPlayers')}</SectionLabel>
        {leaderboard.length === 0 ? (
          <GlassPanel contentStyle={styles.emptyPanel}>
            <IconBadge name={error ? 'cloud-alert-outline' : 'trophy-outline'} size={58} iconSize={28} />
            <Text style={error ? styles.error : styles.empty}>
              {error ? t('online.error') : t('leaderboard.empty')}
            </Text>
          </GlassPanel>
        ) : (
          leaderboard.map((player, index) => {
            const current = player.id === profile?.id;
            const level = xpProgress(player.xp).level;
            const medal: AppIconName = index === 0 ? 'crown' : 'medal-outline';
            const medalColor = index === 0 ? '#FFD36A' : index === 1 ? '#D7E0F5' : index === 2 ? '#CD8A5A' : colors.textMuted;
            return (
              <GlassPanel
                key={player.id}
                style={[styles.playerPanel, current && styles.current]}
                contentStyle={styles.row}
              >
                <View style={[styles.rankBadge, index < 3 && styles.topRank]}>
                  {index < 3 ? (
                    <IconBadge
                      name={medal}
                      size={38}
                      iconSize={20}
                      color={medalColor}
                      backgroundColor="rgba(255,255,255,0.07)"
                    />
                  ) : (
                    <Text style={styles.rank}>{index + 1}</Text>
                  )}
                </View>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{player.avatar}</Text>
                </View>
                <View style={styles.player}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name} numberOfLines={1}>{player.username}</Text>
                    {current ? <Text style={styles.you}>{t('leaderboard.yourRank')}</Text> : null}
                  </View>
                  <Text style={styles.details}>
                    {t('progression.level', { level })} · {t('leaderboard.wins', { count: player.wins })}
                  </Text>
                </View>
                <Text style={styles.xp}>{player.xp} XP</Text>
              </GlassPanel>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgDeep },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.sm },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  headerTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl },
  playerPanel: { width: '100%', borderColor: colors.borderStrong },
  current: { borderColor: colors.gold, borderWidth: 2, shadowColor: colors.gold, shadowOpacity: 0.18, shadowRadius: 12 },
  row: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  rankBadge: { width: 38, alignItems: 'center', justifyContent: 'center' },
  topRank: { width: 38 },
  rank: { color: colors.textSecondary, fontFamily: typography.fontFamilyEn, fontWeight: '800', fontSize: typography.sizes.md },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgElevated },
  avatarText: { fontSize: 24 },
  player: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
  name: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '700' },
  you: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontSize: 9, fontWeight: '700' },
  details: { color: colors.textSecondary, fontSize: typography.sizes.xs, marginTop: 3 },
  xp: { color: colors.gold, fontFamily: typography.fontFamilyEn, fontWeight: '800' },
  emptyPanel: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  empty: { color: colors.textSecondary, textAlign: 'center' },
  error: { color: colors.danger, textAlign: 'center' },
});
