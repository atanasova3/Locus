const {
  hasSupabaseCredentials,
  supabaseAdminClient,
  supabaseAuthClient,
  supabaseServiceRoleKey,
} = require("../config/supabase");
const crypto = require("crypto");
const { sendVerificationCode } = require("./emailService");

const CODE_LENGTH = 4;
const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS = 5;

// Pending sign-ups
const pending = new Map();

function assertSupabaseReady() {
  if (!hasSupabaseCredentials) {
    const error = new Error(
      "Supabase URL or key is not defined in environment variables"
    );

    error.statusCode = 500;

    throw error;
  }
}

function mapStatusCode(message) {
  if (/already (?:been )?registered|already exists/i.test(message)) {
    return 409;
  }

  if (/rate limit/i.test(message)) {
    return 429;
  }

  return 400;
}

async function registerUser({ username, email, password }) {
  assertSupabaseReady();

  const payload = {
    email,
    password,
    options: {
      data: {
        username,
      },
    },
  };

  const { data, error } = supabaseServiceRoleKey
    ? await supabaseAdminClient.auth.admin.createUser({
        email: payload.email,
        password: payload.password,
        email_confirm: true,
        user_metadata: payload.options.data,
      })
    : await supabaseAuthClient.auth.signUp(payload);

  if (error) {
    const mappedError = new Error(error.message);
    mappedError.statusCode = mapStatusCode(error.message);

    throw mappedError;
  }

  return {
    message: "User registered successfully",
    user: data.user,
  };
}

function httpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function hashCode(code) {
  return crypto.createHash("sha256").update(code).digest("hex");
}

function newCode() {
  return String(crypto.randomInt(0, 10 ** CODE_LENGTH)).padStart(CODE_LENGTH, "0");
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function cleanupPending() {
  const now = Date.now();
  for (const [email, entry] of pending) {
    if (entry.expiresAt < now) pending.delete(email);
  }
}

async function sendCode(email, entry) {
  const code = newCode();
  await sendVerificationCode(email, code);
  entry.codeHash = hashCode(code);
  entry.expiresAt = Date.now() + CODE_TTL_MS;
  entry.lastSentAt = Date.now();
  entry.sends += 1;
  entry.attempts = 0;
}

async function startRegistration({ username, email, password }) {
  assertSupabaseReady();
  cleanupPending();

  const address = normalizeEmail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    throw httpError("Please enter a valid email address.", 400);
  }
  if (String(password).length < 6) {
    throw httpError("The password must be at least 6 characters.", 400);
  }

  const existing = pending.get(address);
  if (existing && Date.now() - existing.lastSentAt < RESEND_COOLDOWN_MS) {
    Object.assign(existing, { username, password });
    return { message: "Verification code already sent", email: address };
  }

  const entry = { username, password, sends: 0, attempts: 0 };
  await sendCode(address, entry);
  pending.set(address, entry);

  return { message: "Verification code sent", email: address };
}

async function resendRegistrationCode({ email }) {
  cleanupPending();
  const address = normalizeEmail(email);
  const entry = pending.get(address);

  if (!entry) {
    throw httpError("Your sign-up has expired. Please register again.", 410);
  }

  const wait = RESEND_COOLDOWN_MS - (Date.now() - entry.lastSentAt);
  if (wait > 0) {
    throw httpError(`Please wait ${Math.ceil(wait / 1000)} seconds before asking for a new code.`, 429);
  }
  if (entry.sends >= MAX_SENDS) {
    pending.delete(address);
    throw httpError("Too many codes were sent. Please register again.", 429);
  }

  await sendCode(address, entry);
  return { message: "A new code was sent", email: address };
}

async function verifyRegistration({ email, code }) {
  assertSupabaseReady();
  const address = normalizeEmail(email);
  const entry = pending.get(address);

  if (!entry || entry.expiresAt < Date.now()) {
    throw httpError("The code has expired. Ask for a new one.", 410);
  }
  if (entry.attempts >= MAX_ATTEMPTS) {
    throw httpError("Too many wrong codes. Ask for a new one.", 429);
  }

  const given = Buffer.from(hashCode(String(code || "")));
  const expected = Buffer.from(entry.codeHash);
  if (!crypto.timingSafeEqual(given, expected)) {
    entry.attempts += 1;
    throw httpError("The code is not correct.", 400);
  }

  const result = await registerUser({
    username: entry.username,
    email: address,
    password: entry.password,
  });
  pending.delete(address);

  return result;
}

async function loginUser({ email, password }) {
  assertSupabaseReady();

  const { data, error } = await supabaseAuthClient.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    const mappedError = new Error(error.message);
    mappedError.statusCode = 401;

    throw mappedError;
  }

  return {
    message: "User logged in successfully",
    user: data.user,
    session: data.session,
  };
}

module.exports = {
  registerUser,
  startRegistration,
  resendRegistrationCode,
  verifyRegistration,
  loginUser,
};
