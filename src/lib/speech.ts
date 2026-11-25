import { fishTts } from "@/lib/fish-tts.functions";
import { itemText, speechLocale, type Language } from "@/lib/language";
import { loadVoiceConfig, type VoiceConfig } from "@/lib/voice-config";

const recordings = new Map<string, Promise<string>>();
const customClips = new Map<string, string>();
let cancelPlayback: (() => void) | undefined;
let generation = 0;

function recordedDigit(item: string, language: Language) {
  const path = `/audio/${language}/${item}.wav`;
  let pending = recordings.get(path);
  if (!pending) {
    pending = fetch(path).then(async (response) => {
      if (!response.ok) throw new Error("Audio unavailable");
      return URL.createObjectURL(await response.blob());
    }).catch((error) => {
      recordings.delete(path);
      throw error;
    });
    recordings.set(path, pending);
  }
  return pending;
}

function customKey(item: string, language: Language, cfg: VoiceConfig) {
  return JSON.stringify([language, cfg.model, cfg.voiceId, item]);
}

function playAudio(src: string) {
  return new Promise<void>((resolve, reject) => {
    const player = new Audio(src);
    function finish(error?: unknown) {
      player.onended = null;
      player.onerror = null;
      if (cancelPlayback === cancel) cancelPlayback = undefined;
      if (error) reject(error);
      else resolve();
    }
    function cancel() {
      player.pause();
      finish();
    }
    cancelPlayback = cancel;
    player.onended = () => finish();
    player.onerror = () => finish(new Error("Audio unavailable"));
    player.play().catch(finish);
  });
}

function browserSpeak(item: string, language: Language) {
  return new Promise<void>((resolve) => {
    if (!window.speechSynthesis) return resolve();
    const speech = new SpeechSynthesisUtterance(itemText(item, language));
    speech.lang = speechLocale(language);
    speech.rate = 0.9;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang === speech.lang);
    if (voice) speech.voice = voice;
    cancelPlayback = resolve;
    speech.onend = speech.onerror = () => {
      if (cancelPlayback === resolve) cancelPlayback = undefined;
      resolve();
    };
    window.speechSynthesis.speak(speech);
  });
}

export async function preloadVoice(items: string[], language: Language) {
  const cfg = loadVoiceConfig();
  let error: string | null = null;
  await Promise.all([...new Set(items)].map(async (item) => {
    if (!cfg.token) {
      if (/^\d$/.test(item)) await recordedDigit(item, language).catch(() => undefined);
      return;
    }
    const key = customKey(item, language, cfg);
    if (customClips.has(key)) return;
    try {
      const result = await fishTts({ data: { ...cfg, text: itemText(item, language) } });
      if (result.ok) customClips.set(key, `data:audio/mpeg;base64,${result.audio}`);
      else error = result.error;
    } catch {
      error = language === "pt" ? "Falha ao falar com o Fish Audio." : "Could not connect to Fish Audio.";
    }
  }));
  return error;
}

export async function speakItem(item: string, language: Language, cfg = loadVoiceConfig()) {
  const current = generation;
  const custom = cfg.token && customClips.get(customKey(item, language, cfg));
  if (custom) {
    try { await playAudio(custom); return; } catch { /* Use the standard voice. */ }
  }
  if (current !== generation) return;
  if (/^\d$/.test(item)) {
    try {
      const src = await recordedDigit(item, language);
      if (current === generation) await playAudio(src);
      return;
    } catch { /* Use the device voice when a recording cannot play. */ }
  }
  if (current === generation) await browserSpeak(item, language);
}

export function stopSpeech() {
  generation++;
  cancelPlayback?.();
  cancelPlayback = undefined;
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}
