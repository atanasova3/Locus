import React, { useEffect, useState } from "react";
import { Alert, View } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { supabase } from "../utils/supabase";
import { changeEmail } from "../services/authService";

import HelloScreen from "../screens/hello";
import LoginScreen from "../screens/login";
import HomeScreen from "../screens/home";
import RegisterScreen from "../screens/register";
import VerificationScreen from "../screens/verification";
import GeneratingTripScreen from "../screens/generating";
import StartScreen from "../screens/startTrip";
import ReadyTripScreen from "../screens/trip";
import NavigationPopup from "../components/map";
import ChangeEmailPopup from "../components/changeEmail";


const Stack = createNativeStackNavigator();
const backgroundImage = require("../components/photos/background.png");

const showActionError = (title, error) => {
  Alert.alert(title, error?.message || "Please try again.");
};

function ChangeEmailFormScreen({ navigation }) {
  const saveEmail = async (email) => {
    try {
      await changeEmail(email);
      Alert.alert(
        "Check your new email",
        "We sent a confirmation link to complete the email change."
      );
      navigation.goBack();
    } catch (error) {
      showActionError("Could not change your email", error);
    }
  };

  return (
    <ChangeEmailPopup
      backgroundImage={backgroundImage}
      onBack={() => navigation.goBack()}
      onSave={saveEmail}
    />
  );
}

export default function AppNavigator() {
  // A session that is still stored in the device opens straight into the app.
  const [initialRoute, setInitialRoute] = useState(null);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setInitialRoute(data?.session ? "Home" : "Hello");
      })
      .catch(() => {
        if (active) setInitialRoute("Hello");
      });

    return () => {
      active = false;
    };
  }, []);

  if (!initialRoute) {
    return <View style={{ flex: 1, backgroundColor: "#2E241E" }} />;
  }

  return (
    <Stack.Navigator
      initialRouteName={initialRoute}
      screenOptions={{
        headerShown: false,
      }}
    >

      <Stack.Screen
        name="Hello"
        component={HelloScreen}
      />
      <Stack.Screen
        name="Register"
        component={RegisterScreen}
      />
       <Stack.Screen
        name="Login"
        component={LoginScreen}
      />
      <Stack.Screen
        name="Verification"
        component={VerificationScreen}
      />
      <Stack.Screen
        name="Home"
        component={HomeScreen}
      />
      <Stack.Screen
        name="GeneratingTrip"
        component={GeneratingTripScreen}
      />
       <Stack.Screen
        name="StartTrip"
        component={StartScreen}
      />
       <Stack.Screen
        name="Trip"
        component={ReadyTripScreen}
      />
      <Stack.Screen
        name="Navigation"
        component={NavigationPopup}
      />
      <Stack.Screen
        name="ChangeEmail"
        component={ChangeEmailFormScreen}
      />

    </Stack.Navigator>
  );
}