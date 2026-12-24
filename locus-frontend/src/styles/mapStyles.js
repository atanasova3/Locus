import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

const styles = StyleSheet.create({
  embeddedBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(62, 42, 38, 0.34)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 90,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.48)",
    justifyContent: "center",
    alignItems: "center",
  },
  navClose: {
    top: 8,
    right: 12,
  },
  popup: {
    position: "relative",
    backgroundColor: COLORS.cream,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: COLORS.pink,
    overflow: "hidden",
  },
  mapImage: {
    ...StyleSheet.absoluteFill,
  },
  mapFallback: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.cream,
  },
  walkBadge: {
    position: "absolute",
    left: 16,
    bottom: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "rgba(245, 241, 209, 0.92)",
  },
  walkBadgeText: {
    color: COLORS.pink,
    fontSize: 12,
    fontWeight: "600",
  },
  locationNote: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 8,
    textAlign: "center",
    color: "#7A5C56",
    fontSize: 11,
    paddingHorizontal: 30,
  },
  welcomeOverlay: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
    zIndex: 100,
    elevation: 20,
  },
  welcomeBlur: {
    ...StyleSheet.absoluteFill,
  },
  welcomeColorOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(91, 65, 63, 0.65)",
    borderWidth: 1,
    borderColor: "rgba(200, 160, 145, 0.16)",
  },
  welcomeCenterContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  welcomeText: {
    color: COLORS.pink,
    fontStyle: "italic",
    fontWeight: "500",
    textAlign: "center",
    lineHeight: 21,
  },
  welcomeMascot: {
    resizeMode: "contain",
  },
  startButton: {
    position: "absolute",
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
    borderColor: COLORS.pink,
    backgroundColor: "rgba(145, 91, 85, 0.35)",
  },
  startButtonText: {
    color: COLORS.cream,
    fontWeight: "500",
    textAlign: "center",
  },
});

export default styles;
