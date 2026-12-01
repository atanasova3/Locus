import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  content: {
    flex: 1,
    zIndex: 5,
  },

  flex: {
    flex: 1,
  },

  scroll: {
    flex: 1,
  },

  scrollContent: {
    paddingTop: 2,
  },

  step: {
    fontStyle: "italic",
    fontWeight: "500",
    color: "#CF928A",
    marginTop: 0,
  },

  underline: {
    backgroundColor: "#dc9997",
  },

  question: {
    color: "#CF928A",
    fontWeight: "600",
  },

  hint: {
    color: "rgba(207, 146, 138, 0.8)",
    fontWeight: "400",
  },

  section: {
    marginBottom: 14,
  },

  sectionTitle: {
    color: "#CF928A",
    fontWeight: "600",
    marginBottom: 6,
  },

  input: {
    color: "#F5F1D1",
    borderColor: "#CF928A",
    backgroundColor: "rgba(207, 146, 138, 0.15)",
  },

  specifications: {
    minHeight: 84,
    color: "#F5F1D1",
    borderColor: "#CF928A",
    backgroundColor: "rgba(207, 146, 138, 0.15)",
  },

  toggleRow: {
    flexDirection: "row",
    gap: 8,
  },

  chip: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#CF928A",
    backgroundColor: "rgba(207, 146, 138, 0.15)",
  },

  chipActive: {
    backgroundColor: "rgba(207, 146, 138, 0.55)",
  },

  chipText: {
    color: "#CF928A",
    fontWeight: "500",
  },

  chipTextActive: {
    color: "#fff4d9",
  },

  timesRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
  },

  timeField: {
    flex: 1,
  },

  timeLabel: {
    color: "rgba(207, 146, 138, 0.85)",
    marginBottom: 3,
  },

  timeInput: {
    color: "#F5F1D1",
    borderColor: "#CF928A",
    backgroundColor: "rgba(207, 146, 138, 0.15)",
    paddingVertical: 8,
  },

  note: {
    color: "rgba(207, 146, 138, 0.8)",
    marginTop: 8,
  },

  saveButton: {
    position: "absolute",
    left: 0,
    right: 0,
    borderColor: "#dc9997",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(207, 146, 138, 0.3)",
  },

  saveText: {
    color: "#fff4d9",
    fontWeight: "500",
  },
});

export default styles;
