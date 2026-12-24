import React, { useEffect } from "react";
import { View } from "react-native";
import { NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts, Inter_400Regular, Inter_700Bold } from "@expo-google-fonts/inter";
import AppNavigator, { PUBLIC_ROUTES } from "./src/navigation/AppNavigator";
import { supabase } from "./src/services/supabase";
import { COLORS } from "./src/theme/colors";

const navigationRef = createNavigationContainerRef();

export default function App() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_700Bold });

  // Back to the start when the session ends
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session || event !== "SIGNED_OUT" || !navigationRef.isReady()) return;
      const current = navigationRef.getCurrentRoute()?.name;
      if (current && !PUBLIC_ROUTES.includes(current)) {
        navigationRef.reset({ index: 0, routes: [{ name: "Hello" }] });
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: COLORS.loading }} />;

  return (
    <SafeAreaProvider>
      <NavigationContainer ref={navigationRef}>
        <AppNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
