import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_LANGUAGE, loadLanguage, saveLanguage, speechLocale, type Language } from "@/lib/language";
import { translations } from "@/lib/translations";

type LanguageContextValue = { language: Language; setLanguage: (language: Language) => void; t: (text: string) => string };
const LanguageContext = createContext<LanguageContextValue>({ language: DEFAULT_LANGUAGE, setLanguage: () => {}, t: (text) => translations[text] ?? text });
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, updateLanguage] = useState<Language>(DEFAULT_LANGUAGE);
  useEffect(() => { updateLanguage(loadLanguage()); }, []);
  useEffect(() => { document.documentElement.lang = speechLocale(language); }, [language]);
  function setLanguage(next: Language) { saveLanguage(next); updateLanguage(next); window.speechSynthesis?.cancel(); }
  return <LanguageContext.Provider value={{ language, setLanguage, t: (text) => language === "en" ? translations[text] ?? text : text }}>{children}</LanguageContext.Provider>;
}
export function useLanguage() { return useContext(LanguageContext); }