import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "center",
    alignItems: "flex-start",
    zIndex: 100,
    elevation: 100,
  },
  collapsedPanel: {
    position: "absolute",
    left: 0,
    bottom: 20,
    justifyContent: "flex-start",
    alignItems: "flex-start",
    overflow: "hidden",
    backgroundColor: "rgba(207, 146, 138, 0.4)",
    borderWidth: 2,
    borderColor: "#CF928A",
  },
  handle: {
    position: "absolute",
    right: 0,
    top: "35%",
    zIndex: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineContent: {
    flex: 1,
    alignItems: "flex-start",
    justifyContent: "flex-start",
    paddingTop: 24,
    paddingLeft: 20,
  },
  expandButton: {
    position: "absolute",
    left: 12,
    bottom: 12,
    minHeight: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#CF928A",
    backgroundColor: "rgba(207, 146, 138, 0.3)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 12,
  },
  expandButtonText: {
    color: "#F5F1D1",
    fontSize: 18,
    fontStyle: "italic",
  },
});

export default styles;
