import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.rose,
  },
  gradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignSelf: "center",
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  illustrationContainer: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  illustration: {
    resizeMode: "contain",
  },
  message: {
    color: "#D5B4A6",
    textAlign: "center",
    fontWeight: "600",
    includeFontPadding: false,
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    borderRadius: 99,
    backgroundColor: COLORS.cream,
  },
  errorBox: {
    width: "100%",
    maxWidth: 360,
    alignItems: "center",
    marginTop: 20,
    gap: 12,
  },
  errorText: {
    color: COLORS.cream,
    textAlign: "center",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  retryButton: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 99,
    alignItems: "center",
    backgroundColor: COLORS.cream,
  },
  retryText: {
    color: COLORS.forest,
    fontSize: 16,
    fontWeight: "700",
  },
  backButton: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 99,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.cream,
  },
  backText: {
    color: COLORS.cream,
    fontSize: 15,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.7,
  },
});

export default styles;
