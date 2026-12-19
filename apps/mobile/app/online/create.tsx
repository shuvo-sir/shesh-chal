import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createRoom } from '../../src/services/onlineApi';
import { useRoomStore } from '../../src/state/roomStore';
import { useProfileStore } from '../../src/state/profileStore';
import { useResponsive } from '../../src/hooks/useResponsive';
import { ScreenBackground } from '../../src/components/game/TableBackground';
import { GlassPanel } from '../../src/components/ui/GlassPanel';
import { GhostLink } from '../../src/components/ui/GhostLink';
import { IconBadge } from '../../src/components/ui/IconBadge';
import { PrimaryButton } from '../../src/components/ui/PrimaryButton';
import { triggerFeedback } from '../../src/services/feedback';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';

export default function CreateRoomScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { width, horizontalPadding } = useResponsive();
  const subscribe = useRoomStore((state) => state.subscribe);
  const profileName = useProfileStore((state) => state.profile?.username);
  const [name, setName] = useState('');
  const [nameEdited, setNameEdited] = useState(false);
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!nameEdited && profileName) setName(profileName);
  }, [nameEdited, profileName]);

  const create = async () => {
    const count = maxPlayers;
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
      <ScreenBackground variant="home" />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: Math.max(spacing.xl, insets.top + spacing.md),
            paddingBottom: Math.max(spacing.xl, insets.bottom + spacing.md),
          },
        ]}
      >
        <View style={[styles.content, { width: Math.min(width, 560), paddingHorizontal: horizontalPadding }]}>
          <IconBadge name="plus-circle-outline" size={72} iconSize={34} />
          <Text style={styles.title}>{t('rooms.createTitle')}</Text>
          <Text style={styles.subtitle}>{t('rooms.createDescription')}</Text>
          <GlassPanel style={styles.panel} contentStyle={styles.panelContent}>
            <Text style={styles.label}>{t('rooms.name')}</Text>
            <TextInput
              accessibilityLabel={t('rooms.name')}
              value={name}
              onChangeText={(value) => {
                setNameEdited(true);
                setName(value);
              }}
              placeholder={t('rooms.enterName')}
              placeholderTextColor={colors.textMuted}
              maxLength={30}
              returnKeyType="done"
              style={styles.input}
            />
            <Text style={styles.hint}>{t('rooms.nameHint')}</Text>
            <Text style={[styles.label, styles.playerLabel]}>{t('rooms.playerCount')}</Text>
            <View style={styles.playerChoices}>
              {[2, 3, 4, 5, 6].map((count) => (
                <Pressable
                  key={count}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: maxPlayers === count }}
                  accessibilityLabel={`${count} ${t('ui.humanPlayer')}`}
                  onPress={() => setMaxPlayers(count)}
                  style={[styles.playerChoice, maxPlayers === count && styles.playerChoiceActive]}
                >
                  <Text style={[styles.playerCount, maxPlayers === count && styles.playerCountActive]}>{count}</Text>
                </Pressable>
              ))}
            </View>
          </GlassPanel>
          {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          <PrimaryButton
            icon="plus"
            disabled={busy || !name.trim()}
            loading={busy}
            loadingLabel={t('rooms.creating')}
            label={t('rooms.create')}
            onPress={() => void create()}
            style={styles.submit}
          />
          <GhostLink label={t('common.back')} onPress={() => router.back()} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep },
  scroll: { flexGrow: 1, justifyContent: 'center' },
  content: { alignSelf: 'center', alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.sm },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl, marginTop: spacing.sm, textAlign: 'center' },
  subtitle: { color: colors.textSecondary, marginBottom: spacing.sm, textAlign: 'center' },
  panel: { width: '100%' },
  panelContent: { padding: spacing.lg },
  label: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, marginBottom: spacing.xs, fontSize: typography.sizes.sm },
  input: { color: colors.textPrimary, backgroundColor: 'rgba(7,12,35,0.72)', borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, paddingHorizontal: spacing.md, paddingVertical: spacing.md, marginBottom: spacing.xs, fontSize: typography.sizes.md },
  hint: { color: colors.textMuted, fontSize: typography.sizes.xs },
  playerLabel: { marginTop: spacing.lg },
  playerChoices: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xs },
  playerChoice: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.glass },
  playerChoiceActive: { borderColor: colors.gold, backgroundColor: 'rgba(242,193,78,0.16)' },
  playerCount: { color: colors.textSecondary, fontFamily: typography.fontFamilyEn, fontSize: typography.sizes.md, fontWeight: '700' },
  playerCountActive: { color: colors.gold },
  submit: { width: '100%', marginTop: spacing.xs },
  error: { color: colors.danger, marginBottom: spacing.xs, textAlign: 'center' },
});
