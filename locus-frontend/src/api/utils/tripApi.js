const API_URL = process.env.EXPO_PUBLIC_API_URL;

async function readError(res) {
  const body = await res.json().catch(() => null);
  return new Error(
    body?.detail ? `Server error ${res.status}: ${body.detail}` : `Server error ${res.status}`
  );
}

export async function generateTrip(answers) {
  const res = await fetch(`${API_URL}/api/trips/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers }),
  });

  if (!res.ok) throw await readError(res);

  const data = await res.json();
  return data.trip;
}

export async function chatAboutTrip({ trip, message, mode = "ask", history = [] }) {
  const res = await fetch(`${API_URL}/api/trips/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trip, message, mode, history }),
  });

  if (!res.ok) throw await readError(res);

  return res.json();
}
