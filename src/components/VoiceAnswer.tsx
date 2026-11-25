import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { speechLocale } from "@/lib/language";
import { parseSpokenAnswer } from "@/lib/spoken-answer";

interface Recognition {
  lang: string;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

function recognitionAPI() {
  const browser = window as Window & {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export function VoiceAnswer({ letters, onAnswer }: { letters: boolean; onAnswer: (answer: string) => void }) {
  const { language, t } = useLanguage();
  const active = useRef<Recognition | null>(null);
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setSupported(Boolean(recognitionAPI()));
    setListening(false);
    setMessage("");
    return () => {
      const session = active.current;
      active.current = null;
      session?.abort();
    };
  }, [language]);

  function toggle() {
    if (active.current) {
      active.current.stop();
      return;
    }
    const API = recognitionAPI();
    if (!API) return;
    const session = new API();
    active.current = session;
    session.lang = speechLocale(language);
    setMessage("");
    session.onresult = ({ results }) => {
      if (active.current !== session) return;
      const transcript = Array.from(results, (result) => result[0]?.transcript ?? "").join(" ");
      const answer = parseSpokenAnswer(transcript, language, letters);
      if (answer) onAnswer(answer);
      setMessage(answer ? "Confira a resposta antes de confirmar." : "Não entendi a sequência. Fale um item por vez ou digite.");
    };
    session.onerror = ({ error }) => {
      if (active.current !== session) return;
      setMessage(error === "not-allowed" ? "Microfone bloqueado. Permita o acesso ou digite." : "Não foi possível ouvir. Tente novamente ou digite.");
    };
    session.onend = () => {
      if (active.current !== session) return;
      active.current = null;
      setListening(false);
    };
    try {
      session.start();
      setListening(true);
    } catch {
      session.onend();
      setMessage("Não foi possível ouvir. Tente novamente ou digite.");
    }
  }

  if (!supported) return null;
  return <div className="mt-3 text-center">
    <button type="button" onClick={toggle} aria-pressed={listening} className="inline-flex items-center gap-2 rounded-xl border border-input px-4 py-2">
      <Mic size={16} aria-hidden="true" />{t(listening ? "Parar de ouvir" : "Responder por voz")}
    </button>
    <p role="status" className="mt-1 text-sm text-muted-foreground">{t(listening && !message ? "Ouvindo…" : message)}</p>
  </div>;
}
