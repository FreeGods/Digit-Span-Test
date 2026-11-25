import { itemText, type Language } from "@/lib/language";

const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function parseSpokenAnswer(text: string, language: Language, letters: boolean) {
  const names = new Map<string, string>();
  for (const item of letters ? "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ" : "0123456789") {
    names.set(normalize(itemText(item, language)), item);
  }
  if (language === "pt") names.set("meia", "6");
  else if (!letters) names.set("oh", "0");
  const words = normalize(text).replace(/\bdouble you\b/g, "w").match(/[a-z0-9]+/g) ?? [];
  let answer = "";
  for (const word of words) {
    const item = names.get(word);
    if (item) answer += item;
    else if (/^\d+$/.test(word)) answer += word;
    else if (letters && (/^[a-z]$/.test(word) || /^(?:\d+[a-z]|[a-z]\d+)[a-z0-9]*$/.test(word))) {
      answer += word.toUpperCase();
    }
    else return "";
  }
  return answer;
}
