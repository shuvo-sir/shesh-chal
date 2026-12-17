import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLOR_META, type Card, type CardColor } from '@shesh-chal/shared';
import { CardFace } from '../card/CardFace';
import { CardBack } from '../card/CardBack';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface Props {
  drawCount: number;
  topDiscard: Card;
  activeColor: CardColor;
  canDraw: boolean;
  lang: string;
  onDraw: () => void;
}

export function DrawDiscardPile({
  drawCount,
  topDiscard,
  activeColor,
  canDraw,
  lang,
  onDraw,
}: Props) {
  const colorMeta = COLOR_META[activeColor];
  return (
    <View style={styles.wrap}>
      <View style={styles.piles}>
        <Pressable
          onPress={canDraw ? onDraw : undefined}
          disabled={!canDraw}
          style={[styles.pile, canDraw && styles.pileActive]}
        >
          <View style={styles.stackWrap}>
            <CardBack width={80} />
            {canDraw && (
              <View style={styles.tapHint}>
                <Text style={styles.tapHintText}>
                  {lang === 'bn' ? 'টোলো' : 'DRAW'}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.countLabel}>
            {lang === 'bn' ? 'তুলো' : 'Draw'} · {drawCount}
          </Text>
        </Pressable>
        <View style={styles.pile}>
          <CardFace card={topDiscard} lang={lang} width={80} />
          <Text style={styles.countLabel}>
            {lang === 'bn' ? 'ফেলা' : 'Discard'}
          </Text>
        </View>
      </View>
      <View style={[styles.activeColor, { backgroundColor: colorMeta.hex, borderColor: colorMeta.hex }]}>
        <Text style={styles.activeColorText}>
          {lang === 'bn' ? colorMeta.bn : colorMeta.en}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  piles: { flexDirection: 'row', gap: spacing.lg, alignItems: 'center' },
  pile: { alignItems: 'center' },
  pileActive: { opacity: 1 },
  stackWrap: { position: 'relative' },
  tapHint: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 10 },
  tapHintText: { color: '#FFF', fontWeight: '800', fontSize: 14, letterSpacing: 1 },
  countLabel: { marginTop: 4, color: colors.textSecondary, fontSize: typography.sizes.xs, fontFamily: typography.fontFamilyEn },
  activeColor: { marginTop: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, borderRadius: 999, borderWidth: 2 },
  activeColorText: { color: '#FFFFFF', fontSize: typography.sizes.sm, fontFamily: typography.fontFamilyBnBold, fontWeight: '700' },
});
