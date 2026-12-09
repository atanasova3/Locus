import React, { useEffect, useState } from "react";

import {
  Modal,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import CloseX from "./CloseX";
import dayWeatherStyles from "../styles/dayWeatherStyles";
import {
  getDayWeather,
  tripDayCoords,
  tripDayDateLabel,
  tripDayISO,
  weatherCondition,
} from "../utils/tripWeather";

const styles = dayWeatherStyles;

export default function DayWeatherPopup({ visible, trip, dayId, onClose }) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - 48, 420);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    if (!visible) return undefined;

    const dayIndex = Math.max(
      0,
      (trip?.days ?? []).findIndex((day) => day.id === dayId)
    );
    const coords = tripDayCoords(trip, dayId);
    const dateISO = tripDayISO(trip, dayIndex);
    const place = trip?.destination || trip?.towns?.[0] || "";

    setWeather(null);
    setError("");
    setLoading(true);

    if (!coords) {
      setLoading(false);
      setError("This day has no place with a location yet.");
      return undefined;
    }

    if (!dateISO) {
      setLoading(false);
      setError("This day has no date to look the weather up for.");
      return undefined;
    }

    let cancelled = false;

    getDayWeather({ ...coords, dateISO, place })
      .then((forecast) => {
        if (cancelled) return;
        setWeather(forecast ? { ...forecast, place } : null);
        setError(forecast ? "" : "No forecast for this day yet.");
      })
      .catch(() => {
        if (!cancelled) {
          setError(
            `${tripDayDateLabel(dateISO)} is too far ahead for a forecast.`
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [visible, dayId, trip?.id]);

  const condition = weather ? weatherCondition(weather.code) : null;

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
          colors={[
              "#405D38",
              "#69674E",
              "#806959",
              "#9C6E68",
            ]}
            locations={[0, 0.38, 0.68, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
          style={[styles.card, { width: cardWidth }]}
        >
          <CloseX onPress={onClose} color="#F5F1D1" style={styles.close} />

          <Text style={styles.title}>Weather</Text>

          <View style={styles.line} />

          {loading && <Text style={styles.text}>Looking up the forecast…</Text>}

          {!loading && weather && (
            <>
              <View style={styles.mainRow}>
                <Ionicons name={condition.icon} size={40} color="#F3DCC3" />

                <View style={styles.mainText}>
                  <Text style={styles.temperature}>
                    {Math.round(weather.max)}° / {Math.round(weather.min)}°
                  </Text>
                  <Text style={styles.condition}>{condition.text}</Text>
                </View>
              </View>

              <Text style={styles.meta}>
                {[
                  tripDayDateLabel(weather.date),
                  weather.place,
                  Number.isFinite(Number(weather.rain))
                    ? `${Math.round(weather.rain)}% rain`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </>
          )}

          {!loading && !weather && !!error && (
            <Text style={styles.text}>{error}</Text>
          )}
        </LinearGradient>
      </View>
    </Modal>
  );
}
