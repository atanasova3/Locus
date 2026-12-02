import { StyleSheet } from "react-native";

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
    color: "#CF928A",
    fontWeight: "600",
  },
  titleContainer: {},
  title: {
    color: "#F5F1D1",
    fontWeight: "700",
  },
  titleLine: {
    height: 1.5,
    backgroundColor: "#F5F1D1",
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
    backgroundColor: "#F5F1D1",
  },
  addTripCard: {
    flex: 1,
    height: "100%",
    borderColor: "#CF928A",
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
    color: "#F5F1D1",
    fontStyle: "italic",
    fontWeight: "400",
  },
  description: {
    color: "#F5F1D1",
    fontStyle: "italic",
    textAlign: "center",
    fontWeight: "300",
  },
});
