import React from "react";
import { View, Text, ScrollView } from "react-native";
import tripStyles from "../../styles/tripStyles";

const styles = tripStyles;

// Messages between the traveler and Loki
export default function ChatHistory({
  layout,
  chatMessages,
  chatScrollRef,
  editMode,
  sending,
  voiceMode,
}) {
  const {
    chatBubbleMarginBottom,
    chatBubblePadding,
    chatBubbleRadius,
    chatScrollMarginBottom,
    chatScrollMarginTop,
    chatTextFontSize,
    chatTextLineHeight,
    welcomeBubbleMarginBottom,
  } = layout;

  return (
    (!voiceMode && (
      <ScrollView
        ref={chatScrollRef}
        onContentSizeChange={() => chatScrollRef.current?.scrollToEnd({ animated: true })}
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
        {/* Welcome message */}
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
            Lost? Hungry? Need directions? Looking for a restroom? Wondering where your gate is or
            how to get there? I can also help you personalize your trip. Just ask!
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
            Edit mode: tell me what to change in the plan and I will rewrite that part and fix the
            times.
          </Text>
        )}

        {/* Messages */}
        {chatMessages.map((item) => (
          <View
            key={item.id}
            style={[
              styles.chatBubble,
              item.sender === "user" ? styles.userChatBubble : styles.assistantChatBubble,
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
    )) ||
    null
  );
}
