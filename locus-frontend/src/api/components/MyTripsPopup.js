import React, { useEffect, useState } from "react";

import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from "react-native";

import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import myTripsPopupStyles from "../styles/myTripsPopupStyles";
import { getMyTripsPopupLayoutMetrics } from "../utils/myTripsPopupLayout";
import { getTrips, isTripFinished } from "../utils/tripStore";
import AddTripCard from "../components/addTripCard";
import TripCard from "../components/TripCard";
import FinishedTripModal from "./FinishedTripModal";

const styles = myTripsPopupStyles;

export default function MyTripsPopup({
  visible,
  onClose,
  onBack,
  onAddTrip,
}) {
  const { width, height } = useWindowDimensions();
  const layout = getMyTripsPopupLayoutMetrics(width, height);
  const navigation = useNavigation();

  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // The saved trips are the ones the Home page shows, so the history matches it.
  useEffect(() => {
    if (!visible) return undefined;

    let active = true;
    getTrips().then((found) => {
      if (!active) return;

      const list = Array.isArray(found) ? found : [];
      setTrips(
        [...list].sort(
          (a, b) => Number(isTripFinished(b)) - Number(isTripFinished(a))
        )
      );
      setActiveIndex(0);
    });

    return () => {
      active = false;
    };
  }, [visible]);

  const handleCardPress = (trip) => {
    if (!trip) return;

    // A finished trip opens as the same keepsake card it has on the Home page.
    if (isTripFinished(trip)) {
      setSelectedTrip(trip);
      return;
    }

    onClose?.();
    navigation.navigate("Trip", { trip });
  };

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={onClose}
      >
        <View style={[styles.overlay, styles.overlayTint]}>
          {/* BLURRED BACKGROUND */}
          <BlurView
            intensity={35}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />

          <View
            style={[
              styles.popup,
              {
                width: layout.popupWidth,
                height: layout.popupHeight,
                borderRadius: layout.popupRadius,
              },
            ]}
          >
            <LinearGradient
              colors={[
                "rgba(54, 75, 43, 0.96)",
                "rgba(91, 83, 61, 0.96)",
                "rgba(137, 96, 91, 0.97)",
              ]}
              locations={[0, 0.48, 1]}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            <View
              style={[
                styles.content,
                {
                  paddingHorizontal: layout.horizontalPadding,
                  paddingTop: layout.topPadding,
                  paddingBottom: layout.bottomPadding,
                },
              ]}
            >
              {/* BACK TO PROFILE */}
              <Pressable
                onPress={onBack || onClose}
                style={[
                  styles.backButton,
                  { gap: layout.backGap },
                ]}
              >
                <Ionicons
                  name="arrow-back"
                  size={layout.backIconSize}
                  color="#D99591"
                />

                <Text
                  style={[
                    styles.backText,
                    { fontSize: layout.backTextSize },
                  ]}
                >
                  Back to my profile
                </Text>
              </Pressable>

              {/* TITLE */}
              <View
                style={[
                  styles.titleContainer,
                  { marginTop: layout.titleMarginTop },
                ]}
              >
                <Text
                  style={[
                    styles.title,
                    { fontSize: layout.titleSize },
                  ]}
                >
                  My trips
                </Text>

                <View style={styles.titleLine} />
              </View>

              {/* SAVED TRIP CARDS + ADD TRIP CARD */}
              <View
                style={[
                  styles.cardsContainer,
                  {
                    marginTop: layout.cardsMarginTop,
                    marginLeft: layout.cardsMarginLeft,
                  },
                ]}
              >
                {/* DOT INDICATORS */}
                <View
                  style={[
                    styles.dots,
                    {
                      width: layout.dotsWidth,
                      gap: layout.dotsGap,
                    },
                  ]}
                >
                  {Array.from({ length: trips.length + 1 }).map((_, index) => (
                    <View
                      key={`dot-${index}`}
                      style={[
                        styles.dot,
                        index === activeIndex ? styles.activeDot : null,
                        {
                          width: layout.dotSize,
                          height: layout.dotSize,
                        },
                      ]}
                    />
                  ))}
                </View>

                <ScrollView
                  horizontal
                  style={{ flex: 1 }}
                  showsHorizontalScrollIndicator={false}
                  decelerationRate="fast"
                  snapToInterval={layout.cardWidth + layout.cardMarginLeft}
                  snapToAlignment="start"
                  contentContainerStyle={{
                    paddingLeft: layout.cardMarginLeft,
                    gap: layout.cardMarginLeft,
                    alignItems: "center",
                  }}
                  onMomentumScrollEnd={(event) => {
                    const step = layout.cardWidth + layout.cardMarginLeft;
                    const index = Math.round(
                      event.nativeEvent.contentOffset.x / step
                    );
                    setActiveIndex(Math.max(0, Math.min(index, trips.length)));
                  }}
                >
                  {trips.map((trip) => (
                    <TripCard
                      key={trip.id}
                      trip={trip}
                      onPress={handleCardPress}
                      layoutWidth={layout.cardWidth}
                      layoutHeight={layout.cardHeight}
                    />
                  ))}

                  <AddTripCard
                    layoutWidth={layout.cardWidth}
                    layoutHeight={layout.cardHeight}
                    onPress={onAddTrip}
                  />
                </ScrollView>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* THE KEEPSAKE OF A FINISHED TRIP */}

      {selectedTrip && (
        <FinishedTripModal
          visible={!!selectedTrip}
          trip={selectedTrip}
          onClose={() => setSelectedTrip(null)}
        />
      )}
    </>
  );
}
