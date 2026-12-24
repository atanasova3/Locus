import { apiUrl, authHeaders, responseError } from "./http";

const SPEAK_TIMEOUT_MS = 20000;
const TRANSCRIBE_TIMEOUT_MS = 30000;

async function postVoice(path, payload, timeoutMs, timeoutMessage) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(apiUrl(path), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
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

export async function transcribeSpeech(audio, mimeType = "audio/m4a") {
  const res = await postVoice(
    "/api/voice/transcribe",
    { audio, mimeType },
    TRANSCRIBE_TIMEOUT_MS,
    "Listening to your question took too long. Tap the microphone and try again."
  );

  if (!res.ok) throw await responseError(res, "Could not hear the question");
  const body = await res.json().catch(() => null);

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

  if (!res.ok) throw await responseError(res, "Could not read the text out");
  const body = await res.json().catch(() => null);

  if (!body?.audioUrl) throw new Error("The server sent no audio back.");

  return body.audioUrl;
}
