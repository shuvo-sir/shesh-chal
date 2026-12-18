import React from 'react';
import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';

export function TableBackground() {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={['#101D26', '#102B27', '#09151B']}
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
        <Path
          d="M-80 250 C50 110 350 110 480 250 M-80 550 C50 690 350 690 480 550"
          fill="none"
          stroke="#A3C9A8"
          strokeWidth="1.5"
          opacity="0.08"
        />
        <Circle cx="200" cy="400" r="152" fill="none" stroke="#F2C14E" strokeWidth="1" opacity="0.08" />
        <Circle cx="200" cy="400" r="178" fill="none" stroke="#F2C14E" strokeWidth="1" opacity="0.06" />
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
      </Svg>
    </LinearGradient>
  );
}
