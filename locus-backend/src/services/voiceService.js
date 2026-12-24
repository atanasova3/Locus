const crypto = require("crypto");
const fsp = require("fs/promises");
const path = require("path");
const { httpError } = require("../utils/httpError");

const ELEVENLABS_URL = "https://api.elevenlabs.io/v1/text-to-speech";

// Default voice
const DEFAULT_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb";
const MAX_TEXT = 1200;
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const AUDIO_DIR = process.env.VOICE_CACHE_DIR || path.join(__dirname, "../../.cache/voice");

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
  return httpError(
    "Audio mode needs an ElevenLabs key. Add ELEVENLABS_API_KEY to locus-backend/.env and restart the server.",
    503,
    { code: "ELEVENLABS_NO_KEY" }
  );
}

async function ensureAudioDir() {
  await fsp.mkdir(AUDIO_DIR, { recursive: true });
}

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

async function synthesize(text) {
  const spoken = String(text || "")
    .replace(/\s+/g, " ")
    .trim();

  if (!spoken) {
    throw httpError("There is no text to read out.", 400);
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

  const response = await fetch(`${ELEVENLABS_URL}/${voiceId()}?output_format=mp3_44100_128`, {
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
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");

    // Quota
    if (/quota_exceeded|exceeds your quota|credits? (remaining|left)|insufficient/i.test(detail)) {
      throw httpError("The ElevenLabs characters for this month are used up.", 402, {
        code: "ELEVENLABS_QUOTA",
      });
    }

    if (response.status === 401 || response.status === 403) {
      throw httpError(
        "ElevenLabs refused the key. Check ELEVENLABS_API_KEY in locus-backend/.env.",
        502,
        {
          code: "ELEVENLABS_AUTH",
        }
      );
    }

    if (response.status === 402) {
      throw httpError(
        `Your ElevenLabs plan cannot use the voice "${voiceId()}" through the API. Use a pre-made voice or upgrade.`,
        502,
        { code: "ELEVENLABS_PLAN" }
      );
    }

    if (response.status === 422 || response.status === 404) {
      throw httpError(
        `ElevenLabs could not use the voice "${voiceId()}". Set ELEVENLABS_VOICE_ID to a voice from your account.`,
        502,
        { code: "ELEVENLABS_VOICE" }
      );
    }

    throw httpError(
      `ElevenLabs error ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`,
      502,
      {
        code: "ELEVENLABS_FAILED",
      }
    );
  }

  const audio = Buffer.from(await response.arrayBuffer());
  if (!audio.length) {
    throw httpError("ElevenLabs returned empty audio.", 502, { code: "ELEVENLABS_EMPTY" });
  }

  await fsp.writeFile(filePath, audio);
  await pruneAudioDir().catch(() => {});

  return { fileName, fromCache: false };
}

// Speech to text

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

async function transcribe(audio, mimeType) {
  if (!apiKey()) throw noKeyError();

  if (!audio || !audio.length) {
    throw httpError("The recording was empty. Hold the microphone a little longer.", 400, {
      code: "VOICE_EMPTY_RECORDING",
    });
  }

  if (audio.length > MAX_AUDIO_BYTES) {
    throw httpError("That recording is too long. Ask a shorter question.", 413, {
      code: "VOICE_RECORDING_TOO_LONG",
    });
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
      throw httpError(
        "Your ElevenLabs key is not allowed to transcribe speech. In ElevenLabs -> API keys, " +
          "give this key the Speech to Text (speech_to_text) permission and restart the server.",
        502,
        { code: "ELEVENLABS_STT_PERMISSION" }
      );
    }

    if (response.status === 402) {
      throw httpError(
        "Your ElevenLabs plan has no speech-to-text credits left. Check your usage on elevenlabs.io.",
        502,
        { code: "ELEVENLABS_STT_PLAN" }
      );
    }

    throw httpError(
      `Could not understand the question (ElevenLabs ${response.status})${detail ? `: ${detail.slice(0, 200)}` : ""}`,
      502,
      { code: "ELEVENLABS_STT_FAILED" }
    );
  }

  const data = await response.json().catch(() => null);
  const text = String(data?.text || "")
    .replace(/\s+/g, " ")
    .trim();

  if (!text) {
    throw httpError("I could not hear any words. Tap the microphone and ask again.", 422, {
      code: "VOICE_NO_SPEECH",
    });
  }

  return text;
}

function publicUrl(fileName, req) {
  const override = (process.env.PUBLIC_API_URL || "").trim();
  const base = override ? override.replace(/\/+$/, "") : `${req.protocol}://${req.get("host")}`;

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
};
