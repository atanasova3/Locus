import React, { useState, useRef, useEffect } from "react";
import HelloText from "../components/HelloText";
import verificationStyles from "../styles/verificationStyles";
import { getVerificationLayoutMetrics } from "../layouts/verificationLayout";
import { verifyRegistration, resendRegistrationCode } from "../services/authService";
import {
  ImageBackground,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
  Platform,
  useWindowDimensions,
} from "react-native";
import { COLORS } from "../theme/colors";

const styles = verificationStyles;
const CODE_LENGTH = 4;
const RESEND_SECONDS = 30;

export default function VerificationScreen({ navigation, route }) {
  const email = route?.params?.email;
  const registrationId = route?.params?.registrationId;
  const { width, height } = useWindowDimensions();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [code, setCode] = useState(Array(CODE_LENGTH).fill(""));
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);
  const [message, setMessage] = useState(email ? `We sent a code to ${email}` : "");
  const [isError, setIsError] = useState(false);
  const inputs = useRef([]);

  // No sign-up data
  useEffect(() => {
    if (!email || !registrationId) navigation.replace("Register");
  }, [email, registrationId, navigation]);

  // Resend countdown
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const showMessage = (text, error = false) => {
    setMessage(text);
    setIsError(error);
  };

  const {
    horizontalPadding,
    codeGap,
    inputWidth,
    inputHeight,
    inputFontSize,
    titleSize,
    buttonHeight,
    buttonFontSize,
    smallFontSize,
    topMargin,
    titleTop,
    buttonMarginTop,
    bottomPosition,
  } = getVerificationLayoutMetrics(width, height, keyboardHeight);

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showKeyboard = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });

    const hideKeyboard = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showKeyboard.remove();
      hideKeyboard.remove();
    };
  }, []);

  const handleChange = (text, index) => {
    const digits = text.replace(/[^0-9]/g, "");
    const newCode = [...code];

    if (digits.length > 1) {
      // Pasted code
      digits
        .slice(0, CODE_LENGTH - index)
        .split("")
        .forEach((d, i) => {
          newCode[index + i] = d;
        });
    } else {
      newCode[index] = digits;
    }
    setCode(newCode);

    const next = Math.min(index + Math.max(digits.length, 1), CODE_LENGTH - 1);
    if (digits && index < CODE_LENGTH - 1) inputs.current[next]?.focus();

    if (newCode.every(Boolean)) verifyCode(newCode.join(""));
  };

  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === "Backspace" && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const verifyCode = async (value = code.join("")) => {
    if (verifying) return;

    if (value.length !== CODE_LENGTH) {
      showMessage("Please enter the full code.", true);
      return;
    }

    Keyboard.dismiss();
    setVerifying(true);
    showMessage("");
    try {
      await verifyRegistration({ registrationId, code: value });
      navigation.reset({ index: 0, routes: [{ name: "Home" }] });
    } catch (error) {
      showMessage(error.message || "Could not verify the code.", true);
      setCode(Array(CODE_LENGTH).fill(""));
      inputs.current[0]?.focus();
    } finally {
      setVerifying(false);
    }
  };

  const resendCode = async () => {
    if (resending || cooldown > 0) return;

    setResending(true);
    try {
      await resendRegistrationCode(registrationId);
      setCode(Array(CODE_LENGTH).fill(""));
      setCooldown(RESEND_SECONDS);
      showMessage(`A new code was sent to ${email}`);
    } catch (error) {
      if (error.status === 410) {
        navigation.replace("Register");
        return;
      }
      showMessage(error.message || "Could not send a new code.", true);
    } finally {
      setResending(false);
    }
  };

  return (
    <ImageBackground
      source={require("../assets/images/background.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <View style={styles.overlay} />

      <View style={styles.screen}>
        <View
          style={[
            styles.header,
            {
              left: horizontalPadding,
              right: horizontalPadding,
              top: topMargin,
            },
          ]}
        >
          <HelloText animated={false} />
        </View>

        <View
          style={[
            styles.titleContainer,
            {
              top: titleTop,
              left: horizontalPadding,
              right: horizontalPadding,
            },
          ]}
        >
          <Text style={[styles.title, { fontSize: titleSize }]}>Enter code</Text>
        </View>

        <View
          style={[
            styles.bottomSection,
            {
              left: horizontalPadding,
              right: horizontalPadding,
              bottom: bottomPosition,
            },
          ]}
        >
          <View style={[styles.codeContainer, { gap: codeGap }]}>
            {code.map((value, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  inputs.current[index] = ref;
                }}
                value={value}
                onChangeText={(text) => handleChange(text, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={index === 0 ? CODE_LENGTH : 1}
                editable={!verifying}
                selectTextOnFocus
                textAlign="center"
                selectionColor={COLORS.pink}
                placeholder="0"
                placeholderTextColor="rgba(255,255,255,0.25)"
                style={[
                  styles.input,
                  {
                    width: inputWidth,
                    height: inputHeight,
                    fontSize: inputFontSize,
                    borderRadius: inputWidth * 0.28,
                  },
                ]}
              />
            ))}
          </View>

          <TouchableOpacity
            style={[
              styles.verifyButton,
              {
                height: buttonHeight,
                borderRadius: 35,
                marginTop: buttonMarginTop,
              },
            ]}
            onPress={() => verifyCode()}
            disabled={verifying}
            activeOpacity={0.8}
          >
            {verifying ? (
              <ActivityIndicator color={COLORS.cream} />
            ) : (
              <Text style={[styles.verifyText, { fontSize: buttonFontSize }]}>Verify</Text>
            )}
          </TouchableOpacity>

          <View style={[styles.register, { marginTop: 7 }]}>
            <Text style={[styles.smallText, { fontSize: smallFontSize }]}>
              You didn&apos;t receive a code?
            </Text>
            <TouchableOpacity onPress={resendCode} disabled={resending || cooldown > 0}>
              <Text
                style={[
                  styles.registerText,
                  { fontSize: smallFontSize },
                  (resending || cooldown > 0) && styles.disabledText,
                ]}
              >
                {" "}
                {resending
                  ? "Sending..."
                  : cooldown > 0
                    ? `Send a new one (${cooldown}s)`
                    : "Send a new one"}
              </Text>
            </TouchableOpacity>
          </View>

          {!!message && (
            <Text
              style={[styles.statusText, { fontSize: smallFontSize }, isError && styles.errorText]}
            >
              {message}
            </Text>
          )}
        </View>
      </View>
    </ImageBackground>
  );
}
