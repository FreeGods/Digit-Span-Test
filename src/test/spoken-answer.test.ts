import { describe, expect, it } from "vitest";
import { parseSpokenAnswer } from "@/lib/spoken-answer";

describe("spoken answers", () => {
  it("keeps leading zeroes, repeated digits and the spoken order", () => {
    expect(parseSpokenAnswer("zero três três, meia", "pt", false)).toBe("0336");
    expect(parseSpokenAnswer("oh 27 two", "en", false)).toBe("0272");
  });
  it("recognizes letter names only in mixed sequences", () => {
    expect(parseSpokenAnswer("2B 4A", "pt", true)).toBe("2B4A");
    expect(parseSpokenAnswer("dois bê xis", "pt", true)).toBe("2BX");
    expect(parseSpokenAnswer("one double you bee", "en", true)).toBe("1WB");
    expect(parseSpokenAnswer("one bee", "en", false)).toBe("");
  });
  it("rejects incomplete interpretations", () => {
    expect(parseSpokenAnswer("sete palavra dois", "pt", false)).toBe("");
  });
});
