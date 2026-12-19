import React from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Easing,
} from 'react-native';
import { useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Card, CardColor } from '@shesh-chal/shared';
import { isCardLegal } from '@shesh-chal/engine';
import { useTranslation } from 'react-i18next';
import { useResponsive } from '../../hooks/useResponsive';
import { triggerFeedback } from '../../services/feedback';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { CardFace } from './CardFace';

interface Props {
  cards: Card[];
  topDiscard: Card;
  activeColor: CardColor;
  canPlay: boolean;
  lang: string;
  onPlay: (card: Card) => void;
  onIllegalTap?: (card: Card) => void;
}

type CardHandSound = 'play' | 'reverse' | 'skip' | 'flip' | 'storm' | 'click';

function soundForCard(card: Card): CardHandSound {
  if (card.kind === 'action' && card.action === 'reverse') return 'reverse';
  if (card.kind === 'action' && card.action === 'skip') return 'skip';
  if (card.kind === 'wild' && card.action === 'handswap') return 'flip';
  if (card.kind === 'wild' && card.action === 'storm') return 'storm';
  if (card.kind === 'wild' && card.action === 'riddle') return 'click';
  return 'play';
}

function CardHandComponent({
  cards,
  topDiscard,
  activeColor,
  canPlay,
  lang,
  onPlay,
  onIllegalTap,
}: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, cardWidth, overlapFor, horizontalPadding } = useResponsive();
  const overlap = overlapFor(cards.length, width - horizontalPadding * 2);

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(spacing.md, insets.bottom + spacing.xs) }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.row,
          { paddingHorizontal: horizontalPadding },
        ]}
        style={{ maxWidth: width }}
      >
        {cards.map((card, index) => {
          const legal = canPlay && isCardLegal(card, topDiscard, activeColor);
          const dimmed = canPlay && !legal;

          return (
            <CardHandItem
              key={card.id}
              card={card}
              lang={lang}
              width={cardWidth}
              dimmed={dimmed}
              playable={canPlay ? legal : undefined}
              canPlay={canPlay}
              legal={legal}
              marginLeft={index > 0 ? -overlap : 0}
              onPlay={onPlay}
              onIllegalTap={onIllegalTap}
            />
          );
        })}
      </ScrollView>
      <View
        accessibilityLiveRegion="polite"
        style={[styles.hint, { maxWidth: width - horizontalPadding * 2 }]}
      >
        <View style={[styles.turnDot, canPlay ? styles.turnActive : styles.turnWaiting]} />
        <Text style={styles.hintText}>{t('game.cardCount', { count: cards.length })}</Text>
      </View>
    </View>
  );
}

export function CardHandItem({
  card,
  lang,
  width,
  dimmed,
  playable,
  canPlay,
  legal,
  marginLeft,
  onPlay,
  onIllegalTap,
  feedbackSound,
}: {
  card: Card;
  lang: string;
  width: number;
  dimmed: boolean;
  playable?: boolean;
  canPlay: boolean;
  legal: boolean;
  marginLeft: number;
  onPlay: (card: Card) => void;
  onIllegalTap?: (card: Card) => void;
  feedbackSound?: CardHandSound;
}) {
  const { t } = useTranslation();
  const lift = useRef(new Animated.Value(0)).current;
  const [busy, setBusy] = useState(false);
  const colorLabel = card.kind === 'wild' ? t('cards.wild') : t(`cards.${card.color}`);
  const cardLabel = card.kind === 'number'
    ? t('cards.numberCard', { color: colorLabel, value: card.value })
    : t('cards.played', {
        card: `${colorLabel} ${t(`cards.${card.kind === 'action' && card.action === 'draw2' ? 'drawTwo' : card.action}`)}`,
      });
  const accessibleLabel = [
    cardLabel,
    playable === undefined
      ? null
      : t(playable ? 'cards.playable' : 'cards.unplayable'),
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Animated.View
      style={[
        styles.slot,
        { marginLeft },
        { transform: [{ translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }) }] },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibleLabel}
        accessibilityState={{ disabled: !canPlay || busy }}
        onPress={() => {
          if (!canPlay || busy) return;
          if (!legal) {
            triggerFeedback('error', 'warning');
            onIllegalTap?.(card);
            return;
          }
          triggerFeedback(feedbackSound ?? soundForCard(card), 'medium');
          setBusy(true);
          Animated.timing(lift, {
            toValue: 1,
            duration: 150,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start(({ finished }) => {
            if (finished) onPlay(card);
          });
        }}
        disabled={!canPlay || busy}
        style={styles.cardPressable}
      >
        <CardFace
          card={card}
          lang={lang}
          width={width}
          dimmed={dimmed}
          highlighted={legal}
          playable={playable}
        />
      </Pressable>
    </Animated.View>
  );
}

export const CardHand = React.memo(CardHandComponent);

const styles = StyleSheet.create({
  wrap: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    minWidth: '100%',
  },
  slot: { marginBottom: spacing.xs },
  cardPressable: { borderRadius: 12 },
  hint: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    justifyContent: 'center',
  },
  turnDot: { width: 8, height: 8, borderRadius: 4 },
  turnActive: { backgroundColor: colors.success },
  turnWaiting: { backgroundColor: colors.textMuted },
  hintText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontFamily: typography.fontFamilyEn,
    textAlign: 'center',
  },
});
