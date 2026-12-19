import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';

export function GlassPanel({
  children,
  onPress,
  style,
  contentStyle,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const content = onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={[styles.content, contentStyle]}
    >
      {children}
    </Pressable>
  ) : (
    <View style={[styles.content, contentStyle]}>{children}</View>
  );

  return (
    <LinearGradient
      colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.035)']}
      style={[styles.panel, style]}
    >
      {content}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  panel: {
    overflow: 'hidden',
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.glass,
  },
  content: {
    padding: spacing.lg,
  },
});
