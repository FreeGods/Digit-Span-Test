import { VoiceAnswer } from "@/components/VoiceAnswer";
import { useLanguage } from "@/components/LanguageProvider";
import { createFileRoute } from "@tanstack/react-router";
import { SiteNav } from "@/components/SiteNav";
import { useEffect, useRef, useState } from "react";
import {
  advance,
  expectedAnswer,
  startLength,
  generateSequence,
  initialState,
  isCorrect,
  type Direction,
  type TestState,
} from "@/lib/digit-span";
import { preloadVoice, speakItem, stopSpeech } from "@/lib/speech";
import { addSession } from "@/lib/history";
import { playCorrect, playWrong } from "@/lib/feedback-sounds";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Mente Ativa — Cognitive tests: Digit Span" },
      { name: "description", content: "Test your working memory with forward and backward Digit Span and Letter–Number Sequencing, on screen or with audio." },
      { property: "og:title", content: "Mente Ativa — Cognitive tests" },
      { property: "og:description", content: "Forward and backward Digit Span with visual or spoken sequences." },
    ],
  }),
  component: Index,
});

type Mode = "visual" | "audio";
type Phase = "menu" | "ready" | "presenting" | "answer" | "feedback" | "result";

const TESTS: { v: Direction; l: string; d: string }[] = [
  { v: "forward", l: "Digit Span Direto", d: "Repita os números na mesma ordem." },
  { v: "backward", l: "Digit Span Inverso", d: "Repita os números de trás para frente." },
  { v: "lns", l: "Sequência Letra-Número", d: "Diga os números em ordem crescente, depois as letras em ordem alfabética." },
];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Index() {
  const { t, language } = useLanguage();
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [direction, setDirection] = useState<Direction>("forward");
  const [mode, setMode] = useState<Mode>("visual");
  const [phase, setPhase] = useState<Phase>("menu");
  const [state, setState] = useState<TestState>(initialState());
  const [seq, setSeq] = useState<string[]>([]);
  const [shown, setShown] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [lastCorrect, setLastCorrect] = useState(false);
  const cancelled = useRef(false);
  const tally = useRef({ hits: 0, total: 0 });
  const [records, setRecords] = useState<Record<string, number>>({});
  const recKey = `${direction}:${mode}`;
  const record = records[recKey] ?? 0;

  useEffect(() => {
    try { setRecords(JSON.parse(localStorage.getItem("mente-ativa-records") ?? "{}")); } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (state.span > record) {
      const nextRec = { ...records, [recKey]: state.span };
      setRecords(nextRec);
      localStorage.setItem("mente-ativa-records", JSON.stringify(nextRec));
    }
  }, [state.span]);

  useEffect(() => () => { cancelled.current = true; stopSpeech(); }, []);

  async function present(len: number) {
    const s = generateSequence(len, direction);
    setSeq(s);
    setAnswer("");
    setPhase("presenting");
    if (mode === "audio") setVoiceError(await preloadVoice(s, language));
    await wait(700);
    for (const d of s) {
      if (cancelled.current) return;
      if (mode === "visual") {
        setShown(d);
        await wait(800);
        setShown(null);
        await wait(200);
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
    window.speechSynthesis?.getVoices();
    tally.current = { hits: 0, total: 0 };
    setState(initialState(startLength(direction)));
    setPhase("ready");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = isCorrect(seq, answer, direction);
    setLastCorrect(ok);
    if (ok) playCorrect(); else playWrong();
    tally.current.total++;
    if (ok) tally.current.hits++;
    setState((s) => advance(s, ok, direction));
    setPhase("feedback");
  }

  function next() {
    if (state.done) {
      addSession({ at: Date.now(), kind: direction, mode, span: state.span, ...tally.current });
      setPhase("result");
    }
    else present(state.length);
  }

  function quit() {
    cancelled.current = true;
    stopSpeech();
    setShown(null);
    setPhase("menu");
  }

  const test = TESTS.find((entry) => entry.v === direction) ?? TESTS[0];
  if (!test) return null;
  const label = t(test.l);

  return (
    <main className="min-h-screen px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <header className="mb-10 flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="text-3xl font-bold text-primary">Mente Ativa</h1>
          {phase !== "menu" ? (
            <button onClick={quit} className="text-sm text-muted-foreground underline">{t("Sair")}</button>
          ) : <SiteNav />}
        </header>
        {phase !== "menu" && (
          <div className="mb-4 flex justify-center gap-3 text-sm">
            <span className="rounded-full bg-secondary px-4 py-1.5">{t("Atual:")} <strong>{state.span || "—"}</strong></span>
            <span className="rounded-full bg-accent px-4 py-1.5 text-accent-foreground">
              {t("Recorde:")} <strong>{record || "—"}</strong>{state.span > 0 && state.span >= record ? t(" · novo!") : ""}
            </span>
          </div>
        )}

        {phase === "menu" && (
          <section className="space-y-8">
            <div>
              <h2 className="text-5xl font-bold leading-tight">{t("Memória de trabalho")}</h2>
              <p className="mt-3 text-muted-foreground">{t("Escolha um teste. A cada acerto, a sequência fica maior.")}</p>
            </div>
            <div>
              <p className="mb-3 text-sm font-medium uppercase tracking-wider text-muted-foreground">{t("Teste")}</p>
              <div className="grid gap-3">
                {TESTS.map((entry) => (
                  <button key={entry.v} onClick={() => setDirection(entry.v)}
                    className={`rounded-2xl border-2 p-5 text-left transition ${direction === entry.v ? "border-primary bg-card" : "border-transparent bg-secondary"}`}>
                    <span className="block font-display text-xl font-bold">{t(entry.l)}</span>
                    <span className="text-sm text-muted-foreground">{t(entry.d)}</span>
                    <span className="mt-2 block text-xs font-medium text-primary">
                      {t("Recorde — tela:")} {records[`${entry.v}:visual`] ?? "—"} {t(" · áudio:")} {records[`${entry.v}:audio`] ?? "—"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <Choice title={t("Apresentação")} value={mode} onChange={setMode} options={[
              { v: "visual", l: t("Na tela"), d: t("Números aparecem um a um") },
              { v: "audio", l: t("Áudio"), d: t("Uma voz fala os números") },
            ]} />
            <button onClick={start} className="w-full rounded-xl bg-primary py-4 text-lg font-medium text-primary-foreground transition hover:opacity-90">
              {t("Começar")}
            </button>
          </section>
        )}

        {phase === "ready" && (
          <Card>
            <h2 className="text-3xl font-bold">{label}</h2>
            <p className="mt-3 text-muted-foreground">
              {mode === "audio" ? t("Ligue o som. ") : ""}
              {t(test.d)}
            </p>
            <button onClick={() => present(state.length)} className="mt-8 rounded-xl bg-primary px-8 py-3 font-medium text-primary-foreground">{t("Iniciar")}</button>
          </Card>
        )}

        {phase === "presenting" && (
          <Card>
            <p className="text-sm text-muted-foreground">{state.length} {t("dígitos · tentativa")} {state.trial + 1}</p>
            <div className="flex h-56 items-center justify-center">
              {mode === "visual" ? (
                shown !== null && <span key={Math.random()} className="animate-digit font-display text-9xl font-bold text-primary">{shown}</span>
              ) : (
                <span className="animate-pulse text-6xl">🔊</span>
              )}
            </div>
            {voiceError && <p className="text-xs text-destructive">{t("Voz do Fish Audio indisponível, usando voz padrão.")} {voiceError}</p>}
          </Card>
        )}

        {phase === "answer" && (
          <Card>
            <p className="text-muted-foreground">{direction === "lns" ? t("Números em ordem crescente, depois letras em ordem alfabética") : `${t("Digite a sequência ")}${direction === "backward" ? t("invertida") : ""}`}</p>
            <form onSubmit={submit} className="mt-6">
              <input
                autoFocus inputMode={direction === "lns" ? "text" : "numeric"} value={answer}
                onChange={(e) => setAnswer(direction === "lns" ? e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "") : e.target.value.replace(/\D/g, ""))}
                className="w-full rounded-xl border-2 border-input bg-background px-4 py-4 text-center font-display text-4xl tracking-[0.4em] outline-none focus:border-primary"
              />
              <VoiceAnswer letters={direction === "lns"} onAnswer={setAnswer} />
              <button disabled={!answer} className="mt-6 w-full rounded-xl bg-primary py-3 font-medium text-primary-foreground disabled:opacity-40">{t("Confirmar")}</button>
            </form>
          </Card>
        )}

        {phase === "feedback" && (
          <Card>
            <h2 className={`text-4xl font-bold ${lastCorrect ? "text-primary" : "text-destructive"}`}>{lastCorrect ? t("Correto!") : t("Incorreto")}</h2>
            <p className="mt-3 text-muted-foreground">
              {t("Resposta esperada:")} <strong className="text-foreground">{expectedAnswer(seq, direction).join(" ")}</strong>
            </p>
            <button onClick={next} autoFocus className="mt-8 rounded-xl bg-primary px-8 py-3 font-medium text-primary-foreground">
              {state.done ? t("Ver resultado") : t("Próxima")}
            </button>
          </Card>
        )}

        {phase === "result" && (
          <Card>
            <p className="text-muted-foreground">{label} · {mode === "visual" ? t("na tela") : t("áudio")}</p>
            <p className="mt-4 font-display text-8xl font-bold text-accent">{state.span || "—"}</p>
            <p className="mt-2 text-lg">{direction === "lns" ? t("itens de amplitude") : t("dígitos de amplitude")}</p>
            <button onClick={() => setPhase("menu")} className="mt-8 rounded-xl bg-primary px-8 py-3 font-medium text-primary-foreground">{t("Voltar ao início")}</button>
          </Card>
        )}
      </div>
    </main>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="rounded-3xl border bg-card p-10 text-center shadow-sm">{children}</div>;
}

function Choice<T extends string>({ title, value, onChange, options }: {
  title: string; value: T; onChange: (v: T) => void; options: { v: T; l: string; d: string }[];
}) {
  const { t } = useLanguage();
  return (
    <div>
      <p className="mb-3 text-sm font-medium uppercase tracking-wider text-muted-foreground">{title}</p>
      <div className="grid grid-cols-2 gap-3">
        {options.map((o) => (
          <button key={o.v} onClick={() => onChange(o.v)}
            className={`rounded-2xl border-2 p-5 text-left transition ${value === o.v ? "border-primary bg-card" : "border-transparent bg-secondary"}`}>
            <span className="block font-display text-xl font-bold">{t(o.l ?? "")}</span>
            <span className="text-sm text-muted-foreground">{t(o.d ?? "")}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
