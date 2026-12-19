import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenBackground } from '../../src/components/game/TableBackground';
import { GhostLink } from '../../src/components/ui/GhostLink';
import { IconBadge } from '../../src/components/ui/IconBadge';
import { SecondaryButton } from '../../src/components/ui/SecondaryButton';
import { useResponsive } from '../../src/hooks/useResponsive';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';

export default function OnlineMenuScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { width, horizontalPadding } = useResponsive();
  return (
    <View style={styles.container}>
      <ScreenBackground variant="home" />
      <View style={[styles.content, { width: Math.min(width, 520), paddingHorizontal: horizontalPadding, paddingTop: Math.max(spacing.xxl, insets.top + spacing.xl), paddingBottom: Math.max(spacing.xxl, insets.bottom + spacing.xl) }]}>
        <IconBadge name="account-multiple-outline" size={76} iconSize={38} />
        <Text style={styles.title}>{t('home.privateRoom')}</Text>
        <Text style={styles.subtitle}>{t('rooms.createDescription')}</Text>
        <View style={styles.actions}>
          <SecondaryButton
            icon="plus-circle-outline"
            label={t('rooms.createTitle')}
            subtitle={t('rooms.createDescription')}
            onPress={() => router.push('/online/create')}
          />
          <SecondaryButton
            icon="login-variant"
            label={t('rooms.joinTitle')}
            subtitle={t('rooms.joinDescription')}
            onPress={() => router.push('/online/join')}
          />
        </View>
        <GhostLink label={t('common.back')} onPress={() => router.replace('/home')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep },
  content: { alignItems: 'center', gap: spacing.md },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl, marginTop: spacing.sm },
  subtitle: { color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.md },
  actions: { width: '100%', gap: spacing.md, marginVertical: spacing.md },
});
