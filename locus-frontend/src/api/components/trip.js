
import React, { useState, useRef, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  useWindowDimensions,
  Animated,
  Easing,
  Keyboard,
} from "react-native";
import { useNavigation } from "@react-navigation/native";

import { LinearGradient } from "expo-linear-gradient";
import tripStyles from "../styles/tripStyles";
import { getTripLayoutMetrics } from "../utils/tripLayout";
import TripCalendar from "./calendar";
import TripTimelinePanel from "./TripTimelinePanel";
import LokiAssistant from "./LokiAssistant";
import { Ionicons } from "@expo/vector-icons";

const styles = tripStyles;

export default function TripPopup({ visible = true, onClose, route }) {
  const navigation = useNavigation();
  const { width, height } = useWindowDimensions();
  const handleClose = onClose ?? (() => navigation.goBack());

  const layout = getTripLayoutMetrics(width, height);
  const {
    scale,
    modalHorizontalPadding,
    modalWidth,
    modalHeight,
    modalRadius,
    modalTopPadding,
    modalSidePadding,
    closeSize,
    closeFontSize,
    closeRight,
    closeTop,
    panelMinHeight,
    panelMarginTop,
    buttonsGap,
    buttonsMarginTop,
    actionButtonHeight,
    actionButtonRadius,
    iconSize,
    actionTextSize,
    assistantMinHeight,
    calendarDayWidth,
    calendarViewportWidth,
  } = layout;

  const tripDays = [
    { id: 1, date: "14", weekday: "M" },
    { id: 2, date: "15", weekday: "T" },
    { id: 3, date: "16", weekday: "W" },
    { id: 4, date: "17", weekday: "T" },
    { id: 5, date: "18", weekday: "F" },
    { id: 6, date: "19", weekday: "S" },
    { id: 7, date: "20", weekday: "S" },
  ];

  const [selectedDay, setSelectedDay] = useState(1);
  const [message, setMessage] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [activeQuickAction, setActiveQuickAction] = useState(null);
  const [contentHeight, setContentHeight] = useState(0);
  const [calendarHeight, setCalendarHeight] = useState(0);
  const [chatMessages, setChatMessages] = useState([]);
  const [voiceMode, setVoiceMode] = useState(false);
  const autoOpenTimeline = useRef(false);

  const assistantHeight = useRef(
    new Animated.Value(assistantMinHeight)
  ).current;

  const timelineHeight = useRef(
    new Animated.Value(panelMinHeight)
  ).current;

  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;

  // OPEN AI CHAT
  const openChat = () => {
    if (chatOpen || timelineOpen) return;

    setChatOpen(true);

    const expandedHeight = Math.max(
      assistantMinHeight,
      contentHeight - calendarHeight - 12 * scale
    );

    Animated.timing(assistantHeight, {
      toValue: expandedHeight,
      duration: 550,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  };

  // CLOSE AI CHAT
  const closeChat = () => {
    Keyboard.dismiss();
    setVoiceMode(false);

    Animated.timing(assistantHeight, {
      toValue: assistantMinHeight,
      duration: 450,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      setChatOpen(false);
    });
  };

  // OPEN TIMELINE
  const openTimeline = () => {
    if (timelineOpen || chatOpen) return;

    setTimelineOpen(true);

    const expandedTimelineHeight = Math.max(
      panelMinHeight,
      contentHeight - calendarHeight - panelMarginTop - 12 * scale
    );

    Animated.timing(timelineHeight, {
      toValue: expandedTimelineHeight,
      duration: 550,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  };

  // CLOSE TIMELINE
  const closeTimeline = () => {
    Animated.timing(timelineHeight, {
      toValue: panelMinHeight,
      duration: 450,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      setTimelineOpen(false);
    });
  };

  useEffect(() => {
    if (
      route?.params?.openTimeline !== true ||
      autoOpenTimeline.current ||
      contentHeight === 0 ||
      calendarHeight === 0
    ) {
      return;
    }

    autoOpenTimeline.current = true;
    openTimeline();
  }, [
    calendarHeight,
    contentHeight,
    openTimeline,
    route?.params?.openTimeline,
  ]);

  // SEND MESSAGE
  const sendMessage = () => {
    if (!message.trim()) return;

    setChatMessages((previous) => [
      ...previous,
      {
        id: Date.now().toString(),
        text: message.trim(),
        sender: "user",
      },
    ]);

    console.log("Message:", message);
    setMessage("");
  };

  // VOICE MODE ANIMATIONS
  useEffect(() => {
    if (!voiceMode) {
      wave1.stopAnimation();
      wave2.stopAnimation();
      wave1.setValue(0);
      wave2.setValue(0);
      return;
    }

    const createPulse = (value, delay) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, {
            toValue: 1,
            duration: 850,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 850,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

    const animation1 = createPulse(wave1, 0);
    const animation2 = createPulse(wave2, 400);

    animation1.start();
    animation2.start();

    return () => {
      animation1.stop();
      animation2.stop();
    };
  }, [voiceMode]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={
        chatOpen
          ? closeChat
          : timelineOpen
          ? closeTimeline
          : handleClose
      }
    >
      <View
        style={[
          styles.overlay,
          {
            paddingHorizontal: modalHorizontalPadding,
          },
        ]}
      >
        <LinearGradient
          colors={[
            "#405D38",
            "#806959",
            "#9C6E68",
            "#996C66",
          ]}
          locations={[0, 0.54, 0.67, 0.92]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[
            styles.modal,
            {
              width: modalWidth,
              height: modalHeight,
              borderRadius: modalRadius,
              paddingTop: modalTopPadding,
              paddingHorizontal: modalSidePadding,
            },
          ]}
        >
          {/* CLOSE MODAL */}
          <Pressable
            style={[
              styles.close,
              {
                width: closeSize,
                height: closeSize,
                right: closeRight,
                top: closeTop,
              },
            ]}
            onPress={handleClose}
          >
            <Text
              style={[
                styles.closeText,
                { fontSize: closeFontSize },
              ]}
            >
              ×
            </Text>
          </Pressable>

          <View
            style={styles.content}
            onLayout={(event) => {
              setContentHeight(event.nativeEvent.layout.height);
            }}
          >
            {/* CALENDAR - ALWAYS VISIBLE */}
            <View
              onLayout={(event) => {
                setCalendarHeight(event.nativeEvent.layout.height);
              }}
            >
              <TripCalendar
                days={tripDays}
                selectedDay={selectedDay}
                onSelectDay={setSelectedDay}
                dayWidth={calendarDayWidth}
                viewportWidth={calendarViewportWidth}
                scale={scale}
              />
            </View>

            <TripTimelinePanel
              variant="expanded"
              visible={!chatOpen}
              isOpen={timelineOpen}
              height={timelineHeight}
              layout={layout}
              onOpen={openTimeline}
              onClose={closeTimeline}
            />

            {/* WEATHER AND TIPS */}
            {!chatOpen && !timelineOpen && (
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
                  style={[
                    styles.actionButton,
                    {
                      height: actionButtonHeight,
                      borderRadius: actionButtonRadius,
                    },
                  ]}
                >
                  <Ionicons
                    name="sunny-outline"
                    size={iconSize}
                    color="#F5F1D1"
                  />

                  <Text
                    style={[
                      styles.actionText,
                      { fontSize: actionTextSize },
                    ]}
                  >
                    Weather
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.actionButton,
                    {
                      height: actionButtonHeight,
                      borderRadius: actionButtonRadius,
                    },
                  ]}
                >
                  <Ionicons
                    name="bulb-outline"
                    size={iconSize}
                    color="#F5F1D1"
                  />

                  <Text
                    style={[
                      styles.actionText,
                      { fontSize: actionTextSize },
                    ]}
                  >
                    Tips
                  </Text>
                </Pressable>
              </View>
            )}

            <LokiAssistant
              visible={!timelineOpen}
              chatOpen={chatOpen}
              assistantHeight={assistantHeight}
              layout={layout}
              message={message}
              setMessage={setMessage}
              onSendMessage={sendMessage}
              chatMessages={chatMessages}
              voiceMode={voiceMode}
              setVoiceMode={setVoiceMode}
              activeQuickAction={activeQuickAction}
              setActiveQuickAction={setActiveQuickAction}
              wave1={wave1}
              wave2={wave2}
              onOpen={openChat}
              onClose={closeChat}
            />

          </View>
        </LinearGradient>
      </View>
    </Modal>
  );
}
