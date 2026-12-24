import React, { useEffect, useMemo, useRef, useState } from "react";

import { View, Modal, Text, Image, useWindowDimensions } from "react-native";

import { useNavigation } from "@react-navigation/native";

import CloseX from "../components/CloseX";
import LiveMap from "../components/LiveMap";
import NavigationOverlay from "../components/NavigationOverlay";
import TripTimelinePanel from "../components/TripTimelinePanel";
import WelcomeOverlay from "../components/WelcomeOverlay";
import { TripModal } from "./TripScreen";
import TripPopup from "../components/PickTripPopup";
import EndTripReview from "../components/EndTripReview";

import mapStyles from "../styles/mapStyles";
import { getMapLayoutMetrics } from "../layouts/mapLayout";
import {
  finishTrip,
  getCurrentTrip,
  getTrips,
  isTripFinished,
  setCurrentTripId,
} from "../services/tripStore";
import useLiveLocation from "../utils/useLiveLocation";
import useGuideVoice from "../hooks/useGuideVoice";
import useDemoWalk from "../hooks/useDemoWalk";
import { narrateGuide } from "../services/guideApi";
import {
  bearingDegrees,
  buildNarration,
  buildStaticMapUrl,
  compassLabel,
  distanceMeters,
  flattenTripStops,
  formatDistance,
  isArrived,
  nearestStop,
  walkMinutes,
} from "../utils/tripNavigation";
import { COLORS } from "../theme/colors";

const styles = mapStyles;

const NEAR_METERS = 160;
const NEAR_REARM_METERS = 280;

const SYNC_METERS = 350;

const NEARBY_CHECK_MS = 25000;
const NEARBY_MOVE_M = 40;
const NEARBY_QUIET_MS = 120000;

// Nearby talk is more frequent during the demo walk
const DEMO_NEARBY_CHECK_MS = 6000;
const DEMO_NEARBY_MOVE_M = 25;
const DEMO_NEARBY_QUIET_MS = 20000;

const MAP_MODES = [
  { key: "plan", label: "Plan view", icon: "map-outline" },
  { key: "firstPerson", label: "First person", icon: "navigate-outline" },
  { key: "satellite", label: "Satellite", icon: "earth-outline" },
];

export default function NavigationScreen({
  visible = true,
  onClose,
  embedded = false,
  route,
  trip: openedTrip,
}) {
  const navigation = useNavigation();
  const { width, height } = useWindowDimensions();

  const handleClose = onClose ?? (() => navigation.goBack());

  const [timelineOpen, setTimelineOpen] = useState(false);

  // Welcome
  const [welcomeVisible, setWelcomeVisible] = useState(true);

  // Trip popup
  const [tripPopupVisible, setTripPopupVisible] = useState(false);
  const [tripSheet, setTripSheet] = useState(null);
  const [savedTrips, setSavedTrips] = useState([]);

  // Trip
  const [trip, setTrip] = useState(route?.params?.trip ?? openedTrip ?? null);
  const [started, setStarted] = useState(false);
  const [stopIndex, setStopIndex] = useState(0);
  const [mapFailed, setMapFailed] = useState(false);
  const [liveMapReady, setLiveMapReady] = useState(false);
  const [liveMapFailed, setLiveMapFailed] = useState(false);
  const [mapMode, setMapMode] = useState("plan");
  const choseView = useRef(false);

  // Review
  const [reviewVisible, setReviewVisible] = useState(false);
  const [savingReview, setSavingReview] = useState(false);

  const layout = getMapLayoutMetrics(width, height);
  const { popupWidth, popupHeight, popupShiftY, popupRadius } = layout;

  // Stops
  const stops = useMemo(() => flattenTripStops(trip), [trip]);
  const currentStop = stops[stopIndex] ?? null;
  const nextStop = stops[stopIndex + 1] ?? null;

  useEffect(() => {
    if (route?.params?.trip || openedTrip) return undefined;
    let cancelled = false;
    getCurrentTrip().then((found) => {
      if (!cancelled && found) setTrip(found);
    });
    return () => {
      cancelled = true;
    };
  }, [route?.params?.trip, openedTrip]);

  // Audio guide
  const [guideMode, setGuideMode] = useState("read");
  const guideModeRef = useRef(guideMode);
  guideModeRef.current = guideMode;

  const {
    voiceState,
    voiceStateRef,
    voiceError,
    spokenText,
    setSpokenText,
    lastTalkAt,
    talk,
    stopVoice,
  } = useGuideVoice();

  const spokenStop = useRef(null);
  const announcedZones = useRef(new Map());
  const toldPlaces = useRef([]);
  const lastNearbyCheck = useRef({ at: 0, point: null });
  const walkHeading = useRef(null);
  const lastHeadingPoint = useRef(null);

  // Location (real GPS or demo walk)
  const { demoWalk, demoCoords, startDemo, stopDemo } = useDemoWalk({
    started,
    target: currentStop,
    isPaused: () => guideModeRef.current === "audio" && voiceStateRef.current !== "idle",
  });
  const { coords: liveCoords, error: liveError } = useLiveLocation(started && !demoWalk);
  const coords = demoWalk ? demoCoords : liveCoords;
  const locationError = demoWalk ? "" : liveError;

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

  const resetNearby = () => {
    lastTalkAt.current = 0;
    lastNearbyCheck.current = { at: 0, point: null };
    walkHeading.current = null;
    lastHeadingPoint.current = null;
  };

  // Reset
  useEffect(() => {
    if (visible) {
      setWelcomeVisible(true);
      setTripPopupVisible(false);
      setTimelineOpen(false);
      setStarted(false);
      setStopIndex(0);
      setMapFailed(false);
      setLiveMapReady(false);
      setLiveMapFailed(false);
      setMapMode("plan");
      choseView.current = false;
      setReviewVisible(false);
      stopDemo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    toldPlaces.current = [];
    resetNearby();
    setSpokenText("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, trip?.id]);

  // Guide texts
  const legText = async () => {
    if (!currentStop) return instruction;
    const result = await narrateGuide({
      event: "leg",
      trip,
      stop: currentStop,
      distance,
      direction: compassLabel(bearing),
    }).catch(() => null);
    return result?.text || instruction;
  };

  const arrivalText = async () => {
    if (!currentStop) return instruction;
    const result = await narrateGuide({
      event: "arrived",
      trip,
      stop: currentStop,
      nextStop,
    }).catch(() => null);
    if (result?.placeId) toldPlaces.current.push(result.placeId);
    return result?.text || instruction;
  };

  const nearText = () =>
    currentStop
      ? `Almost there. ${currentStop.title} is about ${formatDistance(distance)} ahead.`
      : instruction;

  const handleModeChange = (next) => {
    if (next === "read") {
      setGuideMode("read");
      stopVoice();
      return;
    }

    if (guideMode === "audio") {
      talk(isArrived(distance) ? arrivalText : legText);
      return;
    }

    setGuideMode("audio");
  };

  // Auto narration
  useEffect(() => {
    if (guideMode !== "audio") {
      spokenStop.current = null;
      return;
    }

    const zone =
      distance == null
        ? null
        : isArrived(distance)
          ? "arrived"
          : distance <= NEAR_METERS
            ? "near"
            : null;

    const key = `${stopIndex}:${currentStop?.title || "plan"}`;

    if (spokenStop.current !== key) {
      spokenStop.current = key;
      if (zone) announcedZones.current.set(stopIndex, new Set([zone]));
      talk(zone === "arrived" ? arrivalText : legText);
      return;
    }

    if (!started) return;

    if (!zone) {
      if (distance > NEAR_REARM_METERS) announcedZones.current.delete(stopIndex);
      return;
    }

    const told = announcedZones.current.get(stopIndex) || new Set();
    if (told.has(zone)) return;

    told.add(zone);
    announcedZones.current.set(stopIndex, told);

    talk(zone === "arrived" ? arrivalText : nearText);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guideMode, started, stopIndex, currentStop?.title, distance]);

  // Walk heading
  useEffect(() => {
    if (!coords) return;
    const last = lastHeadingPoint.current;
    if (!last) {
      lastHeadingPoint.current = coords;
      return;
    }
    if (distanceMeters(last, coords) >= 8) {
      walkHeading.current = bearingDegrees(last, coords);
      lastHeadingPoint.current = coords;
    }
  }, [coords]);

  // Nearby places
  useEffect(() => {
    if (guideMode !== "audio" || !started || !coords || voiceState !== "idle") return;
    if (Number.isFinite(distance) && distance <= NEAR_METERS) return;

    const now = Date.now();
    const quietMs = demoWalk ? DEMO_NEARBY_QUIET_MS : NEARBY_QUIET_MS;
    const checkMs = demoWalk ? DEMO_NEARBY_CHECK_MS : NEARBY_CHECK_MS;
    const moveM = demoWalk ? DEMO_NEARBY_MOVE_M : NEARBY_MOVE_M;
    if (now - lastTalkAt.current < quietMs) return;
    const last = lastNearbyCheck.current;
    if (now - last.at < checkMs) return;
    if (last.point && distanceMeters(last.point, coords) < moveM) return;
    lastNearbyCheck.current = { at: now, point: { lat: coords.lat, lng: coords.lng } };

    narrateGuide({
      event: "nearby",
      trip,
      stop: currentStop,
      position: { lat: coords.lat, lng: coords.lng },
      heading: walkHeading.current,
      told: toldPlaces.current,
    })
      .then((result) => {
        if (!result?.text) return;
        if (guideModeRef.current !== "audio" || voiceStateRef.current !== "idle") return;
        if (result.placeId) toldPlaces.current.push(result.placeId);
        talk(result.text);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guideMode, started, coords, voiceState, distance, demoWalk]);

  // Auto advance
  useEffect(() => {
    if (!started || !currentStop || !isArrived(distance)) return undefined;
    if (stopIndex >= stops.length - 1) return undefined;
    if (guideMode === "audio" && voiceState !== "idle") return undefined;

    const timer = setTimeout(
      () => setStopIndex((index) => Math.min(index + 1, stops.length - 1)),
      3000
    );
    return () => clearTimeout(timer);
  }, [started, currentStop, distance, stopIndex, stops.length, guideMode, voiceState]);

  // Stop sync
  useEffect(() => {
    if (!started || !coords || !currentStop || stops.length < 2) return;

    const currentDistance = distanceMeters(coords, currentStop);
    if (Number.isFinite(currentDistance) && currentDistance <= SYNC_METERS) return;

    const closest = nearestStop(stops, coords);
    if (!closest || closest.index <= stopIndex) return;

    const rightHere = closest.distance <= SYNC_METERS;
    const clearlyCloser =
      Number.isFinite(currentDistance) && closest.distance < currentDistance * 0.5;

    if (!rightHere && !clearlyCloser) return;

    setStopIndex(closest.index);
  }, [started, coords, stops, stopIndex, currentStop]);

  // Demo walk
  const toggleDemoWalk = () => {
    if (demoWalk) {
      stopDemo();
      return;
    }
    if (!currentStop) return;
    resetNearby();
    startDemo(stops[stopIndex - 1]);
  };

  const advanceStop = () => {
    setStopIndex((index) => (stops.length ? Math.min(index + 1, stops.length - 1) : 0));
  };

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

    if (onClose) {
      onClose(finished);
      return;
    }

    navigation.navigate("Home");
  };

  // Static map
  const userLat = coords ? Math.round(coords.lat * 100000) / 100000 : null;
  const userLng = coords ? Math.round(coords.lng * 100000) / 100000 : null;

  const mapModeInfo = MAP_MODES.find((mode) => mode.key === mapMode) || MAP_MODES[0];
  const heading = bearing != null && Number.isFinite(bearing) ? bearing : 0;

  const mapUri = useMemo(
    () =>
      buildStaticMapUrl({
        stops,
        user: userLat != null && userLng != null ? { lat: userLat, lng: userLng } : null,
        width: popupWidth,
        height: popupHeight,
        mode: mapMode,
        heading,
      }),
    [stops, userLat, userLng, popupWidth, popupHeight, mapMode, heading]
  );

  const toggleMapMode = () => {
    setMapFailed(false);
    choseView.current = true;
    setMapMode((previous) => {
      const index = MAP_MODES.findIndex((mode) => mode.key === previous);
      return MAP_MODES[(index + 1) % MAP_MODES.length].key;
    });
  };

  useEffect(() => {
    if (!started || !coords || choseView.current) return;
    if (mapMode === "plan") setMapMode("firstPerson");
  }, [started, coords, mapMode]);

  const toggleTimeline = () => {
    setTimelineOpen((previous) => !previous);
  };

  const closeTimeline = () => {
    setTimelineOpen(false);
  };

  const sheetNavigation = useRef({ setParams: () => {} }).current;

  const openTripSheet = (params = {}) => {
    setTripSheet({ requestId: Date.now(), ...params });
  };

  const openExpandedTimeline = () => {
    closeTimeline();
    openTripSheet({ openTimeline: true });
  };

  // Start trip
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

  // Map content

  const content = (
    <View style={embedded ? styles.embeddedBackdrop : styles.backdrop} pointerEvents="box-none">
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
        {/* Live map */}

        <LiveMap
          user={userLat != null && userLng != null ? { lat: userLat, lng: userLng } : null}
          heading={heading}
          stops={stops}
          currentIndex={stopIndex}
          mode={mapMode}
          onReady={() => setLiveMapReady(true)}
          onFail={() => {
            setLiveMapFailed(true);
            setLiveMapReady(false);
          }}
        />

        {/* Static map */}

        {(liveMapFailed || !liveMapReady) && mapUri && !mapFailed ? (
          <Image
            source={{ uri: mapUri }}
            style={styles.mapImage}
            resizeMode="cover"
            onError={() => setMapFailed(true)}
          />
        ) : null}

        {!liveMapReady && (!mapUri || mapFailed) ? <View style={styles.mapFallback} /> : null}

        <NavigationOverlay
          mascotSource={require("../assets/images/loki-suitcase.png")}
          currentStop={currentStop ? currentStop.title : "Plan a trip first"}
          nextStop={nextStop ? nextStop.title : currentStop ? "End of the plan" : "No stops yet"}
          instruction={guideMode === "audio" && spokenText ? spokenText : instruction}
          onAdvanceStop={advanceStop}
          onModeChange={handleModeChange}
          speaking={voiceState === "speaking"}
          voiceLoading={voiceState === "loading"}
          voiceError={voiceError}
          showMapModeControl={started && Boolean(trip)}
          mapModeLabel={mapModeInfo.label}
          mapModeIcon={mapModeInfo.icon}
          onMapModePress={toggleMapMode}
          showDemoControl={started && Boolean(trip) && stops.length > 0}
          demoWalk={demoWalk}
          onDemoWalkPress={toggleDemoWalk}
          showEndTripControl={canEndTrip}
          onEndTripPress={() => setReviewVisible(true)}
          onChatPress={() => openTripSheet({ assistantMode: "chat" })}
          onMicrophonePress={() => openTripSheet({ assistantMode: "voice" })}
        />

        {/* Close */}

        <CloseX onPress={handleClose} color={COLORS.cream} style={styles.navClose} />

        {/* Distance */}

        {started && distance != null ? (
          <View style={styles.walkBadge}>
            <Text style={styles.walkBadgeText}>
              {`${formatDistance(distance)} · ${walkMinutes(distance)} min`}
            </Text>
          </View>
        ) : null}

        {/* Plan panel */}

        <TripTimelinePanel
          variant="collapsed"
          visible={true}
          isOpen={timelineOpen}
          stops={stops}
          currentIndex={stopIndex}
          onToggle={toggleTimeline}
          onExpand={openExpandedTimeline}
        />

        {/* Welcome overlay */}

        {welcomeVisible ? <WelcomeOverlay layout={layout} onStart={handleStartTrip} /> : null}
      </View>
    </View>
  );

  // Render

  return (
    <>
      {embedded ? (
        visible ? (
          content
        ) : null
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

      {/* Trip card */}

      {tripSheet ? (
        <TripModal
          key={`${trip?.id}-${tripSheet.requestId}`}
          visible
          trip={trip}
          navigation={sheetNavigation}
          route={{
            params: {
              assistantMode: tripSheet.assistantMode,
              assistantRequestId: tripSheet.requestId,
              openTimeline: tripSheet.openTimeline,
            },
          }}
          onClose={() => setTripSheet(null)}
        />
      ) : null}

      {/* Trip popup */}

      <TripPopup
        visible={tripPopupVisible}
        onClose={() => setTripPopupVisible(false)}
        trips={savedTrips}
        onSelect={handlePickTrip}
      />

      {/* Review */}

      <EndTripReview
        visible={reviewVisible}
        saving={savingReview}
        onClose={() => setReviewVisible(false)}
        onSubmit={handleEndTrip}
      />
    </>
  );
}
