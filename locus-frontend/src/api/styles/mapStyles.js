import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  embeddedBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.48)",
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
  popup: {
    position: "relative",
    backgroundColor: "#F5F1EF",
    borderRadius: 42,
    borderWidth: 3,
    borderColor: "#CF928A",
    overflow: "hidden",
  },
  welcomeOverlay: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
    zIndex: 100,
    elevation: 20,
  },
  welcomeBlur: {
    ...StyleSheet.absoluteFillObject,
  },
  welcomeColorOverlay: {
    ...StyleSheet.absoluteFillObject,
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
    color: "#D99590",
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
    borderColor: "#D99590",
    backgroundColor: "rgba(145, 91, 85, 0.35)",
  },
  startButtonText: {
    color: "#F3F0D5",
    fontWeight: "500",
    textAlign: "center",
  },
});

export default styles;
