const MODEL = process.env.LLM_MODEL;

function buildPrompt(a) {
  const list = (x) => (Array.isArray(x) ? x.join(", ") : x);

  const lines = [
    ["Destination country", a.destination],
    ["Check-in date", a.checkIn],
    ["Check-out date", a.checkOut],
    ["Number of days", a.days],
    ["Adults", a.adults],
    ["Children", a.children],
    ["Rooms", a.rooms],
    ["Travel style", list(a.style)],
    ["Total budget (EUR)", list(a.budget)],
    ["Transport", list(a.transport)],
    ["Accommodation", list(a.accommodation)],
    ["Interests", list(a.interests)],
    ["Preferred pace", list(a.pace)],
    ["Things to avoid", list(a.avoid)],
    ["Most important to the traveler", a.priority],
  ]
    .filter(
      ([, v]) =>
        v !== undefined &&
        v !== null &&
        v !== "" &&
        !(Array.isArray(v) && v.length === 0)
    )
    .map(([label, v]) => `- ${label}: ${v}`)
    .join("\n");

  return `Create a travel itinerary based ONLY on these traveler choices:
${lines}

The itinerary must have exactly ${a.days || 3} days.
The destination is a country: pick one base city or region and keep each day's stops close together so travel is realistic.
Follow every choice strictly. Do not include anything listed under "Things to avoid". Match stops to the interests, budget and accommodation.
Adapt the number of stops per day to the pace: Relaxed 3-4, Balanced 4-5, Packed with activities 6.

You must respond ONLY with a raw JSON object. No explanations, no markdown code blocks.

Expected JSON format:
{"title":"string","destination":"string","days":[{"day":1,"items":[{"time":"09:00 AM","title":"Colosseum","description":"short description","lat":41.8902,"lng":12.4922}]}]}
Use real places and real coordinates.`;
}

function extractJson(text) {
  const clean = (text || "")
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/```json|```/g, "")
    .trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Model returned no JSON");
  return JSON.parse(clean.slice(start, end + 1));
}

async function generateTrip(answers) {
  if (!process.env.LLM_KEY || !process.env.LLM_URL || !MODEL) {
    throw new Error("LLM_URL, LLM_KEY or LLM_MODEL missing in .env");
  }

  const res = await fetch(process.env.LLM_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.LLM_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: buildPrompt(answers) }],
      max_tokens: 20000,
      temperature: 0.2,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    throw new Error(`LLM error ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();
  const msg = data.choices?.[0]?.message;
  const finishReason = data.choices?.[0]?.finish_reason;

  if (finishReason === "length") {
    throw new Error(
      `Model output was cut off before the JSON was complete (finish_reason=length). ` +
        `The reasoning model spends part of max_tokens on hidden reasoning; raise max_tokens or request fewer days.`
    );
  }
console.log("MODEL USED:", data.model);
console.log("FINISH REASON:", data.choices?.[0]?.finish_reason);
console.log("RAW CONTENT:", JSON.stringify(msg?.content)?.slice(0, 800));
console.log("HAS REASONING:", !!msg?.reasoning);

const trip = extractJson(msg?.content);

  if (!Array.isArray(trip.days) || trip.days.length === 0) {
    throw new Error("Invalid trip format");
  }

  trip.days = trip.days.slice(0, answers.days || 7);

  const letters = ["S", "M", "T", "W", "T", "F", "S"];
  const start = answers.checkIn
  ? new Date(answers.checkIn + "T00:00:00")
  : new Date();
  trip.days = trip.days.map((d, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    return {
      ...d,
      id: i + 1,
      date: String(date.getDate()),
      weekday: letters[date.getDay()],
    };
  });
  return trip;
}

module.exports = { generateTrip };