import React from "react";
import { Animated, View, useWindowDimensions } from "react-native";
import startLogoStyles from "../styles/startLogoStyles";
import { getHelloLayoutMetrics } from "../layouts/helloLayout";
import { getStartLogoLayoutMetrics } from "../layouts/startLogoLayout";

const styles = startLogoStyles;

export default function StartLogo() {
  const { width, height } = useWindowDimensions();
  const { headerHorizontalPadding } = getHelloLayoutMetrics(width, height);
  const { logoWidth, logoHeight } = getStartLogoLayoutMetrics(
    width - headerHorizontalPadding * 2,
    height
  );

  // UI

  return (
    <View
      style={[
        styles.header,
        {
          width: "100%",
        },
      ]}
    >
      <Animated.Image
        source={require("../assets/images/logo.png")}
        resizeMode="contain"
        accessibilityLabel="Locus"
        style={[
          styles.logo,
          {
            width: logoWidth,
            height: logoHeight,
          },
        ]}
      />
    </View>
  );
}
