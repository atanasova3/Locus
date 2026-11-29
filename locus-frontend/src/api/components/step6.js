import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  SafeAreaView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from "react-native";

import styles from "../styles/step6Styles";
import { getStep6LayoutMetrics } from "../utils/step6Layout";

export default function Step6({ onNext }) {
  const { width, height } = useWindowDimensions();
  const layout = getStep6LayoutMetrics(width, height);
  const [specifications, setSpecifications] = useState("");

  const handleSave = () => {
    onNext?.(specifications.trim());
  };

  return (
    <SafeAreaView style={styles.content}>
      {/* HEADER */}
      <Text style={[styles.step, { fontSize: layout.stepFontSize }]}>
        Step 6:
      </Text>

      <View
        style={[
          styles.underline,
          {
            width: layout.underlineWidth,
            height: layout.underlineHeight,
            marginTop: layout.underlineMarginTop,
            marginBottom: layout.underlineMarginBottom,
          },
        ]}
      />

      <Text
        style={[
          styles.question,
          {
            fontSize: layout.questionFontSize,
            marginBottom: layout.questionMarginBottom,
          },
        ]}
      >
        Anything else we should know?
      </Text>

      <Text
        style={[
          styles.hint,
          {
            fontSize: layout.hintFontSize,
            lineHeight: layout.hintLineHeight,
            marginBottom: layout.hintMarginBottom,
          },
        ]}
      >
        e.g. the city you are staying in, a hotel you already booked, your
        flight times
      </Text>

      {/* FREE TEXT */}
      <KeyboardAvoidingView
        style={styles.inputWrapper}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <TextInput
          style={[
            styles.input,
            {
              borderRadius: layout.inputRadius,
              borderWidth: layout.inputBorderWidth,
              paddingHorizontal: layout.inputPaddingHorizontal,
              paddingVertical: layout.inputPaddingVertical,
              fontSize: layout.inputFontSize,
              lineHeight: layout.inputLineHeight,
              marginBottom: layout.inputMarginBottom,
            },
          ]}
          value={specifications}
          onChangeText={setSpecifications}
          placeholder="Write any specifications here..."
          placeholderTextColor="rgba(207, 146, 138, 0.75)"
          multiline
          textAlignVertical="top"
          maxLength={1000}
        />
      </KeyboardAvoidingView>

      {/* SAVE */}
      <Pressable
        style={[
          styles.saveButton,
          {
            height: layout.buttonHeight,
            bottom: layout.buttonBottom,
            borderRadius: layout.buttonRadius,
            borderWidth: layout.buttonBorderWidth,
          },
        ]}
        onPress={handleSave}
      >
        <Text
          style={[
            styles.saveText,
            { fontSize: layout.buttonFontSize },
          ]}
        >
          Save
        </Text>
      </Pressable>
    </SafeAreaView>
  );
}
