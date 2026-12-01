import React, { useEffect, useRef, useState } from "react";
import { googleMapsApiKey } from "../utils/tripNavigation";

const SCRIPT_ID = "locus-google-maps";

let loading = null;

// Loads the Maps JavaScript API once for the whole app.
function loadMaps() {
  if (typeof window === "undefined") return Promise.reject(new Error("Not in a browser"));
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (loading) return loading;

  const key = googleMapsApiKey();
  if (!key) return Promise.reject(new Error("No Google Maps API key"));

  loading = new Promise((resolve, reject) => {
    const started = () =>
      window.google?.maps ? resolve(window.google.maps) : reject(new Error("Maps did not start"));

    window.__locusMapsReady = started;

    let script = document.getElementById(SCRIPT_ID);
    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
      script.addEventListener("error", () => reject(new Error("The Maps script could not load")));
    }

    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      key
    )}&v=weekly&callback=__locusMapsReady`;
  }).catch((error) => {
    loading = null;
    throw error;
  });

  return loading;
}

const YOU_ICON = (maps) => ({
  path: maps.SymbolPath.CIRCLE,
  scale: 7,
  fillColor: "#2F6BFF",
  fillOpacity: 1,
  strokeColor: "#FFFDF6",
  strokeWeight: 3,
});

/**
 * A real, draggable map that follows the traveler.
 * mode: "plan" (whole route) | "firstPerson" (tilted, turned to the heading) |
 *       "satellite" (aerial, zoomed on the traveler).
 */
export default function LiveMap({
  user = null,
  heading = 0,
  stops = [],
  currentIndex = 0,
  mode = "plan",
  onReady,
  onFail,
}) {
  const container = useRef(null);
  const map = useRef(null);
  const you = useRef(null);
  const pins = useRef([]);
  const route = useRef(null);
  const latestUser = useRef(user);
  const [ready, setReady] = useState(false);

  latestUser.current = user;

  useEffect(() => {
    let cancelled = false;

    // A key that is not allowed to show maps calls this instead of rendering.
    const previousFailureHandler = window.gm_authFailure;
    window.gm_authFailure = () => {
      if (!cancelled) onFail?.();
    };

    loadMaps()
      .then((maps) => {
        if (cancelled || !container.current) return;

        map.current = new maps.Map(container.current, {
          center: latestUser.current || stops[0] || { lat: 0, lng: 0 },
          zoom: 16,
          mapTypeId: "roadmap",
          disableDefaultUI: true,
          gestureHandling: "greedy",
          fullscreenControl: false,
          keyboardShortcuts: false,
          clickableIcons: false,
        });

        setReady(true);
        onReady?.();
      })
      .catch((error) => {
        console.warn("LIVE MAP:", error.message);
        if (!cancelled) onFail?.();
      });

    return () => {
      cancelled = true;
      window.gm_authFailure = previousFailureHandler;
      pins.current.forEach((pin) => pin.setMap(null));
      pins.current = [];
      route.current?.setMap(null);
      route.current = null;
      you.current?.setMap(null);
      you.current = null;
      map.current = null;
    };
    // The map is created once; everything else is updated by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // VIEW: map type, tilt, heading and zoom, plus fitting the whole plan.
  useEffect(() => {
    const maps = window.google?.maps;
    const instance = map.current;
    if (!ready || !maps || !instance) return;

    instance.setMapTypeId(mode === "satellite" ? "hybrid" : "roadmap");
    instance.setTilt(mode === "firstPerson" ? 45 : 0);
    instance.setHeading(mode === "firstPerson" ? heading : 0);
    instance.setZoom(mode === "plan" ? 15 : mode === "satellite" ? 18 : 19);

    if (mode === "plan" && stops.length) {
      const bounds = new maps.LatLngBounds();
      stops.forEach((stop) => bounds.extend({ lat: stop.lat, lng: stop.lng }));
      const traveller = latestUser.current;
      if (traveller) bounds.extend(traveller);
      instance.fitBounds(bounds, 40);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, mode, stops]);

  // FOLLOW: the traveler's marker, and the camera in the follow views.
  useEffect(() => {
    const maps = window.google?.maps;
    const instance = map.current;
    if (!ready || !maps || !instance || !user) return;

    if (!you.current) {
      you.current = new maps.Marker({
        map: instance,
        position: user,
        title: "You",
        zIndex: 20,
        icon: YOU_ICON(maps),
      });
    } else {
      you.current.setPosition(user);
    }

    if (mode === "plan") return;

    instance.panTo(user);
    if (mode === "firstPerson") instance.setHeading(heading);
  }, [ready, user?.lat, user?.lng, heading, mode]);

  // STOPS: pins for the plan, numbered, with the current one highlighted.
  useEffect(() => {
    const maps = window.google?.maps;
    const instance = map.current;
    if (!ready || !maps || !instance) return;

    pins.current.forEach((pin) => pin.setMap(null));
    pins.current = [];
    route.current?.setMap(null);
    route.current = null;

    stops.forEach((stop, index) => {
      const current = index === currentIndex;
      pins.current.push(
        new maps.Marker({
          map: instance,
          position: { lat: stop.lat, lng: stop.lng },
          title: stop.title,
          label: String(index + 1),
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: current ? 9 : 6,
            fillColor: current ? "#405D38" : "#9C6E68",
            fillOpacity: 1,
            strokeColor: "#FFFDF6",
            strokeWeight: 2,
          },
        })
      );
    });

    if (mode === "plan" && stops.length > 1) {
      route.current = new maps.Polyline({
        map: instance,
        path: stops.map((stop) => ({ lat: stop.lat, lng: stop.lng })),
        strokeColor: "#405D38",
        strokeOpacity: 0.85,
        strokeWeight: 5,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, stops, currentIndex, mode]);

  return (
    <div
      ref={container}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: "100%",
        height: "100%",
        backgroundColor: "#EAE4DC",
      }}
    />
  );
}
