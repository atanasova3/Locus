import { apiUrl, authHeaders, responseError } from "./http";

const readError = (res) => responseError(res, "Server error");

const GENERATE_TIMEOUT_MS = 6 * 60 * 1000;

export async function generateTrip(answers) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GENERATE_TIMEOUT_MS);

  let res;
  try {
    res = await fetch(apiUrl("/api/trips/generate"), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify({ answers }),
      signal: controller.signal,
    });
  } catch (e) {
    if (controller.signal.aborted) {
      throw new Error("Planning the trip took too long. Please try again.");
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) throw await readError(res);

  const data = await res.json();
  return data.trip;
}

function localNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export async function chatAboutTrip({ trip, message, mode = "ask", history = [] }) {
  const res = await fetch(apiUrl("/api/trips/chat"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeaders()) },
    body: JSON.stringify({ trip, message, mode, history, now: localNow() }),
  });

  if (!res.ok) throw await readError(res);

  return res.json();
}

export async function chatAboutTripStream({ trip, message, history = [], onDelta, voice = false }) {
  const res = await fetch(apiUrl("/api/trips/chat/stream"), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/plain", ...(await authHeaders()) },
    body: JSON.stringify({ trip, message, history, voice, now: localNow() }),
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
