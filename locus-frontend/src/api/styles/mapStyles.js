import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.48)",
    justifyContent: "center",
    alignItems: "center",
  },
  popup: {
    position: "relative",
    backgroundColor: "#F5F1EF",
    borderRadius: 42,
    borderWidth: 3,
    borderColor: "#CF928A",
    overflow: "hidden",
  },
});

export default styles;
