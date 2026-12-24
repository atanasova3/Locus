import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { supabase } from "../services/supabase";
import { COLORS } from "../theme/colors";

import HelloScreen from "../screens/HelloScreen";
import LoginScreen from "../screens/LoginScreen";
import HomeScreen from "../screens/HomeScreen";
import RegisterScreen from "../screens/RegisterScreen";
import VerificationScreen from "../screens/VerificationScreen";
import GeneratingScreen from "../screens/GeneratingScreen";
import StartTripScreen from "../screens/StartTripScreen";
import TripScreen from "../screens/TripScreen";
import NavigationScreen from "../screens/NavigationScreen";
import ChangeEmailScreen from "../screens/ChangeEmailScreen";

const Stack = createNativeStackNavigator();

// Screens that work without an account
export const PUBLIC_ROUTES = ["Hello", "Login", "Register", "Verification"];

export default function AppNavigator() {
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
    return <View style={{ flex: 1, backgroundColor: COLORS.loading }} />;
  }

  return (
    <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Hello" component={HelloScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Verification" component={VerificationScreen} />
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="GeneratingTrip" component={GeneratingScreen} />
      <Stack.Screen name="StartTrip" component={StartTripScreen} />
      <Stack.Screen name="Trip" component={TripScreen} />
      <Stack.Screen name="Navigation" component={NavigationScreen} />
      <Stack.Screen name="ChangeEmail" component={ChangeEmailScreen} />
    </Stack.Navigator>
  );
}
