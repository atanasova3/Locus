import React, { useState, useRef, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  Image,
  useWindowDimensions,
  Animated,
  Easing,
  Keyboard,
  StyleSheet,
} from "react-native";

import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import tripStyles from "../styles/tripStyles";
import { getTripLayoutMetrics } from "../layouts/tripLayout";
import TripCalendar from "../components/TripCalendar";
import { getCurrentTrip } from "../services/tripStore";
import { useVoiceAssistant } from "../hooks/useVoiceAssistant";
import { useTripChat } from "../hooks/useTripChat";
import { useWaveAnimation } from "../hooks/useWaveAnimation";
import DayWeatherPopup from "../components/DayWeatherPopup";
import DayTipsPopup from "../components/DayTipsPopup";
import { Ionicons } from "@expo/vector-icons";
import ChatInput from "../components/trip/ChatInput";
import QuickActions from "../components/trip/QuickActions";
import ChatHistory from "../components/trip/ChatHistory";
import VoicePanel from "../components/trip/VoicePanel";
import WeatherTipsButtons from "../components/trip/WeatherTipsButtons";
import TripTimelineSection from "../components/trip/TripTimelineSection";
import { COLORS, GRADIENT, GRADIENT_LOCATIONS } from "../theme/colors";

const styles = tripStyles;
export function TripModal({ visible, onClose, trip: initialTrip, navigation, route }) {
  const { width, height } = useWindowDimensions();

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
    assistantMarginTop,
    assistantMinHeight,
    assistantRadius,
    assistantPadding,
    messagePadding,
    messagePaddingRight,
    messageRadius,
    messageFontSize,
    messageLineHeight,
    mascotWidth,
    mascotHeight,
    mascotRight,
    mascotBottom,
    calendarDayWidth,
    calendarViewportWidth,
    backButtonTop,
    backButtonLeft,
    backButtonPadding,
    backButtonIconSize,
    speakingTextFontSize,
  } = layout;

  const [trip, setTrip] = useState(initialTrip ?? null);

  useEffect(() => {
    if (initialTrip) return undefined;
    let cancelled = false;
    getCurrentTrip().then((found) => {
      if (!cancelled && found) setTrip(found);
    });
    return () => {
      cancelled = true;
    };
  }, [initialTrip]);

  const tripDays =
    trip?.days?.map((d) => ({
      id: d.id,
      date: d.date,
      weekday: d.weekday,
    })) ?? [];

  const [selectedDay, setSelectedDay] = useState(1);
  const currentItems = trip?.days?.find((d) => d.id === selectedDay)?.items ?? [];
  const [chatOpen, setChatOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [activeQuickAction, setActiveQuickAction] = useState(null);
  const [weatherOpen, setWeatherOpen] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);
  const [contentHeight, setContentHeight] = useState(0);
  const [calendarHeight, setCalendarHeight] = useState(0);
  const [voiceMode, setVoiceMode] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const chatScrollRef = useRef(null);
  const handledAssistantRequest = useRef(null);

  useEffect(() => {
    if (!trip?.days?.length) return;
    if (!trip.days.some((d) => d.id === selectedDay)) {
      setSelectedDay(trip.days[0].id);
    }
  }, [trip, selectedDay]);

  const { message, setMessage, chatMessages, setChatMessages, sending, sendMessage } = useTripChat({
    trip,
    setTrip,
    editMode,
    onTripEdited: () => closeChat(),
  });

  const assistantHeight = useRef(new Animated.Value(assistantMinHeight)).current;

  const { panelCollapsedHeight, assistantCollapsedHeight } = (() => {
    if (!contentHeight || !calendarHeight) {
      return {
        panelCollapsedHeight: panelMinHeight,
        assistantCollapsedHeight: assistantMinHeight,
      };
    }

    const free = contentHeight - calendarHeight - 12 * scale - panelMarginTop - assistantMarginTop;

    const panel = Math.min(panelMinHeight, Math.max(140 * scale, free - assistantMinHeight));
    const assistant = Math.min(assistantMinHeight, Math.max(160 * scale, free - panel));

    return { panelCollapsedHeight: panel, assistantCollapsedHeight: assistant };
  })();

  const timelineHeight = useRef(new Animated.Value(panelMinHeight)).current;

  const [wave1, wave2] = useWaveAnimation(voiceMode);

  const { voiceStatus, voiceAnswer, voiceError, voiceLabel, startVoiceTurn } = useVoiceAssistant({
    trip,
    chatMessages,
    setChatMessages,
    voiceMode,
  });

  // Open chat
  const openChat = () => {
    if (chatOpen || timelineOpen) return;

    setChatOpen(true);
    assistantHeight.setValue(assistantCollapsedHeight);

    const expandedHeight = Math.max(
      assistantCollapsedHeight,
      contentHeight - calendarHeight - 12 * scale
    );

    Animated.timing(assistantHeight, {
      toValue: expandedHeight,
      duration: 550,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  };

  // Close chat
  const closeChat = () => {
    Keyboard.dismiss();
    setVoiceMode(false);

    Animated.timing(assistantHeight, {
      toValue: assistantCollapsedHeight,
      duration: 450,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      setChatOpen(false);
    });
  };

  // Open timeline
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

  // Close timeline
  const closeTimeline = () => {
    Animated.timing(timelineHeight, {
      toValue: panelCollapsedHeight,
      duration: 450,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      setTimelineOpen(false);
    });
  };

  useEffect(() => {
    if (!route?.params?.openTimeline) return;
    if (!trip || contentHeight === 0 || calendarHeight === 0) return;

    navigation.setParams({ openTimeline: undefined });
    openTimeline();
  }, [route?.params?.openTimeline, trip, contentHeight, calendarHeight, navigation, openTimeline]);

  useEffect(() => {
    const { assistantMode, assistantRequestId } = route?.params ?? {};
    if (
      (assistantMode !== "chat" && assistantMode !== "voice") ||
      !assistantRequestId ||
      assistantRequestId === handledAssistantRequest.current ||
      contentHeight === 0 ||
      calendarHeight === 0
    ) {
      return;
    }

    handledAssistantRequest.current = assistantRequestId;
    setTimelineOpen(false);
    timelineHeight.setValue(panelMinHeight);
    setChatOpen(true);
    setVoiceMode(assistantMode === "voice");
    assistantHeight.setValue(assistantCollapsedHeight);

    const expandedHeight = Math.max(
      assistantCollapsedHeight,
      contentHeight - calendarHeight - 12 * scale
    );

    Animated.timing(assistantHeight, {
      toValue: expandedHeight,
      duration: 550,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    navigation.setParams({
      assistantMode: undefined,
      assistantRequestId: undefined,
    });
  }, [
    assistantHeight,
    assistantCollapsedHeight,
    assistantMinHeight,
    calendarHeight,
    contentHeight,
    navigation,
    panelMinHeight,
    route?.params?.assistantMode,
    route?.params?.assistantRequestId,
    scale,
    timelineHeight,
  ]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={chatOpen ? closeChat : timelineOpen ? closeTimeline : onClose}
    >
      <View
        style={[
          styles.overlay,
          {
            paddingHorizontal: modalHorizontalPadding,
          },
        ]}
      >
        {/* Blur */}
        <BlurView intensity={55} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, styles.scrim]} />

        <LinearGradient
          colors={GRADIENT}
          locations={GRADIENT_LOCATIONS}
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
          {/* Close modal */}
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
            onPress={onClose}
          >
            <Text style={[styles.closeText, { fontSize: closeFontSize }]}>×</Text>
          </Pressable>

          <View
            style={styles.content}
            onLayout={(event) => {
              setContentHeight(event.nativeEvent.layout.height);
            }}
          >
            {/* Calendar */}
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

            {/* Expanding timeline */}
            <TripTimelineSection
              layout={layout}
              chatOpen={chatOpen}
              closeTimeline={closeTimeline}
              currentItems={currentItems}
              openTimeline={openTimeline}
              panelCollapsedHeight={panelCollapsedHeight}
              timelineHeight={timelineHeight}
              timelineOpen={timelineOpen}
            />

            {/* Weather, tips */}
            <WeatherTipsButtons
              layout={layout}
              chatOpen={chatOpen}
              setTipsOpen={setTipsOpen}
              setWeatherOpen={setWeatherOpen}
              timelineOpen={timelineOpen}
              tipsOpen={tipsOpen}
              weatherOpen={weatherOpen}
            />

            {/* Loki assistant */}
            {!timelineOpen && (
              <Pressable
                onPress={openChat}
                style={[
                  styles.assistantPressable,
                  {
                    marginTop: chatOpen ? "auto" : assistantMarginTop,
                  },
                ]}
              >
                <Animated.View
                  style={[
                    styles.assistantBox,
                    {
                      height: chatOpen ? assistantHeight : assistantCollapsedHeight,
                      minHeight: assistantCollapsedHeight,
                      borderRadius: assistantRadius,
                      padding: assistantPadding,
                    },
                  ]}
                >
                  {/* Collapsed message */}
                  {!chatOpen && (
                    <View
                      style={[
                        styles.message,
                        {
                          padding: messagePadding,
                          paddingRight: messagePaddingRight,
                          borderRadius: messageRadius,
                        },
                      ]}
                      pointerEvents="none"
                    >
                      <Text
                        style={[
                          styles.messageText,
                          {
                            fontSize: messageFontSize,
                            lineHeight: messageLineHeight,
                          },
                        ]}
                      >
                        Lost? Hungry? Need directions? Looking for a restroom? Wondering where your
                        gate is or how to get there? I can also help you personalize your trip. Want
                        to upgrade to a luxury hotel, find a cheaper option, discover the best
                        restaurants, add attractions, or change your itinerary? Just ask!
                      </Text>
                    </View>
                  )}

                  {/* Expanded chat */}
                  {chatOpen && (
                    <>
                      {/* Back button */}
                      <Pressable
                        onPress={() => {
                          if (voiceMode) {
                            setVoiceMode(false);
                          } else {
                            closeChat();
                          }
                        }}
                        style={[
                          styles.backButton,
                          {
                            top: backButtonTop,
                            left: backButtonLeft,
                            padding: backButtonPadding,
                          },
                        ]}
                      >
                        <Ionicons
                          name="chevron-down"
                          size={backButtonIconSize}
                          color={COLORS.cream}
                        />
                      </Pressable>

                      {/* Voice mode */}
                      <VoicePanel
                        layout={layout}
                        startVoiceTurn={startVoiceTurn}
                        voiceAnswer={voiceAnswer}
                        voiceLabel={voiceLabel}
                        voiceMode={voiceMode}
                        voiceStatus={voiceStatus}
                        wave1={wave1}
                        wave2={wave2}
                      />

                      {/* Voice error */}
                      {voiceMode && voiceError ? (
                        <Text
                          style={[
                            styles.speakingText,
                            {
                              fontSize: speakingTextFontSize * 0.7,
                              marginTop: 4,
                              paddingHorizontal: 18,
                              textAlign: "center",
                              opacity: 0.85,
                            },
                          ]}
                        >
                          {voiceError}
                        </Text>
                      ) : null}

                      {/* Chat history */}
                      <ChatHistory
                        layout={layout}
                        chatMessages={chatMessages}
                        chatScrollRef={chatScrollRef}
                        editMode={editMode}
                        sending={sending}
                        voiceMode={voiceMode}
                      />

                      {/* Quick actions */}
                      <QuickActions
                        layout={layout}
                        activeQuickAction={activeQuickAction}
                        openChat={openChat}
                        setActiveQuickAction={setActiveQuickAction}
                        setEditMode={setEditMode}
                        setVoiceMode={setVoiceMode}
                        voiceMode={voiceMode}
                      />
                    </>
                  )}

                  {/* Loki */}
                  <View
                    style={[
                      styles.mascot,
                      {
                        right: mascotRight,
                        bottom: mascotBottom,
                      },
                    ]}
                    pointerEvents="none"
                  >
                    <Image
                      source={require("../assets/images/loki-suitcase.png")}
                      style={[
                        styles.mascotImage,
                        {
                          width: mascotWidth,
                          height: mascotHeight,
                        },
                      ]}
                      resizeMode="contain"
                    />
                  </View>

                  {/* Input */}
                  <ChatInput
                    layout={layout}
                    editMode={editMode}
                    message={message}
                    openChat={openChat}
                    sendMessage={sendMessage}
                    setMessage={setMessage}
                  />
                </Animated.View>
              </Pressable>
            )}
          </View>
        </LinearGradient>
      </View>

      {/* Weather */}
      <DayWeatherPopup
        visible={weatherOpen}
        trip={trip}
        dayId={selectedDay}
        onClose={() => setWeatherOpen(false)}
      />

      <DayTipsPopup
        visible={tipsOpen}
        trip={trip}
        dayId={selectedDay}
        onClose={() => setTipsOpen(false)}
      />
    </Modal>
  );
}
export default function TripScreen({ navigation, route }) {
  return (
    <TripModal
      visible
      trip={route.params?.trip}
      navigation={navigation}
      route={route}
      onClose={() => navigation.replace("Home")}
    />
  );
}
