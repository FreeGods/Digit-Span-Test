import { loadVoiceConfig } from "@/lib/voice-config";
import { fishTts } from "@/lib/fish-tts.functions";

import { itemText, loadLanguage, speechLocale } from "@/lib/language";
export const spokenText = (item: string) => itemText(item, loadLanguage());

export function browserSpeak(text: string) {
  return new Promise<void>((resolve) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = speechLocale(loadLanguage());
    u.rate = 0.9;
    const v = window.speechSynthesis.getVoices().find((x) => x.lang.startsWith(loadLanguage()));
    if (v) u.voice = v;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

function playAudio(src: string) {
  return new Promise<void>((resolve) => {
    const a = new Audio(src);
    a.onended = () => resolve();
    a.onerror = () => resolve();
    a.play().catch(() => resolve());
  });
}

const cache = new Map<string, string>();

/** Preloads Fish Audio clips for the items; returns an error message if the voice failed. */
export async function preloadVoice(items: string[]): Promise<string | null> {
  const cfg = loadVoiceConfig();
  if (!cfg.token) return null;
  let err: string | null = null;
  const missing = [...new Set(items)].filter((d) => !cache.has(`${loadLanguage()}|${cfg.voiceId}|${cfg.model}|${d}`));
  await Promise.all(
    missing.map(async (d) => {
      try {
        const r = await fishTts({ data: { token: cfg.token, voiceId: cfg.voiceId, model: cfg.model, text: spokenText(d) } });
        if (r.ok) cache.set(`${loadLanguage()}|${cfg.voiceId}|${cfg.model}|${d}`, `data:audio/mpeg;base64,${r.audio}`);
        else err = r.error;
      } catch {
        err = loadLanguage() === "pt" ? "Falha ao falar com o Fish Audio." : "Could not connect to Fish Audio.";
      }
    }),
  );
  return err;
}

export async function speakItem(d: string) {
  const cfg = loadVoiceConfig();
  const clip = cfg.token ? cache.get(`${loadLanguage()}|${cfg.voiceId}|${cfg.model}|${d}`) : undefined;
  if (clip) await playAudio(clip);
  else await browserSpeak(spokenText(d));
}

export function stopSpeech() {
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}
