import { useCallback, useEffect, useRef, useState } from "react";

// Minimal local typings: TS DOM lib has no SpeechRecognition types.
interface SpeechRecognitionAlternativeLike {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const scope = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  const ctor = scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
  return typeof ctor === "function" ? (ctor as SpeechRecognitionConstructor) : null;
}

export interface UseSpeechRecognitionOptions {
  onFinalTranscript: (text: string) => void;
}

export interface UseSpeechRecognitionReturn {
  supported: boolean;
  listening: boolean;
  interimTranscript: string;
  error: string | null;
  start: () => void;
  stop: () => void;
  clearError: () => void;
}

// Friendly mapping: raw codes like "network" alarm users without helping.
// "network" means Chrome could not reach its online speech service.
function friendlyError(code: string, fallback: string): string {
  switch (code) {
    case "network":
      return "Voice recognition needs an internet connection (Chrome sends audio to a speech service). Check your connection and try again — or just type your message below.";
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access was denied. Allow microphone permission for this site, or type your message below.";
    case "audio-capture":
      return "No microphone was found, or it is in use by another app. Type your message below instead.";
    case "no-speech":
      return "I didn't hear anything — try speaking again, or type your message.";
    case "aborted":
      return fallback; // intentional stop; caller usually clears this
    default:
      return fallback || "Speech recognition error.";
  }
}

export function useSpeechRecognition(
  opts: UseSpeechRecognitionOptions,
): UseSpeechRecognitionReturn {
  const [supported] = useState<boolean>(
    () =>
      typeof window !== "undefined" &&
      ("SpeechRecognition" in window || "webkitSpeechRecognition" in window),
  );
  const [listening, setListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

  const callbackRef = useRef(opts.onFinalTranscript);
  useEffect(() => {
    callbackRef.current = opts.onFinalTranscript;
  });

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const start = useCallback(() => {
    if (recognitionRef.current) return; // guard double-start
    setError(null); // clear any previous attempt's error for a clean retry
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) {
      setError("Speech recognition is not supported in this browser.");
      return;
    }

    const recognition = new Ctor();
    recognition.lang = "en-GB";
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onstart = () => {
      setError(null);
      setListening(true);
    };

    recognition.onresult = (event) => {
      const resultIndex =
        typeof event.resultIndex === "number" ? event.resultIndex : 0;
      let interim = "";
      let finalText = "";
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result?.[0]?.transcript ?? "";
        if (!transcript) continue;
        if (result.isFinal) {
          if (i >= resultIndex) finalText += transcript;
        } else {
          interim += transcript;
        }
      }
      if (finalText) {
        setInterimTranscript("");
        const text = finalText.trim();
        if (text) callbackRef.current(text);
      } else {
        setInterimTranscript(interim);
      }
    };

    recognition.onerror = (event) => {
      if (event.error !== "aborted") setError(friendlyError(event.error, event.message || ""));
      setListening(false);
      if (recognitionRef.current === recognition) recognitionRef.current = null;
    };

    recognition.onend = () => {
      setListening(false);
      if (recognitionRef.current === recognition) recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setError("Speech recognition could not be started.");
    }
  }, []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    return () => {
      const recognition = recognitionRef.current;
      if (recognition) {
        recognition.onstart = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.stop();
        recognitionRef.current = null;
      }
    };
  }, []);

  return { supported, listening, interimTranscript, error, start, stop, clearError };
}
