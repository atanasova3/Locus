import React from "react";
import { View, Text, Pressable, TextInput } from "react-native";
import tripStyles from "../../styles/tripStyles";
import { COLORS } from "../../theme/colors";

const styles = tripStyles;

// Message input and send button
export default function ChatInput({
  layout,
  editMode,
  message,
  openChat,
  sendMessage,
  setMessage,
}) {
  const {
    inputBottom,
    inputFontSize,
    inputHeight,
    inputInset,
    inputPaddingHorizontal,
    inputRadius,
    sendButtonSize,
  } = layout;

  return (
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
        placeholder={editMode ? "What should I change?" : "Ask me anything"}
        placeholderTextColor={COLORS.cream}
        style={[styles.input, { fontSize: inputFontSize }]}
        value={message}
        onChangeText={setMessage}
        onFocus={openChat}
      />

      <Pressable onPress={sendMessage}>
        <Text style={[styles.sendButton, { fontSize: sendButtonSize }]}>➤</Text>
      </Pressable>
    </View>
  );
}
