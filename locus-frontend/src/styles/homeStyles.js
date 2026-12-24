import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  blur: {
    ...StyleSheet.absoluteFill,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
  header: {
    width: "100%",
    position: "relative",
  },
  heroGradient: {
    position: "absolute",
    left: 0,
    zIndex: 0,
  },
  heroContent: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 1,
  },
  lokiContainer: {
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 1,
  },
  speechBubble: {
    backgroundColor: "rgba(207, 146, 138, 1)",
    justifyContent: "center",
    flexShrink: 1,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  speechTitle: {
    color: COLORS.cream,
    fontStyle: "italic",
    fontWeight: "500",
  },
  speechText: {
    color: COLORS.cream,
    fontStyle: "italic",
    fontWeight: "500",
  },
  profileButton: {
    alignItems: "center",
    justifyContent: "center",
    borderColor: COLORS.cream,
    backgroundColor: "rgba(245, 241, 209, 0.05)",
  },
  currentTrip: {
    width: "100%",
    position: "relative",
    borderColor: COLORS.forest,
  },
  tripTextContainer: {
    flex: 1,
    paddingRight: 45,
  },
  currentTripTitle: {
    color: COLORS.cream,
    fontWeight: "500",
  },
  currentTripDate: {
    color: "rgba(207, 146, 138, 0.75)",
  },
  peopleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  peopleText: {
    color: COLORS.cream,
  },
  editButton: {
    position: "absolute",
  },
  nextButton: {
    position: "absolute",
    backgroundColor: COLORS.pink,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 2,
  },
  myTrips: {
    color: COLORS.pink,
    fontWeight: "600",
  },
  addTripText: {
    color: COLORS.cream,
    fontStyle: "italic",
  },
  cards: {
    paddingBottom: 12,
  },
});

export default styles;
