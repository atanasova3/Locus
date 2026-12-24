import { useEffect, useRef, useState } from "react";
import { setAudioModeAsync, useAudioPlayer } from "expo-audio";

import { fetchSpeechUrl } from "../services/voiceApi";
import { speakWithDevice, stopDeviceVoice } from "../utils/deviceVoice";

// ElevenLabs errors that mean "use the phone's voice from now on"
const DEVICE_VOICE_CODES = [
  "ELEVENLABS_QUOTA",
  "ELEVENLABS_PLAN",
  "ELEVENLABS_NO_KEY",
  "ELEVENLABS_AUTH",
];

function pausePlayer(player) {
  try {
    player.pause();
  } catch {
    // player already released
  }
}

// Speaks guide texts: server voice first, device voice as fallback
export default function useGuideVoice() {
  const [voiceState, setVoiceState] = useState("idle");
  const [voiceError, setVoiceError] = useState("");
  const [spokenText, setSpokenText] = useState("");

  const voicePlayer = useAudioPlayer(null);
  const voiceRequest = useRef(0);
  const deviceVoiceOnly = useRef(false);
  const lastTalkAt = useRef(0);
  const voiceStateRef = useRef(voiceState);
  voiceStateRef.current = voiceState;

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  useEffect(() => {
    const subscription = voicePlayer.addListener("playbackStatusUpdate", (status) => {
      if (status.didJustFinish) setVoiceState("idle");
    });
    return () => subscription.remove();
  }, [voicePlayer]);

  useEffect(
    () => () => {
      pausePlayer(voicePlayer);
      stopDeviceVoice();
    },
    [voicePlayer]
  );

  const say = async (text, request) => {
    if (!deviceVoiceOnly.current) {
      try {
        const audioUrl = await fetchSpeechUrl(text);
        if (voiceRequest.current !== request) return;
        voicePlayer.replace({ uri: audioUrl });
        voicePlayer.play();
        setVoiceState("speaking");
        return;
      } catch (err) {
        if (voiceRequest.current !== request) return;
        if (DEVICE_VOICE_CODES.includes(err.code)) deviceVoiceOnly.current = true;
      }
    }

    setVoiceState("speaking");
    await speakWithDevice(text).catch(() => {});
    if (voiceRequest.current === request) setVoiceState("idle");
  };

  // makeText: a string or an async function returning one
  const talk = async (makeText) => {
    const request = voiceRequest.current + 1;
    voiceRequest.current = request;
    pausePlayer(voicePlayer);
    stopDeviceVoice();
    setVoiceError("");
    setVoiceState("loading");

    try {
      const text = typeof makeText === "function" ? await makeText() : makeText;
      if (voiceRequest.current !== request) return;
      if (!text) {
        setVoiceState("idle");
        return;
      }
      setSpokenText(text);
      lastTalkAt.current = Date.now();
      await say(text, request);
    } catch (err) {
      if (voiceRequest.current !== request) return;
      setVoiceState("idle");
      setVoiceError(err.message);
    }
  };

  const stopVoice = () => {
    voiceRequest.current += 1;
    pausePlayer(voicePlayer);
    stopDeviceVoice();
    setVoiceState("idle");
  };

  return {
    voiceState,
    voiceStateRef,
    voiceError,
    spokenText,
    setSpokenText,
    lastTalkAt,
    talk,
    stopVoice,
  };
}
