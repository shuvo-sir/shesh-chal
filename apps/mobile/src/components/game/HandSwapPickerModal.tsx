import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { PlayerState } from '@shesh-chal/engine';
import { useTranslation } from 'react-i18next';
import { triggerFeedback } from '../../services/feedback';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { GlassPanel } from '../ui/GlassPanel';

export function HandSwapPickerModal({
  players,
  onChoose,
}: {
  players: PlayerState[];
  onChoose: (targetId: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => undefined}>
      <View style={styles.backdrop}>
        <GlassPanel style={styles.card} contentStyle={styles.cardContent}>
          <Text style={styles.title}>{t('game.chooseTarget')}</Text>
          {players.map((player) => (
            <Pressable
              key={player.id}
              accessibilityRole="button"
              accessibilityLabel={`${player.name}, ${t('game.cardCount', { count: player.hand.length })}`}
              onPress={() => {
                triggerFeedback('flip', 'medium');
                onChoose(player.id);
              }}
              style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
            >
              <View style={styles.playerIdentity}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{player.name.trim().charAt(0).toUpperCase()}</Text>
                </View>
                <Text style={styles.optionName} numberOfLines={1}>{player.name}</Text>
              </View>
              <Text style={styles.optionMeta}>
                {t('game.cardCount', { count: player.hand.length })}
              </Text>
            </Pressable>
          ))}
        </GlassPanel>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: { width: '100%', maxWidth: 380 },
  cardContent: { padding: spacing.xl },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.lg, fontWeight: '700', textAlign: 'center', marginBottom: spacing.lg },
  option: { backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 14, paddingVertical: spacing.md, paddingHorizontal: spacing.md, marginBottom: spacing.sm, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  optionPressed: { borderColor: colors.gold, backgroundColor: 'rgba(242,193,78,0.12)' },
  playerIdentity: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  avatar: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.bgElevated },
  avatarText: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontWeight: '700' },
  optionName: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '700', fontSize: typography.sizes.md },
  optionMeta: { color: colors.textSecondary, fontSize: typography.sizes.sm, fontFamily: typography.fontFamilyEn },
});
