import { useEffect, useState } from "react";
import { Platform } from "react-native";
import * as Location from "expo-location";

function browserMessage(error) {
  if (!error) return "I could not read your location.";
  if (error.code === 1) return "Location permission was not granted, so I cannot follow you.";
  if (error.code === 2) return "I cannot get a position here yet. I will keep trying.";
  if (error.code === 3) return "Locating you is taking too long. I will keep trying.";
  return "I could not read your location.";
}

// WATCHES THE TRAVELER'S POSITION WHILE NAVIGATION IS RUNNING
export default function useLiveLocation(enabled) {
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!enabled) return undefined;

    let cancelled = false;
    let subscription = null;
    let watchId = null;

    const applyPosition = (position) => {
      if (cancelled || !position?.coords) return;
      const { latitude, longitude, accuracy } = position.coords;
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
      // Normalised to the same { lat, lng } shape the trip stops use.
      setCoords({ lat: latitude, lng: longitude, accuracy });
      setError("");
    };

    // On the web the browser already owns geolocation, so ask it directly.
    if (Platform.OS === "web") {
      const geo = typeof navigator !== "undefined" ? navigator.geolocation : null;
      if (!geo) {
        setError("This browser cannot share your location.");
        return undefined;
      }

      // A cheap, fast fix first: on desktop high accuracy alone can time out.
      geo.getCurrentPosition(
        applyPosition,
        () => {},
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 }
      );

      // Then keep asking for precise positions as the traveler moves.
      watchId = geo.watchPosition(applyPosition, (e) => {
        if (!cancelled) setError(browserMessage(e));
      }, { enableHighAccuracy: true, timeout: 30000, maximumAge: 10000 });

      return () => {
        cancelled = true;
        if (watchId != null) geo.clearWatch(watchId);
      };
    }

    (async () => {
      try {
        const servicesOn = await Location.hasServicesEnabledAsync();
        if (!servicesOn) {
          if (!cancelled) setError("Location is turned off on this device.");
          return;
        }

        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          if (!cancelled) setError("Location permission was not granted, so I cannot follow you.");
          return;
        }

        const last = await Location.getLastKnownPositionAsync().catch(() => null);
        if (!cancelled && last?.coords) applyPosition(last);

        subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            distanceInterval: 5,
            timeInterval: 3000,
          },
          applyPosition
        );
      } catch (e) {
        if (!cancelled) setError(`I could not read your location: ${e.message}`);
      }
    })();

    return () => {
      cancelled = true;
      subscription?.remove?.();
    };
  }, [enabled]);

  return { coords, error };
}
