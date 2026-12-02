export function getChangePasswordFormLayoutMetrics(
  width,
  height
) {
  const isVerySmall = width < 350;
  const isSmall = width < 380;
  const isTablet = width >= 600;
  const isShort = height < 700;
  const scale = Math.max(0.72, Math.min(width / 390, height / 844, 1.1));

  const panelWidth = Math.min(width * (isTablet ? 0.75 : 0.91), 560);
  const horizontalPadding = Math.min(
    panelWidth * (isVerySmall ? 0.06 : 0.075),
    isVerySmall ? 20 : 32
  );
  const contentWidth = Math.max(0, panelWidth - horizontalPadding * 2);
  const panelPaddingTop = 32 * scale;
  const panelPaddingBottom = 28 * scale;
  const panelHeight = Math.min(height - 32, height * 0.65);

  return {
    panelWidth,
    panelHeight,
    horizontalPadding,
    borderRadius: Math.min(width * 0.075, 40),
    titleSize: Math.min(37, Math.max(25, contentWidth * 0.12)),
    backFontSize: isVerySmall ? 16 : isSmall ? 18 : 20,
    subtitleSize: isVerySmall ? 13 : isSmall ? 15 : 17,
    ruleSize: isVerySmall ? 13 : isSmall ? 15 : 17,
    ruleLineHeight: isVerySmall ? 16 : 19,
    labelSize: isVerySmall ? 17 : isSmall ? 19 : 22,
    inputFontSize: isVerySmall ? 15 : isSmall ? 17 : 19,
    inputHeight: Math.max(44, (isVerySmall ? 48 : 56) * scale),
    iconSize: isVerySmall ? 20 : 24,
    topSpacing: (isShort ? 45 : 75) * scale,
    fieldsSpacing: (isShort ? 40 : 70) * scale,
    fieldsGap: 24 * scale,
    fieldGap: 9 * scale,
    rulesSpacing: 14 * scale,
    descriptionMarginTop: 12 * scale,
    panelPaddingTop,
    panelPaddingBottom,
    inputPaddingLeft: 19 * scale,
    inputPaddingRight: 15 * scale,
    saveHeight: Math.max(46, 52 * scale),
    saveFontSize: 22 * scale,
    saveSpacing: 20 * scale,
  };
}
