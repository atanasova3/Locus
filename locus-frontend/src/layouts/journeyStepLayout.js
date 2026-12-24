import { getResponsiveScale } from "./responsiveLayout";

export function getJourneyStepLayoutMetrics(width, height) {
  const smallScreen = width < 380;
  const veryShort = height < 620;
  const scale = getResponsiveScale(width, height);

  return {
    smallScreen,
    veryShort,
    stepFontSize: 36 * scale,
    underlineWidth: Math.min(width * 0.48, 183 * scale),
    underlineHeight: Math.max(1, 2 * scale),
    underlineMarginTop: 2 * scale,
    underlineMarginBottom: 15 * scale,
    questionFontSize: 17 * scale,
    questionMarginBottom: 6 * scale,
    hintFontSize: 12 * scale,
    hintLineHeight: 16 * scale,
    hintMarginBottom: 10 * scale,
    sectionTitleFontSize: 15 * scale,
    sectionGap: 16 * scale,
    noteFontSize: 11 * scale,
    noteLineHeight: 15 * scale,
    chipFontSize: 12 * scale,
    inputRadius: 16 * scale,
    inputBorderWidth: Math.max(1, 2 * scale),
    inputPaddingHorizontal: 12 * scale,
    inputPaddingVertical: 10 * scale,
    inputFontSize: 14 * scale,
    inputLineHeight: 19 * scale,
    inputMarginBottom: (veryShort ? 46 : 52) * scale,
    buttonHeight: 40 * scale,
    buttonBottom: 10 * scale,
    buttonRadius: 40 * scale,
    buttonBorderWidth: Math.max(1, 2 * scale),
    buttonFontSize: 20 * scale,
  };
}
