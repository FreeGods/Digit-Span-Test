export type TestKind = "forward" | "backward" | "lns";
/** @deprecated alias */
export type Direction = TestKind;

export const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H", "J", "L", "M", "N", "P", "R", "S", "T", "U", "V", "Z"];

export function generateSequence(length: number, kind: TestKind = "forward"): string[] {
  const seq: string[] = [];
  if (kind !== "lns") {
    while (seq.length < length) {
      const d = String(Math.floor(Math.random() * 10));
      if (seq[seq.length - 1] !== d) seq.push(d);
    }
    return seq;
  }
  // Letter-Number Sequencing: no repeated items, at least one digit and one letter
  while (seq.length < length) {
    const useLetter = seq.length === 0 ? Math.random() < 0.5 : Math.random() < 0.5;
    const pool = useLetter ? LETTERS : "123456789".split("");
    const t = pool[Math.floor(Math.random() * pool.length)]!;
    if (!seq.includes(t)) seq.push(t);
  }
  const hasD = seq.some((t) => /\d/.test(t));
  const hasL = seq.some((t) => /[A-Z]/.test(t));
  if (length >= 2 && (!hasD || !hasL)) return generateSequence(length, kind);
  return seq;
}

export function expectedAnswer(seq: string[], kind: TestKind): string[] {
  if (kind === "forward") return seq;
  if (kind === "backward") return [...seq].reverse();
  const digits = seq.filter((t) => /\d/.test(t)).sort();
  const letters = seq.filter((t) => /[A-Z]/.test(t)).sort();
  return [...digits, ...letters];
}

export function isCorrect(seq: (string | number)[], answer: string, kind: TestKind): boolean {
  const s = seq.map(String);
  const clean = answer.toUpperCase().replace(/[^0-9A-Z]/g, "");
  return clean === expectedAnswer(s, kind).join("");
}

export const MAX_LENGTH = 10;
export const TRIALS_PER_LENGTH = 2;
/** Digit spans start easier (2) than before; LNS starts at 2 as in the classic test. */
export const startLength = (_kind: TestKind) => 2;
export const START_LENGTH = 2;

export interface TestState {
  length: number;
  trial: number;
  correctAtLength: number;
  failsAtLength: number;
  span: number;
  done: boolean;
}

export const initialState = (start = START_LENGTH): TestState => ({
  length: start,
  trial: 0,
  correctAtLength: 0,
  failsAtLength: 0,
  span: 0,
  done: false,
});

/**
 * Digit spans (smooth): move up after 2 correct at a length, a single miss is forgiven;
 * the test ends after 2 misses at the same length.
 * LNS (classic): 2 trials per length, ends when both fail.
 */
export function advance(s: TestState, correct: boolean, kind: TestKind = "forward"): TestState {
  const span = correct ? Math.max(s.span, s.length) : s.span;
  const fails = s.failsAtLength + (correct ? 0 : 1);
  const corrects = s.correctAtLength + (correct ? 1 : 0);
  const trial = s.trial + 1;
  if (fails >= 2) return { ...s, span, failsAtLength: fails, correctAtLength: corrects, trial, done: true };
  const levelUp = kind === "lns" ? trial >= TRIALS_PER_LENGTH : corrects >= 2;
  if (!levelUp) return { ...s, span, failsAtLength: fails, correctAtLength: corrects, trial };
  if (s.length >= MAX_LENGTH) return { ...s, span, done: true };
  return { length: s.length + 1, trial: 0, correctAtLength: 0, failsAtLength: 0, span, done: false };
}
