import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  container: {
    flex: 1,
  },
  contentWrapper: {
    flexGrow: 1,
  },
  header: {
    alignItems: "flex-start",
  },
  title: {
    width: "100%",
    textAlign: "center",
    fontWeight: "500",
    color: COLORS.pink,
  },
  content: {
    width: "100%",
  },
  label: {
    color: COLORS.cream,
  },
  input: {
    width: "100%",
    borderWidth: 3,
    borderColor: COLORS.pink,
    backgroundColor: "rgba(207,146,138,0.3)",
    color: COLORS.cream,
  },
  passwordBox: {
    width: "100%",
    borderWidth: 3,
    borderColor: COLORS.pink,
    backgroundColor: "rgba(207,146,138,0.3)",
    flexDirection: "row",
    alignItems: "center",
  },
  passwordInput: {
    flex: 1,
    color: COLORS.cream,
    padding: 0,
  },
  forgot: {
    color: COLORS.cream,
  },
  actionButton: {
    width: "100%",
    borderWidth: 3,
    borderColor: COLORS.pink,
    backgroundColor: "rgba(207,146,138,0.3)",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  buttonText: {
    color: COLORS.cream,
  },
  or: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
  },
  line: {
    flex: 1,
    backgroundColor: "#c99591",
  },
  orText: {
    color: "#c99591",
    fontStyle: "italic",
  },
  login: {
    flexDirection: "row",
    alignItems: "center",
  },
  register: {
    flexDirection: "row",
    alignItems: "center",
  },
  smallText: {
    color: COLORS.cream,
  },
  loginText: {
    color: COLORS.cream,
    fontWeight: "600",
  },
  registerText: {
    color: COLORS.cream,
    fontWeight: "600",
  },
});

export default styles;
