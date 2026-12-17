import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

export default function HomeScreenRoute() {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('home.title')}</Text>
      <Text style={styles.placeholder}>{t('home.placeholder')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgDeep,
    padding: spacing.xl,
  },
  title: {
    fontFamily: typography.fontFamilyBnBold,
    fontSize: typography.sizes.xl,
    color: colors.textPrimary,
  },
  placeholder: {
    marginTop: spacing.md,
    fontFamily: typography.fontFamilyBn,
    fontSize: typography.sizes.md,
    color: colors.textMuted,
  },
});
