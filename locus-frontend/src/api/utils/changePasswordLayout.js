export function getChangePasswordLayoutMetrics(
  width,
  height
) {
  const isVerySmall = width < 350;
  const isSmall = width < 380;
  const isTablet = width >= 600;
  const isShort = height < 650;

  const panelWidth = Math.min(width * (isTablet ? 0.75 : 0.9), 560);
  const panelHeight = Math.min(
    height * 0.78,
    Math.max(height * 0.58, 390)
  );
  const horizontalPadding = Math.min(
    panelWidth * 0.075,
    isVerySmall ? 22 : 32
  );
  const contentWidth = Math.max(0, panelWidth - horizontalPadding * 2);
  const codeGap = isVerySmall ? 7 : isSmall ? 9 : 12;
  const codeSize = Math.max(
    0,
    Math.min(
      isVerySmall ? 60 : 76,
      (contentWidth - codeGap * 3) / 4
    )
  );
  const panelPaddingTop = isShort ? 22 : 28;
  const panelPaddingBottom = isShort ? 18 : 25;

  return {
    panelWidth,
    panelHeight,
    horizontalPadding,
    borderRadius: Math.min(width * 0.075, 40),
    titleSize: Math.min(35, Math.max(27, contentWidth * 0.125)),
    backFontSize: isVerySmall ? 16 : isSmall ? 18 : 20,
    subtitleFontSize: isVerySmall ? 13 : 16,
    codeGap,
    codeSize,
    codeHeight: codeSize * 1.12,
    verifyHeight: isVerySmall ? 48 : 56,
    verifyFontSize: isVerySmall ? 21 : 25,
    panelPaddingTop,
    panelPaddingBottom,
  };
}
