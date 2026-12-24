import { Alert, Platform } from "react-native";

// Alert.alert does nothing on web
export function notify(title, message = "", buttons) {
  if (Platform.OS !== "web") {
    Alert.alert(title, message, buttons);
    return;
  }

  const text = [title, message].filter(Boolean).join("\n\n");
  const actions = (buttons || []).filter((b) => b && b.style !== "cancel");

  if (actions.length && buttons.some((b) => b?.style === "cancel")) {
    // Confirm dialog
    if (window.confirm(text)) actions[actions.length - 1].onPress?.();
    return;
  }

  window.alert(text);
  actions[0]?.onPress?.();
}
