import { useLanguage } from "@/components/LanguageProvider";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteNav } from "@/components/SiteNav";
import { clearHistory, computeStats, loadHistory, type Session } from "@/lib/history";

export const Route = createFileRoute("/historico")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "History and statistics — Mente Ativa" },
      { name: "description", content: "Track your working memory progress and test statistics." },
      { property: "og:title", content: "History and statistics — Mente Ativa" },
      { property: "og:description", content: "Review span progress, accuracy and your most played test." },
    ],
  }),
  component: Historico,
});

const NAMES: Record<Session["kind"], string> = { forward: "Direto", backward: "Inverso", lns: "Letra-Número" };

function Historico() {
  const { t, language } = useLanguage();
  const [list, setList] = useState<Session[]>([]);
  const [kind, setKind] = useState<Session["kind"]>("forward");
  useEffect(() => setList(loadHistory()), []);
  const st = computeStats(list);
  const filtered = list.filter((s) => s.kind === kind);

  return (
    <main className="min-h-screen px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <header className="mb-10 flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="text-3xl font-bold text-primary">Mente Ativa</h1>
          <SiteNav />
        </header>
        <h2 className="text-5xl font-bold leading-tight">{t("Histórico")}</h2>
        <p className="mt-3 text-muted-foreground">{t("Seus resultados ficam salvos neste navegador.")}</p>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label={t("Testes feitos")} value={st.sessions || "—"} />
          <Stat label={t("Acertos")} value={st.accuracy === null ? "—" : `${st.accuracy}%`} />
          <Stat label={t("Melhor amplitude")} value={st.best || "—"} />
          <Stat label={t("Mais jogado")} value={st.mostPlayed ? t(NAMES[st.mostPlayed as Session["kind"]]) : "—"} />
        </div>

        <div className="mt-10 flex gap-2">
          {(Object.keys(NAMES) as Session["kind"][]).map((k) => (
            <button key={k} onClick={() => setKind(k)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${kind === k ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
              {t(NAMES[k] ?? "")}
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-3xl border bg-card p-6">
          {filtered.length < 1 ? (
            <p className="py-10 text-center text-muted-foreground">{t("Nenhum resultado ainda. Faça um teste para começar.")}</p>
          ) : <Chart data={filtered.slice(-30)} />}
        </div>

        {filtered.length > 0 && (
          <ul className="mt-6 divide-y rounded-3xl border bg-card">
            {[...filtered].reverse().slice(0, 20).map((s, i) => (
              <li key={i} className="flex justify-between px-5 py-3 text-sm">
                <span className="text-muted-foreground">{new Date(s.at).toLocaleString(language === "pt" ? "pt-BR" : "en-US", { dateStyle: "short", timeStyle: "short" })} · {s.mode === "visual" ? t("tela") : t("áudio")}</span>
                <span><strong>{s.span || "—"}</strong> · {s.total ? Math.round((s.hits / s.total) * 100) : 0}% {t("acertos")}</span>
              </li>
            ))}
          </ul>
        )}

        {list.length > 0 && (
          <button onClick={() => { if (confirm(t("Apagar todo o histórico?"))) { clearHistory(); setList([]); } }}
            className="mt-6 text-sm text-destructive underline">{t("Apagar histórico")}</button>
        )}
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-secondary p-4">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold">{value}</p>
    </div>
  );
}

function Chart({ data }: { data: Session[] }) {
  const { t, language } = useLanguage();
  const W = 600, H = 200, P = 24;
  const max = Math.max(9, ...data.map((d) => d.span));
  const x = (i: number) => (data.length === 1 ? W / 2 : P + (i * (W - 2 * P)) / (data.length - 1));
  const y = (v: number) => H - P - (v / max) * (H - 2 * P);
  const pts = data.map((d, i) => `${x(i)},${y(d.span)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t("Evolução da amplitude")}>
      {[0, Math.round(max / 2), max].map((v) => (
        <g key={v}>
          <line x1={P} x2={W - P} y1={y(v)} y2={y(v)} className="stroke-border" />
          <text x={4} y={y(v) + 4} className="fill-muted-foreground text-[10px]">{v}</text>
        </g>
      ))}
      <polyline points={pts} fill="none" className="stroke-primary" strokeWidth={3} strokeLinejoin="round" />
      {data.map((d, i) => <circle key={i} cx={x(i)} cy={y(d.span)} r={4} className="fill-primary" />)}
    </svg>
  );
}
