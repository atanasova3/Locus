import { breakpoints, getResponsiveScale } from "./responsiveLayout";

export function getTripTimelinePanelLayoutMetrics(width, height) {
  const scale = getResponsiveScale(width, height);
  const { isSmall, isTablet } = breakpoints(width, height);
  return {
    scale,

    panelWidth: Math.min(width * (isSmall ? 0.7 : 0.65), isTablet ? 310 : 270),

    panelHeight: Math.min(Math.max(height * 0.32, isSmall ? 180 : 200), isTablet ? 280 : 250),

    handleWidth: Math.max(26, 28 * scale),
  };
}
