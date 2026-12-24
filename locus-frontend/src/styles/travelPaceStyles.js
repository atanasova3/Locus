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
  heading: {
    fontWeight: "600",
    color: COLORS.pink,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.pink,
    marginRight: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    backgroundColor: COLORS.pink,
  },
  ratingLabel: {
    color: COLORS.pink,
    fontStyle: "italic",
    marginLeft: 5,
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
