import type { TestKind } from "@/lib/digit-span";

export type CustomTest = { kind: TestKind; rounds: string[] };

/** Turns what the user typed into the sequence items (digits; letters too for LNS). */
export function parseSequence(raw: string, kind: TestKind): string[] {
  const clean = raw.toUpperCase().replace(kind === "lns" ? /[^0-9A-Z]/g : /\D/g, "");
  return clean.split("");
}

/** Resizes the round list to exactly `count` rounds, keeping what was typed. */
export function resizeRounds(rounds: string[], count: number): string[] {
  const n = Math.max(1, Math.min(50, Math.floor(count) || 1));
  return Array.from({ length: n }, (_, i) => rounds[i] ?? "");
}

export type SavedTest = CustomTest & { name: string };

/** Adds a saved test, replacing any existing one with the same name (case-insensitive). */
export function upsertSaved(list: SavedTest[], t: SavedTest): SavedTest[] {
  const name = t.name.trim();
  const rest = list.filter((x) => x.name.toLowerCase() !== name.toLowerCase());
  return [...rest, { ...t, name }].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}
