import React from "react";
import { View, Text, Image, Pressable } from "react-native";
import { BlurView } from "expo-blur";

import mapStyles from "../styles/mapStyles";

const styles = mapStyles;

// "Start your trip" overlay on the navigation map
export default function WelcomeOverlay({ layout, onStart }) {
  const {
    welcomeRadius,
    welcomeMascotSize,
    welcomeTextSize,
    welcomeTextMarginTop,
    welcomeContentPaddingBottom,
    startButtonWidth,
    startButtonHeight,
    startButtonRadius,
    startButtonBorderWidth,
    startButtonBottom,
    startButtonTextSize,
  } = layout;

  return (
    <View style={[styles.welcomeOverlay, { borderRadius: welcomeRadius }]}>
      {/* Blurred background */}
      <BlurView intensity={45} tint="dark" style={styles.welcomeBlur} />

      {/* Color overlay */}
      <View style={styles.welcomeColorOverlay} />

      {/* Mascot */}
      <View style={[styles.welcomeCenterContent, { paddingBottom: welcomeContentPaddingBottom }]}>
        <Image
          source={require("../assets/images/loki-face.png")}
          style={[styles.welcomeMascot, { width: welcomeMascotSize, height: welcomeMascotSize }]}
        />

        <Text
          style={[
            styles.welcomeText,
            { fontSize: welcomeTextSize, marginTop: welcomeTextMarginTop },
          ]}
        >
          Tap the button, and I&apos;ll guide{"\n"}
          you every step of the way.
        </Text>
      </View>

      {/* Start button */}
      <Pressable
        onPress={onStart}
        style={[
          styles.startButton,
          {
            width: startButtonWidth,
            height: startButtonHeight,
            borderRadius: startButtonRadius,
            borderWidth: startButtonBorderWidth,
            bottom: startButtonBottom,
          },
        ]}
      >
        <Text style={[styles.startButtonText, { fontSize: startButtonTextSize }]}>
          Start your trip
        </Text>
      </Pressable>
    </View>
  );
}
