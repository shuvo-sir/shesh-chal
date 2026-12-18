import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLOR_META, type Card } from '@shesh-chal/shared';
import { useTranslation } from 'react-i18next';
import { useResponsive } from '../../hooks/useResponsive';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import CardMotif from './CardMotif';

const BN_NUMBERS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

interface Props {
  card: Card;
  lang: string;
  width?: number;
  dimmed?: boolean;
  highlighted?: boolean;
}

function cardSymbol(card: Card, lang: string): string {
  if (card.kind === 'number') {
    return lang === 'bn'
      ? BN_NUMBERS[card.value] ?? String(card.value)
      : String(card.value);
  }
  if (card.kind === 'action') {
    if (card.action === 'reverse') return '⇄';
    if (card.action === 'skip') return '⊘';
    return '+2';
  }
  if (card.action === 'handswap') return '⇆';
  if (card.action === 'storm') return '≋';
  return '?';
}

function actionKey(card: Card): string {
  if (card.kind === 'action') {
    return card.action === 'draw2' ? 'drawTwo' : card.action;
  }
  if (card.kind === 'wild') return card.action;
  return '';
}

function CardFaceComponent({
  card,
  lang,
  width: requestedWidth,
  dimmed = false,
  highlighted = false,
}: Props) {
  const { t } = useTranslation();
  const { cardWidth: responsiveCardWidth } = useResponsive();
  const width = requestedWidth ?? responsiveCardWidth;
  const height = Math.round(width * 1.48);
  const bg = card.kind === 'wild' ? colors.bgDeep2 : COLOR_META[card.color].hex;
  const fg =
    card.kind === 'wild' || card.color !== 'yellow'
      ? '#FFFFFF'
      : '#1A1A1A';
  const symbol = cardSymbol(card, lang);
  const colorLabel = card.kind === 'wild' ? t('cards.wild') : t(`cards.${card.color}`);
  const description =
    card.kind === 'number'
      ? t('cards.numberCard', { color: colorLabel, value: symbol })
      : t('cards.played', {
          card: `${colorLabel} ${t(`cards.${actionKey(card)}`)}`,
        });

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={description}
      style={[
        styles.card,
        { width, height, backgroundColor: bg },
        highlighted && styles.highlighted,
        dimmed && styles.dimmed,
      ]}
    >
      {card.kind === 'wild' ? (
        <View style={styles.wildBar}>
          {['#E53935', '#2475D5', '#219B59', '#E8AC16'].map((color) => (
            <View key={color} style={[styles.segment, { backgroundColor: color }]} />
          ))}
        </View>
      ) : null}
      <CardMotif
        color={card.kind === 'wild' ? 'wild' : card.color}
        action={card.kind === 'number' ? undefined : card.action}
        width={width}
      />
      <Text style={[styles.cornerTop, { color: fg, fontSize: width * 0.19 }]}>
        {symbol}
      </Text>
      <Text style={[styles.center, { color: fg, fontSize: width * 0.46 }]}>
        {symbol}
      </Text>
      <Text style={[styles.cornerBottom, { color: fg, fontSize: width * 0.19 }]}>
        {symbol}
      </Text>
    </View>
  );
}

export const CardFace = React.memo(CardFaceComponent);

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  highlighted: {
    borderColor: colors.accent,
    borderWidth: 3,
  },
  dimmed: {
    opacity: 0.56,
  },
  wildBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    flexDirection: 'row',
  },
  segment: { flex: 1, height: 6 },
  cornerTop: {
    position: 'absolute',
    top: 8,
    left: 8,
    fontWeight: '700',
    fontFamily: typography.fontFamilyBnBold,
  },
  cornerBottom: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    fontWeight: '700',
    fontFamily: typography.fontFamilyBnBold,
    transform: [{ rotate: '180deg' }],
  },
  center: { fontWeight: '700', fontFamily: typography.fontFamilyBnBold },
});
