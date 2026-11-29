import { getResponsiveScale } from "./responsiveLayout";

export function getMapLayoutMetrics(width, height) {
  const isVerySmall = width < 350;
  const isSmall = width < 380;
  const isTablet = width >= 600;
  const isVeryShort = height < 620;
  const isShort = height < 700;

  return {
    scale: getResponsiveScale(width, height),
    popupWidth: Math.min(width * 0.94, isTablet ? 650 : 650),
    popupHeight: Math.min(
      height - 32,
      isVeryShort
        ? 640
        : isShort
        ? 640
        : isTablet
        ? 760
        : isSmall || isVerySmall
        ? 680
        : 720
    ),
  };
}
