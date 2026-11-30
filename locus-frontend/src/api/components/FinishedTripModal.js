import React, { useEffect, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import finishedTripStyles from "../styles/finishedTripStyles";
import { getPlacePhoto } from "../utils/placePhoto";
import {
  tripCountryLabel,
  tripDateLabel,
  tripRating,
} from "../utils/tripStore";

const styles = finishedTripStyles;
const STARS = [1, 2, 3, 4, 5];

// A finished trip opens as a keepsake: cover photo, the plan, then the chat.
export default function FinishedTripModal({ visible, trip, onClose }) {
  const { width, height } = useWindowDimensions();

  const cardWidth = Math.min(width - 40, 460);
  const cardHeight = Math.min(height - 80, 720);
  const coverHeight = Math.round(cardHeight * 0.3);

  const [photo, setPhoto] = useState(trip?.photo ?? null);

  useEffect(() => {
    let active = true;
    setPhoto(trip?.photo ?? null);

    const place = trip?.towns?.[0] || trip?.destination;
    if (trip?.photo || !place) return undefined;

    getPlacePhoto(place).then((url) => {
      if (active && url) setPhoto(url);
    });

    return () => {
      active = false;
    };
  }, [trip?.id, trip?.photo, trip?.destination, trip?.towns?.[0]]);

  const days = Array.isArray(trip?.days) ? trip.days : [];
  const chatHistory = Array.isArray(trip?.chatHistory) ? trip.chatHistory : [];
  const rating = tripRating(trip);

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

        <LinearGradient
          colors={["#405D38", "#806959", "#9C6E68", "#996C66"]}
          locations={[0, 0.54, 0.67, 0.92]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[
            styles.card,
            { width: cardWidth, height: cardHeight, borderRadius: 30 },
          ]}
        >
          {/* COVER PHOTO */}

          <View style={[styles.cover, { height: coverHeight }]}>
            <Image
              source={
                photo
                  ? { uri: photo }
                  : require("./photos/background.png")
              }
              onError={() => setPhoto(null)}
              resizeMode="cover"
              style={styles.coverImage}
            />

            <View style={styles.coverShade} />

            <Pressable onPress={onClose} style={styles.close} hitSlop={8}>
              <Ionicons name="close" size={18} color="#F5F1D1" />
            </Pressable>

            <View style={styles.coverText}>
              <Text style={styles.title} numberOfLines={1}>
                {tripCountryLabel(trip)}
              </Text>
              <Text style={styles.date} numberOfLines={1}>
                {tripDateLabel(trip)}
              </Text>
            </View>
          </View>

          {/* RATING */}

          <View style={styles.ratingRow}>
            <Text style={styles.finishedLabel}>Trip finished</Text>

            <View style={styles.stars}>
              {STARS.map((value) => (
                <Ionicons
                  key={value}
                  name={value <= rating ? "star" : "star-outline"}
                  size={14}
                  color={value <= rating ? "#F5F1D1" : "rgba(245, 241, 209, 0.55)"}
                />
              ))}
            </View>
          </View>

          {/* THE PLAN */}

          <View style={styles.planBox}>
            <Text style={styles.boxTitle}>The plan</Text>

            {days.length ? (
              <ScrollView
                style={styles.boxScroll}
                contentContainerStyle={styles.boxContent}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled
              >
                {days.map((day, dayIndex) => (
                  <View key={day.id ?? `day-${dayIndex}`} style={styles.day}>
                    <Text style={styles.dayLabel}>
                      {`Day ${dayIndex + 1}${
                        day.weekday ? ` · ${day.weekday}` : ""
                      }`}
                    </Text>

                    {(day.items ?? []).map((item, index) => (
                      <View key={`${dayIndex}-${index}`} style={styles.planRow}>
                        <View style={styles.planDot} />
                        <Text style={styles.planText} numberOfLines={2}>
                          <Text style={styles.planTime}>
                            {item.time ? `${item.time} · ` : ""}
                          </Text>
                          {item.title}
                        </Text>
                      </View>
                    ))}
                  </View>
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.emptyText}>No itinerary saved.</Text>
            )}
          </View>

          {/* THE CHAT */}

          <View style={[styles.chatBox, { marginTop: 12 }]}>
            <Text style={styles.boxTitle}>Chat with Loki</Text>

            {chatHistory.length ? (
              <ScrollView
                style={styles.boxScroll}
                contentContainerStyle={styles.boxContent}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled
              >
                {chatHistory.map((item, index) => (
                  <View
                    key={item.id ?? `message-${index}`}
                    style={[
                      styles.bubble,
                      item.sender === "user"
                        ? styles.userBubble
                        : styles.assistantBubble,
                    ]}
                  >
                    <Text style={styles.bubbleText}>{item.text}</Text>
                  </View>
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.emptyText}>
                No questions were asked on this trip.
              </Text>
            )}
          </View>
        </LinearGradient>
      </View>
    </Modal>
  );
}
