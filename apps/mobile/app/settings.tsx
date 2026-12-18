import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { BotDifficulty } from '@shesh-chal/engine';
import { useSettingsStore } from '../src/state/settingsStore';
import { triggerFeedback } from '../src/services/feedback';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

const DIFFICULTIES: BotDifficulty[] = ['easy', 'medium', 'hard'];

export default function SettingsScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const settings = useSettingsStore();
  const difficultyLabel = (value: BotDifficulty): string =>
    t(`settings.${value}`);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t('settings.title')}</Text>
      <Text style={styles.label}>{t('settings.language')}</Text>
      <View style={styles.row}>
        {(['bn', 'en'] as const).map((language) => (
          <Pressable
            key={language}
            onPress={() => {
              settings.setLanguage(language);
              void i18n.changeLanguage(language);
              triggerFeedback('click', 'selection');
            }}
            style={[
              styles.option,
              settings.language === language && styles.optionActive,
            ]}
          >
            <Text
              style={[
                styles.optionText,
                settings.language === language && styles.optionTextActive,
              ]}
            >
              {language === 'bn' ? t('settings.bengali') : t('settings.english')}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>
        {t('game.defaultDifficulty')}
      </Text>
      <View style={styles.row}>
        {DIFFICULTIES.map((value) => (
          <Pressable
            key={value}
            onPress={() => settings.setDifficulty(value)}
            style={[
              styles.option,
              settings.difficulty === value && styles.optionActive,
            ]}
          >
            <Text
              style={[
                styles.optionText,
                settings.difficulty === value && styles.optionTextActive,
              ]}
            >
              {difficultyLabel(value)}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>
          {t('settings.sound')}
        </Text>
        <Switch
          value={settings.soundEnabled}
          onValueChange={(enabled) => {
            settings.setSound(enabled);
            triggerFeedback('click', 'selection');
          }}
        />
      </View>
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>
          {t('settings.vibration')}
        </Text>
        <Switch
          value={settings.vibrationEnabled}
          onValueChange={(enabled) => {
            settings.setVibration(enabled);
            triggerFeedback('click', 'selection');
          }}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        style={styles.testSound}
        onPress={() => {
          triggerFeedback('click', 'selection');
        }}
      >
        <Text style={styles.testSoundText}>{t('game.testSound')}</Text>
      </Pressable>
      <Pressable style={styles.back} onPress={() => router.back()}>
        <Text style={styles.backText}>{t('common.back')}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.xl, backgroundColor: colors.bgDeep, flexGrow: 1 },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '800', fontSize: typography.sizes.xxl, marginBottom: spacing.xl, textAlign: 'center' },
  label: { color: colors.textSecondary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm, letterSpacing: 1, marginTop: spacing.lg, marginBottom: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  option: { backgroundColor: colors.bgCard, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, borderRadius: 12, borderWidth: 2, borderColor: 'transparent', minWidth: 80, alignItems: 'center' },
  optionActive: { borderColor: colors.accent, backgroundColor: colors.bgElevated },
  optionText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '700' },
  optionTextActive: { color: colors.accent },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border, marginTop: spacing.md },
  switchLabel: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md },
  back: { paddingVertical: spacing.md, alignItems: 'center', marginTop: spacing.xl },
  testSound: { alignItems: 'center', padding: spacing.md, marginTop: spacing.lg, borderRadius: 12, backgroundColor: colors.bgCard },
  testSoundText: { color: colors.accent, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '700' },
  backText: { color: colors.textSecondary, fontFamily: typography.fontFamilyBn, fontSize: typography.sizes.md },
});
