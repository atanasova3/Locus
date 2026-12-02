import { StyleSheet } from "react-native";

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
    borderColor: "#CF928A",
  },
  cover: {
    width: "100%",
    overflow: "hidden",
  },
  coverImage: {
    ...StyleSheet.absoluteFillObject,
  },
  coverShade: {
    ...StyleSheet.absoluteFillObject,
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
    color: "#F5F1D1",
    fontFamily: "Inter_700Bold",
    fontSize: 20,
  },
  date: {
    color: "#F3DCC3",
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
    color: "#F3DCC3",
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
    color: "#F5F1D1",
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
    color: "#F3DCC3",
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
    backgroundColor: "#CF928A",
    marginTop: 6,
    marginRight: 7,
  },
  planText: {
    flex: 1,
    color: "#F5F1D1",
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    lineHeight: 17,
  },
  planTime: {
    color: "#F3DCC3",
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
    color: "#F5F1D1",
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    fontStyle: "italic",
    lineHeight: 16,
  },
  emptyText: {
    color: "#F3DCC3",
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    fontStyle: "italic",
    marginHorizontal: 14,
    marginTop: 4,
  },
});

export default styles;
