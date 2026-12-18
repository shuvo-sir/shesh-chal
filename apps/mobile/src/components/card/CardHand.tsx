import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
}

function soundForCard(card: Card): 'play' | 'reverse' | 'skip' | 'flip' | 'storm' | 'click' {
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
}: Props) {
  const { t } = useTranslation();
  const { width, cardWidth, overlapFor, horizontalPadding } = useResponsive();
  const overlap = overlapFor(cards.length, width - horizontalPadding * 2);

  return (
    <View style={styles.wrap}>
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
          const colorName =
            card.kind === 'wild' ? t('cards.wild') : t(`cards.${card.color}`);
          const label =
            card.kind === 'number'
              ? t('cards.numberCard', {
                  color: colorName,
                  value: lang.startsWith('bn') && card.value < 10
                    ? ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'][card.value]
                    : card.value,
                })
              : t('cards.played', {
                  card: `${colorName} ${t(
                    `cards.${card.kind === 'action' && card.action === 'draw2' ? 'drawTwo' : card.action}`,
                  )}`,
                });

          return (
            <Pressable
              key={card.id}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ disabled: !canPlay }}
              onPress={() => {
                if (!canPlay) return;
                if (legal) {
                  triggerFeedback(soundForCard(card), 'medium');
                  onPlay(card);
                  return;
                }
                triggerFeedback('error', 'warning');
                Alert.alert(t('game.invalidMove'), t('game.cardNotPlayable'));
              }}
              disabled={!canPlay}
              style={[
                styles.slot,
                index > 0 && { marginLeft: -overlap },
                legal && styles.legal,
              ]}
            >
              <CardFace
                card={card}
                lang={lang}
                width={cardWidth}
                dimmed={dimmed}
              />
            </Pressable>
          );
        })}
      </ScrollView>
      <Text
        accessibilityLiveRegion="polite"
        style={[styles.hint, { maxWidth: width - horizontalPadding * 2 }]}
      >
        {canPlay ? '🟢' : '⏳'} {t('game.cardCount', { count: cards.length })}
      </Text>
    </View>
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
  legal: { transform: [{ translateY: -8 }] },
  hint: {
    marginTop: spacing.sm,
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontFamily: typography.fontFamilyEn,
    textAlign: 'center',
  },
});
