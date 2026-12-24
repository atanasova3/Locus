import { breakpoints, getResponsiveScale } from "./responsiveLayout";

export function getHelloTextLayoutMetrics(width, height) {
  const scale = getResponsiveScale(width, height);
  const { isVeryShort } = breakpoints(width, height);
  return {
    titleSize: 60 * scale,
    logoWidth: Math.min(width - 40, 280 * scale),
    logoHeight: 65 * scale,
    subtitleSize: 24 * scale,
    logoMarginTop: isVeryShort ? -2 * scale : 0,
    subtitleMarginTop: 0,
  };
}
