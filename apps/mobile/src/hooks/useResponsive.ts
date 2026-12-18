import { useCallback, useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

export interface ResponsiveLayout {
  width: number;
  height: number;
  isCompact: boolean;
  isLandscape: boolean;
  horizontalPadding: number;
  cardWidth: number;
  cardHeight: number;
  overlapFor: (cardCount: number, containerWidth?: number) => number;
}

export function useResponsive(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();
  const isCompact = width < 360;
  const isLandscape = width > height;
  const horizontalPadding = width < 380 ? 12 : 20;
  const cardWidth = Math.max(50, Math.min(78, Math.round(width * 0.18)));
  const cardHeight = Math.round(cardWidth * 1.48);
  const overlapFor = useCallback(
    (cardCount: number, containerWidth = width - horizontalPadding * 2) => {
      if (cardCount <= 1) return 0;
      const naturalWidth = cardCount * cardWidth;
      return naturalWidth <= containerWidth
        ? Math.round(cardWidth * 0.2)
        : Math.max(
            12,
            Math.min(
              Math.round(cardWidth * 0.2),
              Math.floor((containerWidth - cardWidth) / (cardCount - 1)),
            ),
          );
    },
    [cardWidth, horizontalPadding, width],
  );

  return useMemo(
    () => ({
      width,
      height,
      isCompact,
      isLandscape,
      horizontalPadding,
      cardWidth,
      cardHeight,
      overlapFor,
    }),
    [
      width,
      height,
      isCompact,
      isLandscape,
      horizontalPadding,
      cardWidth,
      cardHeight,
      overlapFor,
    ],
  );
}
