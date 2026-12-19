import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BotDifficulty } from '@shesh-chal/engine';
import { useGameStore } from '../src/state/gameStore';
import { useSettingsStore } from '../src/state/settingsStore';
import { useTutorialStore } from '../src/state/tutorialStore';
import { ScreenBackground } from '../src/components/game/TableBackground';
import { GlassPanel } from '../src/components/ui/GlassPanel';
import { GhostLink } from '../src/components/ui/GhostLink';
import { IconBadge } from '../src/components/ui/IconBadge';
import { PrimaryButton } from '../src/components/ui/PrimaryButton';
import { SectionLabel } from '../src/components/ui/SectionLabel';
import { useResponsive } from '../src/hooks/useResponsive';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

const DIFFICULTIES: BotDifficulty[] = ['easy', 'medium', 'hard'];
const BOT_COUNTS = [2, 3, 4, 5];

export default function PracticeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { width, horizontalPadding } = useResponsive();
  const settings = useSettingsStore();
  const hasSeenIntro = useTutorialStore((store) => store.hasSeenIntro);
  const tutorialHydrated = useTutorialStore((store) => store.hasHydrated);
  const startNewGame = useGameStore((store) => store.startNewGame);
  const [difficulty, setDifficulty] = useState<BotDifficulty>(
    settings.difficulty,
  );
  const [botCount, setBotCount] = useState(settings.botCount);

  const difficultyDetails: Record<BotDifficulty, { icon: 'leaf' | 'scale-balance' | 'chess-knight'; description: string }> = {
    easy: { icon: 'leaf', description: t('practice.easyDescription') },
    medium: { icon: 'scale-balance', description: t('practice.mediumDescription') },
    hard: { icon: 'chess-knight', description: t('practice.hardDescription') },
  };

  return (
    <View style={styles.screen}>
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
        <View style={[styles.container, { width: Math.min(width, 620), paddingHorizontal: horizontalPadding }]}>
          <IconBadge name="school-outline" size={72} iconSize={36} />
          <Text style={styles.title}>{t('practice.title')}</Text>
          <Text style={styles.subtitle}>{t('practice.subtitle')}</Text>
          <SectionLabel>{t('practice.difficulty')}</SectionLabel>
          <View style={styles.difficultyGrid}>
            {DIFFICULTIES.map((value) => (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityState={{ selected: difficulty === value }}
                onPress={() => setDifficulty(value)}
                style={[styles.difficultyCard, difficulty === value && styles.optionActive]}
              >
                <IconBadge
                  name={difficultyDetails[value].icon}
                  size={44}
                  iconSize={22}
                  color={difficulty === value ? colors.bgDeep : colors.gold}
                  backgroundColor={difficulty === value ? colors.gold : 'rgba(242,193,78,0.12)'}
                />
                <Text style={[styles.optionText, difficulty === value && styles.optionTextActive]}>
                  {t(`settings.${value}`)}
                </Text>
                <Text style={styles.description}>{difficultyDetails[value].description}</Text>
              </Pressable>
            ))}
          </View>
          <SectionLabel>{t('practice.playerCount')}</SectionLabel>
          <GlassPanel style={styles.countPanel} contentStyle={styles.countContent}>
            <View style={styles.row}>
              {BOT_COUNTS.map((count) => (
                <Pressable
                  key={count}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: botCount === count }}
                  accessibilityLabel={`${count} ${t('ui.aiOpponent')}`}
                  onPress={() => setBotCount(count)}
                  style={[styles.countOption, botCount === count && styles.countActive]}
                >
                  <Text style={[styles.countText, botCount === count && styles.optionTextActive]}>{count}</Text>
                  <Text style={styles.countSubtext}>{t('ui.aiOpponent')}</Text>
                </Pressable>
              ))}
            </View>
          </GlassPanel>
          <PrimaryButton
            icon="play"
            label={t('practice.start')}
            style={styles.start}
            disabled={!tutorialHydrated}
            onPress={() => {
              settings.setDifficulty(difficulty);
              settings.setBotCount(botCount);
              if (!hasSeenIntro) {
                router.push({
                  pathname: '/tutorial/intro',
                  params: { from: 'practice' },
                });
                return;
              }
              startNewGame('practice', botCount, difficulty);
              router.replace('/game');
            }}
          />
          <GhostLink label={t('common.back')} onPress={() => router.back()} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgDeep },
  scroll: { flexGrow: 1, justifyContent: 'center' },
  container: { alignSelf: 'center', alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.lg },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '800', fontSize: typography.sizes.xxl, textAlign: 'center' },
  subtitle: { color: colors.textSecondary, fontFamily: typography.fontFamilyBn, fontSize: typography.sizes.sm, textAlign: 'center', marginTop: -spacing.md },
  difficultyGrid: { width: '100%', flexDirection: 'row', gap: spacing.sm },
  difficultyCard: { flex: 1, minHeight: 150, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, padding: spacing.sm, borderRadius: 18, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.glass },
  optionActive: { borderColor: colors.gold, backgroundColor: 'rgba(242,193,78,0.14)' },
  optionText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '700' },
  optionTextActive: { color: colors.gold },
  description: { minHeight: 30, color: colors.textSecondary, fontSize: 10, textAlign: 'center' },
  countPanel: { width: '100%' },
  countContent: { padding: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xs },
  countOption: { flex: 1, minHeight: 64, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: 'transparent', backgroundColor: 'rgba(9,14,39,0.62)' },
  countActive: { borderColor: colors.gold, backgroundColor: 'rgba(242,193,78,0.12)' },
  countText: { color: colors.textPrimary, fontFamily: typography.fontFamilyEn, fontSize: typography.sizes.lg, fontWeight: '800' },
  countSubtext: { color: colors.textMuted, fontSize: 8, marginTop: 2 },
  start: { width: '100%' },
});
