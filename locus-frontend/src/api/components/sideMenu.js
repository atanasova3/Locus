
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  Animated,
  ScrollView,
  useWindowDimensions,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import MyProfile from "./myProfile";
import Contacts from "./socialMedia";
import MyTripsPopup from "./MyTripsPopup";
import { TripModal } from "../screens/trip";
import RatedTripsPopup from "./RatedTripsPopup";
import YourTickets from "./yourTickets";
import styles from "../styles/sideMenuStyles";
import { getSideMenuLayoutMetrics } from "../utils/sideMenuLayout";

const MENU_ITEMS = [
  {
    title: "About you",
    icon: "person-circle-outline",
    key: "AboutYou",
  },
  {
    title: "Your community",
    icon: "people",
    key: "Community",
  },
  {
    title: "Top rated places",
    icon: "star",
    key: "TopRated",
  },
  {
    title: "Low rated places",
    icon: "star-outline",
    key: "LowRated",
  },
  {
    title: "Trips history",
    icon: "calendar-outline",
    key: "TripsHistory",
  },
  {
    title: "Chats history",
    icon: "time-outline",
    key: "ChatsHistory",
  },
  {
    title: "Tickets",
    icon: "ticket-outline",
    key: "Tickets",
  },
  {
    title: "Galery",
    icon: "photo-outline",
    key: "Galery",
  }
];

export default function SideMenu({
  visible,
  onClose,
  onItemPress,
  onLogout,
  onAddTrip,
}) {
  const navigation = useNavigation();
  const { width, height } = useWindowDimensions();
  const {
    panelWidth,
    panelHeight,
    panelInset,
    gradientPaddingHorizontal,
    gradientPaddingTop,
    gradientPaddingBottom,
    menuItemHeight,
    itemsHeight,
    itemTextSize,
    iconSize,
    logoutHeight,
    logoutTextSize,
    logoutBottom,
    logoutHorizontal,
  } = getSideMenuLayoutMetrics(width, height);

  const translateX = useRef(
    new Animated.Value(panelWidth + 40)
  ).current;

  const closeMenu = () => {
    Animated.timing(translateX, {
      toValue: panelWidth + 40,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      onClose?.();
    });
  };

  useEffect(() => {
    if (visible) {
      translateX.setValue(panelWidth + 40);

      Animated.spring(translateX, {
        toValue: 0,
        tension: 65,
        friction: 12,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, panelWidth, translateX]);

  // Every entry opens the page that already exists for it.
  const [profileVisible, setProfileVisible] = useState(false);
  const [contactsVisible, setContactsVisible] = useState(false);
  const [myTripsVisible, setMyTripsVisible] = useState(false);
  const [ratedMode, setRatedMode] = useState(null);
  const [ticketsVisible, setTicketsVisible] = useState(false);
  // The chat opens as the trip card over the current page, not on a new one.
  const [tripSheet, setTripSheet] = useState(null);
  const sheetNavigation = useRef({ setParams: () => {} }).current;

  const handleItemPress = (key) => {
    closeMenu();

    if (key === "AboutYou") setProfileVisible(true);
    if (key === "Community") setContactsVisible(true);
    if (key === "TripsHistory") setMyTripsVisible(true);
    if (key === "TopRated") setRatedMode("top");
    if (key === "LowRated") setRatedMode("low");
    if (key === "Tickets") setTicketsVisible(true);

    // The chat lives in the trip card: open it over the current page.
    if (key === "ChatsHistory") {
      setTripSheet({ requestId: Date.now(), assistantMode: "chat" });
    }

    onItemPress?.(key);
  };

  return (
    <>
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeMenu}
    >
      <View style={styles.overlay}>

        {/* BLURRED BACKGROUND */}
        <BlurView
          intensity={35}
          tint="dark"
          style={styles.blur}
        />

        <Pressable
          style={styles.backdrop}
          onPress={closeMenu}
        />

        {/* MENU PANEL */}
        <Animated.View
          style={[
            styles.panel,
            {
              width: panelWidth,
              height: panelHeight,
              top: panelInset,
              right: panelInset,
              transform: [{ translateX }],
            },
          ]}
        >
          <LinearGradient
            colors={[
              "#405D38",
              "#69674E",
              "#806959",
              "#9C6E68",
            ]}
            locations={[0, 0.38, 0.68, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[
              styles.gradient,
              {
                paddingHorizontal: gradientPaddingHorizontal,
                paddingTop: gradientPaddingTop,
                paddingBottom: gradientPaddingBottom,
              },
            ]}
          >

            {/* MENU OPTIONS */}
            <ScrollView
              style={[
                styles.itemsContainer,
                { height: itemsHeight },
              ]}
              contentContainerStyle={styles.itemsContent}
              showsVerticalScrollIndicator={false}
            >
              {MENU_ITEMS.map((item) => (
                <Pressable
                  key={item.key}
                  style={[
                    styles.menuItem,
                    { minHeight: menuItemHeight },
                  ]}
                  onPress={() => handleItemPress(item.key)}
                >
                  <Text
                    style={[
                      styles.itemText,
                      { fontSize: itemTextSize },
                    ]}
                  >
                    {item.title}
                  </Text>

                  <Ionicons
                    name={item.icon}
                    size={iconSize}
                    color="#F3F0D5"
                  />
                </Pressable>
              ))}
            </ScrollView>

            {/* LOG OUT */}
            <Pressable
              style={[
                styles.logoutButton,
                {
                  bottom: logoutBottom,
                  left: logoutHorizontal,
                  right: logoutHorizontal,
                  height: logoutHeight,
                },
              ]}
              onPress={() => {
                closeMenu();
                onLogout?.();
              }}
            >
              <Text
                style={[
                  styles.logoutText,
                  { fontSize: logoutTextSize },
                ]}
              >
                Log out
              </Text>

              <Ionicons
                name="log-out-outline"
                size={23}
                color="#F3F0D5"
              />
            </Pressable>
            

          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>

      {/* PAGES THE SIDE MENU OPENS */}

      <MyProfile
        visible={profileVisible}
        onClose={() => setProfileVisible(false)}
      />

      {contactsVisible && (
        <Modal
          visible
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setContactsVisible(false)}
        >
          <View style={styles.overlay}>
            <Contacts
              visible
              onBack={() => setContactsVisible(false)}
            />
          </View>
        </Modal>
      )}

      <MyTripsPopup
        visible={myTripsVisible}
        onClose={() => setMyTripsVisible(false)}
        onBack={() => setMyTripsVisible(false)}
        onAddTrip={() => {
          setMyTripsVisible(false);
          onAddTrip?.();
        }}
      />

      <RatedTripsPopup
        visible={!!ratedMode}
        mode={ratedMode ?? "top"}
        onClose={() => setRatedMode(null)}
      />

      <YourTickets
        visible={ticketsVisible}
        onClose={() => setTicketsVisible(false)}
      />

      {tripSheet ? (
        <TripModal
          key={tripSheet.requestId}
          visible
          navigation={sheetNavigation}
          route={{
            params: {
              assistantMode: tripSheet.assistantMode,
              assistantRequestId: tripSheet.requestId,
            },
          }}
          onClose={() => setTripSheet(null)}
        />
      ) : null}
    </>
  );
}
