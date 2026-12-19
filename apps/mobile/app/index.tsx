import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScreenBackground } from '../src/components/game/TableBackground';
import { IconBadge } from '../src/components/ui/IconBadge';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

export default function SplashScreenRoute() {
  const router = useRouter();
  const { t } = useTranslation();

  useEffect(() => {
    const timer = setTimeout(() => router.replace('/home'), 1200);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <View style={styles.container}>
      <ScreenBackground variant="home" />
      <IconBadge name="cards-playing-outline" size={84} iconSize={40} />
      <Text style={styles.logo}>{t('app.name')}</Text>
      <Text style={styles.tagline}>{t('app.tagline')}</Text>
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
  logo: {
    fontFamily: typography.fontFamilyBnBold,
    fontSize: typography.sizes.xxl,
    color: colors.gold,
    letterSpacing: 1,
    textShadowColor: 'rgba(255,211,106,0.28)',
    textShadowRadius: 16,
  },
  tagline: {
    marginTop: spacing.md,
    fontFamily: typography.fontFamilyBn,
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
