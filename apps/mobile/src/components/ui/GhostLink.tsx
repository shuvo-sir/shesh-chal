import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { triggerFeedback } from '../../services/feedback';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function GhostLink({
  label,
  onPress,
  icon = 'arrow-left',
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        triggerFeedback('click', 'light');
        onPress();
      }}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <MaterialCommunityIcons name={icon} size={18} color={colors.gold} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  label: {
    color: colors.gold,
    fontFamily: typography.fontFamilyBnBold,
    fontSize: typography.sizes.sm,
  },
  pressed: { opacity: 0.72 },
});
