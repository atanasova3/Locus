import { Platform } from "react-native";
import Constants from "expo-constants";

const API_PORT = 5000;
const FALLBACK_API_BASE_URL = "http://192.168.0.194:5000";

// THE BACKEND LIVES ON THE SAME MACHINE AS METRO, AND THAT MACHINE'S ADDRESS
// CHANGES WITH THE NETWORK. TAKE THE HOST THE APP WAS LOADED FROM INSTEAD OF
// HARDCODING ONE LAPTOP'S IP.
function hostFromWeb() {
  if (Platform.OS !== "web") return "";
  if (typeof window === "undefined") return "";
  return window.location?.hostname || "";
}

function hostFromExpo() {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.expoGoConfig?.debuggerHost ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    "";
  return String(hostUri).split(":")[0];
}

function defaultBaseUrl() {
  const host = hostFromWeb() || hostFromExpo();
  if (!host) return FALLBACK_API_BASE_URL;
  return `http://${host}:${API_PORT}`;
}

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || defaultBaseUrl();
