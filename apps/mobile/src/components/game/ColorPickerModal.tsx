import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, COLOR_META, type CardColor } from '@shesh-chal/shared';
import { useTranslation } from 'react-i18next';
import { triggerFeedback } from '../../services/feedback';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import type { AppIconName } from '../ui/IconBadge';
import { GlassPanel } from '../ui/GlassPanel';

const COLOR_ICONS: Record<CardColor, AppIconName> = {
  red: 'fire',
  blue: 'water',
  green: 'leaf',
  yellow: 'star-four-points',
};

export function ColorPickerModal({
  onChoose,
}: {
  onChoose: (color: CardColor) => void;
}) {
  const { t } = useTranslation();
  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => undefined}>
      <View style={styles.backdrop}>
        <GlassPanel style={styles.card} contentStyle={styles.cardContent}>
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
                <MaterialCommunityIcons
                  name={COLOR_ICONS[color]}
                  size={25}
                  color={color === 'yellow' ? '#171424' : '#FFFFFF'}
                />
                <Text style={[styles.swatchText, color === 'yellow' && styles.darkText]}>{t(`cards.${color}`)}</Text>
              </Pressable>
            ))}
          </View>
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, justifyContent: 'center' },
  swatch: { width: 120, height: 80, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)' },
  swatchText: { color: '#FFFFFF', fontFamily: typography.fontFamilyBnBold, fontWeight: '700', fontSize: typography.sizes.md },
  darkText: { color: '#171424' },
});
