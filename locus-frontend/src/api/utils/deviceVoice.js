import { Platform } from "react-native";
import * as Speech from "expo-speech";

// Device voice

function bestWebVoice() {
  const voices = globalThis.speechSynthesis?.getVoices?.() || [];
  const english = voices.filter((v) => /^en(-|_|$)/i.test(v.lang));
  return (
    english.find((v) => /natural|neural|online/i.test(v.name)) ||
    english.find((v) => /google/i.test(v.name)) ||
    english.find((v) => /en-GB/i.test(v.lang)) ||
    english[0] ||
    null
  );
}

export function speakWithDevice(text) {
  const words = String(text || "").trim();
  if (!words) return Promise.resolve();

  if (Platform.OS === "web") {
    const synth = globalThis.speechSynthesis;
    const Utterance = globalThis.SpeechSynthesisUtterance;
    if (!synth || !Utterance) return Promise.reject(new Error("This browser cannot speak."));

    return new Promise((resolve) => {
      synth.cancel();
      const utterance = new Utterance(words);
      const voice = bestWebVoice();
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang || "en-GB";
      utterance.rate = 1;
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      synth.speak(utterance);
    });
  }

  return new Promise((resolve) => {
    Speech.stop();
    Speech.speak(words, {
      language: "en-GB",
      rate: 1,
      onDone: resolve,
      onStopped: resolve,
      onError: resolve,
    });
  });
}

export function stopDeviceVoice() {
  if (Platform.OS === "web") {
    globalThis.speechSynthesis?.cancel?.();
    return;
  }
  Speech.stop();
}
