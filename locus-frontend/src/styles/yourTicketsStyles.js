import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(12, 20, 12, 0.35)",
  },

  container: {
    alignItems: "flex-start",
    justifyContent: "flex-start",
    overflow: "hidden",
  },

  closeButton: {},

  header: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  title: {
    color: COLORS.cream,
    fontWeight: "700",
    flexShrink: 1,
  },

  divider: {
    width: "100%",
    height: 1.5,
    backgroundColor: "rgba(245, 241, 209, 0.75)",
  },

  cardsContainer: {
    width: "100%",
    alignItems: "center",
  },

  card: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    borderColor: COLORS.pink,
    backgroundColor: "rgba(245, 241, 209, 0.10)",
    paddingHorizontal: 10,
  },

  description: {
    color: COLORS.cream,
    textAlign: "center",
  },
});

export default styles;
