import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";

// The same slim "×" used on the trip steps popup, for every popup.
export default function CloseX({
  onPress,
  size = 24,
  color = "#CF928A",
  style,
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Close"
      style={[styles.button, style]}
    >
      <Text
        style={[
          styles.text,
          {
            fontSize: size,
            lineHeight: size * 1.1,
            color,
          },
        ]}
      >
        ×
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 60,
    elevation: 60,
  },
  text: {
    fontWeight: "300",
  },
});
