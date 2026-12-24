import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  darkOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.38)",
  },
  center: {
    flex: 1,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  panel: {
    overflow: "hidden",
  },
  contentScroll: {
    flex: 1,
    width: "100%",
  },
  content: {
    flexGrow: 1,
    justifyContent: "space-between",
  },
  backButton: {
    alignSelf: "flex-start",
  },
  backText: {
    color: COLORS.pink,
    fontWeight: "700",
  },
  headingContainer: {
    width: "100%",
  },
  title: {
    color: COLORS.pink,
    fontWeight: "700",
    letterSpacing: -1,
  },
  description: {
    color: COLORS.cream,
    lineHeight: 19,
  },
  rule: {
    color: COLORS.cream,
  },
  fieldsContainer: {
    width: "100%",
  },
  fieldGroup: {
    width: "100%",
  },
  label: {
    color: COLORS.cream,
    fontWeight: "400",
  },
  inputContainer: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 3,
    borderColor: COLORS.pink,
    borderRadius: 35,
    backgroundColor: "rgba(217,154,150,0.13)",
  },
  input: {
    flex: 1,
    color: COLORS.cream,
    paddingVertical: 0,
  },
  visibilityButton: {
    justifyContent: "center",
    alignItems: "center",
    paddingLeft: 10,
  },
  saveButton: {
    width: "100%",
    borderRadius: 35,
    borderWidth: 3,
    borderColor: COLORS.pink,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(217,154,150,0.16)",
  },
  saveText: {
    color: COLORS.cream,
    fontWeight: "500",
  },
});

export default styles;
