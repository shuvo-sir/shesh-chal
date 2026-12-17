import { StyleSheet, Text, View } from 'react-native';
import type { PlayerState } from '@shesh-chal/engine';
import { CardBack } from '../card/CardBack';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function OpponentSeat({
  player,
  isCurrent,
}: {
  player: PlayerState;
  isCurrent: boolean;
}) {
  return (
    <View style={[styles.wrap, isCurrent && styles.current]}>
      <Text style={styles.name} numberOfLines={1}>{player.name}</Text>
      <View style={styles.stack}>
        {Array.from({ length: Math.min(player.hand.length, 5) }).map((_, index) => (
          <View key={index} style={index > 0 ? { marginLeft: -34 } : undefined}>
            <CardBack width={40} />
          </View>
        ))}
      </View>
      <Text style={styles.count}>{player.hand.length}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', padding: spacing.sm, borderRadius: 12, minWidth: 100, backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: 'transparent' },
  current: { borderColor: colors.accent, backgroundColor: 'rgba(242,193,78,0.1)' },
  name: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm, fontWeight: '700', marginBottom: 4 },
  stack: { flexDirection: 'row', height: 46, alignItems: 'center' },
  count: { color: colors.accent, fontFamily: typography.fontFamilyEn, fontSize: typography.sizes.md, fontWeight: '700', marginTop: 4 },
});
