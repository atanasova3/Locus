import React from "react";
import { View, Text, Pressable, Animated, ScrollView } from "react-native";
import tripStyles from "../../styles/tripStyles";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../theme/colors";

const styles = tripStyles;

// Day timeline that expands over the screen
export default function TripTimelineSection({
  layout,
  chatOpen,
  closeTimeline,
  currentItems,
  openTimeline,
  panelCollapsedHeight,
  timelineHeight,
  timelineOpen,
}) {
  const {
    backButtonIconSize,
    panelMarginTop,
    panelPaddingVertical,
    panelRadius,
    scale,
    timelineClosePadding,
    timelineCloseRight,
    timelineCloseTop,
  } = layout;

  return (
    (!chatOpen && (
      <Pressable
        onPress={openTimeline}
        style={[styles.timelinePressable, { marginTop: panelMarginTop }]}
      >
        <Animated.View
          style={[
            styles.pinkPanel,
            timelineOpen && styles.timelineReadablePanel,
            {
              height: timelineOpen ? timelineHeight : panelCollapsedHeight,
              minHeight: panelCollapsedHeight,
              borderRadius: panelRadius,
              paddingVertical: panelPaddingVertical,
            },
          ]}
        >
          {timelineOpen && (
            <Pressable
              onPress={closeTimeline}
              style={[
                styles.timelineCloseButton,
                {
                  top: timelineCloseTop,
                  right: timelineCloseRight,
                  padding: timelineClosePadding,
                },
              ]}
            >
              <Ionicons name="chevron-down" size={backButtonIconSize} color={COLORS.sand} />
            </Pressable>
          )}

          <ScrollView
            scrollEnabled={timelineOpen}
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
            style={styles.timelineScroll}
            contentContainerStyle={{
              paddingHorizontal: 16 * scale,
              paddingRight: 30 * scale,
              paddingTop: 12 * scale,
              paddingBottom: 12 * scale,
            }}
          >
            {currentItems.length === 0 ? (
              <Text
                style={{
                  color: "#FFF7DC",
                  fontSize: Math.max(16, 17 * scale),
                }}
              >
                No itinerary yet
              </Text>
            ) : (
              currentItems.map((item, i) => (
                <View
                  key={`${item.time}-${i}`}
                  style={{
                    flexDirection: "row",
                    marginBottom: 18 * scale,
                  }}
                >
                  <View
                    style={{
                      alignItems: "center",
                      marginRight: 10 * scale,
                    }}
                  >
                    <View
                      style={{
                        width: 10 * scale,
                        height: 10 * scale,
                        borderRadius: 5 * scale,
                        backgroundColor: "#E6A697",
                        marginTop: 7 * scale,
                      }}
                    />
                    {i < currentItems.length - 1 && (
                      <View
                        style={{
                          width: 2,
                          flex: 1,
                          marginTop: 4 * scale,
                          backgroundColor: "rgba(230,166,151,0.72)",
                        }}
                      />
                    )}
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: COLORS.ivory,
                        fontSize: Math.max(18, 19 * scale),
                        lineHeight: Math.max(24, 25 * scale),
                        fontFamily: "Inter_700Bold",
                      }}
                    >
                      {item.time} · {item.title}
                    </Text>
                    {!!item.description && (
                      <Text
                        style={{
                          color: "#FFF3D8",
                          fontSize: Math.max(16, 17 * scale),
                          lineHeight: Math.max(22, 23 * scale),
                          fontFamily: "Inter_400Regular",
                          marginTop: 5 * scale,
                        }}
                      >
                        {item.description}
                      </Text>
                    )}
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </Animated.View>
      </Pressable>
    )) ||
    null
  );
}
