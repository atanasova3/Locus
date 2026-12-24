// Shared sizing helpers for every layout file

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function getResponsiveScale(width, height) {
  return Math.max(0.72, Math.min(width / 390, height / 844, 1.15));
}

// Screen size classes
export function breakpoints(width, height) {
  return {
    isVerySmall: width < 350,
    isSmall: width < 380,
    isTablet: width >= 600,
    isVeryShort: height < 620,
    isShort: height < 700,
  };
}

// Side padding and content width of full pages
export function pageWidth(width) {
  const { isSmall, isTablet } = breakpoints(width, 0);
  const horizontalPadding = isTablet ? Math.min(width * 0.08, 70) : isSmall ? 21 : 25;
  return { horizontalPadding, contentWidth: Math.min(width - horizontalPadding * 2, 700) };
}
