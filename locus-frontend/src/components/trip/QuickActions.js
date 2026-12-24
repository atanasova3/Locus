import React from "react";
import { View, Text, Pressable } from "react-native";
import tripStyles from "../../styles/tripStyles";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../theme/colors";

const styles = tripStyles;

// Quick action chips above the input
export default function QuickActions({
  layout,
  activeQuickAction,
  openChat,
  setActiveQuickAction,
  setEditMode,
  setVoiceMode,
  voiceMode,
}) {
  const {
    quickActionIconSize,
    quickActionPaddingHorizontal,
    quickActionPaddingVertical,
    quickActionRadius,
    quickActionTextMarginLeft,
    quickActionTextSize,
    quickActionsBottom,
    quickActionsGap,
    quickActionsLeft,
  } = layout;

  return (
    (!voiceMode && (
      <View
        style={[
          styles.quickActions,
          {
            left: quickActionsLeft,
            bottom: quickActionsBottom,
            gap: quickActionsGap,
          },
        ]}
      >
        {[
          {
            icon: "mic-outline",
            label: "Speak to me",
          },
          {
            icon: "chatbubble-ellipses",
            label: "Ask anything",
          },
          {
            icon: "build-outline",
            label: "Edit your trip",
          },
        ].map((item, index) => (
          <Pressable
            key={index}
            onPress={() => {
              setActiveQuickAction(index);

              if (index === 0) {
                setVoiceMode(true);
              } else if (index === 1) {
                setVoiceMode(false);
                setEditMode(false);
                openChat();
              } else if (index === 2) {
                setVoiceMode(false);
                setEditMode(true);
                openChat();
              }
            }}
            style={[
              styles.quickAction,
              activeQuickAction === index && styles.quickActionActive,
              {
                borderRadius: quickActionRadius,
                paddingHorizontal: quickActionPaddingHorizontal,
                paddingVertical: quickActionPaddingVertical,
              },
            ]}
          >
            <Ionicons
              name={item.icon}
              size={quickActionIconSize}
              color={activeQuickAction === index ? COLORS.cream : COLORS.pink}
            />

            <Text
              style={[
                styles.quickActionText,
                activeQuickAction === index && styles.quickActionTextActive,
                {
                  fontSize: quickActionTextSize,
                  marginLeft: quickActionTextMarginLeft,
                },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    )) ||
    null
  );
}
