import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function GoalBanner({ handCount }: { handCount: number }) {
  const { t } = useTranslation();
  const lastCard = handCount === 1;
  const closeToWin = handCount > 1 && handCount <= 3;
  const message = lastCard
    ? t('game.goalLastCard')
    : closeToWin
      ? t('game.goalAlmostThere', { n: handCount })
      : t('game.goalHandCount', { n: handCount });

  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <MaterialCommunityIcons
        name="target"
        size={16}
        color={lastCard ? colors.danger : closeToWin ? colors.gold : colors.textMuted}
      />
      <Text style={styles.goal}>{t('game.goalHint')}</Text>
      <Text
        numberOfLines={1}
        style={[
          styles.count,
          closeToWin && styles.almost,
          lastCard && styles.lastCard,
        ]}
      >
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  goal: {
    color: colors.textSecondary,
    fontFamily: typography.fontFamilyBn,
    fontSize: 10,
  },
  count: {
    color: colors.textMuted,
    fontFamily: typography.fontFamilyBn,
    fontSize: 10,
  },
  almost: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontWeight: '700' },
  lastCard: { color: colors.danger, fontFamily: typography.fontFamilyBnBold, fontWeight: '700' },
});
