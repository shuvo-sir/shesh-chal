import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

export default function HomeScreenRoute() {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('app.name')}</Text>
      <Text style={styles.tagline}>{t('app.tagline')}</Text>
      <Pressable style={styles.primary} onPress={() => router.push('/game')}>
        <Text style={styles.primaryText}>{t('home.play')}</Text>
      </Pressable>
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
    fontSize: typography.sizes.xxl,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  tagline: {
    marginTop: spacing.sm,
    marginBottom: spacing.xxl,
    fontFamily: typography.fontFamilyBn,
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
  },
  primary: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.lg,
    paddingHorizontal: 48,
    borderRadius: 999,
    elevation: 4,
  },
  primaryText: {
    color: '#1A1A1A',
    fontFamily: typography.fontFamilyBnBold,
    fontWeight: '800',
    fontSize: typography.sizes.lg,
  },
});
