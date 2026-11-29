const API_URL = process.env.EXPO_PUBLIC_API_URL;

export async function generateTrip(answers) {
  const res = await fetch(`${API_URL}/api/trips/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers }),
  });

  if (!res.ok) {
    throw new Error(`Server error ${res.status}`);
  }

  const data = await res.json();
  return data.trip;
}