import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Card } from '@shesh-chal/shared';
import { CardFace } from '../src/components/card/CardFace';
import { ScreenBackground } from '../src/components/game/TableBackground';
import { GlassPanel } from '../src/components/ui/GlassPanel';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

const SAMPLE_CARDS: Card[] = [
  { id: 'rules-red-six', kind: 'number', color: 'red', value: 6 },
  { id: 'rules-red-eight', kind: 'number', color: 'red', value: 8 },
  { id: 'rules-blue-six', kind: 'number', color: 'blue', value: 6 },
  { id: 'rules-green-three', kind: 'number', color: 'green', value: 3 },
];

const SPECIAL_CARDS: Array<{
  card: Card;
  title: string;
  description: string;
}> = [
  {
    card: { id: 'rules-skip', kind: 'action', color: 'red', action: 'skip' },
    title: 'rules.skip',
    description: 'rules.skipDescription',
  },
  {
    card: { id: 'rules-reverse', kind: 'action', color: 'blue', action: 'reverse' },
    title: 'rules.reverse',
    description: 'rules.reverseDescription',
  },
  {
    card: { id: 'rules-draw2', kind: 'action', color: 'green', action: 'draw2' },
    title: 'rules.drawTwo',
    description: 'rules.drawTwoDescription',
  },
  {
    card: { id: 'rules-handswap', kind: 'wild', action: 'handswap' },
    title: 'rules.handSwap',
    description: 'rules.handSwapDescription',
  },
  {
    card: { id: 'rules-storm', kind: 'wild', action: 'storm' },
    title: 'rules.storm',
    description: 'rules.stormDescription',
  },
  {
    card: { id: 'rules-riddle', kind: 'wild', action: 'riddle' },
    title: 'rules.riddle',
    description: 'rules.riddleDescription',
  },
];

export default function RulesScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenBackground variant="arena" />
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
          style={styles.back}
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('rules.title')}</Text>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <GlassPanel style={styles.goalPanel} contentStyle={styles.goalContent}>
          <CardFace card={SAMPLE_CARDS[0]!} lang={i18n.language} width={58} />
          <View style={styles.copy}>
            <Text style={styles.goalTitle}>{t('rules.goalTitle')}</Text>
            <Text style={styles.body}>{t('rules.goalBody')}</Text>
          </View>
        </GlassPanel>

        <RuleSection title={t('rules.matchTitle')}>
          <Text style={styles.body}>{t('rules.matchBody')}</Text>
          <View style={styles.sampleRow}>
            {SAMPLE_CARDS.map((card, index) => (
              <View key={card.id} style={styles.sample}>
                {index > 0 ? (
                  <MaterialCommunityIcons
                    name={index === 3 ? 'close-circle' : 'check-circle'}
                    size={15}
                    color={index === 3 ? colors.danger : colors.success}
                  />
                ) : (
                  <Text style={styles.sampleLabel}>{t('rules.discard')}</Text>
                )}
                <CardFace
                  card={card}
                  lang={i18n.language}
                  width={46}
                  highlighted={index > 0 && index < 3}
                  dimmed={index === 3}
                />
                <Text numberOfLines={1} style={styles.sampleLabel}>
                  {index === 0
                    ? t('rules.discard')
                    : index === 1
                      ? t('rules.sameColor')
                      : index === 2
                        ? t('rules.sameNumber')
                        : t('rules.notMatch')}
                </Text>
              </View>
            ))}
          </View>
        </RuleSection>

        <RuleSection title={t('rules.specialsTitle')}>
          <View style={styles.specialGrid}>
            {SPECIAL_CARDS.map((item) => (
              <View key={item.card.id} style={styles.specialCell}>
                <CardFace card={item.card} lang={i18n.language} width={48} />
                <View style={styles.copy}>
                  <Text style={styles.specialTitle}>{t(item.title)}</Text>
                  <Text style={styles.body}>{t(item.description)}</Text>
                </View>
              </View>
            ))}
          </View>
        </RuleSection>

        <RuleSection title={t('rules.wildTitle')}>
          <View style={styles.inline}>
            <CardFace
              card={{ id: 'rules-wild-sample', kind: 'wild', action: 'riddle' }}
              lang={i18n.language}
              width={48}
            />
            <Text style={[styles.body, styles.flex]}>{t('rules.wildBody')}</Text>
          </View>
        </RuleSection>

        <RuleSection title={t('rules.drawTitle')}>
          <View style={styles.inline}>
            <MaterialCommunityIcons name="cards-outline" size={30} color={colors.gold} />
            <Text style={[styles.body, styles.flex]}>{t('rules.drawBody')}</Text>
          </View>
        </RuleSection>

        <RuleSection title={t('rules.sheshTitle')}>
          <View style={styles.inline}>
            <View style={styles.sheshSample}>
              <Text style={styles.sheshText}>{t('game.shesh')}</Text>
            </View>
            <Text style={[styles.body, styles.flex]}>{t('rules.sheshBody')}</Text>
          </View>
        </RuleSection>

        <RuleSection title={t('rules.winTitle')}>
          <Text style={styles.body}>{t('rules.winBody')}</Text>
        </RuleSection>
      </ScrollView>
    </SafeAreaView>
  );
}

function RuleSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <GlassPanel style={styles.section} contentStyle={styles.sectionContent}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.bgDeep },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  back: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.glass },
  headerTitle: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl, fontWeight: '800' },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', gap: spacing.md, padding: spacing.md, paddingBottom: spacing.xxl },
  goalPanel: { borderColor: colors.gold, backgroundColor: 'rgba(242,193,78,0.12)' },
  goalContent: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  copy: { flex: 1, minWidth: 0 },
  goalTitle: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '800' },
  body: { color: colors.textSecondary, fontFamily: typography.fontFamilyBn, fontSize: typography.sizes.sm, lineHeight: 23 },
  section: { width: '100%' },
  sectionContent: { gap: spacing.sm, padding: spacing.md },
  sectionTitle: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '700' },
  sampleRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xs, paddingTop: spacing.sm },
  sample: { flex: 1, alignItems: 'center', gap: spacing.xs },
  sampleLabel: { color: colors.textMuted, fontFamily: typography.fontFamilyBn, fontSize: 9, textAlign: 'center' },
  specialGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  specialCell: { width: '48%', minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  specialTitle: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm, fontWeight: '700' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  sheshSample: { minWidth: 84, alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 999, backgroundColor: colors.gold },
  sheshText: { color: colors.bgDeep, fontFamily: typography.fontFamilyBnBold, fontWeight: '800' },
});
