import { Platform } from "react-native";
import Constants from "expo-constants";

const configuredApiPort = Number(process.env.EXPO_PUBLIC_API_PORT);
const API_PORT =
  Number.isInteger(configuredApiPort) && configuredApiPort > 0 && configuredApiPort <= 65535
    ? configuredApiPort
    : 5000;
const FALLBACK_API_BASE_URL = `http://192.168.0.194:${API_PORT}`;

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
