const crypto = require("crypto");
const fs = require("fs");
const fsp = require("fs/promises");
const os = require("os");
const path = require("path");

const ELEVENLABS_URL = "https://api.elevenlabs.io/v1/text-to-speech";

// George: a pre-made voice the free plan can use through the API.
// Library voices (Rachel and most of the old defaults) answer 402 on free plans.
const DEFAULT_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb";
const MAX_TEXT = 1200;
// A week, so a rehearsal and the real presentation reuse the same audio
// instead of spending ElevenLabs characters twice.
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const AUDIO_DIR = path.join(os.tmpdir(), "locus-voice");

function apiKey() {
  return (process.env.ELEVENLABS_API_KEY || "").trim();
}

function voiceId() {
  return (process.env.ELEVENLABS_VOICE_ID || "").trim() || DEFAULT_VOICE_ID;
}

function modelId() {
  return (process.env.ELEVENLABS_MODEL || "").trim() || "eleven_multilingual_v2";
}

function noKeyError() {
  const error = new Error(
    "Audio mode needs an ElevenLabs key. Add ELEVENLABS_API_KEY to locus-backend/.env and restart the server."
  );
  error.status = 503;
  error.code = "ELEVENLABS_NO_KEY";
  return error;
}

async function ensureAudioDir() {
  await fsp.mkdir(AUDIO_DIR, { recursive: true });
}

// Old narrations are useless after a while, so drop them on the way in.
async function pruneAudioDir() {
  const now = Date.now();
  const names = await fsp.readdir(AUDIO_DIR).catch(() => []);

  await Promise.all(
    names.map(async (name) => {
      const file = path.join(AUDIO_DIR, name);
      const stat = await fsp.stat(file).catch(() => null);
      if (stat && now - stat.mtimeMs > CACHE_TTL_MS) {
        await fsp.unlink(file).catch(() => {});
      }
    })
  );
}

/**
 * Turns the navigation instruction into spoken audio.
 * Returns the public URL of the cached MP3.
 */
async function synthesize(text) {
  const spoken = String(text || "").replace(/\s+/g, " ").trim();

  if (!spoken) {
    const error = new Error("There is no text to read out.");
    error.status = 400;
    throw error;
  }

  if (!apiKey()) throw noKeyError();

  const clipped = spoken.slice(0, MAX_TEXT);
  const fileName = `${crypto
    .createHash("sha1")
    .update(`${voiceId()}|${modelId()}|${clipped}`)
    .digest("hex")}.mp3`;
  const filePath = path.join(AUDIO_DIR, fileName);

  await ensureAudioDir();

  const cached = await fsp.stat(filePath).catch(() => null);
  if (cached && cached.size > 0) {
    await fsp.utimes(filePath, new Date(), new Date()).catch(() => {});
    return { fileName, fromCache: true };
  }

  const response = await fetch(
    `${ELEVENLABS_URL}/${voiceId()}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey(),
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: clipped,
        model_id: modelId(),
        voice_settings: {
          stability: 0.45,
          similarity_boost: 0.75,
          style: 0.3,
          use_speaker_boost: true,
        },
      }),
    }
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => "");

    // The month's characters are used up: the app then reads with the
    // device's own voice instead.
    if (/quota_exceeded|exceeds your quota|credits? (remaining|left)|insufficient/i.test(detail)) {
      const error = new Error("The ElevenLabs characters for this month are used up.");
      error.status = 402;
      error.code = "ELEVENLABS_QUOTA";
      throw error;
    }

    if (response.status === 401 || response.status === 403) {
      const error = new Error(
        "ElevenLabs refused the key. Check ELEVENLABS_API_KEY in locus-backend/.env."
      );
      error.status = 502;
      error.code = "ELEVENLABS_AUTH";
      throw error;
    }

    if (response.status === 402) {
    const error = new Error(
      `Your ElevenLabs plan cannot use the voice "${voiceId()}" through the API. Use a pre-made voice or upgrade.`
    );
    error.status = 502;
    error.code = "ELEVENLABS_PLAN";
    throw error;
  }

  if (response.status === 422 || response.status === 404) {
      const error = new Error(
        `ElevenLabs could not use the voice "${voiceId()}". Set ELEVENLABS_VOICE_ID to a voice from your account.`
      );
      error.status = 502;
      error.code = "ELEVENLABS_VOICE";
      throw error;
    }

    const error = new Error(
      `ElevenLabs error ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`
    );
    error.status = 502;
    error.code = "ELEVENLABS_FAILED";
    throw error;
  }

  const audio = Buffer.from(await response.arrayBuffer());
  if (!audio.length) {
    const error = new Error("ElevenLabs returned empty audio.");
    error.status = 502;
    error.code = "ELEVENLABS_EMPTY";
    throw error;
  }

  await fsp.writeFile(filePath, audio);
  await pruneAudioDir().catch(() => {});

  return { fileName, fromCache: false };
}

// ==================================================
// ASKING BY VOICE: SPEECH TO TEXT
// ==================================================

const ELEVENLABS_STT_URL = "https://api.elevenlabs.io/v1/speech-to-text";
const MAX_AUDIO_BYTES = 8 * 1024 * 1024;

function transcriptionModel() {
  return (process.env.ELEVENLABS_STT_MODEL || "").trim() || "scribe_v1";
}

function audioFileName(mimeType) {
  const type = String(mimeType || "").toLowerCase();
  if (type.includes("wav")) return "question.wav";
  if (type.includes("webm")) return "question.webm";
  if (type.includes("ogg")) return "question.ogg";
  if (type.includes("caf")) return "question.caf";
  if (type.includes("mp3")) return "question.mp3";
  return "question.m4a";
}

/**
 * Turns a recorded question into text.
 * Returns the words the traveler said.
 */
async function transcribe(audio, mimeType) {
  if (!apiKey()) throw noKeyError();

  if (!audio || !audio.length) {
    const error = new Error("The recording was empty. Hold the microphone a little longer.");
    error.status = 400;
    error.code = "VOICE_EMPTY_RECORDING";
    throw error;
  }

  if (audio.length > MAX_AUDIO_BYTES) {
    const error = new Error("That recording is too long. Ask a shorter question.");
    error.status = 413;
    error.code = "VOICE_RECORDING_TOO_LONG";
    throw error;
  }

  const form = new FormData();
  form.append(
    "file",
    new Blob([audio], { type: mimeType || "audio/m4a" }),
    audioFileName(mimeType)
  );
  form.append("model_id", transcriptionModel());

  const response = await fetch(ELEVENLABS_STT_URL, {
    method: "POST",
    headers: { "xi-api-key": apiKey(), Accept: "application/json" },
    body: form,
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");

    if (response.status === 401 || response.status === 403) {
      const error = new Error(
        "Your ElevenLabs key is not allowed to transcribe speech. In ElevenLabs -> API keys, " +
          "give this key the Speech to Text (speech_to_text) permission and restart the server."
      );
      error.status = 502;
      error.code = "ELEVENLABS_STT_PERMISSION";
      throw error;
    }

    if (response.status === 402) {
      const error = new Error(
        "Your ElevenLabs plan has no speech-to-text credits left. Check your usage on elevenlabs.io."
      );
      error.status = 502;
      error.code = "ELEVENLABS_STT_PLAN";
      throw error;
    }

    const error = new Error(
      `Could not understand the question (ElevenLabs ${response.status})${
        detail ? `: ${detail.slice(0, 200)}` : ""
      }`
    );
    error.status = 502;
    error.code = "ELEVENLABS_STT_FAILED";
    throw error;
  }

  const data = await response.json().catch(() => null);
  const text = String(data?.text || "").replace(/\s+/g, " ").trim();

  if (!text) {
    const error = new Error("I could not hear any words. Tap the microphone and ask again.");
    error.status = 422;
    error.code = "VOICE_NO_SPEECH";
    throw error;
  }

  return text;
}

// Whoever called us can reach us again, so answer with their own origin unless
// PUBLIC_API_URL pins a public one (tunnels, reverse proxies).
function publicUrl(fileName, req) {
  const override = (process.env.PUBLIC_API_URL || "").trim();
  const base = override
    ? override.replace(/\/+$/, "")
    : `${req.protocol}://${req.get("host")}`;

  return `${base}/voice/${fileName}`;
}

module.exports = {
  synthesize,
  transcribe,
  publicUrl,
  AUDIO_DIR,
  hasKey: () => Boolean(apiKey()),
  voiceId,
  modelId,
  noKeyError,
  fs,
};
