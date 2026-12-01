import { StyleSheet } from "react-native";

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
    color: "#F5F1D1",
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
    color: "#F5F1D1",
    fontFamily: "Inter_700Bold",
    fontSize: 26,
  },
  condition: {
    color: "#F3DCC3",
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    marginTop: 2,
  },
  meta: {
    color: "#F3DCC3",
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    marginTop: 16,
  },
  text: {
    color: "#F3DCC3",
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    marginTop: 10,
  },
});
