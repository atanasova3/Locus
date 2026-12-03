import React, { useState } from "react";
import {
  View,
  Pressable,
  Image,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import menuStyles from "../styles/menuStyles";
import { getMenuLayoutMetrics } from "../utils/menuLayout";
import { useNavigation } from "@react-navigation/native";
import Steps from "../components/Steps.js";
import PickTripPopup from "./PickTripPopup";
import SideMenu from "../components/sideMenu.js";
import { getTrips, setCurrentTripId } from "../utils/tripStore";
import { supabase } from "../utils/supabase";

const styles = menuStyles;


export default function Menu({ onStartNavigation }) {
  const { width, height } = useWindowDimensions();
  const {
    menuHeight,
    logoSize,
    iconSize,
    menuGap,
    menuWidth,
    bottomPosition,
  } = getMenuLayoutMetrics(width, height);
  const navigation = useNavigation();
  const [StepOneVisible, setStepOneVisible] = useState(false);
  const [SideMenuVisible, setSideMenuVisible] = useState(false);
  const [TripsVisible, setTripsVisible] = useState(false);
  const [trips, setTrips] = useState([]);

  // LOG OUT: END THE SESSION AND GO BACK TO THE LOGIN PAGE
  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.log("COULD NOT SIGN OUT:", e.message);
    }

    navigation.reset({ index: 0, routes: [{ name: "Login" }] });
  };

  // SECOND MENU BUTTON: SHOW THE SAVED TRIPS
  const openTrips = async () => {
    setStepOneVisible(false);
    setSideMenuVisible(false);
    setTrips(await getTrips());
    setTripsVisible(true);
  };

  // ==================================================
  // UI
  // ==================================================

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
        colors={[
          "#405D38",
          "#899A5C",
          "#405D38",
        ]}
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
        {/* ==================================================
            LOGO
        ================================================== */}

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
    source={require("../components/photos/Asset 1.png")}
    style={[
      styles.logoImage,
      {
        width: logoSize,
        height: logoSize,
      },
    ]}
  />
</Pressable>

        {/* ==================================================
            PAPER PLANE
        ================================================== */}

        <Pressable
  style={styles.item}
  hitSlop={10}
  onPress={openTrips}
>
          <Svg
            width={iconSize}
            height={iconSize}
            viewBox="0 0 50 50"
          >
            <Path
              d="M8 25 L42 8 L30 42 L24 28 Z"
              fill="none"
              stroke="#F5F1D1"
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </Pressable>

        {/* ==================================================
            PLUS
        ================================================== */}

        <Pressable
          style={styles.item}
          hitSlop={10}
          onPress={() => setStepOneVisible(true)}
        >
          <Svg
            width={iconSize}
            height={iconSize}
            viewBox="0 0 50 50"
          >
            <Path
              d="M26 8 V44 M8 26 H44"
              stroke="#F5F1D1"
              strokeWidth={6}
              strokeLinecap="round"
            />
          </Svg>
        </Pressable>

        {/* ==================================================
            HAMBURGER
        ================================================== */}

        <Pressable
          style={styles.item}
          hitSlop={10}
          onPress={() => setSideMenuVisible(true)}
        >
          <Svg
            width={iconSize}
            height={iconSize}
            viewBox="0 0 50 50"
          >
            <Path
              d="M8 12 H44"
              stroke="#F5F1D1"
              strokeWidth={6}
              strokeLinecap="round"
            />

            <Path
              d="M8 26 H44"
              stroke="#F5F1D1"
              strokeWidth={6}
              strokeLinecap="round"
            />

            <Path
              d="M8 40 H44"
              stroke="#F5F1D1"
              strokeWidth={6}
              strokeLinecap="round"
            />
          </Svg>
        </Pressable>

        {/* STEPS IS A MODAL OF ITS OWN: NESTING IT IN A SECOND MODAL MADE THE
            OUTER FOCUS TRAP TAKE FOCUS BACK, SO TEXT FIELDS NEVER GOT A CURSOR. */}
<Steps
  visible={StepOneVisible}
  onClose={() => setStepOneVisible(false)}
  onComplete={(answers) => navigation.navigate("GeneratingTrip", { answers })}
/>

<SideMenu
  visible={SideMenuVisible}
  onClose={() => setSideMenuVisible(false)}
  onItemPress={(key) => {
    console.log("Selected:", key);
  }}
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

        // The navigation opens over the home page, not as a new screen.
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
