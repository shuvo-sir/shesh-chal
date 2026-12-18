import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { createRoom } from '../../src/services/onlineApi';
import { useRoomStore } from '../../src/state/roomStore';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';

export default function CreateRoomScreen() {
  const router = useRouter();
  const subscribe = useRoomStore((state) => state.subscribe);
  const [name, setName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState('4');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const create = async () => {
    const count = Number(maxPlayers);
    if (!name.trim() || name.trim().length > 30) {
      setError('Enter a name of 1–30 characters.');
      return;
    }
    if (!Number.isInteger(count) || count < 2 || count > 6) {
      setError('Room size must be from 2 to 6 players.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const room = await createRoom(name.trim(), count);
      await subscribe(room.room_id);
      router.replace('/online/lobby');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create a private room</Text>
      <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={colors.textMuted} maxLength={30} style={styles.input} />
      <Text style={styles.label}>Players (2–6)</Text>
      <TextInput value={maxPlayers} onChangeText={setMaxPlayers} keyboardType="number-pad" style={styles.input} />
      {error && <Text style={styles.error}>{error}</Text>}
      <Pressable disabled={busy} style={styles.button} onPress={() => void create()}>
        <Text style={styles.buttonText}>{busy ? 'Creating…' : 'Create room'}</Text>
      </Pressable>
      <Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>Back</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', backgroundColor: colors.bgDeep, padding: spacing.xl },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl, marginBottom: spacing.xl, textAlign: 'center' },
  label: { color: colors.textSecondary, marginBottom: spacing.xs, fontSize: typography.sizes.sm },
  input: { color: colors.textPrimary, backgroundColor: colors.bgCard, borderRadius: 12, padding: spacing.md, marginBottom: spacing.md, fontSize: typography.sizes.md },
  button: { alignItems: 'center', backgroundColor: colors.accent, borderRadius: 999, padding: spacing.lg, marginTop: spacing.sm },
  buttonText: { color: colors.bgDeep, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '700' },
  back: { alignItems: 'center', padding: spacing.lg },
  backText: { color: colors.textSecondary },
  error: { color: colors.danger, marginBottom: spacing.md },
});
