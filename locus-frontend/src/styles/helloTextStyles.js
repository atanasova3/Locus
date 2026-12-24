import { StyleSheet } from "react-native";
import { COLORS } from "../theme/colors";

const styles = StyleSheet.create({
  header: {
    alignItems: "flex-start",
  },
  title: {
    fontFamily: "Inter",
    color: COLORS.cream,
    fontWeight: "300",
    textAlign: "left",
    lineHeight: 60,
  },
  logo: {
    alignSelf: "flex-start",
  },
  subtitle: {
    fontFamily: "Inter",
    color: COLORS.cream,
    fontWeight: "400",
    textAlign: "left",
  },
});

export default styles;
