import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

export { GRADIENT, GRADIENT_LOCATIONS } from "../theme/colors";
export const CREAM = COLORS.cream;
export const PINK = COLORS.pink;

export default StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
  },
  card: { borderRadius: 28, padding: 20 },
  title: { color: CREAM, fontSize: 20, fontWeight: "600", marginBottom: 12, paddingRight: 28 },
  close: { position: "absolute", top: 10, right: 16, zIndex: 5 },
  closeText: { color: CREAM, fontSize: 30 },
  button: {
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: CREAM,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  buttonText: { color: CREAM, fontSize: 18, fontWeight: "600" },
  disabled: { opacity: 0.5 },
});
