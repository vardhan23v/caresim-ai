import { useCallback, useEffect, useRef, useState } from "react";

export interface UseSpeechSynthesisReturn {
  supported: boolean;
  speaking: boolean;
  error: string | null;
  speak: (text: string) => void;
  stop: () => void;
  clearError: () => void;
}

function pickVoice(
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | undefined {
  return (
    voices.find((voice) => voice.lang?.toLowerCase() === "en-gb") ??
    voices.find((voice) => voice.lang?.toLowerCase().startsWith("en"))
  );
}

export function useSpeechSynthesis(): UseSpeechSynthesisReturn {
  const [supported] = useState<boolean>(
    () => typeof window !== "undefined" && "speechSynthesis" in window,
  );
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const updateVoices = () => {
      voicesRef.current = synth.getVoices() ?? [];
    };
    updateVoices();
    synth.addEventListener?.("voiceschanged", updateVoices);
    return () => {
      synth.removeEventListener?.("voiceschanged", updateVoices);
      utteranceRef.current = null;
      synth.cancel();
    };
  }, []);

  const speak = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("Speech synthesis is not supported in this browser.");
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();

    const freshVoices = synth.getVoices() ?? [];
    if (freshVoices.length > 0) voicesRef.current = freshVoices;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.lang = "en-GB";
    const voice = pickVoice(voicesRef.current);
    if (voice) utterance.voice = voice;

    utteranceRef.current = utterance;
    utterance.onstart = () => {
      if (utteranceRef.current !== utterance) return;
      setError(null);
      setSpeaking(true);
    };
    utterance.onend = () => {
      if (utteranceRef.current !== utterance) return;
      setSpeaking(false);
    };
    utterance.onerror = (event) => {
      if (utteranceRef.current !== utterance) return;
      setSpeaking(false);
      if (event.error === "interrupted" || event.error === "canceled") return;
      setError(
        event.error
          ? `Speech synthesis error: ${event.error}`
          : "Speech synthesis error.",
      );
    };

    synth.speak(utterance);
  }, []);

  const stop = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    utteranceRef.current = null;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { supported, speaking, error, speak, stop, clearError };
}
