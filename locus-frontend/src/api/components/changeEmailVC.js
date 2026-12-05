
import React, { useState, useRef } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  ImageBackground,
  ScrollView,
  useWindowDimensions,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import changePasswordStyles from "../styles/changePasswordStyles";
import { getChangePasswordLayoutMetrics } from "../utils/changePasswordLayout";

const styles = changePasswordStyles;

export default function ChangeEmailVCPopup({
  backgroundImage,
  onBack,
  onVerify,
  onResend,
  statusMessage,
  transparentBackground = false,
}) {
  const { width, height } = useWindowDimensions();

  const [code, setCode] = useState("");

  const inputRef = useRef(null);

  const layout = getChangePasswordLayoutMetrics(width, height);

  const {
    panelWidth,
    panelHeight,
    horizontalPadding,
    borderRadius,
    titleSize,
    backFontSize,
    subtitleFontSize,
    codeGap,
    codeSize,
    codeHeight,
    verifyHeight,
    verifyFontSize,
    panelPaddingTop,
    panelPaddingBottom,
  } = layout;

  const handleCodeChange = (value) => {
    const cleanedCode = value
      .replace(/[^0-9]/g, "")
      .slice(0, 4);

    setCode(cleanedCode);
  };

  const handleVerify = () => {
    if (code.length !== 4) return;

    onVerify?.(code);
  };

  return (
    <ImageBackground
      source={transparentBackground ? null : backgroundImage}
      resizeMode="cover"
      blurRadius={12}
      style={styles.background}
    >
      {/* Dark overlay */}

      <View style={styles.darkOverlay} />

      <KeyboardAvoidingView
        style={styles.center}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Main panel */}

        <LinearGradient
          colors={[
            "rgba(64, 93, 56, 0.96)",
            "rgba(128, 105, 89, 0.97)",
            "rgba(153, 108, 102, 0.98)",
          ]}
          locations={[0, 0.48, 1]}
          style={[
            styles.panel,
            {
              width: panelWidth,
              height: panelHeight,
              borderRadius,
              paddingHorizontal: horizontalPadding,
              paddingTop: panelPaddingTop,
              paddingBottom: panelPaddingBottom,
            },
          ]}
        >
          {/* Content */}

          <ScrollView
            style={styles.contentScroll}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            bounces={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Back button */}

            <Pressable
              onPress={onBack}
              hitSlop={10}
              style={styles.backButton}
            >
              <Text
                style={[
                  styles.backText,
                  { fontSize: backFontSize },
                ]}
              >
                ← Back to my profile
              </Text>
            </Pressable>

            {/* Heading */}

            <View style={styles.headingContainer}>
              <Text
                style={[
                  styles.title,
                  { fontSize: titleSize },
                ]}
                adjustsFontSizeToFit
              >
                Change e-mail
              </Text>

              <Text
                style={[
                  styles.subtitle,
                  { fontSize: subtitleFontSize },
                ]}
              >
                We sent you a code to your current email to make sure it's you.
              </Text>

              {statusMessage ? (
                <Text
                  style={[
                    styles.subtitle,
                    { fontSize: subtitleFontSize, marginTop: 6 },
                  ]}
                >
                  {statusMessage}
                </Text>
              ) : null}
            </View>

            {/* OTP inputs */}

            <Pressable
              onPress={() => inputRef.current?.focus()}
              style={[
                styles.codeContainer,
                { gap: codeGap },
              ]}
            >
              {Array.from({ length: 4 }).map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.codeBox,
                    {
                      width: codeSize,
                      height: codeHeight,
                      borderRadius: codeSize * 0.35,
                    },
                  ]}
                >
                  <Text style={styles.codeText}>
                    {code[index] || ""}
                  </Text>
                </View>
              ))}

              <TextInput
                ref={inputRef}
                value={code}
                onChangeText={handleCodeChange}
                keyboardType="number-pad"
                maxLength={4}
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                caretHidden
                style={styles.hiddenInput}
              />
            </Pressable>

            {/* Bottom section */}

            <View style={styles.bottomContainer}>
              {/* Verify */}

              <Pressable
                onPress={handleVerify}
                disabled={code.length !== 4}
                style={[
                  styles.verifyButton,
                  {
                    height: verifyHeight,
                    opacity: code.length === 4 ? 1 : 0.85,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.verifyText,
                    { fontSize: verifyFontSize },
                  ]}
                >
                  Verify
                </Text>
              </Pressable>

              {/* Resend code */}

              <Pressable
                onPress={onResend}
                hitSlop={8}
                style={styles.resendButton}
              >
                <Text
                  style={[
                    styles.resendText,
                    { fontSize: subtitleFontSize },
                  ]}
                >
                  You don't received a code?{" "}
                  <Text style={styles.resendHighlight}>
                    Sent a new one
                  </Text>
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </LinearGradient>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}
