import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { triggerFeedback } from '../../services/feedback';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function SecondaryButton({
  label,
  subtitle,
  icon,
  onPress,
  disabled = false,
}: {
  label: string;
  subtitle?: string;
  icon: IconName;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${label}. ${subtitle}` : label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        triggerFeedback('click', 'light');
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <MaterialCommunityIcons name={icon} size={25} color={colors.gold} />
      <View style={styles.copy}>
        <Text style={styles.label}>{label}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <MaterialCommunityIcons
        name="chevron-right"
        size={22}
        color={colors.textMuted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.glass,
  },
  copy: { flex: 1, gap: 2 },
  label: {
    color: colors.textPrimary,
    fontFamily: typography.fontFamilyBnBold,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textSecondary,
    fontFamily: typography.fontFamilyBn,
    fontSize: typography.sizes.xs,
  },
  disabled: { opacity: 0.45 },
  pressed: { transform: [{ scale: 0.99 }], backgroundColor: colors.glassStrong },
});
