const { supabaseAdminClient } = require("../config/supabase");
const { sendError, httpError } = require("../utils/httpError");

const TOKEN_TTL_MS = 60 * 1000;
const MAX_TOKENS = 1000;
const verified = new Map();

function tokenOf(req) {
  const header = String(req.get("authorization") || "");
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
}

// Supabase user behind a token, cached for a minute
async function userForToken(token, check = (t) => supabaseAdminClient.auth.getUser(t)) {
  const hit = verified.get(token);
  if (hit && Date.now() - hit.at < TOKEN_TTL_MS) return hit.user;

  const { data, error } = await check(token);
  if (error || !data?.user?.id) return null;

  while (verified.size >= MAX_TOKENS) verified.delete(verified.keys().next().value);
  verified.set(token, { at: Date.now(), user: data.user });
  return data.user;
}

// Rejects requests without a valid session
function requireUser(options = {}) {
  return async (req, res, next) => {
    try {
      if (!supabaseAdminClient && !options.check)
        throw httpError("Supabase is not configured on the server.", 503);
      const token = tokenOf(req);
      if (!token) throw httpError("Sign in to use this feature.", 401);
      const user = await userForToken(token, options.check);
      if (!user) throw httpError("Your session has expired. Sign in again.", 401);
      req.user = user;
      next();
    } catch (error) {
      sendError(res, error, { label: "AUTH:", message: error.message });
    }
  };
}

module.exports = { requireUser, tokenOf, userForToken, _verified: verified };
