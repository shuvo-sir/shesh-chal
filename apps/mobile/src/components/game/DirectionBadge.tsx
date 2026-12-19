import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function DirectionBadge({ direction }: { direction: 1 | -1 }) {
  const { t } = useTranslation();
  const scale = useRef(new Animated.Value(1)).current;
  const previous = useRef(direction);

  useEffect(() => {
    if (previous.current === direction) return;
    previous.current = direction;
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.18, duration: 130, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 18 }),
    ]).start();
  }, [direction, scale]);

  return (
    <Animated.View
      accessibilityLabel={
        direction === 1 ? t('game.directionForward') : t('game.directionBackward')
      }
      style={[styles.badge, { transform: [{ scale }] }]}
    >
      <Text style={styles.arrow}>{direction === 1 ? '→' : '←'}</Text>
      <Text numberOfLines={1} style={styles.label}>
        {direction === 1 ? t('gameFeed.clockwise') : t('gameFeed.counterClockwise')}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    maxWidth: '52%',
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: 999,
    backgroundColor: 'rgba(242,193,78,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(242,193,78,0.32)',
  },
  arrow: { color: colors.gold, fontSize: typography.sizes.md, fontWeight: '700' },
  label: { color: colors.textSecondary, fontFamily: typography.fontFamilyBn, fontSize: 10 },
});
