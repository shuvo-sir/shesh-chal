import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import type { CardColor } from '@shesh-chal/shared';

interface CardMotifProps {
  color: CardColor | 'wild';
  action?: string;
  width: number;
}

const motifColors: Record<CardColor, string> = {
  red: '#B91C1C',
  blue: '#1D4ED8',
  green: '#15803D',
  yellow: '#A16207',
};

function CardMotif({ color, action, width }: CardMotifProps) {
  const motifWidth = Math.round(width * 0.72);
  const strokeWidth = color === 'wild' ? 4 : 5;

  return (
    <Svg
      pointerEvents="none"
      width={motifWidth}
      height={motifWidth}
      viewBox="0 0 100 100"
      style={styles.motif}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {color === 'wild' ? (
        <>
          <Path
            d="M50 10 A40 40 0 0 1 90 50"
            fill="none"
            stroke={motifColors.red}
            strokeWidth={strokeWidth}
          />
          <Path
            d="M90 50 A40 40 0 0 1 50 90"
            fill="none"
            stroke={motifColors.blue}
            strokeWidth={strokeWidth}
          />
          <Path
            d="M50 90 A40 40 0 0 1 10 50"
            fill="none"
            stroke={motifColors.green}
            strokeWidth={strokeWidth}
          />
          <Path
            d="M10 50 A40 40 0 0 1 50 10"
            fill="none"
            stroke={motifColors.yellow}
            strokeWidth={strokeWidth}
          />
          <Polygon points="50,28 56,43 72,44 60,54 64,70 50,61 36,70 40,54 28,44 44,43" fill="#7C3AED" opacity={0.8} />
        </>
      ) : color === 'red' ? (
        <>
          <Path d="M18 72 V48 L34 34 L50 48 L66 34 L82 48 V72" fill="none" stroke={motifColors.red} strokeWidth={strokeWidth} strokeLinejoin="round" />
          <Path d="M30 72 V58 H70 V72 M22 82 H78" fill="none" stroke={motifColors.red} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Circle cx="50" cy="27" r="5" fill={motifColors.red} />
        </>
      ) : color === 'blue' ? (
        <>
          <Path d="M15 38 C28 25 38 51 51 38 S74 25 86 38" fill="none" stroke={motifColors.blue} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Path d="M15 55 C28 42 38 68 51 55 S74 42 86 55" fill="none" stroke={motifColors.blue} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Path d="M24 72 L75 72 L66 82 H34 Z M50 30 V68 M51 32 L69 54 H51 Z" fill="none" stroke={motifColors.blue} strokeWidth={strokeWidth} strokeLinejoin="round" />
        </>
      ) : color === 'green' ? (
        <>
          <Path d="M12 76 Q32 42 50 67 Q67 38 88 76" fill="none" stroke={motifColors.green} strokeWidth={strokeWidth} strokeLinecap="round" />
          <Path d="M20 84 H80 M50 28 V60 M37 42 L50 28 L63 42" fill="none" stroke={motifColors.green} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="30" cy="34" r="8" fill={motifColors.green} opacity={0.82} />
          <Circle cx="70" cy="34" r="8" fill={motifColors.green} opacity={0.82} />
        </>
      ) : (
        <>
          <Circle cx="30" cy="68" r="12" fill="none" stroke={motifColors.yellow} strokeWidth={strokeWidth} />
          <Circle cx="70" cy="68" r="12" fill="none" stroke={motifColors.yellow} strokeWidth={strokeWidth} />
          <Path d="M19 54 H77 L66 40 H37 L27 54 M49 40 V25 H68 V40 M35 54 V65 M65 54 V65" fill="none" stroke={motifColors.yellow} strokeWidth={strokeWidth} strokeLinejoin="round" />
          <Rect x="44" y="29" width="12" height="8" rx="2" fill={motifColors.yellow} opacity={0.8} />
        </>
      )}
      {action === 'reverse' ? (
        <Path d="M35 90 H65 M65 90 L58 84 M65 90 L58 96 M65 10 H35 M35 10 L42 4 M35 10 L42 16" stroke="#111827" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : action === 'skip' ? (
        <>
          <Circle cx="50" cy="50" r="20" fill="none" stroke="#111827" strokeWidth="4" />
          <Path d="M36 64 L64 36" stroke="#111827" strokeWidth="5" strokeLinecap="round" />
        </>
      ) : action === 'draw2' ? (
        <>
          <Path d="M33 50 H67 M50 33 V67 M58 28 H78 M68 18 V38" stroke="#111827" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : action === 'handswap' ? (
        <>
          <Path d="M22 44 H72 L62 34 M72 44 L62 54 M78 62 H28 L38 52 M28 62 L38 72" stroke="#111827" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : action === 'storm' ? (
        <Path d="M61 24 L42 53 H57 L39 78 L69 45 H53 Z" fill="#111827" opacity="0.82" />
      ) : action === 'riddle' ? (
        <>
          <Path d="M39 39 C39 25 62 25 62 40 C62 49 50 51 50 60" fill="none" stroke="#111827" strokeWidth="5" strokeLinecap="round" />
          <Circle cx="50" cy="72" r="3" fill="#111827" />
        </>
      ) : null}
    </Svg>
  );
}

const styles = StyleSheet.create({
  motif: {
    position: 'absolute',
    alignSelf: 'center',
    top: '26%',
    opacity: 0.34,
  },
});

export default React.memo(CardMotif);
