import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#996C66",
  },
  gradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignSelf: "center",
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  illustrationContainer: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  illustration: {
    resizeMode: "contain",
  },
  message: {
    color: "#D5B4A6",
    textAlign: "center",
    fontWeight: "600",
    includeFontPadding: false,
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    borderRadius: 99,
    backgroundColor: "#F5F1D1",
  },
  errorBox: {
    width: "100%",
    maxWidth: 360,
    alignItems: "center",
    marginTop: 20,
    gap: 12,
  },
  errorText: {
    color: "#F5F1D1",
    textAlign: "center",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  retryButton: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 99,
    alignItems: "center",
    backgroundColor: "#F5F1D1",
  },
  retryText: {
    color: "#405D38",
    fontSize: 16,
    fontWeight: "700",
  },
  backButton: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 99,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F5F1D1",
  },
  backText: {
    color: "#F5F1D1",
    fontSize: 15,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.7,
  },
});

export default styles;
