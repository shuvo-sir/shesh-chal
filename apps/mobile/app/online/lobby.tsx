import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { startGame } from '../../src/services/onlineApi';
import { useRoomStore } from '../../src/state/roomStore';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';

export default function LobbyScreen() {
  const router = useRouter();
  const roomId = useRoomStore((state) => state.roomId);
  const code = useRoomStore((state) => state.code);
  const hostId = useRoomStore((state) => state.hostId);
  const myId = useRoomStore((state) => state.myId);
  const players = useRoomStore((state) => state.players);
  const gameId = useRoomStore((state) => state.gameId);
  const error = useRoomStore((state) => state.error);
  const setReady = useRoomStore((state) => state.setReady);
  const leave = useRoomStore((state) => state.leave);
  const [busy, setBusy] = useState(false);
  const me = players.find((player) => player.player_id === myId);
  const isHost = hostId === myId;
  const canStart = players.length >= 2 && players.every((player) => player.ready);

  useEffect(() => {
    if (gameId) router.replace('/online/game');
  }, [gameId, router]);

  const onStart = async () => {
    if (!roomId) return;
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

  const onLeave = async () => {
    try {
      await leave();
      router.replace('/online');
    } catch (cause) {
      useRoomStore.setState({ error: cause instanceof Error ? cause.message : String(cause) });
    }
  };

  if (!roomId) {
    return <View style={styles.center}><Text style={styles.text}>No room selected.</Text></View>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Room lobby</Text>
      <Text style={styles.codeLabel}>Room code</Text>
      <Text selectable style={styles.code}>{code}</Text>
      <Text style={styles.section}>Players · {players.length}</Text>
      {players.map((player) => (
        <View key={player.player_id} style={styles.player}>
          <Text style={styles.playerName}>{player.name}{player.player_id === hostId ? ' · Host' : ''}</Text>
          <Text style={player.ready ? styles.ready : styles.waiting}>{player.ready ? 'Ready' : 'Not ready'}</Text>
        </View>
      ))}
      {!!error && <Text style={styles.error}>{error}</Text>}
      <Pressable disabled={!me || busy} style={styles.button} onPress={() => void setReady(!me?.ready).catch((cause) => useRoomStore.setState({ error: String(cause) }))}>
        <Text style={styles.buttonText}>{me?.ready ? 'Cancel ready' : 'Ready'}</Text>
      </Pressable>
      {isHost && (
        <Pressable disabled={!canStart || busy} style={[styles.button, (!canStart || busy) && styles.disabled]} onPress={() => void onStart()}>
          {busy ? <ActivityIndicator color={colors.bgDeep} /> : <Text style={styles.buttonText}>Start game</Text>}
        </Pressable>
      )}
      <Pressable style={styles.back} onPress={() => void onLeave()}><Text style={styles.backText}>Leave lobby</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep, padding: spacing.xl, paddingTop: spacing.xxl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl, textAlign: 'center', marginBottom: spacing.lg },
  codeLabel: { color: colors.textSecondary, textAlign: 'center' },
  code: { color: colors.accent, fontSize: typography.sizes.xxl, fontFamily: typography.fontFamilyEn, fontWeight: '800', textAlign: 'center', letterSpacing: 4, marginBottom: spacing.xl },
  section: { color: colors.textSecondary, fontFamily: typography.fontFamilyBnBold, marginBottom: spacing.sm },
  player: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.bgCard, borderRadius: 12, padding: spacing.md, marginBottom: spacing.sm },
  playerName: { color: colors.textPrimary },
  ready: { color: colors.success },
  waiting: { color: colors.textMuted },
  text: { color: colors.textPrimary },
  button: { alignItems: 'center', backgroundColor: colors.accent, borderRadius: 999, padding: spacing.md, marginTop: spacing.md },
  buttonText: { color: colors.bgDeep, fontFamily: typography.fontFamilyBnBold, fontWeight: '700' },
  disabled: { opacity: 0.45 },
  back: { alignItems: 'center', padding: spacing.lg },
  backText: { color: colors.textSecondary },
  error: { color: colors.danger, marginTop: spacing.sm },
});
