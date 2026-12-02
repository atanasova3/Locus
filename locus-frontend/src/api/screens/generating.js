import React, { useEffect, useRef } from "react";
import {
  Alert,
  View,
  Text,
  Image,
  Animated,
  Easing,
  StatusBar,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRoute } from "@react-navigation/native";
import generatingStyles from "../styles/generatingStyles";
import { getGeneratingLayoutMetrics } from "../utils/generatingLayout";
import { generateTrip } from "../utils/tripApi";
import { saveTrip, setCurrentTripId } from "../utils/tripStore";

export default function GeneratingTrip() {
  const { width, height } = useWindowDimensions();
  const layout = getGeneratingLayoutMetrics(width, height);
  const navigation = useNavigation();
  const { params } = useRoute();

  const dots = useRef([
    new Animated.Value(0.3),
    new Animated.Value(0.3),
    new Animated.Value(0.3),
  ]).current;

  // DOTS ANIMATION
  useEffect(() => {
    const animations = dots.map((dot, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 180),
          Animated.timing(dot, {
            toValue: 1,
            duration: 350,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0.3,
            duration: 350,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      )
    );

    animations.forEach((animation) => animation.start());

    return () => {
      animations.forEach((animation) => animation.stop());
    };
  }, [dots]);

  // ASK THE AI FOR THE TRIP, THEN GO TO START TRIP
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        console.log("SENDING TO AI:", params?.answers);
        const trip = await generateTrip(params?.answers || {});
        console.log("TRIP RECEIVED:", trip?.title);

        // SAVE THE NEW TRIP 
        const savedTrip = await saveTrip({
          ...trip,
          answers: params?.answers || {},
        });
        await setCurrentTripId(savedTrip.id);

        if (!cancelled) {
          navigation.replace("StartTrip", { trip: savedTrip });
        }
      } catch (e) {
        console.log("GENERATION FAILED:", e.message);
        if (!cancelled) {
          // Never leave the traveler with a silent jump back to the form.
          Alert.alert(
            "Could not plan your trip",
            `${e.message}\n\nCheck that the Locus backend is running and reachable from this phone.`
          );
          navigation.goBack();
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <View style={generatingStyles.screen}>
      <StatusBar barStyle="light-content" />

      <LinearGradient
        colors={["#405D38", "#806959", "#9C6E68", "#996C66"]}
        locations={[0, 0.54, 0.67, 0.92]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={generatingStyles.gradient}
      >
        <View
          style={[
            generatingStyles.content,
            {
              width: layout.contentWidth,
              paddingHorizontal: layout.horizontalPadding,
            },
          ]}
        >
          {/* ROBOT ILLUSTRATION */}
          <View
            style={[
              generatingStyles.illustrationContainer,
              { height: layout.illustrationHeight },
            ]}
          >
            <Image
              source={require("../components/photos/botche with suitcase.png")}
              resizeMode="contain"
              style={[
                generatingStyles.illustration,
                {
                  width: layout.illustrationWidth,
                  height: layout.illustrationHeight,
                },
              ]}
            />
          </View>

          {/* GENERATING MESSAGE */}
          <Text
            style={[
              generatingStyles.message,
              {
                fontSize: layout.messageFontSize,
                lineHeight: layout.messageLineHeight,
                marginTop: layout.messageMarginTop,
              },
            ]}
          >
            Generating offline maps and offline
            {"\n"}itineraries
          </Text>

          {/* ANIMATED DOTS */}
          <View
            style={[
              generatingStyles.dots,
              {
                gap: layout.dotGap,
                marginTop: layout.dotsMarginTop,
              },
            ]}
          >
            {dots.map((dot, index) => (
              <Animated.View
                key={index}
                style={[
                  generatingStyles.dot,
                  {
                    width: layout.dotSize,
                    height: layout.dotSize,
                    opacity: dot,
                  },
                ]}
              />
            ))}
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}