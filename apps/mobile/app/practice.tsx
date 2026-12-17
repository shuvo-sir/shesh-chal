import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { BotDifficulty } from '@shesh-chal/engine';
import { useGameStore } from '../src/state/gameStore';
import { useSettingsStore } from '../src/state/settingsStore';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

const DIFFICULTIES: BotDifficulty[] = ['easy', 'medium', 'hard'];
const BOT_COUNTS = [2, 3, 4, 5];

export default function PracticeScreen() {
  const router = useRouter();
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const settings = useSettingsStore();
  const startNewGame = useGameStore((store) => store.startNewGame);
  const [difficulty, setDifficulty] = useState<BotDifficulty>(
    settings.difficulty,
  );
  const [botCount, setBotCount] = useState(settings.botCount);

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
        {lang === 'bn' ? 'অনুশীলন' : 'Practice'}
      </Text>
      <Text style={styles.label}>
        {lang === 'bn' ? 'কঠিনতা' : 'Difficulty'}
      </Text>
      <View style={styles.row}>
        {DIFFICULTIES.map((value) => (
          <Pressable
            key={value}
            onPress={() => setDifficulty(value)}
            style={[
              styles.option,
              difficulty === value && styles.optionActive,
            ]}
          >
            <Text
              style={[
                styles.optionText,
                difficulty === value && styles.optionTextActive,
              ]}
            >
              {difficultyLabel(value)}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>
        {lang === 'bn' ? 'বটের সংখ্যা' : 'Bot count'}
      </Text>
      <View style={styles.row}>
        {BOT_COUNTS.map((count) => (
          <Pressable
            key={count}
            onPress={() => setBotCount(count)}
            style={[styles.option, botCount === count && styles.optionActive]}
          >
            <Text
              style={[
                styles.optionText,
                botCount === count && styles.optionTextActive,
              ]}
            >
              {count}
            </Text>
          </Pressable>
        ))}
      </View>
      <Pressable
        style={styles.start}
        onPress={() => {
          startNewGame('practice', botCount, difficulty);
          router.replace('/game');
        }}
      >
        <Text style={styles.startText}>
          {lang === 'bn' ? 'খেলা শুরু করো' : 'Start Game'}
        </Text>
      </Pressable>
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
  option: { backgroundColor: colors.bgCard, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, borderRadius: 12, borderWidth: 2, borderColor: 'transparent', minWidth: 70, alignItems: 'center' },
  optionActive: { borderColor: colors.accent, backgroundColor: colors.bgElevated },
  optionText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '700' },
  optionTextActive: { color: colors.accent },
  start: { backgroundColor: colors.accent, paddingVertical: spacing.lg, borderRadius: 12, alignItems: 'center', marginTop: spacing.xxl },
  startText: { color: '#1A1A1A', fontFamily: typography.fontFamilyBnBold, fontWeight: '800', fontSize: typography.sizes.lg },
  back: { paddingVertical: spacing.md, alignItems: 'center', marginTop: spacing.md },
  backText: { color: colors.textSecondary, fontFamily: typography.fontFamilyBn, fontSize: typography.sizes.md },
});
