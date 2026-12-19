import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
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
  const discardMovement = useRef(new Animated.Value(0)).current;
  const colorPulse = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const previousCount = useRef(drawCount);
  const previousDiscardId = useRef(topDiscard.id);
  const previousColor = useRef(activeColor);

  useEffect(() => {
    if (!canDraw) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 850, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 850, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [canDraw, pulse]);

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

  useEffect(() => {
    if (previousDiscardId.current === topDiscard.id) return;
    previousDiscardId.current = topDiscard.id;
    Animated.sequence([
      Animated.timing(discardMovement, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.spring(discardMovement, {
        toValue: 0,
        useNativeDriver: true,
        damping: 11,
        stiffness: 190,
      }),
    ]).start();
  }, [discardMovement, topDiscard.id]);

  useEffect(() => {
    if (previousColor.current === activeColor) return;
    previousColor.current = activeColor;
    Animated.sequence([
      Animated.timing(colorPulse, { toValue: 1, duration: 130, useNativeDriver: true }),
      Animated.spring(colorPulse, { toValue: 0, useNativeDriver: true, speed: 16 }),
    ]).start();
  }, [activeColor, colorPulse]);

  return (
    <View style={styles.wrap}>
      <View style={styles.piles}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('game.draw')} · ${t('game.cardCount', { count: drawCount })} · ${canDraw ? t('game.tapToDraw') : ''}`}
          accessibilityState={{ disabled: !canDraw }}
          onPress={() => {
            if (!canDraw) return;
            triggerFeedback('draw', 'medium');
            onDraw();
          }}
          disabled={!canDraw}
          style={({ pressed }) => [styles.pile, pressed && canDraw && styles.pressed]}
        >
          <View style={styles.stackWrap}>
            {canDraw ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.pulseRing,
                  {
                    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.95] }),
                    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1.1] }) }],
                  },
                ]}
              />
            ) : null}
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
          </View>
          <View style={styles.drawHint}>
            <MaterialCommunityIcons
              name={canDraw ? 'arrow-up-bold' : 'layers-outline'}
              size={16}
              color={canDraw ? colors.gold : colors.textMuted}
            />
            <Text style={[styles.countLabel, canDraw && styles.drawHintActive]}>
              {canDraw ? t('game.tapToDraw') : t('game.drawPileLabel')} · {drawCount}
            </Text>
          </View>
        </Pressable>
        <View style={styles.pile}>
          <View
            style={[
              styles.discardGlow,
              { borderColor: colorMeta.hex, shadowColor: colorMeta.hex },
            ]}
          >
            <Animated.View
              style={{
                transform: [
                  {
                    translateY: discardMovement.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -9],
                    }),
                  },
                  {
                    scale: discardMovement.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.05],
                    }),
                  },
                ],
              }}
            >
              <CardFace card={topDiscard} lang={lang} width={pileWidth} />
            </Animated.View>
          </View>
          <Text style={styles.countLabel}>
            {t('game.discardPileLabel')}
          </Text>
        </View>
      </View>
      <View style={styles.colorStatus} accessibilityLabel={t('game.activeColor', { color: t(`cards.${activeColor}`) })}>
        <Text style={styles.colorEyebrow}>{t('game.activeColorLabel')}</Text>
        <Animated.View
          style={[
            styles.activeColor,
            {
              borderColor: colorMeta.hex,
              opacity: colorPulse.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 0.62],
              }),
              transform: [
                {
                  scale: colorPulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.09],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={[styles.colorDot, { backgroundColor: colorMeta.hex }]} />
          <Text style={styles.activeColorText}>{t(`cards.${activeColor}`)}</Text>
        </Animated.View>
      </View>
    </View>
  );
}

export const DrawDiscardPile = React.memo(DrawDiscardPileComponent);

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  piles: { flexDirection: 'row', gap: spacing.lg, alignItems: 'center' },
  pile: { alignItems: 'center' },
  pressed: { transform: [{ scale: 0.96 }] },
  stackWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: '110%',
    height: '106%',
    borderRadius: 16,
    borderWidth: 3,
    borderColor: colors.gold,
    shadowColor: colors.gold,
    shadowRadius: 13,
    shadowOpacity: 0.65,
    elevation: 8,
  },
  drawHint: { minHeight: 24, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs },
  countLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontFamily: typography.fontFamilyEn,
    textAlign: 'center',
  },
  drawHintActive: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontWeight: '700' },
  discardGlow: {
    padding: 2,
    borderWidth: 2,
    borderRadius: 14,
    shadowOpacity: 0.58,
    shadowRadius: 11,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  colorStatus: { alignItems: 'center', marginTop: spacing.md, gap: spacing.xs },
  colorEyebrow: { color: colors.textMuted, fontFamily: typography.fontFamilyEn, fontSize: 9, letterSpacing: 1.4 },
  activeColor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  activeColorText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    fontFamily: typography.fontFamilyBnBold,
    fontWeight: '700',
  },
  colorDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.65)' },
});
