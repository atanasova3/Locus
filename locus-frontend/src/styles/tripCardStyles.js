import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

const styles = StyleSheet.create({
  cardContainer: {
    overflow: "hidden",
    borderColor: COLORS.pink,
  },
  image: {
    flex: 1,
    justifyContent: "flex-end",
  },
  infoContainer: {
    backgroundColor: "rgba(207, 146, 138, 0.70)",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 6,
  },
  title: {
    flex: 1,
    color: COLORS.cream,
    fontWeight: "700",
  },
  rating: {
    color: COLORS.cream,
    fontWeight: "500",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 1,
  },
  location: {
    color: COLORS.cream,
    fontStyle: "italic",
  },
});

export default styles;
