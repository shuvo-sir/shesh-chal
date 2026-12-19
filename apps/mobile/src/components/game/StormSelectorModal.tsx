import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Card } from '@shesh-chal/shared';
import { useTranslation } from 'react-i18next';
import { triggerFeedback } from '../../services/feedback';
import { CardFace } from '../card/CardFace';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { GlassPanel } from '../ui/GlassPanel';

export function StormSelectorModal({
  lang,
  hand,
  onSelect,
}: {
  lang: string;
  hand: Card[];
  onSelect: (cardId: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => undefined}>
      <View style={styles.backdrop}>
        <GlassPanel style={styles.card} contentStyle={styles.cardContent}>
          <Text style={styles.title}>{t('game.stormPick')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.row}>
              {hand.map((card) => (
                <Pressable
                  key={card.id}
                  accessibilityRole="button"
                  onPress={() => {
                    triggerFeedback('storm', 'medium');
                    onSelect(card.id);
                  }}
                  style={({ pressed }) => [styles.slot, pressed && styles.slotPressed]}
                >
                  <CardFace card={card} lang={lang} width={72} highlighted />
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </GlassPanel>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  card: { width: '100%', maxWidth: 420 },
  cardContent: { padding: spacing.lg },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.lg, fontWeight: '700', textAlign: 'center', marginBottom: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.sm, paddingHorizontal: spacing.xs },
  slot: { marginRight: spacing.sm, borderRadius: 12 },
  slotPressed: { transform: [{ translateY: -8 }] },
});
