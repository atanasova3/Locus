import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

export default StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  popup: {},
  priceLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  priceText: {
    color: COLORS.cream,
    fontStyle: "italic",
    fontWeight: "500",
  },
  sliderContainer: {
    width: "100%",
    marginBottom: 23,
  },
  currentBudget: {
    color: COLORS.pink,
    textAlign: "right",
    marginBottom: -3,
  },
  slider: {
    width: "100%",
  },
  selectButton: {
    borderWidth: 2,
    borderColor: COLORS.pink,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(210,150,140,0.25)",
  },
  selectText: {
    color: COLORS.cream,
    fontWeight: "500",
  },
});
