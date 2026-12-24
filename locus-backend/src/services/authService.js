const crypto = require("crypto");
const {
  hasSupabaseCredentials,
  supabaseAdminClient,
  supabaseServiceRoleKey,
  sessionClient,
} = require("../config/supabase");
const { sendVerificationCode } = require("./emailService");
const { httpError } = require("../utils/httpError");

const CODE_LENGTH = 4;
const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS_PER_EMAIL = 5;
const SEND_WINDOW_MS = 60 * 60 * 1000;

// Pending sign-ups by id
const pending = new Map();
// Sends per email
const emailSends = new Map();

function assertSupabaseReady() {
  if (!hasSupabaseCredentials)
    throw httpError("Supabase URL or key is not defined in environment variables", 500);
  // Creating confirmed users needs the secret key
  if (!supabaseServiceRoleKey) throw httpError("SUPABASE_SECRET_KEY is not set on the server", 500);
}

function mapStatusCode(message) {
  if (/already (?:been )?registered|already exists/i.test(message)) return 409;
  if (/rate limit/i.test(message)) return 429;
  return 400;
}

async function createConfirmedUser({ username, email, password }) {
  const { data, error } = await supabaseAdminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username },
  });

  if (error) {
    const status = mapStatusCode(error.message);
    throw httpError(
      status === 409 ? "This email already has an account. Log in instead." : error.message,
      status
    );
  }
  return data.user;
}

async function signIn(email, password) {
  const { data, error } = await sessionClient().auth.signInWithPassword({ email, password });
  if (error) throw httpError(error.message, 401);
  return data;
}

// Only what the app needs to restore the session
function sessionTokens(session) {
  return session
    ? {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: session.expires_at,
      }
    : null;
}

function hashCode(code) {
  return crypto.createHash("sha256").update(code).digest("hex");
}

function newCode() {
  return String(crypto.randomInt(0, 10 ** CODE_LENGTH)).padStart(CODE_LENGTH, "0");
}

function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

function cleanup() {
  const now = Date.now();
  for (const [id, entry] of pending) {
    if (entry.expiresAt < now) pending.delete(id);
  }
  for (const [email, log] of emailSends) {
    if (now - log.firstAt > SEND_WINDOW_MS) emailSends.delete(email);
  }
}

// Per-email limits
function checkEmailQuota(email) {
  const now = Date.now();
  const log = emailSends.get(email);
  if (!log) return;

  const wait = RESEND_COOLDOWN_MS - (now - log.lastAt);
  if (wait > 0) {
    throw httpError(
      `Please wait ${Math.ceil(wait / 1000)} seconds before asking for a new code.`,
      429
    );
  }
  if (log.count >= MAX_SENDS_PER_EMAIL) {
    throw httpError("Too many codes were sent to this email. Try again in an hour.", 429);
  }
}

function countSend(email) {
  const now = Date.now();
  const log = emailSends.get(email) || { count: 0, firstAt: now };
  log.count += 1;
  log.lastAt = now;
  emailSends.set(email, log);
}

async function sendCode(entry) {
  checkEmailQuota(entry.email);
  const code = newCode();
  await sendVerificationCode(entry.email, code);
  countSend(entry.email);
  entry.codeHash = hashCode(code);
  entry.expiresAt = Date.now() + CODE_TTL_MS;
}

function findPending(registrationId) {
  const entry = pending.get(String(registrationId || ""));
  if (!entry || entry.expiresAt < Date.now()) {
    throw httpError("Your sign-up has expired. Please register again.", 410);
  }
  return entry;
}

async function startRegistration({ username, email, password }) {
  assertSupabaseReady();
  cleanup();

  const address = normalizeEmail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    throw httpError("Please enter a valid email address.", 400);
  }
  if (String(password).length < 6) {
    throw httpError("The password must be at least 6 characters.", 400);
  }

  // Own entry per attempt
  const registrationId = crypto.randomUUID();
  const entry = { email: address, username, password, attempts: 0 };
  await sendCode(entry);
  pending.set(registrationId, entry);

  return { message: "Verification code sent", email: address, registrationId };
}

async function resendRegistrationCode({ registrationId }) {
  cleanup();
  const entry = findPending(registrationId);

  await sendCode(entry);
  return { message: "A new code was sent", email: entry.email };
}

async function verifyRegistration({ registrationId, code }) {
  assertSupabaseReady();
  const entry = findPending(registrationId);

  if (entry.attempts >= MAX_ATTEMPTS) {
    throw httpError("Too many wrong codes. Please register again.", 429);
  }

  const given = Buffer.from(hashCode(String(code || "")));
  const expected = Buffer.from(entry.codeHash);
  if (!crypto.timingSafeEqual(given, expected)) {
    entry.attempts += 1;
    throw httpError("The code is not correct.", 400);
  }

  const user = await createConfirmedUser(entry);

  // Drop every attempt for this email
  for (const [id, other] of pending) {
    if (other.email === entry.email) pending.delete(id);
  }

  const { session } = await signIn(entry.email, entry.password);
  return { message: "User registered successfully", user, session: sessionTokens(session) };
}

async function loginUser({ email, password }) {
  if (!hasSupabaseCredentials)
    throw httpError("Supabase URL or key is not defined in environment variables", 500);
  const { user, session } = await signIn(normalizeEmail(email), password);
  return { message: "User logged in successfully", user, session: sessionTokens(session) };
}

module.exports = {
  startRegistration,
  resendRegistrationCode,
  verifyRegistration,
  loginUser,
};
