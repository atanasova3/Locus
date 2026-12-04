import React, { useEffect, useMemo, useRef, useState } from "react";

import {
  View,
  Modal,
  Text,
  Image,
  Pressable,
  useWindowDimensions,
} from "react-native";

import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import { useNavigation } from "@react-navigation/native";

import CloseX from "./CloseX";
import LiveMap from "./LiveMap";
import NavigationOverlay from "./navigation";
import TripTimelinePanel from "./TripTimelinePanel";
import { TripModal } from "../screens/trip";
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
import { fetchSpeechUrl } from "../utils/voice";
import { narrateGuide } from "../utils/guideApi";
import { speakWithDevice, stopDeviceVoice } from "../utils/deviceVoice";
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

const styles = mapStyles;

// Audio mode talks about a stop once it comes this close, and arms itself again
// only after the traveler has walked clearly away from it.
const NEAR_METERS = 160;
const NEAR_REARM_METERS = 280;

// Where the traveler is decides where the plan picks up: standing at a later
// stop skips whatever came before it (the airport, the hotel, breakfast...).
const SYNC_METERS = 350;

// Stories about places along the way: looked for every NEARBY_CHECK_MS or
// NEARBY_MOVE_M walked, and told at most once per NEARBY_QUIET_MS of silence.
const NEARBY_CHECK_MS = 25000;
const NEARBY_MOVE_M = 40;
const NEARBY_QUIET_MS = 120000;

// DEMO WALK: a pretend position that walks the plan by itself, so the guide
// can be shown indoors (to a jury, in class) with no real movement. It walks
// about five times faster than a person, stands still while the guide talks,
// and stories along the way come more often so nobody waits for minutes.
const DEMO_SPEED_MPS = 6;
const DEMO_TICK_MS = 400;
const DEMO_START_BEFORE_M = 350;
// A stop further away than this is reached "by transport": the walk jumps to
// a short distance before it instead of crossing the city on foot.
const DEMO_JUMP_M = 1500;
const DEMO_NEARBY_CHECK_MS = 6000;
const DEMO_NEARBY_MOVE_M = 25;
const DEMO_NEARBY_QUIET_MS = 20000;

// The point `meters` before `target`, coming from `from` (or from the
// south-west when there is nothing to come from).
function pointBefore(target, from, meters) {
  const d = from ? distanceMeters(from, target) : 0;
  if (!from || !Number.isFinite(d) || d < 1) {
    const offset = meters / 111000 / Math.SQRT2;
    return { lat: target.lat - offset, lng: target.lng - offset, accuracy: 5 };
  }
  const f = Math.min(1, meters / d);
  return {
    lat: target.lat + (from.lat - target.lat) * f,
    lng: target.lng + (from.lng - target.lng) * f,
    accuracy: 5,
  };
}

// When ElevenLabs answers with one of these, the device voice takes over for
// the rest of the walk instead of trying (and failing) every time.
const DEVICE_VOICE_CODES = [
  "ELEVENLABS_QUOTA",
  "ELEVENLABS_PLAN",
  "ELEVENLABS_NO_KEY",
  "ELEVENLABS_AUTH",
];

// The map pill cycles through these: the whole plan, then the two views that
// follow the traveler and keep them in the middle of the picture.
const MAP_MODES = [
  { key: "plan", label: "Plan view", icon: "map-outline" },
  { key: "firstPerson", label: "First person", icon: "navigate-outline" },
  { key: "satellite", label: "Satellite", icon: "earth-outline" },
];

export default function NavigationPopup({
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

  // WELCOME OVERLAY
  const [welcomeVisible, setWelcomeVisible] = useState(true);

  // TRIP POPUP (only when there is no trip to guide)
  const [tripPopupVisible, setTripPopupVisible] = useState(false);
  // The trip card (plan, chat, voice) opens over the map instead of a new page.
  const [tripSheet, setTripSheet] = useState(null);
  const [savedTrips, setSavedTrips] = useState([]);

  // THE TRIP THAT IS BEING NAVIGATED
  const [trip, setTrip] = useState(route?.params?.trip ?? openedTrip ?? null);
  const [started, setStarted] = useState(false);
  const [stopIndex, setStopIndex] = useState(0);
  const [mapFailed, setMapFailed] = useState(false);
  // The still picture is only a stand-in until the live map has painted.
  const [liveMapReady, setLiveMapReady] = useState(false);
  const [liveMapFailed, setLiveMapFailed] = useState(false);
  // "plan" = the whole route from above, "firstPerson" = tilted view from the traveler
  const [mapMode, setMapMode] = useState("plan");
  // True once the traveler picked a view of their own: we stop overriding it.
  const choseView = useRef(false);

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
    if (route?.params?.trip || openedTrip) return undefined;
    let cancelled = false;
    getCurrentTrip().then((found) => {
      if (!cancelled && found) setTrip(found);
    });
    return () => {
      cancelled = true;
    };
  }, [route?.params?.trip, openedTrip]);

  // Reset when NavigationPopup opens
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
      setDemoWalk(false);
      setDemoCoords(null);
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    toldPlaces.current = [];
    lastTalkAt.current = 0;
    lastNearbyCheck.current = { at: 0, point: null };
    walkHeading.current = null;
    lastHeadingPoint.current = null;
    setSpokenText("");
  }, [visible, trip?.id]);

  // LIVE POSITION, ONLY ONCE THE TRIP HAS STARTED (the demo walk replaces it)
  const [demoWalk, setDemoWalk] = useState(false);
  const [demoCoords, setDemoCoords] = useState(null);
  const { coords: liveCoords, error: liveError } = useLiveLocation(started && !demoWalk);
  const coords = demoWalk ? demoCoords : liveCoords;
  const locationError = demoWalk ? "" : liveError;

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

  // ==================================================
  // SPOKEN GUIDE (AUDIO MODE): A TOUR GUIDE WALKING WITH YOU
  // ==================================================

  const [guideMode, setGuideMode] = useState("read");
  // idle | loading | speaking
  const [voiceState, setVoiceState] = useState("idle");
  const [voiceError, setVoiceError] = useState("");
  // What the guide said last: shown on screen while audio mode is on.
  const [spokenText, setSpokenText] = useState("");

  const voicePlayer = useAudioPlayer(null);
  const spokenStop = useRef(null);
  const announcedZones = useRef(new Map());
  const voiceRequest = useRef(0);
  // ElevenLabs could not speak (e.g. no characters left): use the device voice.
  const deviceVoiceOnly = useRef(false);
  // Wikipedia places already talked about, so nothing is told twice.
  const toldPlaces = useRef([]);
  const lastTalkAt = useRef(0);
  const lastNearbyCheck = useRef({ at: 0, point: null });
  // The direction the traveler walks, for "on your left / right".
  const walkHeading = useRef(null);
  const lastHeadingPoint = useRef(null);
  // Async answers check the latest state, not the one they started with.
  const voiceStateRef = useRef(voiceState);
  voiceStateRef.current = voiceState;
  const guideModeRef = useRef(guideMode);
  guideModeRef.current = guideMode;

  // Play even when the phone is on silent.
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  useEffect(() => {
    const subscription = voicePlayer.addListener("playbackStatusUpdate", (status) => {
      if (status.didJustFinish) setVoiceState("idle");
    });

    return () => subscription.remove();
  }, [voicePlayer]);

  // ElevenLabs first; the device's own voice when it cannot.
  const say = async (text, request) => {
    if (!deviceVoiceOnly.current) {
      try {
        const audioUrl = await fetchSpeechUrl(text);
        if (voiceRequest.current !== request) return;
        voicePlayer.replace({ uri: audioUrl });
        voicePlayer.play();
        setVoiceState("speaking");
        return;
      } catch (err) {
        if (voiceRequest.current !== request) return;
        if (DEVICE_VOICE_CODES.includes(err.code)) deviceVoiceOnly.current = true;
      }
    }

    setVoiceState("speaking");
    await speakWithDevice(text).catch(() => {});
    if (voiceRequest.current === request) setVoiceState("idle");
  };

  // A newer request wins: older ones are dropped instead of talking over it.
  // makeText may be the text or an async function that finds it.
  const talk = async (makeText) => {
    const request = voiceRequest.current + 1;
    voiceRequest.current = request;
    try {
      voicePlayer.pause();
    } catch (err) {
      // Nothing was playing yet.
    }
    stopDeviceVoice();
    setVoiceError("");
    setVoiceState("loading");

    try {
      const text = typeof makeText === "function" ? await makeText() : makeText;
      if (voiceRequest.current !== request) return;
      if (!text) {
        setVoiceState("idle");
        return;
      }
      setSpokenText(text);
      lastTalkAt.current = Date.now();
      await say(text, request);
    } catch (err) {
      if (voiceRequest.current !== request) return;
      setVoiceState("idle");
      setVoiceError(err.message);
    }
  };

  const stopVoice = () => {
    voiceRequest.current += 1;
    try {
      voicePlayer.pause();
    } catch (err) {
      // Nothing was playing.
    }
    stopDeviceVoice();
    setVoiceState("idle");
  };

  // WHAT THE GUIDE SAYS (the plain instruction is the fallback whenever the
  // guide service cannot be reached, so audio mode never goes silent).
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

    // Tapping Audio mode again repeats what fits right now (stories are
    // cached, so this costs nothing), which also retries after an error.
    if (guideMode === "audio") {
      talk(isArrived(distance) ? arrivalText : legText);
      return;
    }

    // Switching over is handled by the guide effect below.
    setGuideMode("audio");
  };

  // WHEN AUDIO MODE TALKS, BY ITSELF:
  // - as soon as it is switched on, and every time the plan moves on (where to next),
  // - once the next stop comes within NEAR_METERS while walking ("almost there"),
  // - once on arrival at the stop (the story of the place).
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
      // Whatever this stop already is for the traveler, do not repeat it at once.
      if (zone) announcedZones.current.set(stopIndex, new Set([zone]));
      talk(zone === "arrived" ? arrivalText : legText);
      return;
    }

    if (!started) return;

    if (!zone) {
      // Walking clearly away again lets the same stop be announced once more.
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

  // The walking direction, from positions at least ~8 m apart (GPS jitter
  // below that would make left and right flip).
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

  // PLACES ALONG THE WAY: while walking between stops, the guide points out a
  // notable place close by. Only checked now and then, only after a quiet
  // spell, and the server answers "nothing" without any AI cost when there is
  // nothing worth telling.
  useEffect(() => {
    if (guideMode !== "audio" || !started || !coords || voiceState !== "idle") return;
    // Close to the stop, the stop itself is what matters.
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
        // Something else started talking, or audio mode was switched off.
        if (guideModeRef.current !== "audio" || voiceStateRef.current !== "idle") return;
        if (result.placeId) toldPlaces.current.push(result.placeId);
        talk(result.text);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guideMode, started, coords, voiceState, distance, demoWalk]);

  useEffect(
    () => () => {
      try {
        voicePlayer.pause();
      } catch (err) {
        // Already released.
      }
      stopDeviceVoice();
    },
    [voicePlayer]
  );

  // ARRIVED AT THE CURRENT STOP: THE PLAN MOVES ON BY ITSELF
  useEffect(() => {
    if (!started || !currentStop || !isArrived(distance)) return undefined;
    if (stopIndex >= stops.length - 1) return undefined;
    // In audio mode the story of the place is told first (also while it is
    // still being written), then the plan moves on.
    if (guideMode === "audio" && voiceState !== "idle") return undefined;

    const timer = setTimeout(
      () => setStopIndex((index) => Math.min(index + 1, stops.length - 1)),
      3000
    );
    return () => clearTimeout(timer);
  }, [started, currentStop, distance, stopIndex, stops.length, guideMode, voiceState]);

  // SYNCHRONISED WITH THE TRAVELER: the plan picks up at the closest stop that
  // is ahead of the one it is on. Being in Neal's Yard therefore skips the
  // airport, the hotel and breakfast, instead of guiding back to the airport.
  useEffect(() => {
    if (!started || !coords || !currentStop || stops.length < 2) return;

    const currentDistance = distanceMeters(coords, currentStop);
    // Already standing at the stop it is guiding to: nothing to sync.
    if (Number.isFinite(currentDistance) && currentDistance <= SYNC_METERS) return;

    const closest = nearestStop(stops, coords);
    if (!closest || closest.index <= stopIndex) return;

    const rightHere = closest.distance <= SYNC_METERS;
    const clearlyCloser =
      Number.isFinite(currentDistance) && closest.distance < currentDistance * 0.5;

    if (!rightHere && !clearlyCloser) return;

    setStopIndex(closest.index);
  }, [started, coords, stops, stopIndex, currentStop]);

  // THE DEMO WALK: every tick the pretend traveler takes a step toward the
  // stop the plan is guiding to; at the stop it waits until the plan moves on.
  const demoTarget = useRef(null);
  demoTarget.current = currentStop;

  useEffect(() => {
    if (!demoWalk || !started) return undefined;

    const timer = setInterval(() => {
      // Stand still while the guide talks, like a visitor stopping to listen.
      if (guideModeRef.current === "audio" && voiceStateRef.current !== "idle") return;
      const target = demoTarget.current;
      if (!target) return;

      setDemoCoords((from) => {
        if (!from) return pointBefore(target, null, DEMO_START_BEFORE_M);
        const d = distanceMeters(from, target);
        if (!Number.isFinite(d) || d < 8) return from;
        if (d > DEMO_JUMP_M) return pointBefore(target, from, DEMO_START_BEFORE_M);
        const step = Math.min(d - 5, (DEMO_SPEED_MPS * DEMO_TICK_MS) / 1000);
        const f = step / d;
        return {
          lat: from.lat + (target.lat - from.lat) * f,
          lng: from.lng + (target.lng - from.lng) * f,
          accuracy: 5,
        };
      });
    }, DEMO_TICK_MS);

    return () => clearInterval(timer);
  }, [demoWalk, started]);

  const toggleDemoWalk = () => {
    if (demoWalk) {
      setDemoWalk(false);
      setDemoCoords(null);
      return;
    }
    if (!currentStop) return;
    // Start a short walk before the current stop, on the way from the last one.
    setDemoCoords(pointBefore(currentStop, stops[stopIndex - 1] ?? null, DEMO_START_BEFORE_M));
    lastTalkAt.current = 0;
    lastNearbyCheck.current = { at: 0, point: null };
    walkHeading.current = null;
    lastHeadingPoint.current = null;
    setDemoWalk(true);
  };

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

    // Opened over the home page: just close, the finished card is there.
    if (onClose) {
      onClose(finished);
      return;
    }

    navigation.navigate("Home");
  };

  // STATIC MAP OF THE PLAN + THE TRAVELER
  // 5 decimals is about a metre, so the follow views redraw on every step instead
  // of only every ~110 m (3 decimals), which made the map look frozen.
  const userLat = coords ? Math.round(coords.lat * 100000) / 100000 : null;
  const userLng = coords ? Math.round(coords.lng * 100000) / 100000 : null;

  const following = mapMode !== "plan";
  const mapModeInfo = MAP_MODES.find((mode) => mode.key === mapMode) || MAP_MODES[0];
  const heading = bearing != null && Number.isFinite(bearing) ? bearing : 0;

  // Rebuilt on every position update, so the follow views move with the traveler.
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

  // The moment the trip starts and the first position arrives, the map starts
  // following the traveler. A view they picked themselves is left alone.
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

  // The card is a popup, so it must not touch this screen's own route params.
  const sheetNavigation = useRef({ setParams: () => {} }).current;

  const openTripSheet = (params = {}) => {
    setTripSheet({ requestId: Date.now(), ...params });
  };

  const openExpandedTimeline = () => {
    closeTimeline();
    openTripSheet({ openTimeline: true });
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
        {/* LIVE MAP: DRAG, PINCH, AND FOLLOWS THE TRAVELER */}

        <LiveMap
          user={userLat != null && userLng != null ? { lat: userLat, lng: userLng } : null}
          heading={heading}
          stops={stops}
          currentIndex={stopIndex}
          mode={mapMode}
          onReady={() => setLiveMapReady(true)}
          onFail={() => {
            // No live map: the still picture takes over for good.
            setLiveMapFailed(true);
            setLiveMapReady(false);
          }}
        />

        {/* STILL PICTURE: SHOWN UNTIL THE LIVE MAP PAINTS, AND IF IT CANNOT */}

        {(liveMapFailed || !liveMapReady) && mapUri && !mapFailed ? (
          <Image
            source={{ uri: mapUri }}
            style={styles.mapImage}
            resizeMode="cover"
            onError={() => setMapFailed(true)}
          />
        ) : null}

        {!liveMapReady && (!mapUri || mapFailed) ? (
          <View style={styles.mapFallback} />
        ) : null}

        <NavigationOverlay
          mascotSource={require("../components/photos/botche with suitcase.png")}
          currentStop={currentStop ? currentStop.title : "Plan a trip first"}
          nextStop={
            nextStop ? nextStop.title : currentStop ? "End of the plan" : "No stops yet"
          }
          instruction={guideMode === "audio" && spokenText ? spokenText : instruction}
          onAdvanceStop={advanceStop}
          onModeChange={handleModeChange}
          speaking={voiceState === "speaking"}
          voiceLoading={voiceState === "loading"}
          voiceError={voiceError}
          onCameraPress={() => console.log("Camera")}
          onChatPress={() => openTripSheet({ assistantMode: "chat" })}
          onMicrophonePress={() => openTripSheet({ assistantMode: "voice" })}
        />

        {/* CLOSE THE NAVIGATION POPUP */}

        <CloseX
          onPress={handleClose}
          color="#F5F1D1"
          style={styles.navClose}
        />

        {/* MAP VIEW SWITCH: PLAN VIEW / FIRST PERSON / SATELLITE */}

        {started && trip ? (
          <Pressable
            onPress={toggleMapMode}
            style={[styles.mapToggle, following && styles.mapToggleActive]}
          >
            <Ionicons
              name={mapModeInfo.icon}
              size={13}
              color={following ? "#F5F1D1" : "#405D38"}
            />
            <Text
              style={[styles.mapToggleText, following && styles.mapToggleTextActive]}
            >
              {mapModeInfo.label}
            </Text>
          </Pressable>
        ) : null}

        {/* DEMO WALK: SHOWS THE GUIDE WITHOUT MOVING (PRESENTATIONS) */}

        {started && trip && stops.length ? (
          <Pressable
            onPress={toggleDemoWalk}
            style={[styles.mapToggle, styles.demoToggle, demoWalk && styles.mapToggleActive]}
          >
            <Ionicons
              name={demoWalk ? "pause" : "walk-outline"}
              size={13}
              color={demoWalk ? "#F5F1D1" : "#405D38"}
            />
            <Text style={[styles.mapToggleText, demoWalk && styles.mapToggleTextActive]}>
              {demoWalk ? "Stop demo" : "Demo walk"}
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
            <Ionicons name="flag-outline" size={13} color="#F5F1D1" />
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

      {/* THE TRIP CARD AS A POPUP OVER THE MAP, NOT A NEW PAGE */}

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
