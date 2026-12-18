import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { createRoom } from '../../src/services/onlineApi';
import { useRoomStore } from '../../src/state/roomStore';
import { useResponsive } from '../../src/hooks/useResponsive';
import { TableBackground } from '../../src/components/game/TableBackground';
import { triggerFeedback } from '../../src/services/feedback';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';

export default function CreateRoomScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { width, horizontalPadding } = useResponsive();
  const subscribe = useRoomStore((state) => state.subscribe);
  const [name, setName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState('4');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const create = async () => {
    const count = Number(maxPlayers);
    if (!name.trim() || name.trim().length > 30) {
      setError(t('rooms.enterName'));
      return;
    }
    if (!Number.isInteger(count) || count < 2 || count > 6) {
      setError(t('rooms.invalidPlayerCount'));
      return;
    }
    triggerFeedback('click', 'selection');
    setBusy(true);
    setError(null);
    try {
      const room = await createRoom(name.trim(), count);
      await subscribe(room.room_id);
      router.replace('/online/lobby');
    } catch (cause) {
      setError(t('rooms.actionFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <TableBackground />
      <View style={[styles.content, { width: Math.min(width, 560), paddingHorizontal: horizontalPadding }]}>
      <Text style={styles.title}>{t('rooms.createTitle')}</Text>
      <TextInput
        accessibilityLabel={t('rooms.name')}
        value={name}
        onChangeText={setName}
        placeholder={t('rooms.enterName')}
        placeholderTextColor={colors.textMuted}
        maxLength={30}
        style={styles.input}
      />
      <Text style={styles.label}>{t('rooms.playerCount')} (2–6)</Text>
      <TextInput
        accessibilityLabel={t('rooms.playerCount')}
        value={maxPlayers}
        onChangeText={setMaxPlayers}
        keyboardType="number-pad"
        style={styles.input}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        style={styles.button}
        onPress={() => void create()}
      >
        <Text style={styles.buttonText}>{busy ? t('rooms.creating') : t('rooms.create')}</Text>
      </Pressable>
      <Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>{t('common.back')}</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bgDeep },
  content: { alignSelf: 'center' },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl, marginBottom: spacing.xl, textAlign: 'center' },
  label: { color: colors.textSecondary, marginBottom: spacing.xs, fontSize: typography.sizes.sm },
  input: { color: colors.textPrimary, backgroundColor: colors.bgCard, borderRadius: 12, padding: spacing.md, marginBottom: spacing.md, fontSize: typography.sizes.md },
  button: { alignItems: 'center', backgroundColor: colors.accent, borderRadius: 999, padding: spacing.lg, marginTop: spacing.sm },
  buttonText: { color: colors.bgDeep, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '700' },
  back: { alignItems: 'center', padding: spacing.lg },
  backText: { color: colors.textSecondary },
  error: { color: colors.danger, marginBottom: spacing.md },
});
