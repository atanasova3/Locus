import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    height: "100%",
    position: "relative",
    zIndex: 20,
  },
  topPanel: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    borderWidth: 3,
    borderColor: "#CF928A",
    overflow: "visible",
  },
  informationCard: {
    position: "absolute",
    top: "4.5%",
    left: "3%",
    backgroundColor: "rgba(207, 146, 138, 0.20)",
    borderWidth: 1.5,
    borderColor: "#CF928A",
    paddingHorizontal: 12,
    paddingTop: 11,
    paddingBottom: 7,
    overflow: "hidden",
  },
  modeContainer: {
    flexDirection: "row",
    alignSelf: "flex-start",
    backgroundColor: "#806959",
    borderRadius: 25,
    overflow: "hidden",
    marginBottom: 7,
    borderWidth: 1,
    borderColor: "#E8B2A7",
  },
  modeButton: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  audioModeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  activeMode: {
    backgroundColor: "#E5A39B",
    borderRadius: 25,
  },
  voiceError: {
    color: "#FFE0D6",
    fontSize: 9,
    lineHeight: 11,
    fontStyle: "italic",
    marginTop: 2,
  },
  modeText: {
    color: "#FFF2D7",
    fontSize: 14,
    fontStyle: "italic",
  },
  instructionText: {
    color: "#FFF2D7",
    lineHeight: 15,
    flex: 1,
    fontWeight: "400",
  },
  mascot: {
    position: "absolute",
    zIndex: 5,
  },
  stopsContainer: {
    position: "absolute",
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  stopPill: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    minWidth: 0,
    backgroundColor: "rgba(217, 154, 145, 0.92)",
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "#E8B2A7",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  stopLabel: {
    color: "#FFF2D7",
    fontSize: 13,
    fontStyle: "italic",
    flexShrink: 0,
  },
  stopName: {
    color: "#FFF2D7",
    fontSize: 14,
    fontWeight: "bold",
    fontStyle: "italic",
    marginLeft: 4,
    flexShrink: 1,
  },
  actionsContainer: {
    position: "absolute",
    right: 18,
    bottom: 25,
    alignItems: "center",
    gap: 10,
  },
  actionButton: {
    backgroundColor: "rgba(217, 154, 145, 0.95)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#CF928A",
  },

  // The microphone while it is listening or recording.
  actionButtonListening: {
    backgroundColor: "#FFF0C8",
    borderColor: "#FFF0C8",
  },
});

export default styles;
