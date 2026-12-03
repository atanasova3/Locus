import { getResponsiveScale } from "./responsiveLayout";

export function getStepsLayoutMetrics(width, height) {
  const isVerySmall = width < 350;
  const isSmall = width < 380;
  const isTablet = width >= 600;
  const isVeryShort = height < 620;
  const isShort = height < 700;
  const scale = getResponsiveScale(width, height);

  const modalHorizontalPadding = isTablet
    ? Math.min(width * 0.08, 70)
    : isSmall
    ? 16
    : 24;
  const modalTopPadding = isVeryShort
    ? 38
    : isShort
    ? 43
    : isTablet
    ? 55
    : 45;
  const questionHeight = (isTablet ? 48 : isVerySmall ? 40 : 44) * scale;
  const questionGap = (isTablet ? 35 : isVeryShort ? 18 : isShort ? 25 : 30) * scale;
  const stepFontSize = 36 * scale;
  const underlineHeight = Math.max(1, 2 * scale);
  const underlineMarginTop = 2 * scale;
  const underlineMarginBottom = 15 * scale;
  const buttonHeight = 40 * scale;
  const buttonBottom = 10 * scale;
  const questionPanelHeight = Math.min(
    height - 32,
    modalTopPadding +
      stepFontSize * 1.2 +
      underlineMarginTop +
      underlineHeight +
      underlineMarginBottom +
      questionHeight * 3 +
      questionGap * 2 +
      buttonHeight +
      buttonBottom +
      14 * scale
  );

  return {
    isVerySmall,
    isSmall,
    isTablet,
    isVeryShort,
    isShort,
    modalHorizontalPadding,
    modalWidth: isTablet
      ? Math.min(width * 0.72, 650)
      : width - modalHorizontalPadding * 2,
    modalHeight: Math.min(
      height - 32,
      isVeryShort
      ? 320
      : isShort
      ? 350
      : isTablet
      ? 470
      : isSmall
      ? 390
      : 400
    ),
    // STEPS 4-6 ARE FORMS RATHER THAN THREE SHORT QUESTIONS: A 400 PX CARD
    // CUTS THEM OFF, AND WITH THE KEYBOARD OPEN NOTHING IS LEFT TO TAP.
    modalFormHeight: Math.min(height - 24, isTablet ? 720 : 620),
    modalRadius: (isVerySmall ? 24 : isTablet ? 36 : 32) * scale,
    modalTopPadding,
    questionPanelHeight,
    modalSidePadding: isVerySmall ? 14 : isSmall ? 16 : isTablet ? 25 : 18,
    closeSize: (isVerySmall ? 26 : isTablet ? 34 : 30) * scale,
    closeFontSize: (isVerySmall ? 24 : isTablet ? 32 : 28) * scale,
    closeRight: (isVerySmall ? 12 : isTablet ? 20 : 17) * scale,
    closeTop: (isVeryShort ? 7 : isTablet ? 12 : 10) * scale,
    questionHeight,
    questionGap,
    stepFontSize,
    underlineWidth: Math.min(width * 0.48, 183 * scale),
    underlineHeight,
    underlineMarginTop,
    underlineMarginBottom,
    inputFontSize: 16 * scale,
    valueFontSize: 17 * scale,
    inputBorderRadius: 30 * scale,
    inputBorderWidth: Math.max(1, 2 * scale),
    inputPaddingHorizontal: 12 * scale,
    buttonHeight,
    buttonBottom,
    buttonRadius: 40 * scale,
    buttonFontSize: 20 * scale,
  };
}
