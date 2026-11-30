
import { getResponsiveScale } from "./responsiveLayout";
import { getAddTripCardLayoutMetrics } from "./addTripCardLayout";

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function getMyTripsPopupLayoutMetrics(width, height) {
  const isVerySmall = width < 350;
  const isSmall = width < 380;
  const isTablet = width >= 600;
  const isVeryShort = height < 620;
  const isShort = height < 700;
  const scale = getResponsiveScale(width, height);
  const cardLayout = getAddTripCardLayoutMetrics(width, height);
  const cardWidth = cardLayout.cardWidth;
  const cardHeight = cardLayout.cardHeight;
  const horizontalPadding = (isVerySmall ? 10 : isSmall ? 12 : 14) * scale;
  const dotsWidth = (isVerySmall ? 10 : 12) * scale;
  const cardMarginLeft = (isVerySmall ? 4 : 6) * scale;
  const topPadding = (isVeryShort ? 16 : 20) * scale;
  const bottomPadding = (isVeryShort ? 12 : 16) * scale;
  const popupWidth = Math.min(
    width - (isVerySmall ? 24 : 32),
    horizontalPadding * 2 + dotsWidth + cardMarginLeft + cardWidth
  );
  const popupHeight = Math.min(
    height - 32,
    topPadding +
      24 * scale +
      (isVeryShort ? 8 : 12) * scale +
      32 * scale +
      (isVeryShort ? 6 : 10) * scale +
      cardHeight +
      bottomPadding
  );

  return {
    isVerySmall,
    isSmall,
    isTablet,
    isVeryShort,

    popupWidth,
    popupHeight,

    popupRadius: (isVerySmall ? 24 : isTablet ? 36 : 32) * scale,
    horizontalPadding,
    topPadding,
    bottomPadding,
    backIconSize: (isVerySmall ? 20 : isTablet ? 28 : 24) * scale,
    backTextSize: (isVerySmall ? 16 : isTablet ? 22 : 20) * scale,
    backGap: (isVerySmall ? 5 : 8) * scale,
    titleMarginTop: (isVeryShort ? 8 : 12) * scale,
    titleSize: clamp(
      width * 0.07,
      26,
      isTablet ? 38 : 32
    ) * scale,
    cardsMarginTop: (isVeryShort ? 6 : 10) * scale,
    cardsMarginLeft: 0,
    dotsWidth,
    dotSize: (isVerySmall ? 7 : isTablet ? 9 : 8) * scale,
    dotsGap: (isVerySmall ? 4 : 5) * scale,
    cardMarginLeft,
    cardWidth,
    cardHeight,
  };
}
