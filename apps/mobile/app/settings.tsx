import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { BotDifficulty } from '@shesh-chal/engine';
import { useSettingsStore } from '../src/state/settingsStore';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

const DIFFICULTIES: BotDifficulty[] = ['easy', 'medium', 'hard'];

export default function SettingsScreen() {
  const router = useRouter();
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const settings = useSettingsStore();
  const difficultyLabel = (value: BotDifficulty): string =>
    lang === 'bn'
      ? value === 'easy'
        ? 'সহজ'
        : value === 'medium'
          ? 'মধ্যম'
          : 'কঠিন'
      : value === 'easy'
        ? 'Easy'
        : value === 'medium'
          ? 'Medium'
          : 'Hard';

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>
        {lang === 'bn' ? 'সেটিংস' : 'Settings'}
      </Text>
      <Text style={styles.label}>
        {lang === 'bn' ? 'ভাষা' : 'Language'}
      </Text>
      <View style={styles.row}>
        {(['bn', 'en'] as const).map((language) => (
          <Pressable
            key={language}
            onPress={() => {
              settings.setLanguage(language);
              void i18n.changeLanguage(language);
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
              {language === 'bn' ? 'বাংলা' : 'English'}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>
        {lang === 'bn' ? 'ডিফল্ট কঠিনতা' : 'Default difficulty'}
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
          {lang === 'bn' ? 'সাউন্ড' : 'Sound'}
        </Text>
        <Switch
          value={settings.soundEnabled}
          onValueChange={settings.setSound}
        />
      </View>
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>
          {lang === 'bn' ? 'ভাইব্রেশন' : 'Vibration'}
        </Text>
        <Switch
          value={settings.vibrationEnabled}
          onValueChange={settings.setVibration}
        />
      </View>
      <Pressable style={styles.back} onPress={() => router.back()}>
        <Text style={styles.backText}>
          {lang === 'bn' ? 'পেছনে' : 'Back'}
        </Text>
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
  backText: { color: colors.textSecondary, fontFamily: typography.fontFamilyBn, fontSize: typography.sizes.md },
});
