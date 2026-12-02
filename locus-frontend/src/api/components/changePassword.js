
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
import { MaterialCommunityIcons } from "@expo/vector-icons";
import changePasswordFormStyles from "../styles/changePasswordFormStyles";
import { getChangePasswordFormLayoutMetrics } from "../utils/changePasswordFormLayout";

const styles = changePasswordFormStyles;

export default function ChangePasswordFormPopup({
  backgroundImage,
  onBack,
  onSave,
  statusMessage,
  transparentBackground = false,
}) {
  const { width, height } = useWindowDimensions();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
    subtitleSize,
    ruleSize,
    ruleLineHeight,
    labelSize,
    inputFontSize,
    inputHeight,
    iconSize,
    topSpacing,
    fieldsSpacing,
    fieldsGap,
    fieldGap,
    rulesSpacing,
    descriptionMarginTop,
    panelPaddingTop,
    panelPaddingBottom,
    inputPaddingLeft,
    inputPaddingRight,
    saveHeight,
    saveFontSize,
    saveSpacing,
  } = layout;

  const hasNumber = /\d/.test(password);

  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);

  const isValid =
    password.length > 0 &&
    hasNumber &&
    hasUppercase &&
    hasLowercase &&
    password === confirmPassword;

  const handleSave = () => {
    if (!isValid) return;

    onSave?.(password);
  };

  const renderPasswordInput = (
    value,
    onChange,
    visible,
    setVisible,
    placeholder
  ) => (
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
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="rgba(245,241,209,0.65)"
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        style={[
          styles.input,
          { fontSize: inputFontSize },
        ]}
      />

      <Pressable
        onPress={() => setVisible(!visible)}
        hitSlop={10}
        style={styles.visibilityButton}
      >
        <MaterialCommunityIcons
          name={visible ? "eye-outline" : "eye-off-outline"}
          size={iconSize}
          color="#D99A96"
        />
      </Pressable>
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
          {/* BACK BUTTON */}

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

          {/* HEADING */}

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
              Change password
            </Text>

            <Text
              style={[
                styles.description,
                {
                  fontSize: subtitleSize,
                  marginTop: descriptionMarginTop,
                },
              ]}
            >
              Enter your secure new password, making
              sure that:
            </Text>

            {statusMessage ? (
              <Text
                style={[
                  styles.description,
                  { fontSize: subtitleSize, marginTop: 6 },
                ]}
              >
                {statusMessage}
              </Text>
            ) : null}

            {/* PASSWORD RULES */}

            <View style={{ marginTop: rulesSpacing }}>
              <Text
                style={[
                  styles.rule,
                  { fontSize: ruleSize, lineHeight: ruleLineHeight },
                ]}
              >
                •  there is at least 1 number
              </Text>

              <Text
                style={[
                  styles.rule,
                  { fontSize: ruleSize, lineHeight: ruleLineHeight },
                ]}
              >
                •  there are uppercase and lowercase
              </Text>

              <Text
                style={[
                  styles.rule,
                  { fontSize: ruleSize, lineHeight: ruleLineHeight },
                ]}
              >
                   letters
              </Text>
            </View>
          </View>

          {/* PASSWORD FIELDS */}

          <View
            style={[
              styles.fieldsContainer,
              {
                marginTop: fieldsSpacing,
                gap: fieldsGap,
              },
            ]}
          >
            {/* NEW PASSWORD */}

            <View style={[styles.fieldGroup, { gap: fieldGap }]}>
              <Text
                style={[
                  styles.label,
                  { fontSize: labelSize },
                ]}
              >
                New password
              </Text>

              {renderPasswordInput(
                password,
                setPassword,
                showPassword,
                setShowPassword,
                "Enter Password"
              )}
            </View>

            {/* CONFIRM PASSWORD */}

            <View style={[styles.fieldGroup, { gap: fieldGap }]}>
              <Text
                style={[
                  styles.label,
                  { fontSize: labelSize },
                ]}
              >
                Confirm the new password
              </Text>

              {renderPasswordInput(
                confirmPassword,
                setConfirmPassword,
                showConfirmPassword,
                setShowConfirmPassword,
                "Enter Password"
              )}
            </View>
          </View>

          <View style={{ height: saveSpacing }} />

          {/* SAVE BUTTON */}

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
