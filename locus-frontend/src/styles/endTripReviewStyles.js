import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  scrim: {
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  card: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 35,
    borderWidth: 2,
    borderColor: COLORS.pink,
    backgroundColor: "#7A5E55",
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 18,
  },
  title: {
    color: COLORS.cream,
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    textAlign: "center",
  },
  subtitle: {
    color: COLORS.sand,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    fontStyle: "italic",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 17,
  },
  stars: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginTop: 18,
  },
  ratingText: {
    color: COLORS.cream,
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
  },
  buttons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  button: {
    flex: 1,
    height: 42,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelButton: {
    borderWidth: 1.5,
    borderColor: "rgba(207, 146, 138, 0.6)",
    backgroundColor: "rgba(180, 130, 120, 0.18)",
  },
  confirmButton: {
    borderWidth: 1.5,
    borderColor: COLORS.pink,
    backgroundColor: "rgba(207, 146, 138, 0.55)",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  cancelText: {
    color: COLORS.sand,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    fontStyle: "italic",
  },
  confirmText: {
    color: COLORS.cream,
    fontFamily: "Inter_700Bold",
    fontSize: 13,
  },
});

export default styles;
