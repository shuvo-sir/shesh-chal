import { useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BotDifficulty } from '@shesh-chal/engine';
import { ScreenBackground } from '../src/components/game/TableBackground';
import { Toast } from '../src/components/game/Toast';
import { GlassPanel } from '../src/components/ui/GlassPanel';
import { GhostLink } from '../src/components/ui/GhostLink';
import { IconBadge } from '../src/components/ui/IconBadge';
import { SectionLabel } from '../src/components/ui/SectionLabel';
import { useHistoryStore } from '../src/state/historyStore';
import { useSettingsStore } from '../src/state/settingsStore';
import { triggerFeedback } from '../src/services/feedback';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

const DIFFICULTIES: BotDifficulty[] = ['easy', 'medium', 'hard'];

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();
  const settings = useSettingsStore();
  const [rulesVisible, setRulesVisible] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const difficultyLabel = (value: BotDifficulty): string =>
    t(`settings.${value}`);

  const clearHistory = () => {
    useHistoryStore.getState().clearHistory();
    setToast(t('settings.historyCleared'));
  };

  const confirmClearHistory = () => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`${t('settings.clearHistoryTitle')}\n\n${t('settings.clearHistoryBody')}`)) {
        clearHistory();
      }
      return;
    }
    Alert.alert(t('settings.clearHistoryTitle'), t('settings.clearHistoryBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('settings.clear'), style: 'destructive', onPress: clearHistory },
    ]);
  };

  return (
    <View style={styles.screen}>
      <ScreenBackground variant="plain" />
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: Math.max(spacing.xl, insets.top + spacing.md),
            paddingBottom: Math.max(spacing.xxl, insets.bottom + spacing.xl),
          },
        ]}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <IconBadge name="cog-outline" size={48} iconSize={24} />
            <Text style={styles.title}>{t('settings.title')}</Text>
          </View>

          <SectionLabel>{t('settings.language')}</SectionLabel>
          <GlassPanel contentStyle={styles.panelContent}>
            <View style={styles.optionRow}>
              {(['bn', 'en'] as const).map((language) => (
                <OptionButton
                  key={language}
                  label={language === 'bn' ? t('settings.bengali') : t('settings.english')}
                  selected={settings.language === language}
                  onPress={() => {
                    settings.setLanguage(language);
                    void i18n.changeLanguage(language);
                    triggerFeedback('click', 'selection');
                  }}
                />
              ))}
            </View>
          </GlassPanel>

          <SectionLabel>{t('settings.gameplay')}</SectionLabel>
          <GlassPanel contentStyle={styles.panelContent}>
            <Text style={styles.label}>{t('game.defaultDifficulty')}</Text>
            <View style={styles.optionRow}>
              {DIFFICULTIES.map((value) => (
                <OptionButton
                  key={value}
                  label={difficultyLabel(value)}
                  selected={settings.difficulty === value}
                  onPress={() => {
                    settings.setDifficulty(value);
                    triggerFeedback('click', 'selection');
                  }}
                />
              ))}
            </View>
            <Text style={styles.hint}>{t('settings.savedDifficulty')}</Text>
          </GlassPanel>

          <SectionLabel>{t('settings.soundAndHaptics')}</SectionLabel>
          <GlassPanel contentStyle={styles.panelContent}>
            <View style={styles.switchRow}>
              <View style={styles.switchCopy}>
                <Text style={styles.switchLabel}>{t('settings.sound')}</Text>
                <Text style={styles.hint}>{t('settings.soundHint')}</Text>
              </View>
              <Switch
                accessibilityLabel={t('settings.sound')}
                value={settings.soundEnabled}
                onValueChange={(enabled) => {
                  settings.setSound(enabled);
                  triggerFeedback('click', 'selection');
                }}
                trackColor={{ false: colors.bgElevated, true: colors.goldDark }}
                thumbColor={settings.soundEnabled ? colors.gold : colors.textSecondary}
              />
            </View>
            <View style={styles.switchRow}>
              <View style={styles.switchCopy}>
                <Text style={styles.switchLabel}>{t('settings.vibration')}</Text>
                <Text style={styles.hint}>{t('settings.vibrationHint')}</Text>
              </View>
              <Switch
                accessibilityLabel={t('settings.vibration')}
                value={settings.vibrationEnabled}
                onValueChange={(enabled) => {
                  settings.setVibration(enabled);
                  triggerFeedback('click', 'selection');
                }}
                trackColor={{ false: colors.bgElevated, true: colors.goldDark }}
                thumbColor={settings.vibrationEnabled ? colors.gold : colors.textSecondary}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => triggerFeedback('click', 'light')}
              style={styles.testButton}
            >
              <IconBadge name="volume-high" size={36} iconSize={18} />
              <Text style={styles.testButtonText}>{t('settings.testFeedback')}</Text>
            </Pressable>
          </GlassPanel>

          <SectionLabel>{t('settings.account')}</SectionLabel>
          <GlassPanel contentStyle={styles.panelContent}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setRulesVisible(true)}
              style={styles.actionRow}
            >
              <IconBadge name="book-open-page-variant-outline" size={40} iconSize={20} />
              <View style={styles.actionCopy}>
                <Text style={styles.actionTitle}>{t('settings.rules')}</Text>
                <Text style={styles.hint}>{t('settings.rulesTitle')}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
            <View style={styles.divider} />
            <Pressable
              accessibilityRole="button"
              onPress={confirmClearHistory}
              style={styles.actionRow}
            >
              <IconBadge name="delete-sweep-outline" size={40} iconSize={20} color={colors.danger} backgroundColor="rgba(229,57,53,0.12)" />
              <View style={styles.actionCopy}>
                <Text style={styles.actionTitle}>{t('settings.clearHistory')}</Text>
                <Text style={styles.hint}>{t('settings.clearHistoryDescription')}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
            <View style={styles.divider} />
            <View style={styles.aboutRow}>
              <Text style={styles.actionTitle}>{t('settings.about')}</Text>
              <Text style={styles.hint}>{t('settings.version', { version: '1.0.0' })}</Text>
            </View>
          </GlassPanel>
          <GhostLink label={t('common.back')} onPress={() => router.back()} />
        </View>
      </ScrollView>

      <Modal
        transparent
        animationType="fade"
        visible={rulesVisible}
        onRequestClose={() => setRulesVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <GlassPanel style={styles.rulesPanel} contentStyle={styles.rulesContent}>
            <IconBadge name="book-open-page-variant-outline" size={52} iconSize={26} />
            <Text style={styles.rulesTitle}>{t('settings.rulesTitle')}</Text>
            <Text style={styles.rulesText}>{t('settings.rulesBody')}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setRulesVisible(false)}
              style={styles.closeButton}
            >
              <Text style={styles.closeLabel}>{t('common.back')}</Text>
            </Pressable>
          </GlassPanel>
        </View>
      </Modal>
      <Toast
        message={toast}
        kind="success"
        onDismiss={() => setToast(null)}
      />
    </View>
  );
}

function OptionButton({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionActive]}
    >
      <Text style={[styles.optionText, selected && styles.optionTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgDeep },
  scroll: { flexGrow: 1, padding: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xxl },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '800', fontSize: typography.sizes.xxl },
  panelContent: { padding: spacing.md },
  label: { color: colors.textSecondary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm, marginBottom: spacing.sm },
  optionRow: { flexDirection: 'row', gap: spacing.sm },
  option: { flex: 1, minHeight: 46, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(7,12,35,0.62)', borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, paddingHorizontal: spacing.sm },
  optionActive: { backgroundColor: 'rgba(242,193,78,0.14)', borderColor: colors.gold },
  optionText: { color: colors.textSecondary, fontFamily: typography.fontFamilyBnBold, fontWeight: '700', fontSize: typography.sizes.sm },
  optionTextActive: { color: colors.gold },
  hint: { color: colors.textMuted, fontFamily: typography.fontFamilyBn, fontSize: typography.sizes.xs, marginTop: spacing.xs },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 58, borderBottomWidth: 1, borderBottomColor: colors.border },
  switchCopy: { flex: 1 },
  switchLabel: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md },
  testButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: spacing.md },
  testButtonText: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 58, paddingVertical: spacing.xs },
  actionCopy: { flex: 1 },
  actionTitle: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm, fontWeight: '700' },
  chevron: { color: colors.textMuted, fontSize: 28 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xs },
  aboutRow: { paddingVertical: spacing.xs },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl, backgroundColor: 'rgba(4,7,23,0.78)' },
  rulesPanel: { width: '100%', maxWidth: 420 },
  rulesContent: { alignItems: 'center', gap: spacing.md, padding: spacing.xl },
  rulesTitle: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.lg, fontWeight: '700' },
  rulesText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBn, fontSize: typography.sizes.md, lineHeight: 28, textAlign: 'center' },
  closeButton: { width: '100%', minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 999, backgroundColor: colors.bgElevated },
  closeLabel: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '700' },
});
