import { useLanguage } from "@/components/LanguageProvider";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteNav } from "@/components/SiteNav";

export const Route = createFileRoute("/suporte")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Alphabet practice — Mente Ativa" },
      { name: "description", content: "Practice alphabetical order and letter positions." },
      { property: "og:title", content: "Alphabet practice — Mente Ativa" },
      { property: "og:description", content: "Quick exercises to practice the alphabet and its order." },
    ],
  }),
  component: Suporte,
});

const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
type Drill = "next" | "prev" | "position" | "order";

const DRILLS: { v: Drill; l: string; d: string }[] = [
  { v: "next", l: "Qual vem depois?", d: "Escolha a letra seguinte" },
  { v: "prev", l: "Qual vem antes?", d: "Escolha a letra anterior" },
  { v: "position", l: "Posição", d: "Qual o número da letra?" },
  { v: "order", l: "Ordenar", d: "Toque nas letras em ordem" },
];

const rand = (n: number) => Math.floor(Math.random() * n);
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

interface Q { prompt: string; answer: string; options: string[] }

function makeQuestion(drill: Drill): Q {
  if (drill === "position") {
    const i = rand(26);
    const ans = String(i + 1);
    const opts = new Set([ans]);
    while (opts.size < 4) {
      const o = i + 1 + (rand(7) - 3);
      if (o >= 1 && o <= 26) opts.add(String(o));
    }
    return { prompt: ABC[i]!, answer: ans, options: shuffle([...opts]) };
  }
  const i = drill === "next" ? rand(25) : rand(25) + 1;
  const ans = ABC[drill === "next" ? i + 1 : i - 1]!;
  const opts = new Set([ans]);
  while (opts.size < 4) {
    const o = ABC[Math.min(25, Math.max(0, i + rand(7) - 3))]!;
    if (o !== ABC[i]) opts.add(o);
  }
  return { prompt: ABC[i]!, answer: ans, options: shuffle([...opts]) };
}

function Suporte() {
  const { t } = useLanguage();
  const [drill, setDrill] = useState<Drill>("next");

  return (
    <main className="min-h-screen px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <header className="mb-10 flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="text-3xl font-bold text-primary">Mente Ativa</h1>
          <SiteNav />
        </header>
        <h2 className="text-5xl font-bold leading-tight">{t("Treino do alfabeto")}</h2>
        <p className="mt-3 text-muted-foreground">{t("Ajuda na Sequência Letra-Número: quanto mais automática a ordem das letras, mais fácil o teste.")}</p>

        <div className="mt-6 flex flex-wrap gap-1.5">
          {ABC.map((l, i) => (
            <span key={l} className="flex w-9 flex-col items-center rounded-lg bg-secondary py-1">
              <span className="font-display font-bold">{l}</span>
              <span className="text-[10px] text-muted-foreground">{i + 1}</span>
            </span>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DRILLS.map((d) => (
            <button key={d.v} onClick={() => setDrill(d.v)}
              className={`rounded-2xl border-2 p-4 text-left transition ${drill === d.v ? "border-primary bg-card" : "border-transparent bg-secondary"}`}>
              <span className="block font-display font-bold">{t(d.l ?? "")}</span>
              <span className="text-xs text-muted-foreground">{t(d.d ?? "")}</span>
            </button>
          ))}
        </div>

        <div className="mt-6">
          {drill === "order" ? <OrderDrill /> : <QuizDrill key={drill} drill={drill} />}
        </div>
      </div>
    </main>
  );
}

function Score({ hits, total, streak }: { hits: number; total: number; streak: number }) {
  const { t } = useLanguage();
  return (
    <div className="mb-4 flex justify-center gap-3 text-sm">
      <span className="rounded-full bg-secondary px-4 py-1.5">{t("Acertos:")} <strong>{hits}/{total}</strong></span>
      <span className="rounded-full bg-accent px-4 py-1.5 text-accent-foreground">{t("Sequência:")} <strong>{streak}</strong></span>
    </div>
  );
}

function QuizDrill({ drill }: { drill: Exclude<Drill, "order"> }) {
  const { t } = useLanguage();
  const [q, setQ] = useState<Q | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [s, setS] = useState({ hits: 0, total: 0, streak: 0 });

  useEffect(() => setQ(makeQuestion(drill)), [drill]);
  if (!q) return null;

  function pick(o: string) {
    if (picked || !q) return;
    setPicked(o);
    const ok = o === q.answer;
    setS((p) => ({ hits: p.hits + (ok ? 1 : 0), total: p.total + 1, streak: ok ? p.streak + 1 : 0 }));
    setTimeout(() => { setPicked(null); setQ(makeQuestion(drill)); }, ok ? 600 : 1300);
  }

  const question = drill === "next" ? t("Qual letra vem depois de") : drill === "prev" ? t("Qual letra vem antes de") : t("Qual a posição da letra");

  return (
    <div className="rounded-3xl border bg-card p-8 text-center shadow-sm">
      <Score {...s} />
      <p className="text-muted-foreground">{question}</p>
      <p key={q.prompt + s.total} className="animate-digit my-4 font-display text-8xl font-bold text-primary">{q.prompt}</p>
      <div className="grid grid-cols-4 gap-3">
        {q.options.map((o) => {
          const state = picked ? (o === q.answer ? "border-primary bg-primary text-primary-foreground" : o === picked ? "border-destructive text-destructive" : "opacity-40") : "hover:border-primary";
          return (
            <button key={o} onClick={() => pick(o)} className={`rounded-xl border-2 bg-background py-4 font-display text-2xl font-bold transition ${state}`}>{o}</button>
          );
        })}
      </div>
    </div>
  );
}

function OrderDrill() {
  const { t } = useLanguage();
  const [size, setSize] = useState(5);
  const [letters, setLetters] = useState<string[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [s, setS] = useState({ hits: 0, total: 0, streak: 0 });

  function newRound(n = size) {
    setLetters(shuffle(ABC).slice(0, n));
    setDone([]);
  }
  useEffect(() => newRound(), []);

  const sorted = [...letters].sort();
  const finished = letters.length > 0 && done.length === letters.length;

  function tap(l: string) {
    if (done.includes(l) || finished) return;
    if (l === sorted[done.length]) {
      const nd = [...done, l];
      setDone(nd);
      if (nd.length === letters.length) {
        setS((p) => ({ hits: p.hits + 1, total: p.total + 1, streak: p.streak + 1 }));
        setTimeout(() => newRound(), 900);
      }
    } else {
      setWrong(l);
      setS((p) => ({ ...p, total: p.total + 1, streak: 0 }));
      setTimeout(() => { setWrong(null); newRound(); }, 900);
    }
  }

  return (
    <div className="rounded-3xl border bg-card p-8 text-center shadow-sm">
      <Score {...s} />
      <p className="text-muted-foreground">{t("Toque nas letras em ordem alfabética")}</p>
      <div className="my-6 flex flex-wrap justify-center gap-3">
        {letters.map((l) => (
          <button key={l} onClick={() => tap(l)}
            className={`h-16 w-16 rounded-xl border-2 font-display text-3xl font-bold transition ${done.includes(l) ? "border-primary bg-primary text-primary-foreground" : wrong === l ? "border-destructive text-destructive" : "bg-background hover:border-primary"}`}>
            {l}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground">
        {t("Letras:")}
        {[4, 5, 6, 8].map((n) => (
          <button key={n} onClick={() => { setSize(n); newRound(n); }}
            className={`rounded-full px-3 py-1 ${size === n ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>{n}</button>
        ))}
      </div>
    </div>
  );
}
