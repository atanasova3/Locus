import { Platform } from "react-native";

// ==================================================
// LISTENING TO THE TRAVELER
// ==================================================

const BASE64 =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

// Works the same on every platform, so no btoa / Buffer difference bites us.
function toBase64(bytes) {
  let out = "";

  for (let index = 0; index < bytes.length; index += 3) {
    const b0 = bytes[index];
    const b1 = index + 1 < bytes.length ? bytes[index + 1] : null;
    const b2 = index + 2 < bytes.length ? bytes[index + 2] : null;

    out += BASE64[b0 >> 2];
    out += BASE64[((b0 & 3) << 4) | ((b1 ?? 0) >> 4)];
    out += b1 == null ? "=" : BASE64[((b1 & 15) << 2) | ((b2 ?? 0) >> 6)];
    out += b2 == null ? "=" : BASE64[b2 & 63];
  }

  return out;
}

export function browserCanListen() {
  if (Platform.OS !== "web") return false;
  return Boolean(globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition);
}

const BROWSER_ERRORS = {
  "not-allowed":
    "The browser blocked the microphone. Allow it in the address bar, then tap the microphone again.",
  "service-not-allowed":
    "The browser blocked speech recognition. Allow it in the address bar, then tap the microphone again.",
  "audio-capture": "No microphone was found on this device.",
  "no-speech": "I did not hear anything. Tap the microphone and try again.",
  network: "Speech recognition needs a connection. Check your internet and try again.",
  aborted: "",
};

/**
 * Listens with the browser's own speech recognition (Chrome, Edge): free and
 * instant, no key and no upload. Resolves with the words that were said.
 */
export function listenInBrowser({ timeoutMs = 20000, language } = {}) {
  const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;

  return new Promise((resolve, reject) => {
    if (!Recognition) {
      reject(
        new Error(
          "This browser cannot listen. Use Chrome or Edge, or type your question with the chat button."
        )
      );
      return;
    }

    const recognition = new Recognition();
    recognition.lang =
      language || globalThis.navigator?.language || "en-GB";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    let settled = false;
    const timer = setTimeout(() => {
      settle(() => reject(new Error("I did not hear anything. Tap the microphone and try again.")));
    }, timeoutMs);

    function settle(finish) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        recognition.stop();
      } catch (error) {
        // Already stopped: nothing to do.
      }
      finish();
    }

    recognition.onresult = (event) => {
      const said = Array.from(event.results || [])
        .map((result) => result?.[0]?.transcript || "")
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

      if (!said) {
        settle(() => reject(new Error("I did not hear anything. Tap the microphone and ask again.")));
        return;
      }

      settle(() => resolve(said));
    };

    recognition.onerror = (event) => {
      const message = BROWSER_ERRORS[event?.error];
      if (message === "") return; // The traveler stopped it themselves.
      settle(() =>
        reject(
          new Error(
            message || `The microphone failed (${event?.error || "unknown"}). Tap it and try again.`
          )
        )
      );
    };

    recognition.onend = () => {
      settle(() => reject(new Error("I did not hear anything. Tap the microphone and ask again.")));
    };

    try {
      recognition.start();
    } catch (error) {
      settle(() => reject(new Error("The microphone is already listening. Try again in a moment.")));
    }
  });
}

/**
 * Reads a recording the app just made and returns it as base64, ready to send
 * to the backend for speech to text.
 */
export async function readRecordedAudio(uri) {
  if (!uri) throw new Error("Nothing was recorded. Tap the microphone and try again.");

  if (Platform.OS === "web") {
    const response = await fetch(uri);
    const blob = await response.blob();
    const bytes = new Uint8Array(await blob.arrayBuffer());

    return { audio: toBase64(bytes), mimeType: blob.type || "audio/webm" };
  }

  // eslint-disable-next-line global-require
  const { File } = require("expo-file-system");
  const file = new File(uri);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const extension = String(uri).split(".").pop()?.toLowerCase() || "";

  const mimeType =
    extension === "wav"
      ? "audio/wav"
      : extension === "caf"
        ? "audio/x-caf"
        : extension === "3gp"
          ? "audio/3gpp"
          : "audio/m4a";

  return { audio: toBase64(bytes), mimeType };
}
