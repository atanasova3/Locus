import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";

import endTripReviewStyles from "../styles/endTripReviewStyles";

const styles = endTripReviewStyles;

const STARS = [1, 2, 3, 4, 5];

export default function EndTripReview({ visible, saving = false, onClose, onSubmit }) {
  const [rating, setRating] = useState(0);

  // Every time the review opens it asks again.
  useEffect(() => {
    if (visible) setRating(0);
  }, [visible]);

  // Tapping the same star again clears the rating back to 0.
  const pickStar = (value) => {
    setRating((previous) => (previous === value ? 0 : value));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <BlurView intensity={55} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, styles.scrim]} />

        <View style={styles.card}>
          <Text style={styles.title}>How was your trip?</Text>

          <Text style={styles.subtitle}>
            Tap a star to rate it from 0 to 5.{"\n"}
            Tap the same star again for 0.
          </Text>

          <View style={styles.stars}>
            {STARS.map((value) => (
              <Pressable
                key={value}
                onPress={() => pickStar(value)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`${value} ${value === 1 ? "star" : "stars"}`}
              >
                <Ionicons
                  name={value <= rating ? "star" : "star-outline"}
                  size={36}
                  color={value <= rating ? "#CF928A" : "#F3DCC3"}
                />
              </Pressable>
            ))}
          </View>

          <Text style={styles.ratingText}>{`${rating} / 5`}</Text>

          <View style={styles.buttons}>
            <Pressable
              onPress={onClose}
              style={[styles.button, styles.cancelButton]}
            >
              <Text style={styles.cancelText}>Not yet</Text>
            </Pressable>

            <Pressable
              onPress={() => onSubmit?.(rating)}
              disabled={saving}
              style={[styles.button, styles.confirmButton, saving && styles.buttonDisabled]}
            >
              <Text style={styles.confirmText}>
                {saving ? "Saving…" : "End my trip"}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
