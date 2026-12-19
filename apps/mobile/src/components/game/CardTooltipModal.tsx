import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Card, CardColor } from '@shesh-chal/shared';
import { getPlayRequirements } from '@shesh-chal/engine';
import { useTranslation } from 'react-i18next';
import { CardFace } from '../card/CardFace';
import { GlassPanel } from '../ui/GlassPanel';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { getActionLabel, getCardLabel, localizeNumber } from '../../utils/cardLabels';

export function CardTooltipModal({
  card,
  activeColor,
  topDiscard,
  lang,
  onClose,
}: {
  card: Card;
  activeColor: CardColor;
  topDiscard: Card;
  lang: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const requirements = getPlayRequirements(topDiscard, activeColor);

  let meaning: string;
  if (card.kind === 'number') {
    const match = requirements.matchNumber !== undefined
      ? localizeNumber(requirements.matchNumber, lang)
      : requirements.matchAction
        ? getActionLabel(requirements.matchAction, t)
        : t('game.playReqWild');
    meaning = t('game.tooltipNumber', {
      color: t(`cards.${activeColor}`),
      match,
    });
  } else if (card.kind === 'action') {
    const key = card.action === 'draw2'
      ? 'tooltipDraw2'
      : card.action === 'skip'
        ? 'tooltipSkip'
        : 'tooltipReverse';
    meaning = t(`game.${key}`);
  } else {
    const key = card.action === 'handswap'
      ? 'tooltipHandSwap'
      : card.action === 'storm'
        ? 'tooltipStorm'
        : 'tooltipRiddle';
    meaning = t(`game.${key}`);
  }

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <GlassPanel style={styles.panel} contentStyle={styles.content}>
          <CardFace card={card} lang={lang} width={100} />
          <Text style={styles.name}>{getCardLabel(card, t)}</Text>
          <Text style={styles.meaning}>{meaning}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            onPress={onClose}
            style={styles.close}
          >
            <Text style={styles.closeText}>{t('common.close')}</Text>
          </Pressable>
        </GlassPanel>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(4,7,23,0.78)',
  },
  panel: { width: '100%', maxWidth: 360 },
  content: { alignItems: 'center', gap: spacing.md, padding: spacing.xl },
  name: {
    color: colors.gold,
    fontFamily: typography.fontFamilyBnBold,
    fontSize: typography.sizes.lg,
    fontWeight: '700',
    textAlign: 'center',
  },
  meaning: {
    color: colors.textPrimary,
    fontFamily: typography.fontFamilyBn,
    fontSize: typography.sizes.md,
    lineHeight: 25,
    textAlign: 'center',
  },
  close: {
    width: '100%',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: colors.bgElevated,
  },
  closeText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold },
});
