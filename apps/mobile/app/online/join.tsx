import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { joinRoom } from '../../src/services/onlineApi';
import { useRoomStore } from '../../src/state/roomStore';
import { useResponsive } from '../../src/hooks/useResponsive';
import { TableBackground } from '../../src/components/game/TableBackground';
import { triggerFeedback } from '../../src/services/feedback';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';

export default function JoinRoomScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { width, horizontalPadding } = useResponsive();
  const subscribe = useRoomStore((state) => state.subscribe);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const join = async () => {
    if (!name.trim() || name.trim().length > 30) {
      setError(t('rooms.enterName'));
      return;
    }
    if (!code.trim()) {
      setError(t('rooms.enterCode'));
      return;
    }
    triggerFeedback('click', 'selection');
    setBusy(true);
    setError(null);
    try {
      const room = await joinRoom(code.trim(), name.trim());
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
      <Text style={styles.title}>{t('rooms.joinTitle')}</Text>
      <TextInput
        accessibilityLabel={t('rooms.name')}
        value={name}
        onChangeText={setName}
        placeholder={t('rooms.enterName')}
        placeholderTextColor={colors.textMuted}
        maxLength={30}
        style={styles.input}
      />
      <TextInput
        accessibilityLabel={t('rooms.roomCode')}
        value={code}
        onChangeText={setCode}
        placeholder={t('rooms.roomCode')}
        placeholderTextColor={colors.textMuted}
        autoCapitalize="characters"
        maxLength={12}
        style={styles.input}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        style={styles.button}
        onPress={() => void join()}
      >
        <Text style={styles.buttonText}>{busy ? t('rooms.joining') : t('rooms.join')}</Text>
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
  input: { color: colors.textPrimary, backgroundColor: colors.bgCard, borderRadius: 12, padding: spacing.md, marginBottom: spacing.md, fontSize: typography.sizes.md },
  button: { alignItems: 'center', backgroundColor: colors.accent, borderRadius: 999, padding: spacing.lg, marginTop: spacing.sm },
  buttonText: { color: colors.bgDeep, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '700' },
  back: { alignItems: 'center', padding: spacing.lg },
  backText: { color: colors.textSecondary },
  error: { color: colors.danger, marginBottom: spacing.md },
});
