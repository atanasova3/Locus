import React from "react";
import { View, Text, TouchableOpacity, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import myProfileStyles from "../../styles/myProfileStyles";
import { COLORS } from "../../theme/colors";

const styles = myProfileStyles;

// metrics: { scale, rowHeight, rowTextSize, sectionTextSize }
export function SectionTitle({ metrics, children }) {
  const { scale, sectionTextSize } = metrics;
  return (
    <View
      style={[
        styles.sectionTitleRow,
        { marginBottom: 5 * scale, minHeight: 17 * scale, gap: 7 * scale },
      ]}
    >
      <View style={styles.sectionLine} />
      <Text style={[styles.sectionTitle, { fontSize: sectionTextSize }]}>{children}</Text>
      <View style={styles.sectionLine} />
    </View>
  );
}

export default function SettingsRow({
  metrics,
  label,
  value,
  onPress,
  showChevron = false,
  showSwitch = false,
  switchValue = false,
  onSwitchChange,
  isLast = false,
  strong = false,
}) {
  const { scale, rowHeight, rowTextSize, sectionTextSize } = metrics;

  return (
    <TouchableOpacity
      activeOpacity={showSwitch || !onPress ? 1 : 0.72}
      onPress={showSwitch ? undefined : onPress}
      disabled={!showSwitch && !onPress}
      style={[
        styles.settingsRow,
        {
          minHeight: rowHeight,
          paddingHorizontal: 3 * scale,
          paddingVertical: 2 * scale,
        },
        isLast && styles.lastRow,
      ]}
    >
      <Text
        numberOfLines={1}
        style={[styles.rowLabel, { fontSize: rowTextSize }, strong && styles.strongLabel]}
      >
        {label}
      </Text>

      <View style={styles.rowRight}>
        {value ? (
          <Text
            numberOfLines={1}
            style={[styles.rowValue, { fontSize: sectionTextSize + 2 * scale }]}
          >
            {value}
          </Text>
        ) : null}

        {showSwitch ? (
          <Pressable
            onPress={() => onSwitchChange(!switchValue)}
            accessibilityRole="switch"
            accessibilityState={{ checked: switchValue }}
            style={[
              styles.switchTrack,
              {
                width: 42 * scale,
                height: 22 * scale,
                borderRadius: 20 * scale,
                backgroundColor: switchValue ? COLORS.pink : "#827B70",
                padding: 3 * scale,
              },
            ]}
          >
            <View
              style={[
                styles.switchThumb,
                {
                  width: 18 * scale,
                  height: 16 * scale,
                  borderRadius: 12 * scale,
                  alignSelf: switchValue ? "flex-end" : "flex-start",
                },
              ]}
            />
          </Pressable>
        ) : null}

        {showChevron ? (
          <Ionicons name="chevron-forward" size={20 * scale} color="rgba(245,241,209,0.75)" />
        ) : null}
      </View>
    </TouchableOpacity>
  );
}
