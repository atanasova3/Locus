import { clamp } from "./verificationLayout";
import { getResponsiveScale } from "./responsiveLayout";
import { getAddTripCardLayoutMetrics } from "./addTripCardLayout";

export function getPickTripPopupLayoutMetrics(width, height) {
  const isVerySmall = width < 350;
  const isSmall = width < 380;
  const isTablet = width >= 600;
  const isVeryShort = height < 620;
  const isShort = height < 700;
  const scale = getResponsiveScale(width, height);

  const modalHorizontalPadding = isTablet
    ? Math.min(width * 0.08, 70)
    : isSmall
    ? 16
    : 24;

  const modalWidth = isTablet
    ? Math.min(width * 0.72, 650)
    : width - modalHorizontalPadding * 2;
  const cardLayout = getAddTripCardLayoutMetrics(width, height);
  const modalTopPadding = isVeryShort
    ? 38
    : isShort
    ? 43
    : isTablet
    ? 55
    : 50;
  const modalBottomPadding = 14 * scale;
  const titleSize = clamp(width * 0.08, 24, isTablet ? 38 : 32) * scale;
  const lineMarginTop = (isVerySmall ? 5 : isShort ? 7 : 8) * scale;
  const emptySize = clamp(width * 0.04, 14, isTablet ? 18 : 16) * scale;
  const emptyMarginTop = (isVeryShort ? 7 : isShort ? 9 : 11) * scale;
  const cardsPaddingTop = (isVeryShort ? 3 : isShort ? 4 : 5) * scale;
  const modalHeight = Math.min(
    height - 32,
    modalTopPadding +
      titleSize * 1.25 +
      lineMarginTop +
      1 +
      emptyMarginTop +
      emptySize * 1.3 +
      cardsPaddingTop +
      cardLayout.cardHeight +
      modalBottomPadding
  );

  return {
    modalHorizontalPadding,
    modalWidth,
    modalHeight,
    modalRadius: (isVerySmall ? 24 : isTablet ? 36 : 32) * scale,
    modalTopPadding,
    modalBottomPadding,
    modalSidePadding: isVerySmall ? 14 : isSmall ? 16 : isTablet ? 25 : 18,
    closeSize: (isVerySmall ? 26 : isTablet ? 34 : 30) * scale,
    closeFontSize: (isVerySmall ? 24 : isTablet ? 32 : 28) * scale,
    closeRight: (isVerySmall ? 12 : isTablet ? 20 : 17) * scale,
    closeTop: (isVeryShort ? 7 : isTablet ? 12 : 10) * scale,
    titleSize,
    titleMarginTop: (isVeryShort ? 0 : isTablet ? 3 : 0) * scale,
    lineMarginTop,
    emptySize,
    emptyMarginTop,
    cardsPaddingTop,
    cardsGap: (isVerySmall ? 16 : isSmall ? 20 : isTablet ? 10 : 25) * scale,
    cardWidth: cardLayout.cardWidth,
    cardHeight: cardLayout.cardHeight,
  };
}
