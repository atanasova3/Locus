import React from "react";
import { View, Text, Pressable, Animated } from "react-native";
import tripStyles from "../../styles/tripStyles";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../../theme/colors";

const styles = tripStyles;

// Voice mode: waves, microphone and Loki's answer
export default function VoicePanel({
  layout,
  startVoiceTurn,
  voiceAnswer,
  voiceLabel,
  voiceMode,
  voiceStatus,
  wave1,
  wave2,
}) {
  const {
    microphoneIconSize,
    microphoneRadius,
    microphoneSize,
    speakingTextFontSize,
    speakingTextMarginTop,
    voiceContainerMarginBottom,
    voiceContainerMarginTop,
    voiceOrbHeight,
    voiceOrbWidth,
    voiceWaveBaseHeight,
    voiceWaveBaseWidth,
    voiceWaveBorderWidth,
    voiceWaveBottomRadius,
    voiceWaveHeightStep,
    voiceWaveLeftBase,
    voiceWaveSideStep,
    voiceWaveTopRadius,
    voiceWaveWidthStep,
  } = layout;

  return (
    (voiceMode && (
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
          {/* Left waves */}
          {[0, 1].map((item) => {
            const wave = item === 0 ? wave1 : wave2;

            return (
              <Animated.View
                key={`left-${item}`}
                style={[
                  styles.voiceWave,
                  styles.voiceWaveLeft,
                  {
                    width: voiceWaveBaseWidth + item * voiceWaveWidthStep,
                    height: voiceWaveBaseHeight + item * voiceWaveHeightStep,
                    left: voiceWaveLeftBase + item * voiceWaveSideStep,
                    borderLeftWidth: voiceWaveBorderWidth,
                    borderTopWidth: voiceWaveBorderWidth,
                    borderBottomWidth: voiceWaveBorderWidth,
                    borderTopLeftRadius: voiceWaveTopRadius,
                    borderBottomLeftRadius: voiceWaveBottomRadius,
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

          {/* Right waves */}
          {[0, 1].map((item) => {
            const wave = item === 0 ? wave1 : wave2;

            return (
              <Animated.View
                key={`right-${item}`}
                style={[
                  styles.voiceWave,
                  styles.voiceWaveRight,
                  {
                    width: voiceWaveBaseWidth + item * voiceWaveWidthStep,
                    height: voiceWaveBaseHeight + item * voiceWaveHeightStep,
                    right: voiceWaveLeftBase + item * voiceWaveSideStep,
                    borderRightWidth: voiceWaveBorderWidth,
                    borderTopWidth: voiceWaveBorderWidth,
                    borderBottomWidth: voiceWaveBorderWidth,
                    borderTopRightRadius: voiceWaveTopRadius,
                    borderBottomRightRadius: voiceWaveBottomRadius,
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

          {/* Microphone */}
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
              color={COLORS.cream}
            />
          </Pressable>
        </View>

        {/* Speaking text */}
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

        {/* Answer */}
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
    )) ||
    null
  );
}
