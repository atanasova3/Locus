import React, { useState } from "react";
import {
  ImageBackground,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
  ActivityIndicator,
} from "react-native";

import * as WebBrowser from "expo-web-browser";
import * as AuthSession from "expo-auth-session";
import { supabase } from "../utils/supabase";

import { Ionicons, FontAwesome } from "@expo/vector-icons";
import HelloText from "../components/HelloText";
import styles from "../styles/authStyles";
import { getAuthLayoutMetrics } from "../utils/authLayout";
import { registerUser } from "../services/authService";


WebBrowser.maybeCompleteAuthSession();

// Alert is silent on web
function showError(message) {
  if (Platform.OS === "web") window.alert(message);
  else Alert.alert("Error", message);
}



export default function RegisterScreen({ navigation }) {
  const { width, height } = useWindowDimensions();

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false); 
  const [isSending, setIsSending] = useState(false);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const {
    isVerySmall,
    contentWidth,
    titleSize,
    labelSize,
    inputFontSize,
    buttonFontSize,
    inputHeight,
    iconSize,
    smallFontSize,
    forgotFontSize,
    topPadding,
    headerMargin,
    titleMargin,
    fieldMargin,
    labelMargin,
    primaryButtonMargin: signUpMargin,
    orMargin,
    clamp,
  } = getAuthLayoutMetrics(width, height, "register");

  const handleRegister = async () => {
    if (isSending) return;

    if (!username || !email || !password) {
      showError("Please fill in all fields.");
      return;
    }

    setIsSending(true);
    try {
      const result = await registerUser({
        username,
        email,
        password,
      });

      navigation.navigate("Verification", {
        email: result?.email || email.trim().toLowerCase(),
        registrationId: result?.registrationId,
        password,
      });
    } catch (error) {
      showError(error.message || "An error occurred. Please try again later.");
      console.error("Registration error:", error);
    } finally {
      setIsSending(false);
    }
  };
const handleGoogleSignIn = async () => {
  try {
    setIsLoading(true);

    const redirectTo = AuthSession.makeRedirectUri({
      scheme: "locus",
      path: "auth/callback",
    });

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        skipBrowserRedirect: true,
      },
    });

    if (error) throw error;

    const res = await WebBrowser.openAuthSessionAsync(
      data?.url,
      redirectTo
    );

    if (res.type === "success") {
      const url = new URL(res.url);
      const hashParams = new URLSearchParams(
        (res.url.split("#")[1] || "").replace(/\+/g, "%20")
      );

      const accessToken =
        url.searchParams.get("access_token") ||
        hashParams.get("access_token");
      const refreshToken =
        url.searchParams.get("refresh_token") ||
        hashParams.get("refresh_token");
      const code =
        url.searchParams.get("code") ||
        hashParams.get("code");

      if (accessToken && refreshToken) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (sessionError) throw sessionError;
      } else if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(
          code
        );

        if (exchangeError) throw exchangeError;
      } else {
        throw new Error("Authentication completed, but no session was returned.");
      }

      navigation.reset({
        index: 0,
        routes: [{ name: "Home" }],
      });
    }
  } catch (error) {
    console.error("Google Sign-In Error:", error.message);
    Alert.alert("Authentication Error", error.message);
  } finally {
    setIsLoading(false);
  }
};

  // UI

  return (
    <ImageBackground
      source={require("../components/photos/background.png")}
      style={styles.background}
      resizeMode="cover"
    >
      {/* Overlay */}

      <View style={styles.overlay} />

      {/* Keyboard */}

      <KeyboardAvoidingView
        style={styles.container}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : "height"
        }
      >
        
          <View
            style={[
              styles.contentWrapper,
              {
                width: contentWidth,
                alignSelf: "center",
                paddingTop: topPadding,
              },
            ]}
          >
            {/* Header */}

            <View
              style={[
                styles.header,
                {
                  marginBottom: headerMargin,
                },
              ]}
            >
              <HelloText animated={false} />
            </View>

            {/* Title */}

            <Text
              style={[
                styles.title,
                {
                  fontSize: titleSize,
                  marginBottom: titleMargin,
                },
              ]}
            >
              Register
            </Text>

            {/* Form */}

            <View style={styles.content}>

              {/* Username */}

              <Text
                style={[
                  styles.label,
                  {
                    fontSize: labelSize,
                    marginBottom: labelMargin,
                  },
                ]}
              >
                Username
              </Text>

              <TextInput
                style={[
                  styles.input,
                  {
                    height: inputHeight,
                    fontSize: inputFontSize,
                    borderRadius:
                      inputHeight / 2,
                    paddingHorizontal:
                      isVerySmall ? 15 : 20,
                    marginBottom: fieldMargin,
                  },
                ]}
                placeholder="Enter Username"
                placeholderTextColor="rgba(245, 241, 209, 0.6)"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
              />

              {/* Email */}

              <Text
                style={[
                  styles.label,
                  {
                    fontSize: labelSize,
                    marginBottom: labelMargin,
                  },
                ]}
              >
                E-mail
              </Text>

              <TextInput
                style={[
                  styles.input,
                  {
                    height: inputHeight,
                    fontSize: inputFontSize,
                    borderRadius:
                      inputHeight / 2,
                    paddingHorizontal:
                      isVerySmall ? 15 : 20,
                    marginBottom: fieldMargin,
                  },
                ]}
                placeholder="Enter E-mail"
                placeholderTextColor="rgba(245, 241, 209, 0.6)"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
              />

              {/* Password */}

              <Text
                style={[
                  styles.label,
                  {
                    fontSize: labelSize,
                    marginBottom: labelMargin,
                  },
                ]}
              >
                Password
              </Text>

              <View
                style={[
                  styles.passwordBox,
                  {
                    height: inputHeight,
                    borderRadius:
                      inputHeight / 2,
                    paddingHorizontal:
                      isVerySmall ? 15 : 20,
                  },
                ]}
              >
                <TextInput
                  style={[
                    styles.passwordInput,
                    {
                      fontSize: inputFontSize,
                    },
                  ]}
                  placeholder="Enter Password"
                  placeholderTextColor="rgba(245, 241, 209, 0.6)"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <TouchableOpacity
                  onPress={() =>
                    setShowPassword(
                      !showPassword
                    )
                  }
                  hitSlop={{
                    top: 10,
                    bottom: 10,
                    left: 10,
                    right: 10,
                  }}
                >
                  <Ionicons
                    name={
                      showPassword
                        ? "eye-outline"
                        : "eye-off-outline"
                    }
                    size={iconSize}
                    color="#F5F1D1"
                  />
                </TouchableOpacity>
              </View>

              {/* Forgot password */}

              <TouchableOpacity>
                <Text
                  style={[
                    styles.forgot,
                    {
                      fontSize:
                        forgotFontSize,
                      marginTop: 4,
                    },
                  ]}
                >
                  Forgot password?
                </Text>
              </TouchableOpacity>

              {/* Sign up */}

              <TouchableOpacity
                style={[
                  styles.actionButton,
                  {
                    height: inputHeight,
                    borderRadius:
                      inputHeight / 2,
                    marginTop:
                      signUpMargin,
                  },
                ]}
                onPress={handleRegister}
                disabled={isSending}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.buttonText,
                    {
                      fontSize:
                        buttonFontSize,
                    },
                  ]}
                >
                  Sign Up
                </Text>
              </TouchableOpacity>

              {/* Or */}

              <View
                style={[
                  styles.or,
                  {
                    marginVertical:
                      orMargin,
                  },
                ]}
              >
                <View
                  style={[
                    styles.line,
                    {
                      height: 2,
                    },
                  ]}
                />

                <Text
                  style={[
                    styles.orText,
                    {
                      fontSize: clamp(
                        width * 0.049,
                        17,
                        20
                      ),
                      marginHorizontal:
                        10,
                    },
                  ]}
                >
                  OR
                </Text>

                <View
                  style={[
                    styles.line,
                    {
                      height: 2,
                    },
                  ]}
                />
              </View>

              {/* Google */}

              <TouchableOpacity
                style={[
                  styles.actionButton,
                  {
                    height: inputHeight,
                    borderRadius: inputHeight / 2,
                  },
                ]}
                activeOpacity={0.8}
                onPress={handleGoogleSignIn}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#F5F1D1" />
                ) : (
                  <>
                    <Text
                      style={[
                        styles.buttonText,
                        {
                          fontSize: buttonFontSize,
                        },
                      ]}
                    >
                      Continue with Google
                    </Text>

                    <FontAwesome
                      name="google"
                      size={iconSize}
                      color="#F5F1D1"
                    />
                  </>
                )}
              </TouchableOpacity>

              {/* Login */}

              <View
                style={[
                  styles.login,
                  {
                    marginTop: 7,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.smallText,
                    {
                      fontSize:
                        smallFontSize,
                    },
                  ]}
                >
                  Have an account?
                </Text>

                <TouchableOpacity
                  onPress={() =>
                    navigation.navigate(
                      "Login"
                    )
                  }
                >
                  <Text
                    style={[
                      styles.loginText,
                      {
                        fontSize:
                          smallFontSize,
                      },
                    ]}
                  >
                    {" "}Login
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}
