import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLOR_META, type Card, type CardColor } from '@shesh-chal/shared';
import { useTranslation } from 'react-i18next';
import { useResponsive } from '../../hooks/useResponsive';
import { triggerFeedback } from '../../services/feedback';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { CardFace } from '../card/CardFace';
import { CardBack } from '../card/CardBack';

interface Props {
  drawCount: number;
  topDiscard: Card;
  activeColor: CardColor;
  canDraw: boolean;
  lang: string;
  onDraw: () => void;
}

function DrawDiscardPileComponent({
  drawCount,
  topDiscard,
  activeColor,
  canDraw,
  lang,
  onDraw,
}: Props) {
  const { t } = useTranslation();
  const { cardWidth } = useResponsive();
  const pileWidth = Math.round(cardWidth * 1.04);
  const colorMeta = COLOR_META[activeColor];
  const movement = useRef(new Animated.Value(0)).current;
  const previousCount = useRef(drawCount);

  useEffect(() => {
    if (previousCount.current === drawCount) return;
    previousCount.current = drawCount;
    Animated.sequence([
      Animated.timing(movement, {
        toValue: 1,
        duration: 110,
        useNativeDriver: true,
      }),
      Animated.spring(movement, {
        toValue: 0,
        useNativeDriver: true,
        damping: 12,
        stiffness: 180,
      }),
    ]).start();
  }, [drawCount, movement]);

  return (
    <View style={styles.wrap}>
      <View style={styles.piles}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('game.draw')} · ${t('game.cardCount', { count: drawCount })}`}
          accessibilityState={{ disabled: !canDraw }}
          onPress={() => {
            if (!canDraw) return;
            triggerFeedback('draw', 'medium');
            onDraw();
          }}
          disabled={!canDraw}
          style={({ pressed }) => [
            styles.pile,
            canDraw && styles.pileActive,
            pressed && canDraw && styles.pressed,
          ]}
        >
          <View style={styles.stackWrap}>
            <Animated.View
              style={{
                transform: [
                  {
                    translateY: movement.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -8],
                    }),
                  },
                ],
              }}
            >
              <CardBack width={pileWidth} />
            </Animated.View>
            {canDraw ? (
              <View style={styles.tapHint}>
                <Text style={styles.tapHintText}>{t('game.draw')}</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.countLabel}>
            {t('game.draw')} · {drawCount}
          </Text>
        </Pressable>
        <View style={styles.pile}>
          <CardFace card={topDiscard} lang={lang} width={pileWidth} />
          <Text style={styles.countLabel}>{t('game.discard')}</Text>
        </View>
      </View>
      <View
        accessibilityLabel={t('game.activeColor', { color: t(`cards.${activeColor}`) })}
        style={[
          styles.activeColor,
          { backgroundColor: colorMeta.hex, borderColor: colorMeta.hex },
        ]}
      >
        <Text style={styles.activeColorText}>
          {t(`cards.${activeColor}`)}
        </Text>
      </View>
    </View>
  );
}

export const DrawDiscardPile = React.memo(DrawDiscardPileComponent);

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  piles: { flexDirection: 'row', gap: spacing.lg, alignItems: 'center' },
  pile: { alignItems: 'center' },
  pileActive: { opacity: 1 },
  pressed: { transform: [{ scale: 0.96 }] },
  stackWrap: { position: 'relative' },
  tapHint: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 10,
  },
  tapHintText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
    letterSpacing: 1,
  },
  countLabel: {
    marginTop: 4,
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontFamily: typography.fontFamilyEn,
  },
  activeColor: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    borderWidth: 2,
  },
  activeColorText: {
    color: '#FFFFFF',
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamilyBnBold,
    fontWeight: '700',
  },
});
