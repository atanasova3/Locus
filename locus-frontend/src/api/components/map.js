import React, { useEffect, useMemo, useState } from "react";

import {
  View,
  Modal,
  Text,
  Image,
  ImageBackground,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from "react-native";

import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import NavigationOverlay from "./navigation";
import TripTimelinePanel from "./TripTimelinePanel";
import TripPopup from "./PickTripPopup";
import EndTripReview from "./endTripReview";

import mapStyles from "../styles/mapStyles";
import { getMapLayoutMetrics } from "../utils/mapLayout";
import {
  finishTrip,
  getCurrentTrip,
  getTrips,
  isTripFinished,
  setCurrentTripId,
} from "../utils/tripStore";
import useLiveLocation from "../utils/useLiveLocation";
import {
  bearingDegrees,
  buildNarration,
  buildStaticMapUrl,
  distanceMeters,
  flattenTripStops,
  formatDistance,
  isArrived,
  walkMinutes,
} from "../utils/tripNavigation";

const styles = mapStyles;

export default function NavigationPopup({
  visible = true,
  onClose,
  embedded = false,
  route,
}) {
  const navigation = useNavigation();
  const { width, height } = useWindowDimensions();

  const handleClose = onClose ?? (() => navigation.goBack());

  const [timelineOpen, setTimelineOpen] = useState(false);

  // WELCOME OVERLAY
  const [welcomeVisible, setWelcomeVisible] = useState(true);

  // TRIP POPUP (only when there is no trip to guide)
  const [tripPopupVisible, setTripPopupVisible] = useState(false);
  const [savedTrips, setSavedTrips] = useState([]);

  // THE TRIP THAT IS BEING NAVIGATED
  const [trip, setTrip] = useState(route?.params?.trip ?? null);
  const [started, setStarted] = useState(false);
  const [stopIndex, setStopIndex] = useState(0);
  const [mapFailed, setMapFailed] = useState(false);
  // "plan" = the whole route from above, "firstPerson" = tilted view from the traveler
  const [mapMode, setMapMode] = useState("plan");

  // END OF TRIP REVIEW
  const [reviewVisible, setReviewVisible] = useState(false);
  const [savingReview, setSavingReview] = useState(false);

  const {
    popupWidth,
    popupHeight,
    popupShiftY,
    popupRadius,
    welcomeRadius,
    welcomeMascotSize,
    welcomeTextSize,
    welcomeTextMarginTop,
    welcomeContentPaddingBottom,
    startButtonWidth,
    startButtonHeight,
    startButtonRadius,
    startButtonBorderWidth,
    startButtonBottom,
    startButtonTextSize,
  } = getMapLayoutMetrics(width, height);

  // THE STOPS OF THE PLAN, IN ORDER
  const stops = useMemo(() => flattenTripStops(trip), [trip]);

  // Fall back to the trip that was last opened if the screen got no params.
  useEffect(() => {
    if (route?.params?.trip) return undefined;
    let cancelled = false;
    getCurrentTrip().then((found) => {
      if (!cancelled && found) setTrip(found);
    });
    return () => {
      cancelled = true;
    };
  }, [route?.params?.trip]);

  // Reset when NavigationPopup opens
  useEffect(() => {
    if (visible) {
      setWelcomeVisible(true);
      setTripPopupVisible(false);
      setTimelineOpen(false);
      setStarted(false);
      setStopIndex(0);
      setMapFailed(false);
      setMapMode("plan");
      setReviewVisible(false);
    }
  }, [visible]);

  // LIVE POSITION, ONLY ONCE THE TRIP HAS STARTED
  const { coords, error: locationError } = useLiveLocation(started);

  const currentStop = stops[stopIndex] ?? null;
  const nextStop = stops[stopIndex + 1] ?? null;

  const distance = coords && currentStop ? distanceMeters(coords, currentStop) : null;
  const bearing = coords && currentStop ? bearingDegrees(coords, currentStop) : null;

  const instruction = buildNarration({
    stop: currentStop,
    nextStop,
    distance,
    bearing,
    locating: started && !coords && !locationError,
    locationNote: locationError,
  });

  // ARRIVED AT THE CURRENT STOP: THE PLAN MOVES ON BY ITSELF
  useEffect(() => {
    if (!started || !currentStop || !isArrived(distance)) return undefined;
    if (stopIndex >= stops.length - 1) return undefined;

    const timer = setTimeout(
      () => setStopIndex((index) => Math.min(index + 1, stops.length - 1)),
      3000
    );
    return () => clearTimeout(timer);
  }, [started, currentStop, distance, stopIndex, stops.length]);

  const advanceStop = () => {
    setStopIndex((index) => (stops.length ? Math.min(index + 1, stops.length - 1) : 0));
  };

  // The trip can be ended at any point once it has started.
  const canEndTrip = started && !!trip?.id && !isTripFinished(trip);

  const handleEndTrip = async (rating) => {
    if (!trip?.id || savingReview) return;

    setSavingReview(true);
    const finished = await finishTrip(trip.id, rating);
    setSavingReview(false);
    setReviewVisible(false);

    if (!finished) return;

    setTrip(finished);
    setStarted(false);
    setWelcomeVisible(false);
    navigation.navigate("Home");
  };

  // STATIC MAP OF THE PLAN + THE TRAVELER
  const userLat = coords ? Math.round(coords.lat * 1000) / 1000 : null;
  const userLng = coords ? Math.round(coords.lng * 1000) / 1000 : null;

  const firstPerson = mapMode === "firstPerson";
  const heading = bearing != null && Number.isFinite(bearing) ? bearing : 0;

  const mapUri = useMemo(
    () =>
      buildStaticMapUrl({
        stops,
        user: userLat != null && userLng != null ? { lat: userLat, lng: userLng } : null,
        width: popupWidth,
        height: popupHeight,
        mode: firstPerson ? "firstPerson" : "plan",
        heading,
      }),
    [stops, userLat, userLng, popupWidth, popupHeight, firstPerson, heading]
  );

  const toggleMapMode = () => {
    setMapFailed(false);
    setMapMode((previous) => (previous === "plan" ? "firstPerson" : "plan"));
  };

  const toggleTimeline = () => {
    setTimelineOpen((previous) => !previous);
  };

  const closeTimeline = () => {
    setTimelineOpen(false);
  };

  const openExpandedTimeline = () => {
    closeTimeline();
    navigation.navigate("Trip", { trip, openTimeline: true });
  };

  // START YOUR TRIP
  const handleStartTrip = () => {
    if (!trip) {
      getTrips().then(setSavedTrips);
      setTripPopupVisible(true);
      return;
    }

    setWelcomeVisible(false);
    setStarted(true);
  };

  const handlePickTrip = async (picked) => {
    setTripPopupVisible(false);
    setTrip(picked);
    setStopIndex(0);
    setWelcomeVisible(false);
    setStarted(true);
    await setCurrentTripId(picked.id);
  };

  // ==================================================
  // WELCOME OVERLAY
  // ==================================================

  const welcomeOverlay = (
    <View
      style={[
        styles.welcomeOverlay,
        {
          borderRadius: welcomeRadius,
        },
      ]}
    >
      {/* BLURRED BACKGROUND */}

      <BlurView intensity={45} tint="dark" style={styles.welcomeBlur} />

      {/* COLOR OVERLAY */}

      <View style={styles.welcomeColorOverlay} />

      {/* MASCOT + TEXT */}

      <View
        style={[
          styles.welcomeCenterContent,
          {
            paddingBottom: welcomeContentPaddingBottom,
          },
        ]}
      >
        <Image
          source={require("../components/photos/botche1 1.png")}
          style={[
            styles.welcomeMascot,
            {
              width: welcomeMascotSize,
              height: welcomeMascotSize,
            },
          ]}
        />

        <Text
          style={[
            styles.welcomeText,
            {
              fontSize: welcomeTextSize,
              marginTop: welcomeTextMarginTop,
            },
          ]}
        >
          Tap the button, and I'll guide{"\n"}
          you every step of the way.
        </Text>
      </View>

      {/* START BUTTON */}

      <Pressable
        onPress={handleStartTrip}
        style={[
          styles.startButton,
          {
            width: startButtonWidth,
            height: startButtonHeight,
            borderRadius: startButtonRadius,
            borderWidth: startButtonBorderWidth,
            bottom: startButtonBottom,
          },
        ]}
      >
        <Text
          style={[
            styles.startButtonText,
            {
              fontSize: startButtonTextSize,
            },
          ]}
        >
          Start your trip
        </Text>
      </Pressable>
    </View>
  );

  // ==================================================
  // MAP CONTENT
  // ==================================================

  const content = (
    <View
      style={embedded ? styles.embeddedBackdrop : styles.backdrop}
      pointerEvents="box-none"
    >
      {/* THE HOME PAGE STAYS BLURRED BEHIND THE NAVIGATION */}

      {!embedded && (
        <ImageBackground
          source={require("./photos/background.png")}
          resizeMode="cover"
          blurRadius={10}
          style={StyleSheet.absoluteFill}
        >
          <View style={styles.backdropShade} />
        </ImageBackground>
      )}

      <View
        style={[
          styles.popup,
          {
            width: popupWidth,
            height: popupHeight,
            borderRadius: popupRadius,
            transform: [{ translateY: popupShiftY }],
          },
        ]}
      >
        {/* MAP OF THE PLAN */}

        {mapUri && !mapFailed ? (
          <Image
            source={{ uri: mapUri }}
            style={styles.mapImage}
            resizeMode="cover"
            onError={() => setMapFailed(true)}
          />
        ) : (
          <View style={styles.mapFallback} />
        )}

        <NavigationOverlay
          mascotSource={require("../components/photos/botche with suitcase.png")}
          currentStop={currentStop ? currentStop.title : "Plan a trip first"}
          nextStop={
            nextStop ? nextStop.title : currentStop ? "End of the plan" : "No stops yet"
          }
          instruction={instruction}
          onAdvanceStop={advanceStop}
          onCameraPress={() => console.log("Camera")}
          onChatPress={() => {
            navigation.navigate("Trip", {
              trip,
              assistantMode: "chat",
              assistantRequestId: Date.now(),
            });
          }}
          onMicrophonePress={() => console.log("Microphone")}
        />

        {/* CLOSE THE NAVIGATION POPUP */}

        {!embedded ? (
          <Pressable
            onPress={handleClose}
            style={styles.navClose}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Close navigation"
          >
            <Ionicons name="close" size={18} color="#F5F1D1" />
          </Pressable>
        ) : null}

        {/* MAP VIEW SWITCH: WHOLE PLAN / FIRST PERSON */}

        {started && trip ? (
          <Pressable
            onPress={toggleMapMode}
            style={[styles.mapToggle, firstPerson && styles.mapToggleActive]}
          >
            <Ionicons
              name={firstPerson ? "map-outline" : "navigate-outline"}
              size={13}
              color={firstPerson ? "#F3F0D5" : "#405D38"}
            />
            <Text
              style={[styles.mapToggleText, firstPerson && styles.mapToggleTextActive]}
            >
              {firstPerson ? "First person" : "Plan view"}
            </Text>
          </Pressable>
        ) : null}

        {/* DISTANCE TO THE CURRENT STOP */}

        {started && distance != null ? (
          <View style={styles.walkBadge}>
            <Text style={styles.walkBadgeText}>
              {`${formatDistance(distance)} · ${walkMinutes(distance)} min`}
            </Text>
          </View>
        ) : null}

        {/* END THE TRIP: LAST DAY OR LAST STOP */}

        {canEndTrip ? (
          <Pressable
            onPress={() => setReviewVisible(true)}
            style={styles.endTripButton}
          >
            <Ionicons name="flag-outline" size={13} color="#F3F0D5" />
            <Text style={styles.endTripText}>End my trip</Text>
          </Pressable>
        ) : null}

        {/* RIGHT-SWIPE PLAN PANEL */}

        <TripTimelinePanel
          variant="collapsed"
          visible={true}
          isOpen={timelineOpen}
          stops={stops}
          currentIndex={stopIndex}
          onToggle={toggleTimeline}
          onExpand={openExpandedTimeline}
        />

        {/* WELCOME OVERLAY ABOVE EVERYTHING */}

        {welcomeVisible && welcomeOverlay}
      </View>
    </View>
  );

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <>
      {embedded ? (
        visible ? content : null
      ) : (
        <Modal
          visible={visible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={handleClose}
        >
          {content}
        </Modal>
      )}

      {/* TRIP POPUP, ONLY WHEN THERE IS NO TRIP TO GUIDE */}

      <TripPopup
        visible={tripPopupVisible}
        onClose={() => setTripPopupVisible(false)}
        trips={savedTrips}
        onSelect={handlePickTrip}
      />

      {/* STAR REVIEW AFTER ENDING THE TRIP */}

      <EndTripReview
        visible={reviewVisible}
        saving={savingReview}
        onClose={() => setReviewVisible(false)}
        onSubmit={handleEndTrip}
      />
    </>
  );
}
