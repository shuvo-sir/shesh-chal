import { StyleSheet, Text, View } from 'react-native';
import { COLOR_META, type Card } from '@shesh-chal/shared';
import { typography } from '../../theme/typography';

const BN_NUMBERS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

interface Props {
  card: Card;
  lang: string;
  width?: number;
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

export function CardFace({ card, lang, width = 78 }: Props) {
  const height = Math.round(width * 1.5);
  const bg = card.kind === 'wild' ? '#1A1A2E' : COLOR_META[card.color].hex;
  const fg =
    card.kind === 'wild'
      ? '#FFFFFF'
      : card.color === 'yellow'
        ? '#1A1A1A'
        : '#FFFFFF';
  const symbol = cardSymbol(card, lang);
  return (
    <View style={[styles.card, { width, height, backgroundColor: bg }]}>
      {card.kind === 'wild' && (
        <View style={styles.wildBar}>
          {['#E53935', '#2475D5', '#219B59', '#E8AC16'].map((color) => (
            <View key={color} style={[styles.segment, { backgroundColor: color }]} />
          ))}
        </View>
      )}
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

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    elevation: 4,
  },
  wildBar: { position: 'absolute', top: 0, left: 0, right: 0, height: 6, flexDirection: 'row' },
  segment: { flex: 1, height: 6 },
  cornerTop: { position: 'absolute', top: 8, left: 8, fontWeight: '700', fontFamily: typography.fontFamilyBnBold },
  cornerBottom: { position: 'absolute', bottom: 8, right: 8, fontWeight: '700', fontFamily: typography.fontFamilyBnBold, transform: [{ rotate: '180deg' }] },
  center: { fontWeight: '700', fontFamily: typography.fontFamilyBnBold },
});
