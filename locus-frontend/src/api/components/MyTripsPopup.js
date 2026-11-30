
import React from "react";

import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from "react-native";

import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import myTripsPopupStyles from "../styles/myTripsPopupStyles";
import { getMyTripsPopupLayoutMetrics } from "../utils/myTripsPopupLayout";
import AddTripCard from "../components/addTripCard";

const styles = myTripsPopupStyles;

export default function MyTripsPopup({
  visible,
  onClose,
  onBack,
  onAddTrip,
}) {
  const { width, height } = useWindowDimensions();
  const layout = getMyTripsPopupLayoutMetrics(width, height);

  return (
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

            {/* TRIP CARD + DOTS */}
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
                <View
                  style={[
                    styles.dot,
                    styles.activeDot,
                    {
                      width: layout.dotSize,
                      height: layout.dotSize,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.dot,
                    {
                      width: layout.dotSize,
                      height: layout.dotSize,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.dot,
                    {
                      width: layout.dotSize,
                      height: layout.dotSize,
                    },
                  ]}
                />
              </View>

{/* ADD TRIP CARD */}
<View
  style={[
    styles.addTripCardContainer,
    {
      marginLeft: layout.cardMarginLeft,
      flex: 1,
      alignItems: "center",
    },
  ]}
>
  <AddTripCard
    layoutWidth={layout.cardWidth}
    layoutHeight={layout.cardHeight}
    onPress={onAddTrip}
  />
</View>
              
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
