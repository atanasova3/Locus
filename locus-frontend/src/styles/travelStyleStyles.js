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
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 19,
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
