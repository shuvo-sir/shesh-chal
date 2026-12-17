import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Card, CardColor } from '@shesh-chal/shared';
import { isCardLegal } from '@shesh-chal/engine';
import { useTranslation } from 'react-i18next';
import { CardFace } from './CardFace';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface Props {
  cards: Card[];
  topDiscard: Card;
  activeColor: CardColor;
  canPlay: boolean;
  lang: string;
  onPlay: (card: Card) => void;
}

export function CardHand({
  cards,
  topDiscard,
  activeColor,
  canPlay,
  lang,
  onPlay,
}: Props) {
  const { t } = useTranslation();
  const cardWidth = 76;
  const overlap = -Math.round(cardWidth * 0.55);
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {cards.map((card, index) => {
          const legal = canPlay && isCardLegal(card, topDiscard, activeColor);
          return (
            <Pressable
              key={card.id}
              onPress={() => {
                if (legal) onPlay(card);
              }}
              disabled={!legal}
              style={[
                styles.slot,
                index > 0 && { marginLeft: overlap },
                legal && styles.legal,
                !legal && styles.dim,
              ]}
            >
              <CardFace card={card} lang={lang} width={cardWidth} />
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.hint}>
        {canPlay ? '🟢' : '⏳'} {cards.length} {t('game.cards')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md, alignItems: 'center' },
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end' },
  slot: { marginBottom: spacing.xs },
  legal: { transform: [{ translateY: -8 }] },
  dim: { opacity: 0.45 },
  hint: { marginTop: spacing.sm, color: colors.textSecondary, fontSize: typography.sizes.xs, fontFamily: typography.fontFamilyEn },
});
