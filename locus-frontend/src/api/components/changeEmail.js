
import React, { useState } from "react";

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

import changePasswordFormStyles from "../styles/changePasswordFormStyles";
import { getChangePasswordFormLayoutMetrics } from "../utils/changePasswordFormLayout";

const styles = changePasswordFormStyles;

export default function ChangeEmailPopup({
  backgroundImage,
  onBack,
  onSave,
  statusMessage,
  transparentBackground = false,
}) {
  const { width, height } = useWindowDimensions();

  const [email, setEmail] = useState("");

  const layout = getChangePasswordFormLayoutMetrics(
    width,
    height
  );

  const {
    panelWidth,
    panelHeight,
    horizontalPadding,
    borderRadius,
    titleSize,
    backFontSize,
    labelSize,
    inputFontSize,
    inputHeight,
    iconSize,
    topSpacing,
    fieldsSpacing,
    fieldsGap,
    fieldGap,
    panelPaddingTop,
    panelPaddingBottom,
    inputPaddingLeft,
    inputPaddingRight,
    saveHeight,
    saveFontSize,
    saveSpacing,
  } = layout;

  const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleSave = () => {
    if (!isValid) return;
    onSave?.(email.trim());
  };

  const renderEmailInput = () => (
    <View
      style={[
        styles.inputContainer,
        {
          height: inputHeight,
          paddingLeft: inputPaddingLeft,
          paddingRight: inputPaddingRight,
        },
      ]}
    >
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="Enter your new email"
        placeholderTextColor="rgba(245,241,209,0.65)"
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect={false}
        style={[
          styles.input,
          { fontSize: inputFontSize },
        ]}
      />
    </View>
  );

  return (
    <ImageBackground
      source={transparentBackground ? null : backgroundImage}
      resizeMode="cover"
      blurRadius={12}
      style={styles.background}
    >
      <View style={styles.darkOverlay} />

      <KeyboardAvoidingView
        style={styles.center}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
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

          <View
            style={[
              styles.headingContainer,
              { marginTop: topSpacing },
            ]}
          >
            <Text
              style={[
                styles.title,
                { fontSize: titleSize },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              Change e-mail
            </Text>
          </View>

          {statusMessage ? (
            <Text
              style={[
                styles.description,
                { fontSize: labelSize, marginTop: 6 },
              ]}
            >
              {statusMessage}
            </Text>
          ) : null}

          {/* Password fields */}

          <View
            style={[
              styles.fieldsContainer,
              {
                marginTop: fieldsSpacing,
                gap: fieldsGap,
              },
            ]}
          >
            <View style={[styles.fieldGroup, { gap: fieldGap }]}>
              <Text style={[styles.label, { fontSize: labelSize }]}>
                New e-mail
              </Text>

              {renderEmailInput()}
            </View>

          </View>

          <View style={{ height: saveSpacing }} />

          {/* Save button */}

          <Pressable
            onPress={handleSave}
            disabled={!isValid}
            style={[
              styles.saveButton,
              {
                height: saveHeight,
                opacity: isValid ? 1 : 0,
              },
            ]}
          >
            <Text style={[styles.saveText, { fontSize: saveFontSize }]}>
              Save
            </Text>
          </Pressable>
          </ScrollView>
        </LinearGradient>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}
