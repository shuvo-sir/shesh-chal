import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../theme/colors';

export type AppIconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function IconBadge({
  name,
  size = 52,
  iconSize = 25,
  color = colors.gold,
  backgroundColor = 'rgba(242,193,78,0.12)',
}: {
  name: AppIconName;
  size?: number;
  iconSize?: number;
  color?: string;
  backgroundColor?: string;
}) {
  return (
    <View
      accessible={false}
      style={[
        styles.badge,
        { width: size, height: size, borderRadius: size / 2, backgroundColor },
      ]}
    >
      <MaterialCommunityIcons name={name} size={iconSize} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,211,106,0.25)',
  },
});
