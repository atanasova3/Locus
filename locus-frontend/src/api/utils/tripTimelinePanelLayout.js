import { getResponsiveScale } from "./responsiveLayout";

export function getTripTimelinePanelLayoutMetrics(width, height) {
  const scale = getResponsiveScale(width, height);
  const isSmall = width < 380;
  const isTablet = width >= 600;

  return {
    scale,

    panelWidth: Math.min(
      width * (isSmall ? 0.70 : 0.65),
      isTablet ? 310 : 270
    ),

    panelHeight: Math.min(
      Math.max(height * 0.32, isSmall ? 180 : 200),
      isTablet ? 280 : 250
    ),

    handleWidth: Math.max(26, 28 * scale),
  };
}