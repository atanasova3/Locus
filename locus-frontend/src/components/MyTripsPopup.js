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
import { getMyTripsPopupLayoutMetrics } from "../layouts/myTripsPopupLayout";
import { getTrips, isTripFinished } from "../services/tripStore";
import AddTripCard from "./AddTripCard";
import TripCard from "./TripCard";
import FinishedTripModal from "./FinishedTripModal";
import { COLORS, GRADIENT, GRADIENT_LOCATIONS } from "../theme/colors";

const styles = myTripsPopupStyles;

export default function MyTripsPopup({ visible, onClose, onBack, onAddTrip }) {
  const { width, height } = useWindowDimensions();
  const layout = getMyTripsPopupLayoutMetrics(width, height);
  const navigation = useNavigation();

  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!visible) return undefined;

    let active = true;
    getTrips().then((found) => {
      if (!active) return;

      const list = Array.isArray(found) ? found : [];
      setTrips([...list].sort((a, b) => Number(isTripFinished(b)) - Number(isTripFinished(a))));
      setActiveIndex(0);
    });

    return () => {
      active = false;
    };
  }, [visible]);

  const handleCardPress = (trip) => {
    if (!trip) return;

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
          {/* Blurred background */}
          <BlurView intensity={35} tint="dark" style={StyleSheet.absoluteFill} />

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
              colors={GRADIENT}
              locations={GRADIENT_LOCATIONS}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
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
              {/* Back */}
              <Pressable
                onPress={onBack || onClose}
                style={[styles.backButton, { gap: layout.backGap }]}
              >
                <Ionicons name="arrow-back" size={layout.backIconSize} color={COLORS.pink} />

                <Text style={[styles.backText, { fontSize: layout.backTextSize }]}>
                  Back to my profile
                </Text>
              </Pressable>

              {/* Title */}
              <View style={[styles.titleContainer, { marginTop: layout.titleMarginTop }]}>
                <Text style={[styles.title, { fontSize: layout.titleSize }]}>My trips</Text>

                <View style={styles.titleLine} />
              </View>

              {/* Trip cards */}
              <View
                style={[
                  styles.cardsContainer,
                  {
                    marginTop: layout.cardsMarginTop,
                    marginLeft: layout.cardsMarginLeft,
                  },
                ]}
              >
                {/* Dot indicators */}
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
                    const index = Math.round(event.nativeEvent.contentOffset.x / step);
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

      {/* Finished trip */}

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
