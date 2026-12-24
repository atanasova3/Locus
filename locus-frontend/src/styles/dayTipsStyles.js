import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

export default StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scrim: {
    backgroundColor: "rgba(12, 20, 12, 0.35)",
  },
  card: {
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 16,
    overflow: "hidden",
  },
  close: {
    top: 12,
    right: 14,
  },
  title: {
    color: COLORS.cream,
    fontFamily: "Inter_700Bold",
    fontSize: 22,
  },
  subtitle: {
    color: COLORS.sand,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    marginTop: 2,
  },
  line: {
    height: 1.5,
    backgroundColor: "rgba(245, 241, 209, 0.75)",
    marginTop: 10,
    marginBottom: 14,
  },
  list: {
    gap: 12,
    paddingBottom: 4,
  },
  tipRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  tipIcon: {
    marginRight: 10,
    marginTop: 1,
  },
  tipText: {
    flex: 1,
    color: COLORS.sand,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 19,
  },
});
