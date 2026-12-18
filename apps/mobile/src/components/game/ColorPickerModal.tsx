import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, COLOR_META, type CardColor } from '@shesh-chal/shared';
import { useTranslation } from 'react-i18next';
import { triggerFeedback } from '../../services/feedback';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function ColorPickerModal({
  onChoose,
}: {
  onChoose: (color: CardColor) => void;
}) {
  const { t } = useTranslation();
  return (
    <Modal transparent animationType="fade" visible>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{t('game.chooseColor')}</Text>
          <View style={styles.grid}>
            {COLORS.map((color) => (
              <Pressable
                key={color}
                accessibilityRole="button"
                accessibilityLabel={t(`cards.${color}`)}
                onPress={() => {
                  triggerFeedback('click', 'selection');
                  onChoose(color);
                }}
                style={[styles.swatch, { backgroundColor: COLOR_META[color].hex }]}
              >
                <Text style={styles.swatchText}>{t(`cards.${color}`)}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: { backgroundColor: colors.bgElevated, borderRadius: 20, padding: spacing.xl, width: '100%', maxWidth: 380 },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.lg, fontWeight: '700', textAlign: 'center', marginBottom: spacing.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, justifyContent: 'center' },
  swatch: { width: 120, height: 80, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)' },
  swatchText: { color: '#FFFFFF', fontFamily: typography.fontFamilyBnBold, fontWeight: '700', fontSize: typography.sizes.md },
});
