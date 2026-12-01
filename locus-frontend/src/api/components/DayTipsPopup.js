import React, { useEffect, useState } from "react";

import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import CloseX from "./CloseX";
import dayTipsStyles from "../styles/dayTipsStyles";
import { buildDayTips } from "../utils/tripTips";
import {
  getDayWeather,
  tripDayCoords,
  tripDayDateLabel,
  tripDayISO,
} from "../utils/tripWeather";

const styles = dayTipsStyles;

// Things that help during the day that is open in the plan.
export default function DayTipsPopup({ visible, trip, dayId, onClose }) {
  const { width, height } = useWindowDimensions();
  const cardWidth = Math.min(width - 48, 420);
  const cardHeight = Math.min(height - 120, 560);

  const [tips, setTips] = useState([]);
  const [dateLabel, setDateLabel] = useState("");

  useEffect(() => {
    if (!visible) return undefined;

    const days = trip?.days ?? [];
    const dayIndex = Math.max(
      0,
      days.findIndex((day) => day.id === dayId)
    );
    const day = days.find((d) => d.id === dayId) ?? days[0];
    const coords = tripDayCoords(trip, dayId);
    const dateISO = tripDayISO(trip, dayIndex);

    let cancelled = false;
    setDateLabel(tripDayDateLabel(dateISO));

    const show = (weather) => {
      if (cancelled) return;
      setTips(buildDayTips({ trip, day, weather }));
    };

    setTips(buildDayTips({ trip, day }));

    if (coords && dateISO) {
      getDayWeather({ ...coords, dateISO })
        .then(show)
        .catch(() => show(null));
    }

    return () => {
      cancelled = true;
    };
  }, [visible, dayId, trip?.id]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, styles.scrim]} />

        <LinearGradient
          colors={["#405D38", "#806959", "#9C6E68"]}
          locations={[0, 0.58, 1]}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={[styles.card, { width: cardWidth, maxHeight: cardHeight }]}
        >
          <CloseX onPress={onClose} color="#F5F1D1" style={styles.close} />

          <Text style={styles.title}>Tips</Text>
          {!!dateLabel && <Text style={styles.subtitle}>{dateLabel}</Text>}

          <View style={styles.line} />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
          >
            {tips.map((tip) => (
              <View key={tip.text} style={styles.tipRow}>
                <Ionicons
                  name={tip.icon}
                  size={18}
                  color="#F3DCC3"
                  style={styles.tipIcon}
                />

                <Text style={styles.tipText}>{tip.text}</Text>
              </View>
            ))}
          </ScrollView>
        </LinearGradient>
      </View>
    </Modal>
  );
}
