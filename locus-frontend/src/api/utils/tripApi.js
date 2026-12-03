import { API_BASE_URL } from "../config/api";

const BASE_URL = API_BASE_URL.replace(/\/+$/, "");

async function readError(res) {
  const body = await res.json().catch(() => null);
  return new Error(
    body?.detail ? `Server error ${res.status}: ${body.detail}` : `Server error ${res.status}`
  );
}

export async function generateTrip(answers) {
  const res = await fetch(`${BASE_URL}/api/trips/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers }),
  });

  if (!res.ok) throw await readError(res);

  const data = await res.json();
  return data.trip;
}

export async function chatAboutTrip({ trip, message, mode = "ask", history = [] }) {
  const res = await fetch(`${BASE_URL}/api/trips/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trip, message, mode, history }),
  });

  if (!res.ok) throw await readError(res);

  return res.json();
}

/**
 * Asks a question and hands every piece of the answer to onDelta as it arrives,
 * so the chat fills in while the model is still writing.
 * Falls back to waiting for the whole text where the platform has no streaming
 * response body.
 */
export async function chatAboutTripStream({ trip, message, history = [], onDelta }) {
  const res = await fetch(`${BASE_URL}/api/trips/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/plain" },
    body: JSON.stringify({ trip, message, history }),
  });

  if (!res.ok) throw await readError(res);

  if (!res.body || typeof res.body.getReader !== "function") {
    const text = await res.text();
    if (text) onDelta?.(text);
    return text;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    if (!chunk) continue;

    full += chunk;
    onDelta?.(chunk);
  }

  full += decoder.decode();

  return full;
}
