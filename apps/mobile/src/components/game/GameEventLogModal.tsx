import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { PlayerView } from '@shesh-chal/engine';
import type { FeedEntry } from '../../hooks/useGameEventFeed';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { GlassPanel } from '../ui/GlassPanel';
import { GameEventContent } from './GameEventBanner';

export function GameEventLogModal({
  visible,
  entries,
  view,
  viewerId,
  onClose,
}: {
  visible: boolean;
  entries: FeedEntry[];
  view: PlayerView;
  viewerId: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <GlassPanel style={styles.panel} contentStyle={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>{t('gameFeed.gameLog')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              onPress={onClose}
              style={styles.close}
            >
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>
          {entries.length === 0 ? (
            <Text style={styles.empty}>{t('gameFeed.noEventsYet')}</Text>
          ) : (
            <ScrollView
              style={styles.list}
              contentContainerStyle={styles.entries}
              showsVerticalScrollIndicator
            >
              {[...entries].reverse().slice(0, 20).map((entry) => (
                <View key={entry.id} style={styles.entry}>
                  <GameEventContent
                    entry={entry}
                    view={view}
                    viewerId={viewerId}
                  />
                </View>
              ))}
            </ScrollView>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={styles.closeButton}
          >
            <Text style={styles.closeButtonText}>{t('common.close')}</Text>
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
  panel: { width: '100%', maxWidth: 520, maxHeight: '80%' },
  content: { flex: 1, padding: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.lg, fontWeight: '700' },
  close: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.glass },
  closeText: { color: colors.textPrimary, fontSize: 25, lineHeight: 28 },
  list: { flexShrink: 1, marginVertical: spacing.md },
  entries: { gap: spacing.xs },
  entry: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: 12, backgroundColor: 'rgba(7,12,35,0.42)' },
  empty: { color: colors.textSecondary, textAlign: 'center', marginVertical: spacing.xxl },
  closeButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 999, backgroundColor: colors.bgElevated },
  closeButtonText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '700' },
});
