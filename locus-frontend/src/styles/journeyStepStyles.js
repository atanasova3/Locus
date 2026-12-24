import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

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
    color: COLORS.pink,
    marginTop: 0,
  },

  underline: {
    backgroundColor: COLORS.pinkLight,
  },

  question: {
    color: COLORS.pink,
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
    color: COLORS.pink,
    fontWeight: "600",
    marginBottom: 6,
  },

  input: {
    color: COLORS.cream,
    borderColor: COLORS.pink,
    backgroundColor: "rgba(207, 146, 138, 0.15)",
  },

  specifications: {
    minHeight: 84,
    color: COLORS.cream,
    borderColor: COLORS.pink,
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
    borderColor: COLORS.pink,
    backgroundColor: "rgba(207, 146, 138, 0.15)",
  },

  chipActive: {
    backgroundColor: "rgba(207, 146, 138, 0.55)",
  },

  chipText: {
    color: COLORS.pink,
    fontWeight: "500",
  },

  chipTextActive: {
    color: COLORS.cream,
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
    color: COLORS.cream,
    borderColor: COLORS.pink,
    backgroundColor: "rgba(207, 146, 138, 0.15)",
    paddingVertical: 8,
  },

  note: {
    color: "rgba(207, 146, 138, 0.8)",
    marginTop: 8,
  },

  saveButton: {
    flexShrink: 0,
    borderColor: COLORS.pinkLight,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(207, 146, 138, 0.3)",
  },

  saveText: {
    color: COLORS.cream,
    fontWeight: "500",
  },
});

export default styles;
