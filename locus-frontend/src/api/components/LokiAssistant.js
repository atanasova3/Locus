import React from "react";
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import tripStyles from "../styles/tripStyles";

const styles = tripStyles;

export default function LokiAssistant({
  visible,
  chatOpen,
  assistantHeight,
  layout,
  message,
  setMessage,
  onSendMessage,
  chatMessages,
  voiceMode,
  setVoiceMode,
  activeQuickAction,
  setActiveQuickAction,
  wave1,
  wave2,
  onOpen,
  onClose,
}) {
  const {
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
    backButtonTop,
    backButtonLeft,
    backButtonPadding,
    backButtonIconSize,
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
  } = layout;

  return (
    <>
      {/* EXPANDING LOKI ASSISTANT */}
      {visible && (
        <Pressable
          onPress={onOpen}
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
                height: assistantHeight,
                minHeight: assistantMinHeight,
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
                      onClose();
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

                      {/* MICROPHONE CIRCLE */}
                      <View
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
                          name="mic"
                          size={microphoneIconSize}
                          color="#F5F1D1"
                        />
                      </View>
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
                      Speaking with Loki
                    </Text>
                  </View>
                )}

                {/* CHAT HISTORY */}
                {!voiceMode && (
                  <ScrollView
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
                          } else if (index === 2) {
                            // Edit your trip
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
                source={require("./photos/botche with suitcase.png")}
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

            {/* INPUT */}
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
                placeholder="Ask me anything"
                placeholderTextColor="#F5F1D1"
                style={[
                  styles.input,
                  { fontSize: inputFontSize },
                ]}
                value={message}
                onChangeText={setMessage}
                onFocus={onOpen}
              />

              <Pressable onPress={onSendMessage}>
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
    </>
  );
}
