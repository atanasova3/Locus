
import React, { useState, useEffect } from "react";

import {
  View,
  Modal,
  Text,
  Image,
  Pressable,
  useWindowDimensions,
} from "react-native";

import { BlurView } from "expo-blur";
import { useNavigation } from "@react-navigation/native";

import NavigationOverlay from "./navigation";
import TripTimelinePanel from "./TripTimelinePanel";
import TripPopup from "./PickTripPopup";

import mapStyles from "../styles/mapStyles";
import { getMapLayoutMetrics } from "../utils/mapLayout";

const styles = mapStyles;

export default function NavigationPopup({
  visible = true,
  onClose,
  embedded = false,
}) {
  const navigation = useNavigation();
  const { width, height } = useWindowDimensions();

  const handleClose = onClose ?? (() => navigation.goBack());

  const [timelineOpen, setTimelineOpen] = useState(false);

  // WELCOME OVERLAY
  const [welcomeVisible, setWelcomeVisible] = useState(true);

  // TRIP POPUP
  const [tripPopupVisible, setTripPopupVisible] = useState(false);

  const {
    popupWidth,
    popupHeight,
    popupShiftY,
    popupRadius,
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
  } = getMapLayoutMetrics(width, height);

  // Reset when NavigationPopup opens
  useEffect(() => {
    if (visible) {
      setWelcomeVisible(true);
      setTripPopupVisible(false);
      setTimelineOpen(false);
    }
  }, [visible]);

  const toggleTimeline = () => {
    setTimelineOpen((previous) => !previous);
  };

  const closeTimeline = () => {
    setTimelineOpen(false);
  };

  const openExpandedTimeline = () => {
    closeTimeline();
    navigation.navigate("Trip", { openTimeline: true });
  };

  // START YOUR TRIP
 const handleStartTrip = () => {
  setTripPopupVisible(true);
};

  // ==================================================
  // WELCOME OVERLAY
  // ==================================================

  const welcomeOverlay = (
    <View
      style={[
        styles.welcomeOverlay,
        {
          borderRadius: welcomeRadius,
        },
      ]}
    >
      {/* BLURRED BACKGROUND */}

      <BlurView
        intensity={45}
        tint="dark"
        style={styles.welcomeBlur}
      />

      {/* COLOR OVERLAY */}

      <View style={styles.welcomeColorOverlay} />

      {/* MASCOT + TEXT */}

      <View
        style={[
          styles.welcomeCenterContent,
          {
            paddingBottom: welcomeContentPaddingBottom,
          },
        ]}
      >
        <Image
          source={require("../components/photos/botche1 1.png")}
          style={[
            styles.welcomeMascot,
            {
              width: welcomeMascotSize,
              height: welcomeMascotSize,
            },
          ]}
        />

        <Text
          style={[
            styles.welcomeText,
            {
              fontSize: welcomeTextSize,
              marginTop: welcomeTextMarginTop,
            },
          ]}
        >
          Tap the button, and I'll guide{"\n"}
          you every step of the way.
        </Text>
      </View>

      {/* START BUTTON */}

      <Pressable
        onPress={handleStartTrip}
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
        <Text
          style={[
            styles.startButtonText,
            {
              fontSize: startButtonTextSize,
            },
          ]}
        >
          Start your trip
        </Text>
      </Pressable>
    </View>
  );

  // ==================================================
  // MAP CONTENT
  // ==================================================

  const content = (
    <View
      style={embedded ? styles.embeddedBackdrop : styles.backdrop}
      pointerEvents="box-none"
    >
      <View
        style={[
          styles.popup,
          {
            width: popupWidth,
            height: popupHeight,
            borderRadius: popupRadius,
            transform: [{ translateY: popupShiftY }],
          },
        ]}
      >
        <NavigationOverlay
          mascotSource={require("../components/photos/botche with suitcase.png")}
          currentStop="Yas Mall"
          nextStop="Airport"
          onCameraPress={() => console.log("Camera")}
          onChatPress={() => {
  onClose?.();

  navigation.navigate("Trip", {
    openChat: true,
  });
}}

onMicrophonePress={() => console.log("Microphone")}

        />

        <TripTimelinePanel
          variant="collapsed"
          visible={true}
          isOpen={timelineOpen}
          onToggle={toggleTimeline}
          onExpand={openExpandedTimeline}
        />

        {/* WELCOME OVERLAY ABOVE EVERYTHING */}

        {welcomeVisible && welcomeOverlay}
      </View>
    </View>
  );

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <>
      {embedded ? (
        visible ? content : null
      ) : (
        <Modal
          visible={visible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={handleClose}
        >
          {content}
        </Modal>
      )}

      {/* TRIP POPUP */}

      <TripPopup
        visible={tripPopupVisible}
        onClose={() => setTripPopupVisible(false)}
      />
    </>
  );
}
