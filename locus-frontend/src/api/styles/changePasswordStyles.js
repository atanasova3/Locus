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
    color: "#D99A96",
    fontWeight: "700",
  },
  headingContainer: {
    width: "100%",
    gap: 8,
  },
  title: {
    color: "#D99A96",
    fontWeight: "700",
    letterSpacing: -0.8,
  },
  subtitle: {
    color: "#F5F1D1",
    fontWeight: "400",
    lineHeight: 19,
  },
  codeContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  codeBox: {
    borderWidth: 4,
    borderColor: "#D99A96",
    backgroundColor: "rgba(207,146,138,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  codeText: {
    color: "#F5F1D1",
    fontSize: 30,
    fontWeight: "600",
  },
  hiddenInput: {
    position: "absolute",
    width: "100%",
    height: "100%",
    opacity: 0,
  },
  bottomContainer: {
    width: "100%",
  },
  verifyButton: {
    width: "100%",
    borderRadius: 35,
    borderWidth: 3,
    borderColor: "#D99A96",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(217,154,150,0.16)",
  },
  verifyText: {
    color: "#F5F1D1",
    fontWeight: "500",
  },
  resendButton: {
    marginTop: 8,
    alignSelf: "flex-start",
  },
  resendText: {
    color: "#F5F1D1",
  },
  resendHighlight: {
    fontWeight: "700",
  },
});

export default styles;
