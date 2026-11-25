import { VoiceAnswer } from "@/components/VoiceAnswer";
import { useLanguage } from "@/components/LanguageProvider";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { SiteNav } from "@/components/SiteNav";
import { expectedAnswer, isCorrect, type TestKind } from "@/lib/digit-span";
import { parseSequence, resizeRounds, upsertSaved, type CustomTest, type SavedTest } from "@/lib/custom-test";
import { preloadVoice, speakItem, stopSpeech } from "@/lib/speech";
import { playCorrect, playWrong } from "@/lib/feedback-sounds";

export const Route = createFileRoute("/personalizado")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Custom memory tests — Mente Ativa" },
      { name: "description", content: "Create custom memory tests with your own rounds and sequences." },
      { property: "og:title", content: "Custom memory tests — Mente Ativa" },
      { property: "og:description", content: "Choose exact rounds and sequences for your memory test." },
    ],
  }),
  component: CustomPage,
});

const KEY = "mente-ativa-custom";
const SAVED_KEY = "mente-ativa-custom-saved";
const KINDS: { v: TestKind; l: string }[] = [
  { v: "forward", l: "Direto" },
  { v: "backward", l: "Inverso" },
  { v: "lns", l: "Letra-Número" },
];
type Phase = "edit" | "presenting" | "answer" | "feedback" | "result";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function CustomPage() {
  const { t, language } = useLanguage();
  const [test, setTest] = useState<CustomTest>({ kind: "forward", rounds: ["", "", ""] });
  const [mode, setMode] = useState<"visual" | "audio">("visual");
  const [phase, setPhase] = useState<Phase>("edit");
  const [round, setRound] = useState(0);
  const [shown, setShown] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [results, setResults] = useState<boolean[]>([]);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const cancelled = useRef(false);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (v?.kind && Array.isArray(v.rounds)) setTest(v);
    } catch { /* ignore */ }
    return () => { cancelled.current = true; stopSpeech(); };
  }, []);

  const [saved, setSaved] = useState<SavedTest[]>([]);
  const [name, setName] = useState("");
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]");
      if (Array.isArray(v)) setSaved(v);
    } catch { /* ignore */ }
  }, []);
  function persist(list: SavedTest[]) {
    setSaved(list);
    localStorage.setItem(SAVED_KEY, JSON.stringify(list));
  }
  function saveCurrent() {
    if (!name.trim()) return;
    persist(upsertSaved(saved, { ...test, name }));
  }
  function load(s: SavedTest) {
    update({ kind: s.kind, rounds: s.rounds });
    setName(s.name);
  }

  function update(t: CustomTest) {
    setTest(t);
    localStorage.setItem(KEY, JSON.stringify(t));
  }

  const seqs = test.rounds.map((r) => parseSequence(r, test.kind));
  const valid = seqs.every((s) => s.length > 0);
  const seq = seqs[round] ?? [];

  async function present(i: number) {
    const s = seqs[i];
    if (!s) return;
    setRound(i);
    setAnswer("");
    setPhase("presenting");
    if (mode === "audio") setVoiceError(await preloadVoice(s, language));
    await wait(700);
    for (const d of s) {
      if (cancelled.current) return;
      if (mode === "visual") {
        setShown(d); await wait(800); setShown(null); await wait(200);
      } else {
        const t = Date.now();
        await speakItem(d, language);
        await wait(Math.max(200, 1000 - (Date.now() - t)));
      }
    }
    if (!cancelled.current) setPhase("answer");
  }

  function start() {
    cancelled.current = false;
    setResults([]);
    present(0);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = isCorrect(seq, answer, test.kind);
    setResults((r) => [...r, ok]);
    if (ok) playCorrect(); else playWrong();
    setPhase("feedback");
  }

  function quit() {
    cancelled.current = true;
    stopSpeech();
    setShown(null);
    setPhase("edit");
  }

  const card = "rounded-3xl border bg-card p-10 text-center shadow-sm";
  const btn = "rounded-xl bg-primary px-8 py-3 font-medium text-primary-foreground disabled:opacity-40";
  const lastOk = results[results.length - 1];

  return (
    <main className="min-h-screen px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <header className="mb-10 flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="text-3xl font-bold text-primary">Mente Ativa</h1>
          {phase !== "edit" ? <button onClick={quit} className="text-sm text-muted-foreground underline">{t("Sair")}</button> : <SiteNav />}
        </header>

        {phase === "edit" && (
          <section className="space-y-8">
            <div>
              <h2 className="text-5xl font-bold leading-tight">{t("Teste personalizado")}</h2>
              <p className="mt-3 text-muted-foreground">{t("Escolha o teste, quantas rodadas e a sequência exata de cada uma.")}</p>
            </div>
            {saved.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm font-medium uppercase tracking-wider text-muted-foreground">{t("Meus testes")}</p>
                {saved.map((s) => (
                  <div key={s.name} className="flex items-center gap-3 rounded-2xl bg-secondary px-5 py-3">
                    <button onClick={() => load(s)} className="flex-1 text-left">
                      <span className="block font-display text-lg font-bold">{s.name}</span>
                      <span className="text-sm text-muted-foreground">{t(KINDS.find((k) => k.v === s.kind)?.l ?? "")} · {s.rounds.length} {t("rodadas")}</span>
                    </button>
                    <button onClick={() => load(s)} className="text-sm font-medium text-primary underline">{t("Abrir")}</button>
                    <button onClick={() => confirm(`${t("Excluir")} "${s.name}"?`) && persist(saved.filter((x) => x.name !== s.name))} className="text-sm text-destructive underline">{t("Excluir")}</button>
                  </div>
                ))}
              </div>
            )}
            <Pick title={t("Teste")} value={test.kind} options={KINDS} onChange={(k) => update({ ...test, kind: k })} />
            <Pick title={t("Apresentação")} value={mode} options={[{ v: "visual", l: t("Na tela") }, { v: "audio", l: t("Áudio") }]} onChange={setMode} />
            <label className="block">
              <span className="mb-3 block text-sm font-medium uppercase tracking-wider text-muted-foreground">{t("Número de rodadas")}</span>
              <input type="number" min={1} max={50} value={test.rounds.length}
                onChange={(e) => update({ ...test, rounds: resizeRounds(test.rounds, Number(e.target.value)) })}
                className="w-32 rounded-xl border-2 border-input bg-background px-4 py-3 text-lg outline-none focus:border-primary" />
            </label>
            <div className="space-y-3">
              <p className="text-sm font-medium uppercase tracking-wider text-muted-foreground">{t("Sequências")}</p>
              {test.rounds.map((r, i) => (
                <label key={i} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 text-sm text-muted-foreground">{t("Rodada")} {i + 1}</span>
                  <input value={r} placeholder={test.kind === "lns" ? t("Ex.: 3B7A") : t("Ex.: 5821")}
                    onChange={(e) => update({ ...test, rounds: test.rounds.map((x, j) => (j === i ? parseSequence(e.target.value, test.kind).join("") : x)) })}
                    className="w-full rounded-xl border-2 border-input bg-background px-4 py-3 font-display text-xl tracking-[0.3em] outline-none focus:border-primary" />
                </label>
              ))}
            </div>
            <div className="space-y-3">
              <p className="text-sm font-medium uppercase tracking-wider text-muted-foreground">{t("Salvar este teste")}</p>
              <div className="flex gap-3">
                <input value={name} maxLength={60} placeholder={t("Nome do teste")} onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border-2 border-input bg-background px-4 py-3 text-lg outline-none focus:border-primary" />
                <button onClick={saveCurrent} disabled={!name.trim() || !valid} className="shrink-0 rounded-xl bg-secondary px-6 py-3 font-medium disabled:opacity-40">{t("Salvar")}</button>
              </div>
            </div>
            <button onClick={start} disabled={!valid} className={`w-full py-4 text-lg ${btn}`}>
              {valid ? t("Começar") : t("Preencha todas as rodadas")}
            </button>
          </section>
        )}

        {phase === "presenting" && (
          <div className={card}>
            <p className="text-sm text-muted-foreground">{t("Rodada")} {round + 1} {t("de")} {seqs.length}</p>
            <div className="flex h-56 items-center justify-center">
              {mode === "visual"
                ? shown !== null && <span key={Math.random()} className="animate-digit font-display text-9xl font-bold text-primary">{shown}</span>
                : <span className="animate-pulse text-6xl">🔊</span>}
            </div>
            {voiceError && <p className="text-xs text-destructive">{t("Voz do Fish Audio indisponível, usando voz padrão.")} {voiceError}</p>}
          </div>
        )}

        {phase === "answer" && (
          <div className={card}>
            <p className="text-muted-foreground">{t("Rodada")} {round + 1} {t("de")} {seqs.length} · {test.kind === "lns" ? t("números em ordem crescente, depois letras") : test.kind === "backward" ? t("digite invertido") : t("digite na mesma ordem")}</p>
            <form onSubmit={submit} className="mt-6">
              <input autoFocus value={answer} inputMode={test.kind === "lns" ? "text" : "numeric"}
                onChange={(e) => setAnswer(parseSequence(e.target.value, test.kind).join(""))}
                className="w-full rounded-xl border-2 border-input bg-background px-4 py-4 text-center font-display text-4xl tracking-[0.4em] outline-none focus:border-primary" />
              <VoiceAnswer letters={test.kind === "lns"} onAnswer={setAnswer} />
              <button disabled={!answer} className={`mt-6 w-full ${btn}`}>{t("Confirmar")}</button>
            </form>
          </div>
        )}

        {phase === "feedback" && (
          <div className={card}>
            <h2 className={`text-4xl font-bold ${lastOk ? "text-primary" : "text-destructive"}`}>{lastOk ? t("Correto!") : t("Incorreto")}</h2>
            <p className="mt-3 text-muted-foreground">{t("Resposta esperada:")} <strong className="text-foreground">{expectedAnswer(seq, test.kind).join(" ")}</strong></p>
            <button autoFocus onClick={() => (round + 1 < seqs.length ? present(round + 1) : setPhase("result"))} className={`mt-8 ${btn}`}>
              {round + 1 < seqs.length ? t("Próxima rodada") : t("Ver resultado")}
            </button>
          </div>
        )}

        {phase === "result" && (
          <div className={card}>
            <p className="text-muted-foreground">{t("Teste personalizado")}</p>
            <p className="mt-4 font-display text-8xl font-bold text-accent">{results.filter(Boolean).length}/{results.length}</p>
            <p className="mt-2 text-lg">{t("rodadas corretas")}</p>
            <ul className="mx-auto mt-6 max-w-xs space-y-1 text-left text-sm">
              {seqs.map((s, i) => (
                <li key={i} className="flex justify-between"><span>{t("Rodada")} {i + 1}: {s.join(" ")}</span><span className={results[i] ? "text-primary" : "text-destructive"}>{results[i] ? "✓" : "✗"}</span></li>
              ))}
            </ul>
            <div className="mt-8 flex justify-center gap-3">
              <button onClick={start} className={btn}>{t("Repetir")}</button>
              <button onClick={() => setPhase("edit")} className="rounded-xl bg-secondary px-8 py-3 font-medium">{t("Editar")}</button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function Pick<T extends string>({ title, value, options, onChange }: { title: string; value: T; options: { v: T; l: string }[]; onChange: (v: T) => void }) {
  const { t } = useLanguage();
  return (
    <div>
      <p className="mb-3 text-sm font-medium uppercase tracking-wider text-muted-foreground">{title}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.v} onClick={() => onChange(o.v)}
            className={`rounded-full border-2 px-5 py-2 font-medium transition ${value === o.v ? "border-primary bg-card" : "border-transparent bg-secondary"}`}>{t(o.l ?? "")}</button>
        ))}
      </div>
    </div>
  );
}
