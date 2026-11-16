export type Session = { at: number; kind: "forward" | "backward" | "lns"; mode: "visual" | "audio"; span: number; hits: number; total: number };
const KEY = "mente-ativa-history";

export function loadHistory(): Session[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}
export function addSession(s: Session) {
  const all = [...loadHistory(), s].slice(-500);
  localStorage.setItem(KEY, JSON.stringify(all));
}
export function clearHistory() { localStorage.removeItem(KEY); }

export function computeStats(list: Session[]) {
  const hits = list.reduce((a, s) => a + s.hits, 0);
  const total = list.reduce((a, s) => a + s.total, 0);
  const counts: Record<string, number> = {};
  for (const s of list) counts[s.kind] = (counts[s.kind] ?? 0) + 1;
  const most = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return {
    sessions: list.length,
    accuracy: total ? Math.round((hits / total) * 100) : null,
    best: list.reduce((m, s) => Math.max(m, s.span), 0),
    mostPlayed: most,
  };
}
