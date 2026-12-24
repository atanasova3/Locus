import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

const styles = StyleSheet.create({
  addTripCard: {
    backgroundColor: "rgba(207, 146, 138, 0.65)",
    borderColor: COLORS.pink,
    alignItems: "center",
    justifyContent: "center",
  },
  addTripTitle: {
    color: COLORS.cream,
    fontStyle: "italic",
    fontWeight: "500",
  },
  addTripDescription: {
    color: COLORS.cream,
    textAlign: "center",
    fontStyle: "italic",
  },
});

export default styles;
