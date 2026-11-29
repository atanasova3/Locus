
import React, { useState } from "react";

import {
  View,
  Modal,
  useWindowDimensions,
} from "react-native";
import { useNavigation } from "@react-navigation/native";

import NavigationOverlay from "./navigation";
import TripTimelinePanel from "./TripTimelinePanel";
import mapStyles from "../styles/mapStyles";
import { getMapLayoutMetrics } from "../utils/mapLayout";

const styles = mapStyles;

export default function NavigationPopup({
  visible = true,
  onClose,
}) {
  const navigation = useNavigation();
  const { width, height } = useWindowDimensions();
  const handleClose = onClose ?? (() => navigation.goBack());

  const [timelineOpen, setTimelineOpen] = useState(false);

  const { popupWidth, popupHeight } = getMapLayoutMetrics(width, height);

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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>

        <View
          style={[
            styles.popup,
            {
              width: popupWidth,
              height: popupHeight,
            },
          ]}
        >

          {/* NAVIGATION */}
          <NavigationOverlay
            mascotSource={require("../components/photos/botche with suitcase.png")}
            currentStop="Yas Mall"
            nextStop="Airport"
            onCameraPress={() => console.log("Camera")}
            onChatPress={() => console.log("Chat")}
            onMicrophonePress={() => console.log("Microphone")}
          />

          {/* TIMELINE SLIDE PANEL */}
          <TripTimelinePanel
            variant="collapsed"
            visible={true}
            isOpen={timelineOpen}
            onToggle={toggleTimeline}
            onExpand={openExpandedTimeline}
          />

        </View>

      </View>
    </Modal>
  );
}


