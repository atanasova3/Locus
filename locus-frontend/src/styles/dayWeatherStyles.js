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
    paddingVertical: 24,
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
    marginBottom: 10,
  },
  line: {
    height: 1.5,
    backgroundColor: "rgba(245, 241, 209, 0.75)",
    marginBottom: 16,
  },
  mainRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  mainText: {
    flex: 1,
  },
  temperature: {
    color: COLORS.cream,
    fontFamily: "Inter_700Bold",
    fontSize: 26,
  },
  condition: {
    color: COLORS.sand,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    marginTop: 2,
  },
  meta: {
    color: COLORS.sand,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    marginTop: 16,
  },
  text: {
    color: COLORS.sand,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    marginTop: 10,
  },
});
