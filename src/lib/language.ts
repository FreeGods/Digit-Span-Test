export type Language = "en" | "pt";
export const DEFAULT_LANGUAGE: Language = "en";
export const LANGUAGE_KEY = "mente-ativa-language";
export function loadLanguage(): Language {
  if (typeof window === "undefined") return DEFAULT_LANGUAGE;
  try { return localStorage.getItem(LANGUAGE_KEY) === "pt" ? "pt" : DEFAULT_LANGUAGE; }
  catch { return DEFAULT_LANGUAGE; }
}
export function saveLanguage(language: Language) {
  try { localStorage.setItem(LANGUAGE_KEY, language); } catch { /* Keep the current session usable. */ }
}
export function speechLocale(language: Language) { return language === "pt" ? "pt-BR" : "en-US"; }
const EN_DIGITS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const PT_DIGITS = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove"];
const PT_LETTERS: Record<string, string> = {
  A: "á", B: "bê", C: "cê", D: "dê", E: "é", F: "éfe", G: "gê", H: "agá", I: "i", J: "jota", K: "cá", L: "éle",
  M: "ême", N: "êne", O: "ó", P: "pê", Q: "quê", R: "érre", S: "ésse", T: "tê", U: "u", V: "vê", W: "dáblio", X: "xis", Y: "ípsilon", Z: "zê",
};
const EN_LETTERS: Record<string, string> = {
  A: "ay", B: "bee", C: "see", D: "dee", E: "ee", F: "ef", G: "jee", H: "aitch", I: "eye", J: "jay", K: "kay", L: "el",
  M: "em", N: "en", O: "oh", P: "pee", Q: "cue", R: "ar", S: "ess", T: "tee", U: "you", V: "vee", W: "double you", X: "ex", Y: "why", Z: "zee",
};
export function itemText(item: string, language: Language = DEFAULT_LANGUAGE): string {
  return /^\d$/.test(item) ? ((language === "pt" ? PT_DIGITS : EN_DIGITS)[Number(item)] ?? item)
    : ((language === "pt" ? PT_LETTERS : EN_LETTERS)[item.toUpperCase()] ?? item);
}