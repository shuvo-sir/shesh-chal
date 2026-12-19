import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { startGame } from '../../src/services/onlineApi';
import { ScreenBackground } from '../../src/components/game/TableBackground';
import { Toast } from '../../src/components/game/Toast';
import { GlassPanel } from '../../src/components/ui/GlassPanel';
import { GhostLink } from '../../src/components/ui/GhostLink';
import { IconBadge } from '../../src/components/ui/IconBadge';
import { PrimaryButton } from '../../src/components/ui/PrimaryButton';
import { SectionLabel } from '../../src/components/ui/SectionLabel';
import { useRoomStore } from '../../src/state/roomStore';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';

export default function LobbyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const roomId = useRoomStore((state) => state.roomId);
  const code = useRoomStore((state) => state.code);
  const hostId = useRoomStore((state) => state.hostId);
  const myId = useRoomStore((state) => state.myId);
  const players = useRoomStore((state) => state.players);
  const gameId = useRoomStore((state) => state.gameId);
  const isPublic = useRoomStore((state) => state.isPublic);
  const error = useRoomStore((state) => state.error);
  const setReady = useRoomStore((state) => state.setReady);
  const leave = useRoomStore((state) => state.leave);
  const startPresence = useRoomStore((state) => state.startPresence);
  const stopPresence = useRoomStore((state) => state.stopPresence);
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const me = players.find((player) => player.player_id === myId);
  const isHost = hostId === myId;
  const readyCount = players.filter((player) => player.ready).length;
  const canStart = players.length >= 2 && players.every((player) => player.ready);

  useEffect(() => {
    if (gameId) router.replace('/online/game');
  }, [gameId, router]);

  useEffect(() => {
    if (!roomId) return;
    void startPresence();
    return () => {
      void stopPresence();
    };
  }, [roomId, startPresence, stopPresence]);

  const onStart = async () => {
    if (!roomId || !canStart || busy) return;
    setBusy(true);
    try {
      const result = await startGame(roomId);
      router.replace({ pathname: '/online/game', params: { gameId: result.game_id } });
    } catch (cause) {
      useRoomStore.setState({ error: cause instanceof Error ? cause.message : String(cause) });
    } finally {
      setBusy(false);
    }
  };

  const leaveNow = async () => {
    setLeaving(true);
    try {
      await leave();
      router.replace('/online');
    } catch (cause) {
      useRoomStore.setState({ error: cause instanceof Error ? cause.message : String(cause) });
      setToast(t('online.error'));
    } finally {
      setLeaving(false);
    }
  };

  const onLeave = () => {
    if (leaving) return;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`${t('lobby.confirmLeaveTitle')}\n\n${t('lobby.confirmLeaveBody')}`)) {
        void leaveNow();
      }
      return;
    }
    Alert.alert(t('lobby.confirmLeaveTitle'), t('lobby.confirmLeaveBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('lobby.confirmLeave'), style: 'destructive', onPress: () => void leaveNow() },
    ]);
  };

  const shareCode = async () => {
    try {
      await Share.share({ message: t('rooms.shareMessage', { code }) });
    } catch {
      setToast(t('rooms.shareUnavailable', { code }));
    }
  };

  const toggleReady = async () => {
    try {
      await setReady(!me?.ready);
    } catch (cause) {
      useRoomStore.setState({ error: cause instanceof Error ? cause.message : String(cause) });
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenBackground variant="plain" />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(spacing.xl, insets.top + spacing.md) },
        ]}
      >
        <View style={styles.content}>
          <View style={styles.heading}>
            <IconBadge name="account-group-outline" size={56} iconSize={28} />
            <Text style={styles.title}>{t('lobby.title')}</Text>
          </View>
          {!roomId ? (
            <GlassPanel style={styles.panel}>
              <Text style={styles.text}>{t('lobby.noRoom')}</Text>
              <GhostLink label={t('common.back')} onPress={() => router.replace('/online')} />
            </GlassPanel>
          ) : (
            <>
              <GlassPanel style={styles.codePanel} contentStyle={styles.codeContent}>
                <Text style={styles.codeLabel}>{t('lobby.roomCode')}</Text>
                <Text selectable style={styles.code}>{code}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('lobby.shareCode')}
                  onPress={() => void shareCode()}
                  style={styles.shareButton}
                >
                  <IconBadge name="share-variant" size={36} iconSize={18} />
                  <Text style={styles.shareText}>{t('lobby.shareCode')}</Text>
                </Pressable>
              </GlassPanel>

              <SectionLabel>{t('lobby.players', { count: players.length })}</SectionLabel>
              <GlassPanel style={styles.panel} contentStyle={styles.playerList}>
                {players.map((player) => {
                  const isPlayerHost = player.player_id === hostId;
                  const playerOffline =
                    !player.connected ||
                    !Number.isFinite(Date.parse(player.last_seen_at)) ||
                    Date.now() - Date.parse(player.last_seen_at) > 30000;
                  return (
                    <View
                      key={player.player_id}
                      style={[styles.player, playerOffline && styles.playerOffline]}
                    >
                      <View style={styles.playerMain}>
                        <View style={[styles.avatar, isPlayerHost && styles.hostAvatar]}>
                          <Text style={styles.avatarText}>
                            {isPlayerHost ? '♛' : player.name.trim().charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.playerCopy}>
                          <View style={styles.playerNameRow}>
                            <Text style={styles.playerName} numberOfLines={1}>
                              {player.name}
                            </Text>
                            {isPlayerHost ? (
                              <Text style={styles.hostBadge}>{t('lobby.hostBadge')}</Text>
                            ) : null}
                          </View>
                          {playerOffline ? (
                            <Text style={styles.offline}>{t('online.offline')}</Text>
                          ) : null}
                        </View>
                      </View>
                      <View style={[styles.readyTag, player.ready && styles.readyTagActive]}>
                        <View style={[styles.readyDot, player.ready && styles.readyDotActive]} />
                        <Text style={[styles.readyText, player.ready && styles.readyTextActive]}>
                          {player.ready ? t('online.ready') : t('online.notReady')}
                        </Text>
                      </View>
                    </View>
                  );
                })}
                <View style={styles.readySummary}>
                  <Text style={styles.readySummaryText}>
                    {t('lobby.readyCount', { ready: readyCount, total: players.length })}
                  </Text>
                </View>
              </GlassPanel>

              {isPublic && players.length < 2 ? (
                <View style={styles.waitingBanner}>
                  <ActivityIndicator size="small" color={colors.gold} />
                  <Text style={styles.waiting}>{t('online.waitingOpponent')}</Text>
                </View>
              ) : null}
              {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}

              {!isPublic && !isHost ? (
                <PrimaryButton
                  icon={me?.ready ? 'close-circle-outline' : 'check-circle-outline'}
                  label={me?.ready ? t('lobby.cancelReady') : t('online.ready')}
                  disabled={!me || leaving}
                  onPress={() => void toggleReady()}
                />
              ) : null}
              {isHost && !isPublic ? (
                <>
                  {!canStart ? (
                    <Text style={styles.startHint}>
                      {players.length < 2 ? t('lobby.needPlayers') : t('lobby.waitForReady')}
                    </Text>
                  ) : null}
                  <PrimaryButton
                    icon="play"
                    label={t('lobby.start')}
                    loading={busy}
                    loadingLabel={t('lobby.starting')}
                    disabled={!canStart || leaving}
                    onPress={() => void onStart()}
                  />
                </>
              ) : null}
              <GhostLink
                label={t('lobby.leave')}
                icon="exit-to-app"
                onPress={onLeave}
              />
            </>
          )}
        </View>
      </ScrollView>
      <Toast
        message={toast}
        kind="error"
        onDismiss={() => setToast(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgDeep },
  scroll: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.md },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md, marginBottom: spacing.xs },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl, textAlign: 'center' },
  panel: { width: '100%' },
  codePanel: { width: '100%' },
  codeContent: { alignItems: 'center', padding: spacing.lg },
  codeLabel: { color: colors.textSecondary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xs, letterSpacing: 1.4 },
  code: { color: colors.gold, fontSize: typography.sizes.xxl, fontFamily: typography.fontFamilyEn, fontWeight: '800', textAlign: 'center', letterSpacing: 10, marginVertical: spacing.xs, textShadowColor: 'rgba(255,211,106,0.3)', textShadowRadius: 12 },
  shareButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 999, backgroundColor: colors.glass },
  shareText: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm },
  playerList: { padding: spacing.sm },
  player: { minHeight: 62, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 14, marginBottom: spacing.xs, backgroundColor: 'rgba(7,12,35,0.48)' },
  playerOffline: { opacity: 0.62 },
  playerMain: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.borderStrong },
  hostAvatar: { backgroundColor: 'rgba(242,193,78,0.16)', borderColor: colors.goldDark },
  avatarText: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '700' },
  playerCopy: { flex: 1 },
  playerNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  playerName: { flexShrink: 1, color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '700' },
  hostBadge: { color: colors.gold, fontFamily: typography.fontFamilyEn, fontSize: 8, fontWeight: '800' },
  offline: { color: colors.textMuted, fontSize: 10, marginTop: 1 },
  readyTag: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: spacing.sm, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.06)' },
  readyTagActive: { backgroundColor: 'rgba(33,155,89,0.16)' },
  readyDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.textMuted },
  readyDotActive: { backgroundColor: colors.success },
  readyText: { color: colors.textSecondary, fontFamily: typography.fontFamilyBnBold, fontSize: 10 },
  readyTextActive: { color: '#78D9A4' },
  readySummary: { paddingTop: spacing.sm, alignItems: 'center' },
  readySummaryText: { color: colors.textMuted, fontFamily: typography.fontFamilyEn, fontSize: typography.sizes.xs },
  waitingBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: 14, backgroundColor: colors.glass },
  waiting: { color: colors.gold, fontFamily: typography.fontFamilyBn, textAlign: 'center' },
  startHint: { color: colors.textSecondary, fontSize: typography.sizes.xs, textAlign: 'center' },
  text: { color: colors.textPrimary, textAlign: 'center' },
  error: { color: colors.danger, marginTop: spacing.xs, textAlign: 'center' },
});
