import React, { useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";

/**
 * A real, draggable map that follows the traveler (iOS / Android).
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
}) {
  const map = useRef(null);
  const [ready, setReady] = useState(false);

  const first = user || stops[0] || null;
  const userLat = user?.lat;
  const userLng = user?.lng;

  // CAMERA: follow the traveler, or frame the whole plan.
  useEffect(() => {
    if (!ready || !map.current) return;

    if (mode === "plan") {
      if (stops.length) {
        map.current.fitToCoordinates(
          stops.map((stop) => ({ latitude: stop.lat, longitude: stop.lng })),
          {
            edgePadding: { top: 170, right: 70, bottom: 150, left: 70 },
            animated: true,
          }
        );
      }
      return;
    }

    if (!user) return;

    map.current.animateCamera(
      {
        center: { latitude: user.lat, longitude: user.lng },
        zoom: mode === "satellite" ? 18 : 17,
        pitch: mode === "firstPerson" ? 45 : 0,
        heading: mode === "firstPerson" ? heading : 0,
      },
      { duration: 900 }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, mode, userLat, userLng, heading, stops]);

  return (
    <MapView
      ref={map}
      style={StyleSheet.absoluteFill}
      initialRegion={{
        latitude: first?.lat ?? 42.6977,
        longitude: first?.lng ?? 23.3219,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }}
      mapType={mode === "satellite" ? "hybrid" : "standard"}
      showsUserLocation
      showsMyLocationButton={false}
      showsCompass={false}
      toolbarEnabled={false}
      moveOnMarkerPress={false}
      onMapReady={() => {
        setReady(true);
        onReady?.();
      }}
    >
      {stops.map((stop, index) => (
        <Marker
          key={`${stop.title}-${index}`}
          coordinate={{ latitude: stop.lat, longitude: stop.lng }}
          title={stop.title}
          pinColor={index === currentIndex ? "#405D38" : "#9C6E68"}
        />
      ))}

      {mode === "plan" && stops.length > 1 ? (
        <Polyline
          coordinates={stops.map((stop) => ({ latitude: stop.lat, longitude: stop.lng }))}
          strokeColor="#405D38"
          strokeWidth={5}
        />
      ) : null}
    </MapView>
  );
}
