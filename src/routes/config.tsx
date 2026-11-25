import { useLanguage } from "@/components/LanguageProvider";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { SiteNav } from "@/components/SiteNav";
import { DEFAULT_MODEL, loadVoiceConfig, saveVoiceConfig } from "@/lib/voice-config";
import { fishTts } from "@/lib/fish-tts.functions";
import { Button } from "@/components/ui/button";
import { speakItem, stopSpeech } from "@/lib/speech";
import { itemText } from "@/lib/language";

export const Route = createFileRoute("/config")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Language and voice settings — Mente Ativa" },
      { name: "description", content: "Choose your text and audio language and configure your Fish Audio voice." },
      { property: "og:title", content: "Language and voice settings — Mente Ativa" },
      { property: "og:description", content: "Set your language and voice for memory tests." },
    ],
  }),
  component: ConfigPage,
});

function ConfigPage() {
  const { t, language, setLanguage } = useLanguage();
  const [token, setToken] = useState("");
  const [voiceId, setVoiceId] = useState("");
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [status, setStatus] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const preview = useRef(0);
  useEffect(() => () => { preview.current++; stopSpeech(); }, [language]);

  useEffect(() => {
    const c = loadVoiceConfig();
    setToken(c.token);
    setVoiceId(c.voiceId);
    setModel(c.model);
  }, []);

  function save(e: React.FormEvent) {
    e.preventDefault();
    saveVoiceConfig({ token: token.trim(), voiceId: voiceId.trim(), model: model.trim() || DEFAULT_MODEL });
    setStatus("Configuração salva.");
  }

  async function test() {
    setTesting(true);
    setStatus(null);
    try {
      const text = ["1", "2", "3"].map((item) => itemText(item, language)).join(", ");
      if (!token.trim()) {
        const run = ++preview.current;
        for (const digit of ["1", "2", "3"]) {
          if (preview.current !== run) return;
          await speakItem(digit, language, { token: "", voiceId: "", model });
        }
        setStatus("Funcionou!");
        return;
      }
      const r = await fishTts({ data: { token: token.trim(), voiceId: voiceId.trim(), model: model.trim() || DEFAULT_MODEL, text } });
      if (!r.ok) setStatus(r.error);
      else {
        await new Audio(`data:audio/mpeg;base64,${r.audio}`).play();
        setStatus("Funcionou!");
      }
    } catch {
      setStatus("Não foi possível testar a voz.");
    } finally {
      setTesting(false);
    }
  }

  const input = "w-full rounded-xl border-2 border-input bg-background px-4 py-3 outline-none focus:border-primary";

  return (
    <main className="min-h-screen px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <header className="mb-10 flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="text-3xl font-bold text-primary">Mente Ativa</h1>
          <SiteNav />
        </header>
        <h2 className="text-4xl font-bold">{language === "en" ? "Settings" : "Configurações"}</h2>
        <label className="mt-8 block">
          <span className="mb-2 block text-sm font-medium">{language === "en" ? "Text and audio language" : "Idioma do texto e áudio"}</span>
          <select value={language} onChange={(e) => setLanguage(e.target.value === "pt" ? "pt" : "en")} className={input}>
            <option value="en">English</option>
            <option value="pt">Português</option>
          </select>
        </label>
        <h3 className="mt-10 text-2xl font-bold">{t("Voz do modo áudio")}</h3>
        <p className="mt-3 text-muted-foreground">
          {t("Os dígitos usam a voz gravada de Karina em português e Callie em inglês. Para usar outra voz, configure o Fish Audio.")}
        </p>
        <form onSubmit={save} className="mt-8 space-y-5 rounded-3xl border bg-card p-8">
          <label className="block">
            <span className="mb-2 block text-sm font-medium">{t("Token da API do Fish Audio")}</span>
            <input type="password" value={token} onChange={(e) => setToken(e.target.value)} className={input} placeholder={t("Cole seu token aqui")} autoComplete="off" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium">{t("ID da voz")}</span>
            <input value={voiceId} onChange={(e) => setVoiceId(e.target.value)} className={input} placeholder={t("Ex.: 7f92f8afb8ec43bf81429cc1c9199cb1")} />
            <span className="mt-1 block text-xs text-muted-foreground">{t("Copie o ID na página da voz em fish.audio.")}</span>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium">{t("Modelo")}</span>
            <input value={model} onChange={(e) => setModel(e.target.value)} className={input} placeholder={DEFAULT_MODEL} />
            <span className="mt-1 block text-xs text-muted-foreground">{language === "en" ? `"${DEFAULT_MODEL}" is free. Other models (e.g. s1) require API credit in your account.` : `"${DEFAULT_MODEL}" é gratuito. Para usar outro (ex.: s1), sua conta precisa ter saldo de API.`}</span>
          </label>
          <div className="flex gap-3">
            <Button type="submit" className="h-auto flex-1 rounded-xl py-3 font-medium">{t("Salvar")}</Button>
            <Button variant="secondary" type="button" onClick={test} disabled={testing} className="h-auto flex-1 rounded-xl py-3 font-medium">
              {testing ? t("Testando...") : t("Testar voz")}
            </Button>
          </div>
          {status && <p role="status" className="text-sm text-muted-foreground">{t(status)}</p>}
        </form>
        <a className="mt-4 block text-sm underline" href="/audio/CREDITS.txt">{t("Créditos das vozes")}</a>
      </div>
    </main>
  );
}
