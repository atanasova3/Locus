import React, { useState, useRef, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  TextInput,
  Image,
  Platform,
  useWindowDimensions,
  Animated,
  Easing,
  ScrollView,
  Keyboard,
  StyleSheet,
} from "react-native";

import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import tripStyles from "../styles/tripStyles";
import { getTripLayoutMetrics } from "../utils/tripLayout";
import TripCalendar from "../components/calendar";
import { chatAboutTrip, chatAboutTripStream } from "../utils/tripApi";
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioRecorder,
} from "expo-audio";
import { fetchSpeechUrl, transcribeSpeech } from "../utils/voice";
import {
  browserCanRecord,
  listenInBrowser,
  readRecordedAudio,
  recordUntilSilence,
} from "../utils/listen";
import { getCurrentTrip, saveTrip } from "../utils/tripStore";
import DayWeatherPopup from "../components/DayWeatherPopup";
import DayTipsPopup from "../components/DayTipsPopup";
import { Ionicons } from "@expo/vector-icons";

const styles = tripStyles;
export function TripModal({ visible, onClose, trip: initialTrip, navigation, route }) {
  const { width, height } = useWindowDimensions();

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
    panelRadius,
    panelPaddingVertical,
    panelMarginTop,
    buttonsGap,
    buttonsMarginTop,
    actionButtonHeight,
    actionButtonRadius,
    iconSize,
    actionTextSize,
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
    inputInset,
    inputBottom,
    inputHeight,
    inputRadius,
    inputPaddingHorizontal,
    inputFontSize,
    sendButtonSize,
    calendarDayWidth,
    calendarViewportWidth,
    backButtonTop,
    backButtonLeft,
    backButtonPadding,
    backButtonIconSize,
    timelineCloseTop,
    timelineCloseRight,
    timelineClosePadding,
    chatScrollMarginTop,
    chatScrollMarginBottom,
    chatBubbleRadius,
    chatBubblePadding,
    welcomeBubbleMarginBottom,
    chatBubbleMarginBottom,
    chatTextFontSize,
    chatTextLineHeight,
    quickActionsLeft,
    quickActionsBottom,
    quickActionsGap,
    quickActionRadius,
    quickActionPaddingHorizontal,
    quickActionPaddingVertical,
    quickActionIconSize,
    quickActionTextSize,
    quickActionTextMarginLeft,
    voiceContainerMarginTop,
    voiceContainerMarginBottom,
    voiceOrbWidth,
    voiceOrbHeight,
    voiceWaveBaseWidth,
    voiceWaveWidthStep,
    voiceWaveBaseHeight,
    voiceWaveHeightStep,
    voiceWaveLeftBase,
    voiceWaveSideStep,
    voiceWaveBorderWidth,
    voiceWaveTopRadius,
    voiceWaveBottomRadius,
    microphoneSize,
    microphoneRadius,
    microphoneIconSize,
    speakingTextFontSize,
    speakingTextMarginTop,
  } = getTripLayoutMetrics(width, height);

  // The plan lives in state so an edit from the chat can replace it in place.
  const [trip, setTrip] = useState(initialTrip ?? null);

  // Opened from another screen (the map) without the trip in its params.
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
  const currentItems =
    trip?.days?.find((d) => d.id === selectedDay)?.items ?? [];
  const [message, setMessage] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [activeQuickAction, setActiveQuickAction] = useState(null);
  const [weatherOpen, setWeatherOpen] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);
  const [contentHeight, setContentHeight] = useState(0);
  const [calendarHeight, setCalendarHeight] = useState(0);
  const [chatMessages, setChatMessages] = useState([]);
  const [voiceMode, setVoiceMode] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [sending, setSending] = useState(false);
  const chatScrollRef = useRef(null);
  const handledAssistantRequest = useRef(null);

  // An edit can drop the day the traveler was looking at.
  useEffect(() => {
    if (!trip?.days?.length) return;
    if (!trip.days.some((d) => d.id === selectedDay)) {
      setSelectedDay(trip.days[0].id);
    }
  }, [trip, selectedDay]);

  // The chat belongs to the trip, so a finished trip can show it on the home page.
  const tripRef = useRef(trip);
  const loadedHistoryFor = useRef(null);

  useEffect(() => {
    tripRef.current = trip;
  }, [trip]);

  useEffect(() => {
    if (!trip?.id || loadedHistoryFor.current === trip.id) return;
    loadedHistoryFor.current = trip.id;

    if (Array.isArray(trip.chatHistory) && trip.chatHistory.length) {
      setChatMessages(trip.chatHistory);
    }
  }, [trip?.id, trip?.chatHistory]);

  useEffect(() => {
    if (!tripRef.current?.id || !chatMessages.length) return;

    saveTrip({ ...tripRef.current, chatHistory: chatMessages }).catch((e) =>
      console.log("COULD NOT SAVE CHAT:", e.message)
    );
  }, [chatMessages]);

  const assistantHeight = useRef(
    new Animated.Value(assistantMinHeight)
  ).current;

  // fixed cuts
  const { panelCollapsedHeight, assistantCollapsedHeight } = (() => {
    if (!contentHeight || !calendarHeight) {
      return {
        panelCollapsedHeight: panelMinHeight,
        assistantCollapsedHeight: assistantMinHeight,
      };
    }

    const free =
      contentHeight -
      calendarHeight -
      12 * scale -
      panelMarginTop -
      assistantMarginTop;

    const panel = Math.min(
      panelMinHeight,
      Math.max(140 * scale, free - assistantMinHeight)
    );
    const assistant = Math.min(
      assistantMinHeight,
      Math.max(160 * scale, free - panel)
    );

    return { panelCollapsedHeight: panel, assistantCollapsedHeight: assistant };
  })();

  const timelineHeight = useRef(
    new Animated.Value(panelMinHeight)
  ).current;

  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;

  // ==================================================
  // SPEAKING WITH LOKI: TALK, AND HE ANSWERS OUT LOUD
  // ==================================================

  // idle | listening | recording | thinking | speaking
  const [voiceStatus, setVoiceStatus] = useState("idle");
  const [voiceAnswer, setVoiceAnswer] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const voicePlayer = useAudioPlayer(null);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  // Bumped whenever voice mode closes, so a speech file that is still being
  // fetched cannot start playing after the traveler has closed the popup.
  const voiceRequestRef = useRef(0);
  // Ends the web recording early when the traveler taps the mic again.
  const stopWebRecordingRef = useRef(null);

  useEffect(() => {
    const subscription = voicePlayer.addListener("playbackStatusUpdate", (status) => {
      if (status.didJustFinish) setVoiceStatus("idle");
    });

    return () => subscription.remove();
  }, [voicePlayer]);

  useEffect(() => () => voicePlayer.pause(), [voicePlayer]);

  const speakVoiceAnswer = async (text) => {
    const requestId = ++voiceRequestRef.current;
    setVoiceError("");
    setVoiceStatus("speaking");

    try {
      // Recording leaves the phone in a "play and record" session, where sound
      // goes to the earpiece and is effectively silent. Reset it to playback
      // before the answer is spoken.
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        shouldRouteThroughEarpiece: false,
      }).catch(() => {});

      const audioUrl = await fetchSpeechUrl(text);
      // The popup was closed while the voice was being generated: stay silent.
      if (voiceRequestRef.current !== requestId) return;

      voicePlayer.replace({ uri: audioUrl });
      voicePlayer.play();

      // A remote MP3 ignores play() until it has buffered, so keep starting it
      // until it is really running instead of trusting the first call.
      for (let attempt = 0; attempt < 20; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        if (voiceRequestRef.current !== requestId) return;
        if (voicePlayer.playing || voicePlayer.currentTime > 0) return;
        voicePlayer.play();
      }

      setVoiceStatus("idle");
      setVoiceError("I wrote the answer but the phone stayed quiet. Check the volume and try again.");
    } catch (err) {
      if (voiceRequestRef.current !== requestId) return;
      setVoiceStatus("idle");
      setVoiceError(`I could not read it out: ${err.message}`);
    }
  };

  const askByVoice = async (question) => {
    const asked = String(question || "").trim();

    if (!asked) {
      setVoiceStatus("idle");
      setVoiceAnswer("I did not catch that. Tap the microphone and ask again.");
      return;
    }

    setVoiceAnswer("");
    setVoiceError("");
    setVoiceStatus("thinking");

    const history = chatMessages.slice(-6).map((m) => ({ sender: m.sender, text: m.text }));

    setChatMessages((previous) => [
      ...previous,
      { id: `${Date.now()}-user`, text: asked, sender: "user" },
    ]);

    try {
      let answer = "";

      await chatAboutTripStream({
        trip,
        message: asked,
        history,
        // Spoken answers are shorter and phrased the way a person talks.
        voice: true,
        onDelta: (chunk) => {
          answer += chunk;
          setVoiceAnswer(answer);
        },
      });

      answer = answer.trim() || "Sorry, I could not find an answer to that.";

      setChatMessages((previous) => [
        ...previous,
        { id: `${Date.now()}-assistant`, text: answer, sender: "assistant" },
      ]);

      setVoiceAnswer(answer);
      await speakVoiceAnswer(answer);
    } catch (err) {
      setVoiceStatus("idle");
      setVoiceAnswer(`Sorry, I could not do that: ${err.message}`);
    }
  };

  // WEB: one tap listens and asks. PHONE: tap to record, tap again to send.
  const startVoiceTurn = async () => {
    // A second tap while listening sends what was said straight away.
    if (voiceStatus === "listening") {
      stopWebRecordingRef.current?.();
      return;
    }
    if (voiceStatus === "thinking") return;

    if (Platform.OS === "web") {
      setVoiceAnswer("");
      setVoiceError("");
      setVoicePlayerIdle();
      setVoiceStatus("listening");
      const turn = voiceRequestRef.current;

      try {
        const question = await listenOnWeb();
        // The popup was closed while listening: drop the question.
        if (voiceRequestRef.current !== turn) return;
        await askByVoice(question);
      } catch (err) {
        if (voiceRequestRef.current !== turn) return;
        setVoiceStatus("idle");
        setVoiceAnswer(err.message);
      }
      return;
    }

    if (voiceStatus !== "recording") {
      try {
        const permission = await AudioModule.requestRecordingPermissionsAsync();
        if (!permission.granted) {
          throw new Error("Loki needs the microphone. Allow it in your settings to talk to him.");
        }

        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        recorder.record();

        setVoiceAnswer("");
        setVoiceStatus("recording");
      } catch (err) {
        setVoiceStatus("idle");
        setVoiceAnswer(err.message);
      }
      return;
    }

    try {
      await recorder.stop();
      setVoiceStatus("thinking");

      const recorded = await readRecordedAudio(recorder.uri);
      const question = await transcribeSpeech(recorded.audio, recorded.mimeType);

      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
      await askByVoice(question);
    } catch (err) {
      setVoiceStatus("idle");
      setVoiceAnswer(err.message);
    }
  };

  // WEB: record until the traveler stops talking and let the server transcribe
  // it (it recognises Bulgarian and English on its own). The browser's built-in
  // recognition only understands the browser's language, so it is kept as the
  // fallback for when recording or the server's speech-to-text is unavailable.
  const listenOnWeb = async () => {
    if (!browserCanRecord()) return listenInBrowser();

    const recording = recordUntilSilence();
    stopWebRecordingRef.current = recording.stop;
    let recorded;
    try {
      recorded = await recording.promise;
    } finally {
      stopWebRecordingRef.current = null;
    }

    setVoiceStatus("thinking");
    try {
      return await transcribeSpeech(recorded.audio, recorded.mimeType);
    } catch (err) {
      const serverCannotListen = [
        "ELEVENLABS_NO_KEY",
        "ELEVENLABS_STT_PERMISSION",
        "ELEVENLABS_STT_PLAN",
      ].includes(err.code);
      if (!serverCannotListen) throw err;
      setVoiceStatus("listening");
      return listenInBrowser();
    }
  };

  // Stops an answer that is still being read out when a new question starts.
  const setVoicePlayerIdle = () => {
    voiceRequestRef.current += 1;
    try {
      voicePlayer.pause();
    } catch (err) {
      // The player may not have a source yet.
    }
  };

  const voiceLabel =
    voiceStatus === "listening"
      ? "Listening… tap the mic when you are done"
      : voiceStatus === "recording"
        ? "Recording — tap the mic again when you are done"
        : voiceStatus === "thinking"
          ? "Loki is thinking…"
          : voiceStatus === "speaking"
            ? "Speaking with Loki"
            : "Tap the microphone to ask";

  // Opening Loki in voice mode starts the conversation straight away.
  useEffect(() => {
    if (!voiceMode) {
      // Leaving voice mode must silence Loki immediately, including a reply
      // that was still being synthesized when the popup closed.
      voiceRequestRef.current += 1;
      try {
        voicePlayer.pause();
      } catch (err) {
        // The player can already be released while the screen unmounts.
      }
      stopWebRecordingRef.current?.();
      if (voiceStatus === "recording") {
        recorder.stop().catch(() => {});
        setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
      }
      setVoiceStatus("idle");
      setVoiceAnswer("");
      setVoiceError("");
      return;
    }

    startVoiceTurn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceMode]);

  // OPEN AI CHAT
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

  // CLOSE AI CHAT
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
      toValue: panelCollapsedHeight,
      duration: 450,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      setTimelineOpen(false);
    });
  };

  // OPEN THE TIMELINE WHEN THE SCREEN WAS OPENED FOR IT
  useEffect(() => {
    if (!route?.params?.openTimeline) return;
    if (!trip || contentHeight === 0 || calendarHeight === 0) return;

    navigation.setParams({ openTimeline: undefined });
    openTimeline();
  }, [
    route?.params?.openTimeline,
    trip,
    contentHeight,
    calendarHeight,
    navigation,
    openTimeline,
  ]);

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

  // SEND MESSAGE: ask a question, or edit the plan in "edit" mode
  const sendMessage = async () => {
    const text = message.trim();
    if (!text || sending) return;

    const mode = editMode ? "edit" : "ask";
    const history = chatMessages.slice(-6).map((m) => ({
      sender: m.sender,
      text: m.text,
    }));

    setChatMessages((previous) => [
      ...previous,
      {
        id: `${Date.now()}-user`,
        text,
        sender: "user",
      },
    ]);
    setMessage("");
    setSending(true);

    // A question is answered live: the bubble fills in as Loki writes, so there
    // is something on screen after about a second instead of a spinner.
    if (mode === "ask") {
      const answerId = `${Date.now()}-assistant`;
      let answer = "";
      let lastPaint = 0;

      setChatMessages((previous) => [
        ...previous,
        { id: answerId, text: "", sender: "assistant" },
      ]);

      const paint = (force = false) => {
        const now = Date.now();
        if (!force && now - lastPaint < 120) return;
        lastPaint = now;
        const shown = answer;

        setChatMessages((previous) =>
          previous.map((m) => (m.id === answerId ? { ...m, text: shown } : m))
        );
      };

      try {
        await chatAboutTripStream({
          trip,
          message: text,
          history,
          onDelta: (chunk) => {
            answer += chunk;
            paint();
          },
        });

        if (!answer.trim()) throw new Error("Loki did not answer. Please ask again.");
        paint(true);
      } catch (e) {
        const failure = answer.trim() || `Sorry, I could not do that: ${e.message}`;

        setChatMessages((previous) =>
          previous.map((m) => (m.id === answerId ? { ...m, text: failure } : m))
        );
      } finally {
        setSending(false);
      }

      return;
    }

    try {
      const result = await chatAboutTrip({ trip, message: text, mode, history });

      if (mode === "edit" && result.trip) {
        // Keep the saved trip in sync with the edited plan.
        const updatedTrip = trip?.id
          ? await saveTrip({ ...trip, ...result.trip, id: trip.id })
          : result.trip;

        setTrip(updatedTrip);
        // Show the rewritten plan instead of leaving the chat covering it.
        closeChat();
      }

      setChatMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-assistant`,
          text:
            result.answer ||
            (mode === "edit"
              ? "Done - I updated your plan."
              : "Sorry, I could not find an answer to that."),
          sender: "assistant",
        },
      ]);
    } catch (e) {
      setChatMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-error`,
          text: `Sorry, I could not do that: ${e.message}`,
          sender: "assistant",
        },
      ]);
    } finally {
      setSending(false);
    }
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
          : onClose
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
        {/* BLURRED SCREEN BEHIND THE POPUP */}
        <BlurView
          intensity={55}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />
        <View style={[StyleSheet.absoluteFill, styles.scrim]} />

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
            onPress={onClose}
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

            {/* EXPANDING TIMELINE */}
            {!chatOpen && (
              <Pressable
                onPress={openTimeline}
                style={[
                  styles.timelinePressable,
                  { marginTop: panelMarginTop },
                ]}
              >
                <Animated.View
                  style={[
                    styles.pinkPanel,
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
                      <Ionicons
                        name="chevron-down"
                        size={backButtonIconSize}
                        color="#F3DCC3"
                      />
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
                      paddingTop: 4 * scale,
                    }}
                  >
                    {currentItems.length === 0 ? (
                      <Text
                        style={{
                          color: "#F5F1D1",
                          fontSize: 13 * scale,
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
                            marginBottom: 14 * scale,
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
                                backgroundColor: "#CF928A",
                                marginTop: 4 * scale,
                              }}
                            />
                            {i < currentItems.length - 1 && (
                              <View
                                style={{
                                  width: 2,
                                  flex: 1,
                                  marginTop: 4 * scale,
                                  backgroundColor: "rgba(207,146,138,0.45)",
                                }}
                              />
                            )}
                          </View>

                          <View style={{ flex: 1 }}>
                            <Text
                              style={{
                                color: "#F5F1D1",
                                fontSize: 14 * scale,
                                fontFamily: "Inter_700Bold",
                              }}
                            >
                              {item.time} · {item.title}
                            </Text>
                            {!!item.description && (
                              <Text
                                style={{
                                  color: "#F3DCC3",
                                  fontSize: 12 * scale,
                                  fontFamily: "Inter_400Regular",
                                  marginTop: 2 * scale,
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
            )}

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
                  onPress={() => setWeatherOpen((open) => !open)}
                  style={[
                    styles.actionButton,
                    {
                      height: actionButtonHeight,
                      borderRadius: actionButtonRadius,
                    },
                    weatherOpen && {
                      borderColor: "#CF928A",
                    },
                  ]}
                >
                  <Ionicons
                    name="sunny-outline"
                    size={iconSize}
                    color="#F3DCC3"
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
                  onPress={() => setTipsOpen((open) => !open)}
                  style={[
                    styles.actionButton,
                    {
                      height: actionButtonHeight,
                      borderRadius: actionButtonRadius,
                    },
                    tipsOpen && {
                      borderColor: "#CF928A",
                    },
                  ]}
                >
                  <Ionicons
                    name="bulb-outline"
                    size={iconSize}
                    color="#F3DCC3"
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

            {/* EXPANDING LOKI ASSISTANT */}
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
                  {/* COLLAPSED MESSAGE */}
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
                        Lost? Hungry? Need directions? Looking
                        for a restroom? Wondering where your
                        gate is or how to get there? I can also
                        help you personalize your trip. Want to
                        upgrade to a luxury hotel, find a cheaper
                        option, discover the best restaurants,
                        add attractions, or change your itinerary?
                        Just ask!
                      </Text>
                    </View>
                  )}

                  {/* EXPANDED CHAT */}
                  {chatOpen && (
                    <>
                      {/* BACK BUTTON */}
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
                          color="#F5F1D1"
                        />
                      </Pressable>

                      {/* VOICE MODE */}
                      {voiceMode && (
                        <View
                          style={[
                            styles.voiceContainer,
                            {
                              marginTop: voiceContainerMarginTop,
                              marginBottom: voiceContainerMarginBottom,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.voiceOrb,
                              {
                                width: voiceOrbWidth,
                                height: voiceOrbHeight,
                              },
                            ]}
                          >
                            {/* LEFT SEMICIRCLE WAVES */}
                            {[0, 1].map((item) => {
                              const wave = item === 0 ? wave1 : wave2;

                              return (
                                <Animated.View
                                  key={`left-${item}`}
                                  style={[
                                    styles.voiceWave,
                                    styles.voiceWaveLeft,
                                    {
                                      width:
                                        voiceWaveBaseWidth +
                                        item * voiceWaveWidthStep,
                                      height:
                                        voiceWaveBaseHeight +
                                        item * voiceWaveHeightStep,
                                      left:
                                        voiceWaveLeftBase +
                                        item * voiceWaveSideStep,
                                      borderLeftWidth: voiceWaveBorderWidth,
                                      borderTopWidth: voiceWaveBorderWidth,
                                      borderBottomWidth:
                                        voiceWaveBorderWidth,
                                      borderTopLeftRadius:
                                        voiceWaveTopRadius,
                                      borderBottomLeftRadius:
                                        voiceWaveBottomRadius,
                                      opacity: wave.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [0.15, 0.8],
                                      }),
                                      transform: [
                                        {
                                          scale: wave.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [0.9, 1.08],
                                          }),
                                        },
                                      ],
                                    },
                                  ]}
                                />
                              );
                            })}

                            {/* RIGHT SEMICIRCLE WAVES */}
                            {[0, 1].map((item) => {
                              const wave = item === 0 ? wave1 : wave2;

                              return (
                                <Animated.View
                                  key={`right-${item}`}
                                  style={[
                                    styles.voiceWave,
                                    styles.voiceWaveRight,
                                    {
                                      width:
                                        voiceWaveBaseWidth +
                                        item * voiceWaveWidthStep,
                                      height:
                                        voiceWaveBaseHeight +
                                        item * voiceWaveHeightStep,
                                      right:
                                        voiceWaveLeftBase +
                                        item * voiceWaveSideStep,
                                      borderRightWidth:
                                        voiceWaveBorderWidth,
                                      borderTopWidth: voiceWaveBorderWidth,
                                      borderBottomWidth:
                                        voiceWaveBorderWidth,
                                      borderTopRightRadius:
                                        voiceWaveTopRadius,
                                      borderBottomRightRadius:
                                        voiceWaveBottomRadius,
                                      opacity: wave.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [0.15, 0.8],
                                      }),
                                      transform: [
                                        {
                                          scale: wave.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [0.9, 1.08],
                                          }),
                                        },
                                      ],
                                    },
                                  ]}
                                />
                              );
                            })}

                            {/* MICROPHONE CIRCLE: TAP TO TALK */}
                            <Pressable
                              onPress={startVoiceTurn}
                              style={[
                                styles.microphoneCircle,
                                {
                                  width: microphoneSize,
                                  height: microphoneSize,
                                  borderRadius: microphoneRadius,
                                },
                              ]}
                            >
                              <Ionicons
                                name={voiceStatus === "recording" ? "stop" : "mic"}
                                size={microphoneIconSize}
                                color="#F5F1D1"
                              />
                            </Pressable>
                          </View>

                          {/* SPEAKING TEXT */}
                          <Text
                            style={[
                              styles.speakingText,
                              {
                                fontSize: speakingTextFontSize,
                                marginTop: speakingTextMarginTop,
                              },
                            ]}
                          >
                            {voiceLabel}
                          </Text>

                          {/* WHAT LOKI ANSWERED */}
                          {voiceAnswer ? (
                            <Text
                              numberOfLines={5}
                              style={[
                                styles.speakingText,
                                {
                                  fontSize: speakingTextFontSize * 0.85,
                                  marginTop: 6,
                                  paddingHorizontal: 18,
                                  textAlign: "center",
                                },
                              ]}
                            >
                              {voiceAnswer}
                            </Text>
                          ) : null}
                        </View>
                      )}

                      {/* WHAT WENT WRONG WITH THE VOICE */}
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

                      {/* CHAT HISTORY */}
                      {!voiceMode && (
                        <ScrollView
                          ref={chatScrollRef}
                          onContentSizeChange={() =>
                            chatScrollRef.current?.scrollToEnd({ animated: true })
                          }
                          style={[
                            styles.chatScroll,
                            {
                              marginTop: chatScrollMarginTop,
                              marginBottom: chatScrollMarginBottom,
                            },
                          ]}
                          showsVerticalScrollIndicator={false}
                          keyboardShouldPersistTaps="handled"
                        >
                          {/* LOKI WELCOME MESSAGE */}
                          <View
                            style={[
                              styles.chatBubble,
                              styles.welcomeChatBubble,
                              {
                                borderRadius: chatBubbleRadius,
                                padding: chatBubblePadding,
                                marginBottom: welcomeBubbleMarginBottom,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.chatText,
                                {
                                  fontSize: chatTextFontSize,
                                  lineHeight: chatTextLineHeight,
                                },
                              ]}
                            >
                              Lost? Hungry? Need directions? Looking
                              for a restroom? Wondering where your
                              gate is or how to get there? I can also
                              help you personalize your trip. Just ask!
                            </Text>
                          </View>

                          {editMode && (
                            <Text
                              style={[
                                styles.chatText,
                                {
                                  fontSize: chatTextFontSize,
                                  lineHeight: chatTextLineHeight,
                                  marginBottom: chatBubbleMarginBottom,
                                  fontStyle: "italic",
                                },
                              ]}
                            >
                              Edit mode: tell me what to change in the plan
                              and I will rewrite that part and fix the times.
                            </Text>
                          )}

                          {/* USER AND LOKI MESSAGES */}
                          {chatMessages.map((item) => (
                            <View
                              key={item.id}
                              style={[
                                styles.chatBubble,
                                item.sender === "user"
                                  ? styles.userChatBubble
                                  : styles.assistantChatBubble,
                                {
                                  borderRadius: chatBubbleRadius,
                                  padding: chatBubblePadding,
                                  marginBottom: chatBubbleMarginBottom,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.chatText,
                                  {
                                    fontSize: chatTextFontSize,
                                    lineHeight: chatTextLineHeight,
                                  },
                                ]}
                              >
                                {item.text}
                              </Text>
                            </View>
                          ))}

                          {sending && (
                            <View
                              style={[
                                styles.chatBubble,
                                styles.assistantChatBubble,
                                {
                                  borderRadius: chatBubbleRadius,
                                  padding: chatBubblePadding,
                                  marginBottom: chatBubbleMarginBottom,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.chatText,
                                  {
                                    fontSize: chatTextFontSize,
                                    lineHeight: chatTextLineHeight,
                                    fontStyle: "italic",
                                  },
                                ]}
                              >
                                {editMode ? "Updating your plan..." : "Thinking..."}
                              </Text>
                            </View>
                          )}
                        </ScrollView>
                      )}

                      {/* QUICK ACTIONS */}
                      {!voiceMode && (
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
                                activeQuickAction === index &&
                                  styles.quickActionActive,
                                {
                                  borderRadius: quickActionRadius,
                                  paddingHorizontal:
                                    quickActionPaddingHorizontal,
                                  paddingVertical:
                                    quickActionPaddingVertical,
                                },
                              ]}
                            >
                              <Ionicons
                                name={item.icon}
                                size={quickActionIconSize}
                                color={
                                  activeQuickAction === index
                                    ? "#F5F1D1"
                                    : "#CF928A"
                                }
                              />

                              <Text
                                style={[
                                  styles.quickActionText,
                                  activeQuickAction === index &&
                                    styles.quickActionTextActive,
                                  {
                                    fontSize: quickActionTextSize,
                                    marginLeft:
                                      quickActionTextMarginLeft,
                                  },
                                ]}
                              >
                                {item.label}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      )}
                    </>
                  )}

                  {/* LOKI - ALWAYS INSIDE THE SECOND RECTANGLE */}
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
                      source={require("../components/photos/botche with suitcase.png")}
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

                  {/* INPUT - ALWAYS INSIDE THE SECOND RECTANGLE */}
                  <View
                    style={[
                      styles.inputContainer,
                      {
                        left: inputInset,
                        right: inputInset,
                        bottom: inputBottom,
                        height: inputHeight,
                        borderRadius: inputRadius,
                        paddingHorizontal: inputPaddingHorizontal,
                      },
                    ]}
                  >
                    <TextInput
                      placeholder={
                        editMode
                          ? "What should I change?"
                          : "Ask me anything"
                      }
                      placeholderTextColor="#F5F1D1"
                      style={[
                        styles.input,
                        { fontSize: inputFontSize },
                      ]}
                      value={message}
                      onChangeText={setMessage}
                      onFocus={openChat}
                    />

                    <Pressable onPress={sendMessage}>
                      <Text
                        style={[
                          styles.sendButton,
                          { fontSize: sendButtonSize },
                        ]}
                      >
                        ➤
                      </Text>
                    </Pressable>
                  </View>
                </Animated.View>
              </Pressable>
            )}
          </View>
        </LinearGradient>
      </View>

      {/* THE WEATHER OF THE DAY THAT IS OPEN IN THE PLAN */}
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
export default function ReadyTripScreen({ navigation, route }) {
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
