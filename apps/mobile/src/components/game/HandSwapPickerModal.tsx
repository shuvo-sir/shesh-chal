import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { PlayerState } from '@shesh-chal/engine';
import { useTranslation } from 'react-i18next';
import { triggerFeedback } from '../../services/feedback';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function HandSwapPickerModal({
  players,
  onChoose,
}: {
  players: PlayerState[];
  onChoose: (targetId: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <Modal transparent animationType="fade" visible>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{t('game.chooseTarget')}</Text>
          {players.map((player) => (
            <Pressable
              key={player.id}
              accessibilityRole="button"
              onPress={() => {
                triggerFeedback('flip', 'medium');
                onChoose(player.id);
              }}
              style={styles.option}
            >
              <Text style={styles.optionName}>{player.name}</Text>
              <Text style={styles.optionMeta}>
                {t('game.cardCount', { count: player.hand.length })}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: { backgroundColor: colors.bgElevated, borderRadius: 20, padding: spacing.xl, width: '100%', maxWidth: 380 },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.lg, fontWeight: '700', textAlign: 'center', marginBottom: spacing.lg },
  option: { backgroundColor: colors.bgCard, borderRadius: 12, paddingVertical: spacing.lg, paddingHorizontal: spacing.lg, marginBottom: spacing.sm, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  optionName: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '700', fontSize: typography.sizes.md },
  optionMeta: { color: colors.textSecondary, fontSize: typography.sizes.sm, fontFamily: typography.fontFamilyEn },
});
