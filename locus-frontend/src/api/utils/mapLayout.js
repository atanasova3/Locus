import { getResponsiveScale } from "./responsiveLayout";

export function getMapLayoutMetrics(width, height) {
  const isVerySmall = width < 350;
  const isSmall = width < 380;
  const isTablet = width >= 600;
  const isVeryShort = height < 620;
  const isShort = height < 700;
  const popupShiftY = -Math.min(56, height * 0.06);
  const scale = getResponsiveScale(width, height);
  const popupWidth = Math.min(width * 0.94, 650);
  const popupHeight = Math.min(
    height * 0.83,
    isVeryShort
      ? 600
      : isShort
      ? 600
      : isTablet
      ? 720
      : isSmall || isVerySmall
      ? 640
      : 680
  );

  return {
    scale,
    popupShiftY,
    popupWidth,
    popupHeight,
    popupRadius: Math.min(42 * scale, popupWidth * 0.09),
    welcomeRadius: Math.min(58, popupWidth * 0.09),
    welcomeMascotSize: Math.min(width * 0.43, 270),
    welcomeTextSize: Math.min(27, Math.max(17, width * 0.038)),
    welcomeTextMarginTop: popupHeight * 0.015,
    welcomeContentPaddingBottom: popupHeight * 0.18,
    startButtonWidth: Math.min(popupWidth * 0.68, 470),
    startButtonHeight: Math.min(76, Math.max(52, popupHeight * 0.065)),
    startButtonRadius: 100,
    startButtonBorderWidth: 4,
    startButtonBottom: popupHeight * 0.045,
    startButtonTextSize: Math.min(34, Math.max(19, width * 0.047)),
  };
}
