import React, { useState } from "react";
import { View, Pressable, Image, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import menuStyles from "../styles/menuStyles";
import { getMenuLayoutMetrics } from "../layouts/menuLayout";
import { useNavigation } from "@react-navigation/native";
import TripWizard from "./TripWizard.js";
import PickTripPopup from "./PickTripPopup";
import SideMenu from "./SideMenu.js";
import { getTrips, setCurrentTripId } from "../services/tripStore";
import { supabase } from "../services/supabase";
import { COLORS } from "../theme/colors";

const styles = menuStyles;

export default function Menu({ onStartNavigation }) {
  const { width, height } = useWindowDimensions();
  const { menuHeight, logoSize, iconSize, menuGap, menuWidth, bottomPosition } =
    getMenuLayoutMetrics(width, height);
  const navigation = useNavigation();
  const [StepOneVisible, setStepOneVisible] = useState(false);
  const [SideMenuVisible, setSideMenuVisible] = useState(false);
  const [TripsVisible, setTripsVisible] = useState(false);
  const [trips, setTrips] = useState([]);

  // Log out
  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn("Could not sign out:", e.message);
    }

    navigation.reset({ index: 0, routes: [{ name: "Login" }] });
  };

  // Saved trips
  const openTrips = async () => {
    setStepOneVisible(false);
    setSideMenuVisible(false);
    setTrips(await getTrips());
    setTripsVisible(true);
  };

  // UI

  return (
    <>
      <View
        style={[
          styles.container,
          {
            bottom: bottomPosition,
            width: menuWidth,
            alignSelf: "center",
          },
        ]}
      >
        <LinearGradient
          colors={[COLORS.forest, "#899A5C", COLORS.forest]}
          start={{
            x: 0,
            y: 0.5,
          }}
          end={{
            x: 1,
            y: 0.5,
          }}
          style={[
            styles.menu,
            {
              height: menuHeight,
              minHeight: menuHeight,
              borderRadius: menuHeight / 2,
              gap: menuGap,
            },
          ]}
        >
          {/* Logo */}

          <Pressable
            style={styles.item}
            hitSlop={10}
            onPress={() => {
              setStepOneVisible(false);
              setSideMenuVisible(false);
              setTripsVisible(false);
              navigation.navigate("Home");
            }}
          >
            <Image
              source={require("../assets/images/logo-mark.png")}
              style={[
                styles.logoImage,
                {
                  width: logoSize,
                  height: logoSize,
                },
              ]}
            />
          </Pressable>

          {/* Paper plane */}

          <Pressable style={styles.item} hitSlop={10} onPress={openTrips}>
            <Svg width={iconSize} height={iconSize} viewBox="0 0 50 50">
              <Path
                d="M8 25 L42 8 L30 42 L24 28 Z"
                fill="none"
                stroke={COLORS.cream}
                strokeWidth={4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>

          {/* Plus */}

          <Pressable style={styles.item} hitSlop={10} onPress={() => setStepOneVisible(true)}>
            <Svg width={iconSize} height={iconSize} viewBox="0 0 50 50">
              <Path
                d="M26 8 V44 M8 26 H44"
                stroke={COLORS.cream}
                strokeWidth={6}
                strokeLinecap="round"
              />
            </Svg>
          </Pressable>

          {/* Hamburger */}

          <Pressable style={styles.item} hitSlop={10} onPress={() => setSideMenuVisible(true)}>
            <Svg width={iconSize} height={iconSize} viewBox="0 0 50 50">
              <Path d="M8 12 H44" stroke={COLORS.cream} strokeWidth={6} strokeLinecap="round" />

              <Path d="M8 26 H44" stroke={COLORS.cream} strokeWidth={6} strokeLinecap="round" />

              <Path d="M8 40 H44" stroke={COLORS.cream} strokeWidth={6} strokeLinecap="round" />
            </Svg>
          </Pressable>

          <TripWizard
            visible={StepOneVisible}
            onClose={() => setStepOneVisible(false)}
            onComplete={(answers) => navigation.navigate("GeneratingTrip", { answers })}
          />

          <SideMenu
            visible={SideMenuVisible}
            onClose={() => setSideMenuVisible(false)}
            onAddTrip={() => {
              setTripsVisible(false);
              setStepOneVisible(true);
            }}
            onLogout={handleLogout}
          />
        </LinearGradient>
      </View>
      <PickTripPopup
        visible={TripsVisible}
        onClose={() => setTripsVisible(false)}
        trips={trips}
        onSelect={async (trip) => {
          setTripsVisible(false);

          await setCurrentTripId(trip.id);

          if (onStartNavigation) {
            onStartNavigation(trip);
            return;
          }

          navigation.navigate("Navigation", { trip });
        }}
        onAddTrip={() => {
          setTripsVisible(false);
          setStepOneVisible(true);
        }}
      />
    </>
  );
}
