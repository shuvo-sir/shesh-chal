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
  handLayoutFor: (
    cardCount: number,
    containerWidth?: number,
  ) => { cardWidth: number; overlap: number };
}

export function useResponsive(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();
  const isCompact = width < 360;
  const isLandscape = width > height;
  const horizontalPadding = width < 380 ? 12 : 20;
  const cardWidth = Math.max(50, Math.min(78, Math.round(width * 0.18)));
  const cardHeight = Math.round(cardWidth * 1.48);
  const handLayoutFor = useCallback(
    (cardCount: number, containerWidth = width - horizontalPadding * 2) => {
      if (cardCount <= 1) return { cardWidth, overlap: 0 };
      const preferredOverlap = cardWidth * 0.2;
      const preferredTotal =
        cardWidth + (cardCount - 1) * (cardWidth - preferredOverlap);
      if (preferredTotal <= containerWidth) {
        return { cardWidth, overlap: Math.round(preferredOverlap) };
      }

      const minimumCardWidth = 38;
      const compactWidth = Math.max(
        minimumCardWidth,
        Math.floor(containerWidth / (1 + 0.8 * (cardCount - 1))),
      );
      const fittedCardWidth = Math.min(cardWidth, compactWidth);
      const overlap = Math.max(
        preferredOverlap,
        Math.ceil(
          (cardCount * fittedCardWidth - containerWidth) / (cardCount - 1),
        ),
      );
      return { cardWidth: fittedCardWidth, overlap };
    },
    [cardWidth, horizontalPadding, width],
  );
  const overlapFor = useCallback(
    (cardCount: number, containerWidth = width - horizontalPadding * 2) =>
      handLayoutFor(cardCount, containerWidth).overlap,
    [handLayoutFor, horizontalPadding, width],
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
      handLayoutFor,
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
      handLayoutFor,
    ],
  );
}
