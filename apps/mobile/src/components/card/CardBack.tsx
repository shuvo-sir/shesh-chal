import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

export function CardBack({ width = 56 }: { width?: number }) {
  const height = Math.round(width * 1.5);
  return (
    <View style={[styles.card, { width, height }]}>
      <View style={styles.inner}>
        <Text style={[styles.logo, { fontSize: width * 0.28 }]}>শেষ</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 10,
    backgroundColor: colors.bgElevated,
    borderWidth: 2,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  inner: {
    flex: 1,
    width: '76%',
    marginVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgDeep2,
  },
  logo: {
    fontFamily: typography.fontFamilyBnBold,
    fontWeight: '700',
    color: colors.accent,
  },
});
