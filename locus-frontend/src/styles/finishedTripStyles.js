import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  scrim: {
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  card: {
    overflow: "hidden",
    borderWidth: 2,
    borderColor: COLORS.pink,
  },
  cover: {
    width: "100%",
    overflow: "hidden",
  },
  coverImage: {
    ...StyleSheet.absoluteFill,
  },
  coverShade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(62, 42, 38, 0.28)",
  },
  close: {
    top: 8,
    right: 12,
  },
  coverText: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 12,
  },
  title: {
    color: COLORS.cream,
    fontFamily: "Inter_700Bold",
    fontSize: 20,
  },
  date: {
    color: COLORS.sand,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    fontStyle: "italic",
    marginTop: 2,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  finishedLabel: {
    color: COLORS.sand,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    fontStyle: "italic",
  },
  stars: {
    flexDirection: "row",
    gap: 2,
  },
  planBox: {
    flex: 1,
    marginHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: "rgba(207, 146, 138, 0.45)",
    backgroundColor: "rgba(180, 130, 120, 0.14)",
    paddingTop: 10,
    paddingBottom: 6,
    overflow: "hidden",
  },
  chatBox: {
    flex: 1,
    marginHorizontal: 14,
    marginBottom: 14,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: "rgba(207, 146, 138, 0.45)",
    backgroundColor: "rgba(180, 130, 120, 0.14)",
    paddingTop: 10,
    paddingBottom: 6,
    overflow: "hidden",
  },
  boxTitle: {
    color: COLORS.cream,
    fontFamily: "Inter_700Bold",
    fontSize: 13,
    marginHorizontal: 14,
    marginBottom: 4,
  },
  boxScroll: {
    flex: 1,
  },
  boxContent: {
    paddingHorizontal: 14,
    paddingBottom: 8,
  },
  day: {
    marginBottom: 8,
  },
  dayLabel: {
    color: COLORS.sand,
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    marginBottom: 3,
  },
  planRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 3,
  },
  planDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: COLORS.pink,
    marginTop: 6,
    marginRight: 7,
  },
  planText: {
    flex: 1,
    color: COLORS.cream,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    lineHeight: 17,
  },
  planTime: {
    color: COLORS.sand,
    fontFamily: "Inter_700Bold",
    fontSize: 11,
  },
  bubble: {
    maxWidth: "88%",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(207, 146, 138, 0.6)",
    backgroundColor: "rgba(205, 146, 138, 0.3)",
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 7,
  },
  userBubble: {
    alignSelf: "flex-end",
  },
  assistantBubble: {
    alignSelf: "flex-start",
  },
  bubbleText: {
    color: COLORS.cream,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    fontStyle: "italic",
    lineHeight: 16,
  },
  emptyText: {
    color: COLORS.sand,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    fontStyle: "italic",
    marginHorizontal: 14,
    marginTop: 4,
  },
});

export default styles;
