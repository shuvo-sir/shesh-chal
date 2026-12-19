import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';

const BACKGROUNDS = {
  home: ['#0B1030', '#141039', '#21133E'],
  arena: ['#0B1030', '#102B27', '#09151B'],
  table: ['#101D26', '#102B27', '#09151B'],
  plain: ['#0B1030', '#111735', '#151A3A'],
} as const;

export function ScreenBackground({
  variant = 'home',
  children,
}: {
  variant?: keyof typeof BACKGROUNDS;
  children?: ReactNode;
}) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={BACKGROUNDS[variant]}
      locations={[0, 0.56, 1]}
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 800"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        {variant === 'table' || variant === 'arena' ? (
          <>
            <Path
              d="M-80 250 C50 110 350 110 480 250 M-80 550 C50 690 350 690 480 550"
              fill="none"
              stroke="#A3C9A8"
              strokeWidth="1.5"
              opacity="0.08"
            />
            <Circle
              cx="200"
              cy="400"
              r="152"
              fill="none"
              stroke="#F2C14E"
              strokeWidth="1"
              opacity="0.08"
            />
            <Circle
              cx="200"
              cy="400"
              r="178"
              fill="none"
              stroke="#F2C14E"
              strokeWidth="1"
              opacity="0.06"
            />
            {Array.from({ length: 10 }, (_, index) => (
              <Circle
                key={index}
                cx={42 + index * 36}
                cy={index % 2 === 0 ? 340 : 460}
                r="2"
                fill="#D9E7D7"
                opacity="0.18"
              />
            ))}
          </>
        ) : (
          <>
            <Circle
              cx="200"
              cy="190"
              r="150"
              fill="none"
              stroke="#FFD36A"
              strokeWidth="1"
              opacity="0.08"
            />
            <Circle
              cx="200"
              cy="190"
              r="184"
              fill="none"
              stroke="#FFD36A"
              strokeWidth="1"
              opacity="0.045"
            />
            <Path
              d="M-70 620 C80 520 320 520 470 620 M-70 700 C80 800 320 800 470 700"
              fill="none"
              stroke="#C7D0F5"
              strokeWidth="1"
              opacity="0.055"
            />
          </>
        )}
      </Svg>
    </LinearGradient>
  );
}

export function TableBackground() {
  return <ScreenBackground variant="table" />;
}
