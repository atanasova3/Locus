import { getResponsiveScale } from "./responsiveLayout";

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function getNavigationLayoutMetrics(width, height) {
  const scale = getResponsiveScale(width, height);
  const isVerySmall = width < 350;
  const isSmall = width < 380;
  const isTablet = width >= 600;
  const isVeryShort = height < 620;
  const isShort = height < 700;

  const panelHeight = clamp(
  height * (isVeryShort ? 0.36 : isShort ? 0.38 : 0.28),
  isVerySmall ? 190 : 210,
  isTablet ? 280 : 270
);

  return {
    scale,
    panelHeight,
    informationLeft: width * 0.03,
    informationWidth: isSmall ? "82%" : "79%",
    actionSize: clamp(width * 0.14, 54, isTablet ? 72 : 68),
    panelRadius: clamp(width * 0.105, 34, isTablet ? 46 : 42),
    stopsTopOffset: isVeryShort ? 7 : isShort ? 9 : 12,
    stopLabelSize: clamp(width * 0.031, 11, 14),
    stopNameSize: clamp(width * 0.033, 12, 15),
    controlsTop: panelHeight * 0.045 + panelHeight * 0.51 + 8 * scale,
    modeTextSize: clamp(width * 0.038, 13, 16),
    instructionTextSize: clamp(width * 0.034, 15, 17),
    instructionLineHeight: clamp(width * 0.041, 20, 23),
    mascotWidth: clamp(width * 0.36, isVerySmall ? 112 : 118, isTablet ? 155 : 150),
    mascotHeight: clamp(height * 0.165, isVerySmall ? 124 : 130, isTablet ? 170 : 165),
    mascotRight: isVerySmall ? -6 : isTablet ? -2 : -10,
    mascotTopOffset: clamp(height * 0.012, 8, 14),
    stopsLeft: isVerySmall ? 8 : isSmall ? 10 : 12,
    actionsRight: isTablet ? 24 : isSmall ? 12 : 18,
    actionsBottom: isVeryShort ? 18 : isTablet ? 32 : 25,
  };
}
