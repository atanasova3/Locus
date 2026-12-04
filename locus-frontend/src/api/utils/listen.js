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

export function browserCanRecord() {
  if (Platform.OS !== "web") return false;
  return Boolean(
    globalThis.navigator?.mediaDevices?.getUserMedia &&
      globalThis.MediaRecorder &&
      (globalThis.AudioContext || globalThis.webkitAudioContext)
  );
}

function blobToBase64(blob) {
  return blob.arrayBuffer().then((buffer) => toBase64(new Uint8Array(buffer)));
}

/**
 * Records the question in the browser and stops by itself once the traveler
 * has finished talking, so one tap is enough, like with the browser's own
 * recognition. The recording is then transcribed on the server, which detects
 * the language by itself (the browser only understands the language it is set to).
 *
 * Returns { promise, stop }: promise resolves with { audio, mimeType };
 * stop() ends the recording early and sends what was said.
 */
export function recordUntilSilence({
  maxMs = 15000,
  noSpeechMs = 8000,
  silenceMs = 1300,
} = {}) {
  let stopNow = () => {};

  const promise = new Promise(async (resolve, reject) => {
    let stream;
    let context;
    let recorder;
    let timer;
    let finished = false;

    const cleanup = () => {
      clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
      context?.close().catch(() => {});
    };

    const fail = (message) => {
      if (finished) return;
      finished = true;
      try {
        if (recorder && recorder.state !== "inactive") recorder.stop();
      } catch (error) {
        // Already stopped.
      }
      cleanup();
      reject(new Error(message));
    };

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (error) {
      fail(
        error?.name === "NotFoundError"
          ? "No microphone was found on this device."
          : "The browser blocked the microphone. Allow it in the address bar, then tap the microphone again."
      );
      return;
    }

    const type = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"].find(
      (candidate) => globalThis.MediaRecorder.isTypeSupported?.(candidate)
    );
    recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks = [];
    let heardSpeech = false;

    recorder.ondataavailable = (event) => {
      if (event.data?.size) chunks.push(event.data);
    };
    recorder.onstop = async () => {
      cleanup();
      if (finished) return;
      finished = true;
      if (!heardSpeech || !chunks.length) {
        reject(new Error("I did not hear anything. Tap the microphone and try again."));
        return;
      }
      const blob = new Blob(chunks, { type: recorder.mimeType || type || "audio/webm" });
      resolve({ audio: await blobToBase64(blob), mimeType: blob.type || "audio/webm" });
    };

    stopNow = () => {
      if (recorder.state !== "inactive") recorder.stop();
    };

    // Loudness meter: the first moment is used to learn the room's noise, then
    // speech is anything clearly louder and a pause of silenceMs ends the turn.
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    context = new Context();
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);

    const started = Date.now();
    let noise = 0;
    let noiseFrames = 0;
    let loudFrames = 0;
    let lastVoiceAt = 0;

    recorder.start(250);

    timer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (let i = 0; i < samples.length; i += 1) sum += samples[i] * samples[i];
      const level = Math.sqrt(sum / samples.length);
      const elapsed = Date.now() - started;

      if (elapsed < 300) {
        noise = (noise * noiseFrames + level) / (noiseFrames + 1);
        noiseFrames += 1;
        return;
      }

      const threshold = Math.max(0.012, noise * 3);
      if (level > threshold) {
        loudFrames += 1;
        if (loudFrames >= 2) {
          heardSpeech = true;
          lastVoiceAt = Date.now();
        }
      } else {
        loudFrames = 0;
      }

      if (heardSpeech && Date.now() - lastVoiceAt > silenceMs) stopNow();
      else if (!heardSpeech && elapsed > noSpeechMs) stopNow();
      else if (elapsed > maxMs) stopNow();
    }, 100);
  });

  return { promise, stop: () => stopNow() };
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
