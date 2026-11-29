import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  content: {
    flex: 1,
    zIndex: 5,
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

  inputWrapper: {
    flex: 1,
  },

  input: {
    flex: 1,
    color: "#F5F1D1",
    borderColor: "#CF928A",
    backgroundColor: "rgba(207, 146, 138, 0.15)",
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
