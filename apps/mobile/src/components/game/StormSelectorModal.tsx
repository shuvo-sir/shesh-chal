import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Card } from '@shesh-chal/shared';
import { useTranslation } from 'react-i18next';
import { triggerFeedback } from '../../services/feedback';
import { CardFace } from '../card/CardFace';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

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
    <Modal transparent animationType="fade" visible>
      <View style={styles.backdrop}>
        <View style={styles.card}>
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
                  style={styles.slot}
                >
                  <CardFace card={card} lang={lang} width={72} />
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  card: { backgroundColor: colors.bgElevated, borderRadius: 20, padding: spacing.lg, width: '100%', maxWidth: 420 },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.lg, fontWeight: '700', textAlign: 'center', marginBottom: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.sm, paddingHorizontal: spacing.xs },
  slot: { marginRight: spacing.sm },
});
