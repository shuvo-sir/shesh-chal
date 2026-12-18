import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useGameStore } from '../src/state/gameStore';
import { useSettingsStore } from '../src/state/settingsStore';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { typography } from '../src/theme/typography';

export default function HomeScreenRoute() {
  const router = useRouter();
  const { t } = useTranslation();
  const settings = useSettingsStore();
  const startNewGame = useGameStore((store) => store.startNewGame);

  const quickStart = () => {
    startNewGame('practice', settings.botCount, settings.difficulty);
    router.push('/game');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('app.name')}</Text>
      <Text style={styles.tagline}>{t('app.tagline')}</Text>
      <Pressable style={styles.primary} onPress={quickStart}>
        <Text style={styles.primaryText}>{t('home.play')}</Text>
      </Pressable>
      <Pressable
        style={styles.secondary}
        onPress={() => router.push('/practice')}
      >
        <Text style={styles.secondaryText}>{t('home.practice')}</Text>
      </Pressable>
      <Pressable
        style={styles.secondary}
        onPress={() => router.push('/online')}
      >
        <Text style={styles.secondaryText}>Private room</Text>
      </Pressable>
      <Pressable
        style={styles.secondary}
        onPress={() => router.push('/settings')}
      >
        <Text style={styles.secondaryText}>{t('home.settings')}</Text>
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
    marginBottom: spacing.lg,
  },
  primaryText: {
    color: '#1A1A1A',
    fontFamily: typography.fontFamilyBnBold,
    fontWeight: '800',
    fontSize: typography.sizes.lg,
  },
  secondary: {
    paddingVertical: spacing.md,
    paddingHorizontal: 48,
    borderRadius: 999,
    backgroundColor: colors.bgCard,
    marginTop: spacing.sm,
    minWidth: 220,
    alignItems: 'center',
  },
  secondaryText: {
    color: colors.textPrimary,
    fontFamily: typography.fontFamilyBnBold,
    fontWeight: '700',
    fontSize: typography.sizes.md,
  },
});
