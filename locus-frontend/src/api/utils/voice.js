import { API_BASE_URL } from "../config/api";

const BASE_URL = API_BASE_URL.replace(/\/+$/, "");

/**
 * Asks the backend to read the text out with ElevenLabs and returns the URL of
 * the generated MP3. The API key stays on the server.
 */
/**
 * Sends a recorded question to the backend and returns the words that were said.
 * The ElevenLabs key stays on the server.
 */
export async function transcribeSpeech(audio, mimeType = "audio/m4a") {
  const res = await fetch(`${BASE_URL}/api/voice/transcribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ audio, mimeType }),
  });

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
  const res = await fetch(`${BASE_URL}/api/voice/speak`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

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
