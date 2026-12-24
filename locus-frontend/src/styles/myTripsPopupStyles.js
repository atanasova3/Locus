import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

export default StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  overlayTint: {
    backgroundColor: "rgba(12, 20, 12, 0.35)",
  },
  popup: {
    overflow: "hidden",
  },
  content: {
    flex: 1,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  backText: {
    color: COLORS.pink,
    fontWeight: "600",
  },
  titleContainer: {},
  title: {
    color: COLORS.cream,
    fontWeight: "700",
  },
  titleLine: {
    height: 1.5,
    backgroundColor: COLORS.cream,
  },
  cardsContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  dots: {
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    borderRadius: 10,
    backgroundColor: "rgba(245, 241, 209, 0.48)",
  },
  activeDot: {
    backgroundColor: COLORS.cream,
  },
  addTripCard: {
    flex: 1,
    height: "100%",
    borderColor: COLORS.pink,
    overflow: "hidden",
  },
  addTripCardContainer: {
    justifyContent: "center",
  },
  cardGradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  addTripTitle: {
    color: COLORS.cream,
    fontStyle: "italic",
    fontWeight: "400",
  },
  description: {
    color: COLORS.cream,
    fontStyle: "italic",
    textAlign: "center",
    fontWeight: "300",
  },
});
