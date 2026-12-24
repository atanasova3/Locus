// Trip planning prompts
function list(x) {
  return Array.isArray(x) ? x.join(", ") : x;
}

function travelInfo(a) {
  const travel = a.travel && typeof a.travel === "object" ? a.travel : null;
  const fallbackMode = Array.isArray(a.transport) ? a.transport[0] : a.transport;
  const mode = String(travel?.mode || fallbackMode || "flight").toLowerCase();
  const journey = (leg) => {
    if (!leg) return "";
    if (leg.booked) {
      const times = [
        leg.departTime ? `departs ${leg.departTime}` : "",
        leg.arriveTime ? `arrives ${leg.arriveTime}` : "",
      ].filter(Boolean);
      return times.length
        ? `already booked, ${times.join(", ")} (local times)`
        : "already booked, times not given";
    }
    return "not booked yet - recommend the best ticket and times to book";
  };

  return {
    origin: typeof travel?.origin === "string" ? travel.origin.trim() : "",
    mode,
    outbound: journey(travel?.outbound),
    inbound: journey(travel?.inbound),
    specifications:
      (typeof travel?.specifications === "string" && travel.specifications.trim()) ||
      a.specifications ||
      "",
  };
}

function profileLines(a) {
  const travel = travelInfo(a);

  return [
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
    ["Travelling from (home town)", travel.origin],
    ["Journey to the destination", travel.outbound],
    ["Journey back home", travel.inbound],
    ["Traveler's own specifications", travel.specifications],
  ]
    .filter(
      ([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)
    )
    .map(([label, v]) => `- ${label}: ${v}`)
    .join("\n");
}

function paceRules(a) {
  const pace = String(list(a.pace) || "Balanced");
  return {
    pace,
    stopsPerDay: /relax/i.test(pace)
      ? "2-3 sightseeing stops"
      : /pack/i.test(pace)
        ? "5-6 sightseeing stops"
        : "3-4 sightseeing stops",
    restLength: /relax/i.test(pace)
      ? "a long rest of 60-90 minutes"
      : /pack/i.test(pace)
        ? "one short coffee break of 15-20 minutes"
        : "a rest of 30-45 minutes",
  };
}

function buildPrompt(a, opts = {}) {
  const totalDays = a.days || 3;
  const { from, to, base } = opts;
  const chunk = Number.isInteger(from) && Number.isInteger(to);
  const dayCount = chunk ? to - from + 1 : totalDays;
  const { pace, stopsPerDay, restLength } = paceRules(a);
  const travel = travelInfo(a);

  const dayNumbers = Array.from({ length: dayCount }, (_, i) => from + i);
  const dayList = dayNumbers.join(" and ");
  const task = chunk
    ? `Write day${dayCount > 1 ? "s " + dayList : " " + from} of a ${totalDays}-day trip: exactly ${dayCount} day${dayCount > 1 ? "s" : ""}, numbered ${dayNumbers.join(", ")}. Other requests write the other days, so return only day${dayCount > 1 ? "s " + dayList : " " + from}.\n` +
      `Treat day ${dayList} as the real position in the trip: choose different parts of the base city or region than the other days. Day 1 must follow the arrival journey from the traveler's home town, the middle days are the fullest, and the last day must follow the return journey home.`
    : `Build a complete plan for exactly ${totalDays} days, starting with the journey from the traveler's home town and ending with the journey back home.`;

  const baseLine = base
    ? `\nBASE (fixed for the whole trip, do not change it): ${base}. Every full day starts and ends at the accommodation there (the first day starts on the way there and the last day ends on the way home), and every stop must be reachable within the city or as a realistic day trip.`
    : `\nThe destination is a country, not a city: choose ONE base city or region as the home base (and the hotel area) and keep each day's stops close together so the travel times are realistic.`;

  const journeyRules = travel.origin
    ? `\nTHE JOURNEY TO AND FROM THE DESTINATION (hard requirements):
- The trip starts at the traveler's home in ${travel.origin}, NOT at the hotel. Day 1 opens with waking up at home, leaving home, getting to the departure point, the ${travel.mode} journey${travel.outbound ? ` (${travel.outbound})` : ""}, the arrival, and the transfer from the arrival point to the hotel with the real travel minutes and mode, then check-in.
- Plan the rest of day 1 strictly from the calculated arrival time at the hotel: lunch and 2\u20133 light stops if several hours remain before dinner, a single nearby stop if about 3 hours remain, and nothing but check-in, a nearby dinner and bed if the traveler reaches the hotel after 18:00. Never place sightseeing before the arrival.
- Every day that moves to another town must contain its own travel items: departure time, mode, travel minutes and arrival time, with the stops of that day fitted after the arrival.
- The last day ends at home: check out, transfer to the departure point, the ${travel.mode === "car" ? "drive" : travel.mode} journey${travel.inbound ? ` (${travel.inbound})` : ""}, and arrival back in ${travel.origin}. Put no sightseeing after the departure of the return journey; if it is not booked yet, state the departure and arrival times the traveler should book.`
    : "";

  const itemShape = `{"time":"07:30 AM","title":"Wake up","description":"string","lat":41.8902,"lng":12.4922}`;
  const shape = chunk
    ? `{"days":[${dayNumbers
        .map((n) => `{"day":${n},"town":"string","items":[${itemShape}]}`)
        .join(",")}]}`
    : `{"title":"string","destination":"string","days":[{"day":1,"town":"string","items":[${itemShape}]}]}`;

  return `You are a meticulous travel planner writing a practical, hour-by-hour trip plan.

TRAVELER PROFILE:
${profileLines(a)}

TASK:
${task}${baseLine}${journeyRules}
Every day must be filled out in full detail, in chronological order, from waking up to going to bed.

EVERY DAY MUST CONTAIN THESE STEPS, IN THIS ORDER (on the first day the journey and the arrival replace steps 1-3, with breakfast at home or on the way; on the last day the return journey replaces everything after dinner, as described above):
1. Wake up - the exact time, calculated backwards from the first sightseeing stop, including breakfast and the travel time to that stop.
2. Breakfast - say clearly whether it is the hotel breakfast (and in which hotel area/neighbourhood) or a named nearby cafe, bakery or market, with one concrete thing to order. Keep it consistent with the budget.
3. Leave the hotel - the exact departure time, the transport mode and the real travel time to the first sightseeing stop (e.g. "18 min walk", "9 min metro line M2").
4. Morning sightseeing - what to look at or do at each place, tied to the traveler's chosen interests, and how long to spend there (e.g. "45 min inside, skip the queue on the north side").
5. Travel between stops - a separate line stating the minutes and the mode between consecutive places, so the plan is walkable and the times add up.
6. Lunch - a specific named restaurant, cafe, market hall or street-food spot near the morning stops, with a dish idea and a rough price that matches the budget.
7. Afternoon sightseeing - more stops tied to the interests, with what to see and how long it takes.
8. Rest - ${restLength}, and say exactly where to rest (hotel room, a named park, a named cafe with a view). Place it where the day is naturally tiring.
9. Late afternoon - one more stop, a viewpoint, a market, or free time to wander, chosen from the interests.
10. Dinner - a named restaurant with cuisine/dish suggestions near the last stop of the day, priced to the budget; if the accommodation includes dinner, say so instead.
11. Wind down / bed - the bedtime, calculated from the next day's wake up time, plus one practical note (lay out clothes, charge phone, buy tickets online).

RULES:
- Times must be chronological, realistic and must never overlap: departure time + travel time = arrival time of the next stop. State the travel minutes on every move.
- Each day object also has a "town" field: the real city or town where that day's stops are (the home base city, or the town of a day trip).
- Adapt the day to the pace (${pace}): ${stopsPerDay} per day and ${restLength}; with a packed pace keep meals quick and close together, with a relaxed pace leave gaps and long meals.
- Match every choice strictly: travel style, budget, transport, accommodation, interests, pace and priority. Never include anything listed under "Things to avoid".
- The traveler's own specifications (city, booked hotel, terminal, luggage) are hard requirements: build the days around them and never contradict or replace them.
- Booked outbound and return times are fixed: the first and last day must be built backwards and forwards from them, and the traveler can never be sightseeing while travelling.
- Use real, existing places with real coordinates. For wake up, hotel breakfast and bedtime items, reuse the coordinates of the accommodation area.
- Descriptions must be specific and useful (1-3 sentences): name the place, what to see or eat, how long it takes, and the travel time/mode to the next step. No generic filler like "explore the city".

Respond ONLY with a raw JSON object. No explanations, no markdown code blocks.

JSON format:
${shape}

Give 11-14 items per day (8-14 on the first and last day when the journey takes most of it), each with a short title (max 8 words) and the detailed description. Use the time format "07:30 AM".`;
}

function basePrompt(a) {
  return `You are a travel planner. Pick ONE home base for this trip (a city, or a city plus its region) and the neighbourhood where the traveler should stay, so that the days are practical and the requested cities/interests are covered.

TRAVELER PROFILE:
${profileLines(a)}

Respond ONLY with a raw JSON object, no markdown: {"base":"City, Region, Country","hotelArea":"neighbourhood and why it fits"}`;
}

module.exports = { list, travelInfo, profileLines, paceRules, buildPrompt, basePrompt };
