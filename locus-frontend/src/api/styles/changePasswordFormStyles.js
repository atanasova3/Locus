import { StyleSheet } from "react-native";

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
    color: "#CF928A",
    fontWeight: "700",
  },
  headingContainer: {
    width: "100%",
  },
  title: {
    color: "#CF928A",
    fontWeight: "700",
    letterSpacing: -1,
  },
  description: {
    color: "#F5F1D1",
    lineHeight: 19,
  },
  rule: {
    color: "#F5F1D1",
  },
  fieldsContainer: {
    width: "100%",
  },
  fieldGroup: {
    width: "100%",
  },
  label: {
    color: "#F5F1D1",
    fontWeight: "400",
  },
  inputContainer: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#CF928A",
    borderRadius: 35,
    backgroundColor: "rgba(217,154,150,0.13)",
  },
  input: {
    flex: 1,
    color: "#F5F1D1",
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
    borderColor: "#CF928A",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(217,154,150,0.16)",
  },
  saveText: {
    color: "#F5F1D1",
    fontWeight: "500",
  },
});

export default styles;
