export type VoiceConfig = { token: string; voiceId: string; model: string };
export const DEFAULT_MODEL = "s2.1-pro-free";
const KEY = "mente-ativa-voice";

export function loadVoiceConfig(): VoiceConfig {
  if (typeof window === "undefined") return { token: "", voiceId: "", model: DEFAULT_MODEL };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return { token: v.token ?? "", voiceId: v.voiceId ?? "", model: v.model || DEFAULT_MODEL };
  } catch {
    return { token: "", voiceId: "", model: DEFAULT_MODEL };
  }
}

export function saveVoiceConfig(c: VoiceConfig) {
  localStorage.setItem(KEY, JSON.stringify(c));
}
