import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioRecorder,
} from "expo-audio";
import { chatAboutTripStream } from "../services/tripApi";
import { fetchSpeechUrl, transcribeSpeech } from "../services/voiceApi";
import {
  browserCanRecord,
  listenInBrowser,
  readRecordedAudio,
  recordUntilSilence,
} from "../utils/listen";

// Talk to Loki: record, transcribe, answer, read out
export function useVoiceAssistant({ trip, chatMessages, setChatMessages, voiceMode }) {
  const [voiceStatus, setVoiceStatus] = useState("idle");
  const [voiceAnswer, setVoiceAnswer] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const voicePlayer = useAudioPlayer(null);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const voiceRequestRef = useRef(0);
  const stopWebRecordingRef = useRef(null);

  useEffect(() => {
    const subscription = voicePlayer.addListener("playbackStatusUpdate", (status) => {
      if (status.didJustFinish) setVoiceStatus("idle");
    });

    return () => subscription.remove();
  }, [voicePlayer]);

  useEffect(() => () => voicePlayer.pause(), [voicePlayer]);

  const speakVoiceAnswer = async (text) => {
    const requestId = ++voiceRequestRef.current;
    setVoiceError("");
    setVoiceStatus("speaking");

    try {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        shouldRouteThroughEarpiece: false,
      }).catch(() => {});

      const audioUrl = await fetchSpeechUrl(text);
      if (voiceRequestRef.current !== requestId) return;

      voicePlayer.replace({ uri: audioUrl });
      voicePlayer.play();

      for (let attempt = 0; attempt < 20; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        if (voiceRequestRef.current !== requestId) return;
        if (voicePlayer.playing || voicePlayer.currentTime > 0) return;
        voicePlayer.play();
      }

      setVoiceStatus("idle");
      setVoiceError(
        "I wrote the answer but the phone stayed quiet. Check the volume and try again."
      );
    } catch (err) {
      if (voiceRequestRef.current !== requestId) return;
      setVoiceStatus("idle");
      setVoiceError(`I could not read it out: ${err.message}`);
    }
  };

  const askByVoice = async (question) => {
    const asked = String(question || "").trim();

    if (!asked) {
      setVoiceStatus("idle");
      setVoiceAnswer("I did not catch that. Tap the microphone and ask again.");
      return;
    }

    setVoiceAnswer("");
    setVoiceError("");
    setVoiceStatus("thinking");

    const history = chatMessages.slice(-6).map((m) => ({ sender: m.sender, text: m.text }));

    setChatMessages((previous) => [
      ...previous,
      { id: `${Date.now()}-user`, text: asked, sender: "user" },
    ]);

    try {
      let answer = "";

      await chatAboutTripStream({
        trip,
        message: asked,
        history,
        voice: true,
        onDelta: (chunk) => {
          answer += chunk;
          setVoiceAnswer(answer);
        },
      });

      answer = answer.trim() || "Sorry, I could not find an answer to that.";

      setChatMessages((previous) => [
        ...previous,
        { id: `${Date.now()}-assistant`, text: answer, sender: "assistant" },
      ]);

      setVoiceAnswer(answer);
      await speakVoiceAnswer(answer);
    } catch (err) {
      setVoiceStatus("idle");
      setVoiceAnswer(`Sorry, I could not do that: ${err.message}`);
    }
  };

  const startVoiceTurn = async () => {
    if (voiceStatus === "listening") {
      stopWebRecordingRef.current?.();
      return;
    }
    if (voiceStatus === "thinking") return;

    if (Platform.OS === "web") {
      setVoiceAnswer("");
      setVoiceError("");
      setVoicePlayerIdle();
      setVoiceStatus("listening");
      const turn = voiceRequestRef.current;

      try {
        const question = await listenOnWeb();
        if (voiceRequestRef.current !== turn) return;
        await askByVoice(question);
      } catch (err) {
        if (voiceRequestRef.current !== turn) return;
        setVoiceStatus("idle");
        setVoiceAnswer(err.message);
      }
      return;
    }

    if (voiceStatus !== "recording") {
      try {
        const permission = await AudioModule.requestRecordingPermissionsAsync();
        if (!permission.granted) {
          throw new Error("Loki needs the microphone. Allow it in your settings to talk to him.");
        }

        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        recorder.record();

        setVoiceAnswer("");
        setVoiceStatus("recording");
      } catch (err) {
        setVoiceStatus("idle");
        setVoiceAnswer(err.message);
      }
      return;
    }

    try {
      await recorder.stop();
      setVoiceStatus("thinking");

      const recorded = await readRecordedAudio(recorder.uri);
      const question = await transcribeSpeech(recorded.audio, recorded.mimeType);

      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
      await askByVoice(question);
    } catch (err) {
      setVoiceStatus("idle");
      setVoiceAnswer(err.message);
    }
  };

  const listenOnWeb = async () => {
    if (!browserCanRecord()) return listenInBrowser();

    const recording = recordUntilSilence();
    stopWebRecordingRef.current = recording.stop;
    let recorded;
    try {
      recorded = await recording.promise;
    } finally {
      stopWebRecordingRef.current = null;
    }

    setVoiceStatus("thinking");
    try {
      return await transcribeSpeech(recorded.audio, recorded.mimeType);
    } catch (err) {
      const serverCannotListen = [
        "ELEVENLABS_NO_KEY",
        "ELEVENLABS_STT_PERMISSION",
        "ELEVENLABS_STT_PLAN",
      ].includes(err.code);
      if (!serverCannotListen) throw err;
      setVoiceStatus("listening");
      return listenInBrowser();
    }
  };

  const setVoicePlayerIdle = () => {
    voiceRequestRef.current += 1;
    try {
      voicePlayer.pause();
    } catch {}
  };

  const voiceLabel =
    voiceStatus === "listening"
      ? "Listening… tap the mic when you are done"
      : voiceStatus === "recording"
        ? "Recording — tap the mic again when you are done"
        : voiceStatus === "thinking"
          ? "Loki is thinking…"
          : voiceStatus === "speaking"
            ? "Speaking with Loki"
            : "Tap the microphone to ask";

  useEffect(() => {
    if (!voiceMode) {
      voiceRequestRef.current += 1;
      try {
        voicePlayer.pause();
      } catch {}
      stopWebRecordingRef.current?.();
      if (voiceStatus === "recording") {
        recorder.stop().catch(() => {});
        setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
      }
      setVoiceStatus("idle");
      setVoiceAnswer("");
      setVoiceError("");
      return;
    }

    startVoiceTurn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceMode]);

  return { voiceStatus, voiceAnswer, voiceError, voiceLabel, startVoiceTurn };
}
