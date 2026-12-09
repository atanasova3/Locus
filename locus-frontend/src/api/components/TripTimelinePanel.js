import React, { useEffect, useRef } from "react";
import {
  Animated,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Timeline from "./timeline";
import tripStyles from "../styles/tripStyles";
import tripTimelinePanelStyles from "../styles/tripTimelinePanelStyles";
import { getTripTimelinePanelLayoutMetrics } from "../utils/tripTimelinePanelLayout";

const styles = tripStyles;
const localStyles = tripTimelinePanelStyles;

export default function TripTimelinePanel({
  variant = "collapsed",
  visible = true,
  isOpen,
  height,
  layout,
  stops = [],
  currentIndex = 0,
  onOpen,
  onClose,
  onToggle,
  onExpand,
}) {
  const { width, height: screenHeight } = useWindowDimensions();
  const {
    scale,
    panelWidth,
    panelHeight,
    handleWidth,
  } = getTripTimelinePanelLayoutMetrics(width, screenHeight);
  const slideAnim = useRef(
    new Animated.Value(-panelWidth + handleWidth)
  ).current;

  useEffect(() => {
    if (variant !== "collapsed") return undefined;

    const animation = Animated.spring(slideAnim, {
      toValue: isOpen ? 0 : -panelWidth + handleWidth,
      speed: 14,
      bounciness: 3,
      useNativeDriver: true,
    });

    animation.start();
    return () => animation.stop();
  }, [handleWidth, isOpen, panelWidth, slideAnim, variant]);

  if (!visible) return null;

  if (variant === "expanded") {
    const {
      scale: layoutScale,
      panelMinHeight,
      panelRadius,
      panelPaddingVertical,
      panelMarginTop,
      timelineCloseTop,
      timelineCloseRight,
      timelineClosePadding,
      backButtonIconSize,
    } = layout;

    return (
      <Pressable
        onPress={onOpen}
        style={[
          styles.timelinePressable,
          { marginTop: panelMarginTop },
        ]}
      >
        <Animated.View
          style={[
            styles.pinkPanel,
            {
              height,
              minHeight: panelMinHeight,
              borderRadius: panelRadius,
              paddingVertical: panelPaddingVertical,
            },
          ]}
        >
          {isOpen && (
            <Pressable
              onPress={onClose}
              style={[
                styles.timelineCloseButton,
                {
                  top: timelineCloseTop,
                  right: timelineCloseRight,
                  padding: timelineClosePadding,
                },
              ]}
            >
              <Ionicons
                name="chevron-down"
                size={backButtonIconSize}
                color="#CF928A"
              />
            </Pressable>
          )}

          <Timeline
            rowHeight={20 * layoutScale}
            rowGap={20 * layoutScale}
            pointCount={5}
          />
        </Animated.View>
      </Pressable>
    );
  }

  return (
    <View pointerEvents="box-none" style={localStyles.overlay}>
      <Animated.View
        style={[
          styles.pinkPanel,
          localStyles.collapsedPanel,
          {
            width: panelWidth,
            height: panelHeight,
            borderRadius: 30 * scale,
            transform: [{ translateX: slideAnim }],
          },
        ]}
      >
        <View
          pointerEvents="none"
          style={localStyles.collapsedPanelOverlay}
        />

        <View style={localStyles.timelineContent}>
          {stops.length ? (
            <>
              <View style={localStyles.planHeader}>
                <Text
                  style={[
                    localStyles.planTitle,
                    { fontSize: Math.max(18, 19 * scale) },
                  ]}
                >
                  Your plan
                </Text>

              </View>

              <ScrollView
                style={localStyles.planScroll}
                contentContainerStyle={localStyles.planScrollContent}
                showsVerticalScrollIndicator={false}
              >
                {stops.map((stop, index) => (
                  <View
                    key={stop.id}
                    style={[
                      localStyles.stopRow,
                      index === currentIndex && localStyles.stopRowCurrent,
                    ]}
                  >
                    <View
                      style={[
                        localStyles.stopDot,
                        index <= currentIndex && localStyles.stopDotDone,
                        index === currentIndex && localStyles.stopDotCurrent,
                      ]}
                    />

                    <Text
                      numberOfLines={1}
                      style={[
                        localStyles.stopTitle,
                        { fontSize: Math.max(15, 16 * scale) },
                        index === currentIndex && localStyles.stopTitleCurrent,
                      ]}
                    >
                      <Text
                        style={[
                          localStyles.stopTime,
                          { fontSize: Math.max(13, 14 * scale) },
                        ]}
                      >
                        {stop.time ? `${stop.time} · ` : ""}
                      </Text>
                      {stop.title}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </>
          ) : (
            <Timeline
              rowHeight={18 * scale}
              rowGap={15 * scale}
              pointCount={5}
            />
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={onExpand}
          style={[
            localStyles.expandButton,
            { right: handleWidth + 12 },
          ]}
        >
          <Text style={localStyles.expandButtonText}>
            Open full timeline
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isOpen ? "Close timeline" : "Open timeline"}
          onPress={onToggle}
          style={[
            localStyles.handle,
            {
              width: handleWidth,
              height: 82 * scale,
            },
          ]}
        >
          <Ionicons
            name={isOpen ? "chevron-back" : "chevron-forward"}
            size={24 * scale}
            color="#F5F1D1"
          />
        </Pressable>
      </Animated.View>
    </View>
  );
}


