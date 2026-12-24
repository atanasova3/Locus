// Model JSON parsing
function extractJson(text) {
  const clean = (text || "")
    .replace(/<think[\s\S]*?<\/think>/g, "")
    .replace(/```json|```/g, "")
    .trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Model returned no JSON");

  const body = clean.slice(start, end + 1);
  try {
    return JSON.parse(body);
  } catch (e) {
    const repaired = repairJson(body);
    if (!repaired) throw e;
    return repaired;
  }
}

// Cut back to the last whole object
function repairJson(body) {
  for (let cutIndex = body.length; cutIndex > 1; cutIndex = body.lastIndexOf("},{", cutIndex - 4)) {
    if (cutIndex === -1) return null;
    const closed = closeContainers(body.slice(0, cutIndex));
    if (!closed) continue;
    try {
      return JSON.parse(closed);
    } catch (e) {
      // try a shorter cut
    }
  }
  return null;
}

function closeContainers(text) {
  const stack = [];
  let inString = false;
  let escaped = false;

  for (const ch of text) {
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{" || ch === "[") stack.push(ch);
    else if (ch === "}" || ch === "]") {
      const open = stack.pop();
      if ((ch === "}" && open !== "{") || (ch === "]" && open !== "[")) return null;
    }
  }

  let out = text;
  if (inString) out += '"';
  while (stack.length) out += stack.pop() === "{" ? "}" : "]";
  return out;
}

module.exports = { extractJson, repairJson, closeContainers };
