import { API_BASE_URL } from "../config/api";

const BASE_URL = API_BASE_URL.replace(/\/+$/, "");

// A voice request that never comes back used to leave the guide spinning on
// "loading" forever. Give up after a while so the traveler sees an error and
// can tap again.
const SPEAK_TIMEOUT_MS = 20000;
const TRANSCRIBE_TIMEOUT_MS = 30000;

async function postVoice(path, payload, timeoutMs, timeoutMessage) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (e) {
    if (e?.name === "AbortError") throw new Error(timeoutMessage);
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Asks the backend to read the text out with ElevenLabs and returns the URL of
 * the generated MP3. The API key stays on the server.
 */
/**
 * Sends a recorded question to the backend and returns the words that were said.
 * The ElevenLabs key stays on the server.
 */
export async function transcribeSpeech(audio, mimeType = "audio/m4a") {
  const res = await postVoice(
    "/api/voice/transcribe",
    { audio, mimeType },
    TRANSCRIBE_TIMEOUT_MS,
    "Listening to your question took too long. Tap the microphone and try again."
  );

  const body = await res.json().catch(() => null);

  if (!res.ok) {
    const error = new Error(
      body?.detail || body?.error || `Could not hear the question (${res.status}).`
    );
    error.code = body?.code || null;
    error.status = res.status;
    throw error;
  }

  const text = String(body?.text || "").trim();
  if (!text) throw new Error("I could not hear any words. Tap the microphone and ask again.");

  return text;
}

export async function fetchSpeechUrl(text) {
  const res = await postVoice(
    "/api/voice/speak",
    { text },
    SPEAK_TIMEOUT_MS,
    "Reading this out took too long. Tap the audio button to try again."
  );

  const body = await res.json().catch(() => null);

  if (!res.ok) {
    const error = new Error(
      body?.detail || body?.error || `Could not read the text out (${res.status}).`
    );
    error.code = body?.code || null;
    error.status = res.status;
    throw error;
  }

  if (!body?.audioUrl) throw new Error("The server sent no audio back.");

  return body.audioUrl;
}
