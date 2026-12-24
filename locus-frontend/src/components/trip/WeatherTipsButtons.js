import React from "react";
import { View, Text, Pressable } from "react-native";
import tripStyles from "../../styles/tripStyles";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../theme/colors";

const styles = tripStyles;

// Weather and tips buttons
export default function WeatherTipsButtons({
  layout,
  chatOpen,
  setTipsOpen,
  setWeatherOpen,
  timelineOpen,
  tipsOpen,
  weatherOpen,
}) {
  const {
    actionButtonHeight,
    actionButtonRadius,
    actionTextSize,
    buttonsGap,
    buttonsMarginTop,
    iconSize,
  } = layout;

  return (
    (!chatOpen && !timelineOpen && (
      <View
        style={[
          styles.buttonsRow,
          {
            gap: buttonsGap,
            marginTop: buttonsMarginTop,
          },
        ]}
      >
        <Pressable
          onPress={() => setWeatherOpen((open) => !open)}
          style={[
            styles.actionButton,
            {
              height: actionButtonHeight,
              borderRadius: actionButtonRadius,
            },
            weatherOpen && {
              borderColor: COLORS.pink,
            },
          ]}
        >
          <Ionicons name="sunny-outline" size={iconSize} color={COLORS.sand} />

          <Text style={[styles.actionText, { fontSize: actionTextSize }]}>Weather</Text>
        </Pressable>

        <Pressable
          onPress={() => setTipsOpen((open) => !open)}
          style={[
            styles.actionButton,
            {
              height: actionButtonHeight,
              borderRadius: actionButtonRadius,
            },
            tipsOpen && {
              borderColor: COLORS.pink,
            },
          ]}
        >
          <Ionicons name="bulb-outline" size={iconSize} color={COLORS.sand} />

          <Text style={[styles.actionText, { fontSize: actionTextSize }]}>Tips</Text>
        </Pressable>
      </View>
    )) ||
    null
  );
}
