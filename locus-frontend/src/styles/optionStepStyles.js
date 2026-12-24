import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },

  modal: {
    position: "relative",
    overflow: "hidden",
    paddingHorizontal: 18,
    paddingTop: 10,
  },

  decorations: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
    zIndex: 1,
  },

  content: {
    flex: 1,
    zIndex: 5,
  },

  close: {
    position: "absolute",
    top: 5,
    right: 12,
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
  },

  closeText: {
    color: COLORS.pink,
    fontSize: 26,
    fontWeight: "300",
  },

  step: {
    fontStyle: "italic",
    fontWeight: "500",
    color: COLORS.pink,
    marginTop: 0,
  },

  underline: {
    backgroundColor: COLORS.pinkLight,
  },

  question: {
    color: COLORS.pink,
    fontWeight: "600",
  },

  options: {
    flex: 1,
    justifyContent: "flex-start",
  },

  option: {
    flexDirection: "row",
    alignItems: "center",
  },

  checkbox: {
    borderColor: COLORS.pink,
    alignItems: "center",
    justifyContent: "center",
  },

  checkboxChecked: {
    backgroundColor: "rgba(233, 154, 154, 0.25)",
  },

  checkmark: {
    color: COLORS.cream,
    fontWeight: "400",
  },

  optionText: {
    color: COLORS.pink,
    fontWeight: "500",
    flexShrink: 1,
  },

  nextButton: {
    position: "absolute",
    left: 0,
    right: 0,
    borderColor: COLORS.pink,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(207, 146, 138, 0.3)",
  },
  nextText: {
    color: COLORS.cream,
    fontWeight: "500",
  },
});

export default styles;
