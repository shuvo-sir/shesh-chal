import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { triggerFeedback } from '../../services/feedback';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function PrimaryButton({
  label,
  onPress,
  icon,
  disabled = false,
  loading = false,
  loadingLabel,
  accessibilityLabel,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { t } = useTranslation();
  const unavailable = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: unavailable, busy: loading }}
      disabled={unavailable}
      onPress={() => {
        triggerFeedback('click', 'light');
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        style,
        unavailable && styles.disabled,
        pressed && !unavailable && styles.pressed,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="small" color={colors.bgDeep} />
        ) : icon ? (
          <MaterialCommunityIcons name={icon} size={21} color={colors.bgDeep} />
        ) : null}
        <Text style={styles.label}>
          {loading ? loadingLabel ?? t('ui.loading') : label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: colors.gold,
    shadowColor: colors.gold,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5,
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: {
    color: colors.bgDeep,
    fontFamily: typography.fontFamilyBnBold,
    fontSize: typography.sizes.md,
    fontWeight: '800',
    textAlign: 'center',
  },
  disabled: { opacity: 0.45, shadowOpacity: 0 },
  pressed: { transform: [{ scale: 0.98 }] },
});
