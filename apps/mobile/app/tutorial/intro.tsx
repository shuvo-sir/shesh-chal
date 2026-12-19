import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Card } from '@shesh-chal/shared';
import { CardFace } from '../../src/components/card/CardFace';
import { ScreenBackground } from '../../src/components/game/TableBackground';
import { GlassPanel } from '../../src/components/ui/GlassPanel';
import { IconBadge } from '../../src/components/ui/IconBadge';
import { PrimaryButton } from '../../src/components/ui/PrimaryButton';
import { useGameStore } from '../../src/state/gameStore';
import { useSettingsStore } from '../../src/state/settingsStore';
import { useTutorialStore } from '../../src/state/tutorialStore';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';

const SLIDES = [
  { title: 'tutorial.welcomeTitle', body: 'tutorial.welcomeBody' },
  { title: 'tutorial.goalTitle', body: 'tutorial.goalBody' },
  { title: 'tutorial.matchTitle', body: 'tutorial.matchBody' },
  { title: 'tutorial.specialTitle', body: 'tutorial.specialBody' },
  { title: 'tutorial.sheshTitle', body: 'tutorial.sheshBody' },
] as const;

const EXAMPLE_CARDS: Card[] = [
  { id: 'intro-red-six', kind: 'number', color: 'red', value: 6 },
  { id: 'intro-red-eight', kind: 'number', color: 'red', value: 8 },
  { id: 'intro-blue-six', kind: 'number', color: 'blue', value: 6 },
  { id: 'intro-wild-handswap', kind: 'wild', action: 'handswap' },
  { id: 'intro-green-skip', kind: 'action', color: 'green', action: 'skip' },
  { id: 'intro-wild-riddle', kind: 'wild', action: 'riddle' },
];

export default function TutorialIntroScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string }>();
  const { t, i18n } = useTranslation();
  const [slide, setSlide] = useState(0);
  const startNewGame = useGameStore((state) => state.startNewGame);
  const fromPractice = params.from === 'practice';

  const finish = () => {
    useTutorialStore.getState().setHasSeenIntro(true);
    useTutorialStore.getState().setCoachMode(fromPractice);
    if (fromPractice) {
      const settings = useSettingsStore.getState();
      startNewGame('practice', settings.botCount, settings.difficulty);
      router.replace('/game');
      return;
    }
    router.replace('/home');
  };

  const isLastSlide = slide === SLIDES.length - 1;
  const currentSlide = SLIDES[slide]!;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenBackground variant="arena" />
      <View style={styles.header}>
        <Text style={styles.brand}>{t('app.name')}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={finish}
          style={styles.skip}
        >
          <Text style={styles.skipText}>{t('tutorial.skip')}</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <GlassPanel style={styles.panel} contentStyle={styles.panelContent}>
          <SlideArtwork slide={slide} lang={i18n.language} t={t} />
          <Text style={styles.title}>{t(currentSlide.title)}</Text>
          <Text style={styles.body}>{t(currentSlide.body)}</Text>
          <View style={styles.dots}>
            {SLIDES.map((item, index) => (
              <View
                key={item.title}
                style={[styles.dot, index === slide && styles.activeDot]}
              />
            ))}
          </View>
          <PrimaryButton
            icon={isLastSlide ? 'play' : 'arrow-right'}
            label={t(isLastSlide ? 'tutorial.start' : 'tutorial.next')}
            style={styles.next}
            onPress={() => {
              if (isLastSlide) finish();
              else setSlide((current) => current + 1);
            }}
          />
        </GlassPanel>
      </ScrollView>
    </SafeAreaView>
  );
}

function SlideArtwork({
  slide,
  lang,
  t,
}: {
  slide: number;
  lang: string;
  t: ReturnType<typeof useTranslation>['t'];
}) {
  if (slide === 0) {
    return <IconBadge name="cards-playing-outline" size={88} iconSize={44} />;
  }
  if (slide === 1) {
    return (
      <View style={styles.goalArtwork}>
        <CardFace card={EXAMPLE_CARDS[0]!} lang={lang} width={68} />
        <MaterialCommunityIcons name="arrow-right" size={26} color={colors.gold} />
        <View style={styles.zero}>
          <Text style={styles.zeroText}>7 → 0</Text>
        </View>
      </View>
    );
  }
  if (slide === 2) {
    return (
      <View style={styles.cardsRow}>
        {EXAMPLE_CARDS.slice(0, 3).map((card) => (
          <CardFace key={card.id} card={card} lang={lang} width={62} highlighted />
        ))}
      </View>
    );
  }
  if (slide === 3) {
    return (
      <View style={styles.cardsRow}>
        {EXAMPLE_CARDS.slice(3).map((card) => (
          <View key={card.id} style={styles.miniSpecial}>
            <CardFace card={card} lang={lang} width={58} />
            <Text numberOfLines={1} style={styles.miniLabel}>
              {card.kind === 'number'
                ? t('cards.numberCard', {
                    color: t(`cards.${card.color}`),
                    value: card.value,
                  })
                : t(`cards.${card.action}`)}
            </Text>
          </View>
        ))}
      </View>
    );
  }
  return (
    <View style={styles.sheshArtwork}>
      <MaterialCommunityIcons name="cards-outline" size={38} color={colors.textPrimary} />
      <MaterialCommunityIcons name="arrow-right" size={24} color={colors.gold} />
      <View style={styles.sheshButton}>
        <Text style={styles.sheshText}>{t('game.shesh')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.bgDeep },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  brand: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '700' },
  skip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  skipText: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  panel: { width: '100%', maxWidth: 520, alignSelf: 'center' },
  panelContent: { minHeight: 490, alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing.xl },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl, fontWeight: '800', textAlign: 'center' },
  body: { color: colors.textSecondary, fontFamily: typography.fontFamilyBn, fontSize: typography.sizes.md, lineHeight: 27, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.textMuted },
  activeDot: { width: 22, backgroundColor: colors.gold },
  next: { width: '100%', marginTop: spacing.sm },
  goalArtwork: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  zero: { width: 68, height: 100, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.gold, borderRadius: 14, backgroundColor: 'rgba(242,193,78,0.1)' },
  zeroText: { color: colors.gold, fontFamily: typography.fontFamilyEn, fontSize: typography.sizes.lg, fontWeight: '800' },
  cardsRow: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  miniSpecial: { alignItems: 'center', gap: spacing.xs },
  miniLabel: { maxWidth: 76, color: colors.textSecondary, fontFamily: typography.fontFamilyBn, fontSize: 10 },
  sheshArtwork: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.xl },
  sheshButton: { paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: 999, backgroundColor: colors.gold },
  sheshText: { color: colors.bgDeep, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '800' },
});
