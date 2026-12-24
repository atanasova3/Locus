import { useEffect, useRef, useState } from "react";
import { chatAboutTrip, chatAboutTripStream } from "../services/tripApi";
import { saveTrip } from "../services/tripStore";

// Loki chat: history, saving and sending
export function useTripChat({ trip, setTrip, editMode, onTripEdited }) {
  const [message, setMessage] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [sending, setSending] = useState(false);

  const tripRef = useRef(trip);
  const loadedHistoryFor = useRef(null);

  useEffect(() => {
    tripRef.current = trip;
  }, [trip]);

  useEffect(() => {
    if (!trip?.id || loadedHistoryFor.current === trip.id) return;
    loadedHistoryFor.current = trip.id;

    if (Array.isArray(trip.chatHistory) && trip.chatHistory.length) {
      setChatMessages(trip.chatHistory);
    }
  }, [trip?.id, trip?.chatHistory]);

  useEffect(() => {
    if (!tripRef.current?.id || !chatMessages.length) return;

    saveTrip({ ...tripRef.current, chatHistory: chatMessages }).catch((e) =>
      console.warn("Could not save chat:", e.message)
    );
  }, [chatMessages]);

  // Send message
  const sendMessage = async () => {
    const text = message.trim();
    if (!text || sending) return;

    const mode = editMode ? "edit" : "ask";
    const history = chatMessages.slice(-6).map((m) => ({
      sender: m.sender,
      text: m.text,
    }));

    setChatMessages((previous) => [
      ...previous,
      {
        id: `${Date.now()}-user`,
        text,
        sender: "user",
      },
    ]);
    setMessage("");
    setSending(true);

    if (mode === "ask") {
      const answerId = `${Date.now()}-assistant`;
      let answer = "";
      let lastPaint = 0;

      setChatMessages((previous) => [...previous, { id: answerId, text: "", sender: "assistant" }]);

      const paint = (force = false) => {
        const now = Date.now();
        if (!force && now - lastPaint < 120) return;
        lastPaint = now;
        const shown = answer;

        setChatMessages((previous) =>
          previous.map((m) => (m.id === answerId ? { ...m, text: shown } : m))
        );
      };

      try {
        await chatAboutTripStream({
          trip,
          message: text,
          history,
          onDelta: (chunk) => {
            answer += chunk;
            paint();
          },
        });

        if (!answer.trim()) throw new Error("Loki did not answer. Please ask again.");
        paint(true);
      } catch (e) {
        const failure = answer.trim() || `Sorry, I could not do that: ${e.message}`;

        setChatMessages((previous) =>
          previous.map((m) => (m.id === answerId ? { ...m, text: failure } : m))
        );
      } finally {
        setSending(false);
      }

      return;
    }

    try {
      const result = await chatAboutTrip({ trip, message: text, mode, history });

      if (mode === "edit" && result.trip) {
        const updatedTrip = trip?.id
          ? await saveTrip({ ...trip, ...result.trip, id: trip.id })
          : result.trip;

        setTrip(updatedTrip);
        onTripEdited?.();
      }

      setChatMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-assistant`,
          text:
            result.answer ||
            (mode === "edit"
              ? "Done - I updated your plan."
              : "Sorry, I could not find an answer to that."),
          sender: "assistant",
        },
      ]);
    } catch (e) {
      setChatMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-error`,
          text: `Sorry, I could not do that: ${e.message}`,
          sender: "assistant",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return { message, setMessage, chatMessages, setChatMessages, sending, sendMessage };
}
