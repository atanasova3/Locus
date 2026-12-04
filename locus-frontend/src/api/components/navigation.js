
import React, { useState } from "react";

import {
  View,
  Text,
  ScrollView,
  Image,
  Pressable,
  useWindowDimensions,
} from "react-native";

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import navigationStyles from "../styles/navigationStyles";
import { getNavigationLayoutMetrics } from "../utils/navigationLayout";

const styles = navigationStyles;

export default function NavigationOverlay({
  mascotSource,
  currentStop = "Yas Mall",
  nextStop = "Airport",

  instruction = "On your left, you'll see the Sheikh Zayed Grand Mosque, one of the most iconic landmarks in the United Arab Emirates. Completed in 2007, the mosque was named after Sheikh Zayed bin Sultan Al Nahyan.",

  onCameraPress,
  onChatPress,
  onMicrophonePress,
  onModeChange,
  onAdvanceStop,

  // SPOKEN GUIDE
  speaking = false,
  voiceLoading = false,
  voiceError = "",

  // ASKING BY VOICE
  listening = false,
  micError = "",
}) {
  const { width, height } = useWindowDimensions();

  const [mode, setMode] = useState("read");

  const {
    scale,
    panelHeight,
    informationWidth,
    actionSize,
    panelRadius,
    stopsTopOffset,
    stopLabelSize,
    stopNameSize,
    modeTextSize,
    instructionTextSize,
    mascotWidth,
    mascotHeight,
    mascotRight,
    mascotTopOffset,
    stopsLeft,
    actionsRight,
    actionsBottom,
  } = getNavigationLayoutMetrics(width, height);

  const changeMode = (value) => {
    setMode(value);
    onModeChange?.(value);
  };

  return (
    <View style={styles.container} pointerEvents="box-none">

      {/* TOP NAVIGATION PANEL */}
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
          styles.topPanel,
          {
            height: panelHeight,
            borderRadius: panelRadius,
          },
        ]}
      >

        {/* INFORMATION CARD */}
        <View
          style={[
            styles.informationCard,
            {
              width: informationWidth,
              height: panelHeight * 0.51,
              borderRadius: 25 * scale,
            },
          ]}
        >

          {/* READ / AUDIO MODE */}
          <View style={styles.modeContainer}>

            <Pressable
              onPress={() => changeMode("read")}
              style={[
                styles.modeButton,
                mode === "read" && styles.activeMode,
              ]}
            >
              <Text
                style={[
                  styles.modeText,
                  { fontSize: modeTextSize },
                ]}
              >
                Read mode
              </Text>
            </Pressable>

            <Pressable
              onPress={() => changeMode("audio")}
              style={[
                styles.modeButton,
                styles.audioModeButton,
                mode === "audio" && styles.activeMode,
              ]}
            >
              <MaterialCommunityIcons
                name={voiceLoading ? "loading" : speaking ? "volume-high" : "volume-medium"}
                size={modeTextSize + 3}
                color="#F5F1D1"
              />

              <Text
                style={[
                  styles.modeText,
                  { fontSize: modeTextSize },
                ]}
              >
                Audio mode
              </Text>
            </Pressable>

          </View>

          {/* INSTRUCTION TEXT: in audio mode the guide's stories are longer, so
              they scroll inside the same space instead of being cut off */}
          {mode === "audio" ? (
            <ScrollView
              style={{ maxHeight: instructionTextSize * 1.4 * (voiceError ? 4 : 6) }}
              showsVerticalScrollIndicator={false}
            >
              <Text style={[styles.instructionText, { fontSize: instructionTextSize }]}>
                {instruction}
              </Text>
            </ScrollView>
          ) : (
            <Text
              numberOfLines={6}
              adjustsFontSizeToFit
              style={[
                styles.instructionText,
                { fontSize: instructionTextSize },
              ]}
            >
              {instruction}
            </Text>
          )}

          {/* WHY THE AUDIO MODE STAYED SILENT */}
          {mode === "audio" && voiceError ? (
            <Text numberOfLines={2} style={styles.voiceError}>
              {voiceError}
            </Text>
          ) : null}

          {/* WHY ASKING BY VOICE DID NOT WORK */}
          {micError ? (
            <Text numberOfLines={2} style={styles.voiceError}>
              {micError}
            </Text>
          ) : null}

        </View>

      </LinearGradient>

      {/* LOKI MASCOT */}
      {mascotSource && (
        <Image
          source={mascotSource}
          resizeMode="contain"
          style={[
            styles.mascot,
            {
              top: panelHeight - mascotHeight + mascotTopOffset,
              width: mascotWidth,
              height: mascotHeight,
              right: mascotRight,
            },
          ]}
        />
      )}

      {/* CURRENT / NEXT STOP */}
      <View
        style={[
          styles.stopsContainer,
          {
            top: panelHeight + stopsTopOffset,
            left: stopsLeft,
          },
        ]}
      >

        <Pressable onPress={onAdvanceStop} style={styles.stopPill}>
          <Text
            numberOfLines={1}
            style={[
              styles.stopLabel,
              { fontSize: stopLabelSize },
            ]}
          >
            Current stop:
          </Text>

          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[
              styles.stopName,
              { fontSize: stopNameSize },
            ]}
          >
            {currentStop}
          </Text>
        </Pressable>

        <View style={styles.stopPill}>
          <Text
            numberOfLines={1}
            style={[
              styles.stopLabel,
              { fontSize: stopLabelSize },
            ]}
          >
            Next stop:
          </Text>

          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[
              styles.stopName,
              { fontSize: stopNameSize },
            ]}
          >
            {nextStop}
          </Text>
        </View>

      </View>

      {/* RIGHT FLOATING BUTTONS */}
      <View
        style={[
          styles.actionsContainer,
          {
            right: actionsRight,
            bottom: actionsBottom,
          },
        ]}
      >

        <Pressable
          onPress={onCameraPress}
          style={[
            styles.actionButton,
            {
              width: actionSize,
              height: actionSize,
              borderRadius: actionSize / 2,
            },
          ]}
        >
          <MaterialCommunityIcons
            name="camera"
            size={actionSize * 0.55}
            color="#F5F1D1"
          />
        </Pressable>

        <Pressable
          onPress={onChatPress}
          style={[
            styles.actionButton,
            {
              width: actionSize,
              height: actionSize,
              borderRadius: actionSize / 2,
            },
          ]}
        >
          <MaterialCommunityIcons
            name="chat"
            size={actionSize * 0.53}
            color="#F5F1D1"
          />
        </Pressable>

        <Pressable
          onPress={onMicrophonePress}
          style={[
            styles.actionButton,
            listening && styles.actionButtonListening,
            {
              width: actionSize,
              height: actionSize,
              borderRadius: actionSize / 2,
            },
          ]}
        >
          <MaterialCommunityIcons
            name={listening ? "stop" : "microphone"}
            size={actionSize * 0.55}
            color={listening ? "#405D38" : "#F5F1D1"}
          />
        </Pressable>

      </View>

    </View>
  );
}


