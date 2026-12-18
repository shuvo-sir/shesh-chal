import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useResponsive } from '../../hooks/useResponsive';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

function CardBackComponent({ width: requestedWidth }: { width?: number }) {
  const { t } = useTranslation();
  const { cardWidth } = useResponsive();
  const width = requestedWidth ?? Math.round(cardWidth * 0.78);
  const height = Math.round(width * 1.48);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('cards.faceDown')}
      style={[styles.card, { width, height }]}
    >
      <Svg
        pointerEvents="none"
        width={width * 0.78}
        height={height * 0.9}
        viewBox="0 0 100 140"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Path d="M12 12 H88 V128 H12 Z" fill="none" stroke={colors.accent} strokeWidth="2" />
        <Path d="M12 34 L50 54 L88 34 M12 106 L50 86 L88 106" fill="none" stroke={colors.accent} strokeWidth="1.5" opacity="0.62" />
        <Polygon points="50,44 62,70 50,96 38,70" fill="none" stroke={colors.accent} strokeWidth="2" />
        <Circle cx="50" cy="70" r="5" fill={colors.accent} />
        <Circle cx="20" cy="20" r="3" fill="#E53935" />
        <Circle cx="80" cy="20" r="3" fill="#2475D5" />
        <Circle cx="20" cy="120" r="3" fill="#219B59" />
        <Circle cx="80" cy="120" r="3" fill="#E8AC16" />
      </Svg>
      <Text style={[styles.logo, { fontSize: width * 0.21 }]}>শেষ</Text>
    </View>
  );
}

export const CardBack = React.memo(CardBackComponent);

const styles = StyleSheet.create({
  card: {
    borderRadius: 10,
    backgroundColor: colors.bgElevated,
    borderWidth: 2,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    elevation: 3,
  },
  logo: {
    position: 'absolute',
    fontFamily: typography.fontFamilyBnBold,
    fontWeight: '700',
    color: colors.accent,
    textShadowColor: colors.bgDeep2,
    textShadowRadius: 3,
  },
});
