import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

export default StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.25)",
    paddingHorizontal: 16,
  },
  popup: {},
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  typeButton: {
    borderColor: COLORS.pink,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(190,140,130,0.25)",
  },
  selectedType: {
    borderColor: COLORS.cream,
  },
  typeText: {
    color: COLORS.cream,
  },
  selectedText: {
    color: COLORS.pink,
  },
  divider: {
    backgroundColor: COLORS.pink,
  },
  heading: {
    fontWeight: "600",
    color: COLORS.pink,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  radio: {
    borderColor: COLORS.pink,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    backgroundColor: COLORS.pink,
  },
  stars: {
    color: COLORS.cream,
    letterSpacing: 1,
  },
  ratingLabel: {
    color: COLORS.pink,
    fontStyle: "italic",
    marginLeft: 5,
  },
  filtersGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  filterItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  checkbox: {
    borderColor: COLORS.pink,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxSelected: {
    borderColor: COLORS.pink,
  },
  checkmark: {
    color: COLORS.cream,
    fontWeight: "500",
    marginTop: -2,
  },
  filterText: {
    color: COLORS.pink,
    fontStyle: "italic",
  },
  stepContainer: {
    alignSelf: "flex-end",
  },
  step: {
    color: COLORS.cream,
  },
  nextButton: {
    borderColor: COLORS.pink,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(210,150,140,0.25)",
  },
  nextText: {
    color: COLORS.cream,
    fontWeight: "500",
  },
});
