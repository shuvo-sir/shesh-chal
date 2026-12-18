import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';

export default function OnlineMenuScreen() {
  const router = useRouter();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Private room</Text>
      <Pressable style={styles.button} onPress={() => router.push('/online/create')}>
        <Text style={styles.buttonText}>Create a room</Text>
      </Pressable>
      <Pressable style={styles.button} onPress={() => router.push('/online/join')}>
        <Text style={styles.buttonText}>Join a room</Text>
      </Pressable>
      <Pressable style={styles.back} onPress={() => router.replace('/home')}>
        <Text style={styles.backText}>Back</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep, padding: spacing.xl },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xl, marginBottom: spacing.xl },
  button: { minWidth: 240, alignItems: 'center', backgroundColor: colors.bgCard, borderRadius: 16, padding: spacing.lg, marginBottom: spacing.md },
  buttonText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md },
  back: { padding: spacing.md },
  backText: { color: colors.textSecondary, fontSize: typography.sizes.md },
});
