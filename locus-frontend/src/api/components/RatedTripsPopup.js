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
import myTripsPopupStyles from "../styles/myTripsPopupStyles";
import { getMyTripsPopupLayoutMetrics } from "../utils/myTripsPopupLayout";
import { getTrips, tripRating } from "../utils/tripStore";
import TripCard from "../components/TripCard";
import FinishedTripModal from "./FinishedTripModal";

const styles = myTripsPopupStyles;

const TITLES = {
  top: "Top rated places",
  low: "Low rated places",
};

// The trips you rated at the end of a trip, best first or worst first.
export default function RatedTripsPopup({ visible, mode = "top", onClose }) {
  const { width, height } = useWindowDimensions();
  const layout = getMyTripsPopupLayoutMetrics(width, height);

  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!visible) return undefined;

    let active = true;
    getTrips().then((found) => {
      if (!active) return;

      const rated = (Array.isArray(found) ? found : []).filter(
        (trip) => tripRating(trip) > 0
      );

      rated.sort((a, b) =>
        mode === "low"
          ? tripRating(a) - tripRating(b)
          : tripRating(b) - tripRating(a)
      );

      setTrips(rated);
      setActiveIndex(0);
    });

    return () => {
      active = false;
    };
  }, [visible, mode]);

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
                onPress={onClose}
                style={[styles.backButton, { gap: layout.backGap }]}
              >
                <Ionicons
                  name="arrow-back"
                  size={layout.backIconSize}
                  color="#D99591"
                />

                <Text
                  style={[styles.backText, { fontSize: layout.backTextSize }]}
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
                <Text style={[styles.title, { fontSize: layout.titleSize }]}>
                  {TITLES[mode] ?? TITLES.top}
                </Text>

                <View style={styles.titleLine} />
              </View>

              {/* RATED TRIP CARDS */}
              <View
                style={[
                  styles.cardsContainer,
                  {
                    marginTop: layout.cardsMarginTop,
                    marginLeft: layout.cardsMarginLeft,
                  },
                ]}
              >
                {trips.length ? (
                  <>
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
                      {trips.map((trip, index) => (
                        <View
                          key={`dot-${trip.id}`}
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
                        setActiveIndex(
                          Math.max(0, Math.min(index, trips.length - 1))
                        );
                      }}
                    >
                      {trips.map((trip) => (
                        <TripCard
                          key={trip.id}
                          trip={trip}
                          onPress={setSelectedTrip}
                          layoutWidth={layout.cardWidth}
                          layoutHeight={layout.cardHeight}
                        />
                      ))}
                    </ScrollView>
                  </>
                ) : (
                  <Text
                    style={[
                      styles.description,
                      { fontSize: layout.backTextSize },
                    ]}
                  >
                    Rate a finished trip and it lands here.
                  </Text>
                )}
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* THE KEEPSAKE OF A RATED TRIP */}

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
