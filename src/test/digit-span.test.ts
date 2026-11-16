import { describe, it, expect } from "vitest";
import { advance, initialState, isCorrect } from "@/lib/digit-span";

describe("digit span", () => {
  it("backward requires reversed order", () => {
    expect(isCorrect([1, 2, 3], "321", "backward")).toBe(true);
    expect(isCorrect([1, 2, 3], "123", "backward")).toBe(false);
  });
  it("forward requires same order", () => {
    expect(isCorrect([4, 5, 6], "456", "forward")).toBe(true);
  });
  it("letter-number: digits ascending then letters alphabetical", () => {
    expect(isCorrect(["T", "9", "A", "3"], "39AT", "lns")).toBe(true);
    expect(isCorrect(["T", "9", "A", "3"], "AT39", "lns")).toBe(false);
  });
  it("digit span: one miss is forgiven, two misses at a length end the test", () => {
    let s = initialState();
    expect(s.length).toBe(2);
    s = advance(s, true);
    s = advance(s, false);
    expect(s.done).toBe(false);
    s = advance(s, true); // 2 correct -> length 3
    expect(s.length).toBe(3);
    s = advance(s, false);
    s = advance(s, false);
    expect(s.done).toBe(true);
    expect(s.span).toBe(2);
  });
  it("lns: both trials failing ends the test", () => {
    let s = initialState();
    s = advance(s, false, "lns");
    s = advance(s, true, "lns");
    expect(s.length).toBe(3);
    s = advance(s, false, "lns");
    s = advance(s, false, "lns");
    expect(s.done).toBe(true);
  });
});
