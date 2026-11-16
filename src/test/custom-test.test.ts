import { describe, expect, it } from "vitest";
import { parseSequence, resizeRounds } from "@/lib/custom-test";

describe("custom test", () => {
  it("keeps the exact digits typed, in order", () => {
    expect(parseSequence("3 8-1 5", "forward")).toEqual(["3", "8", "1", "5"]);
  });
  it("accepts letters only in letter-number test", () => {
    expect(parseSequence("a3b", "backward")).toEqual(["3"]);
    expect(parseSequence("a3b", "lns")).toEqual(["A", "3", "B"]);
  });
  it("sets exactly the chosen number of rounds", () => {
    expect(resizeRounds(["12", "345"], 4)).toEqual(["12", "345", "", ""]);
    expect(resizeRounds(["12", "345", "6789"], 1)).toEqual(["12"]);
  });
});

import { upsertSaved } from "@/lib/custom-test";
describe("upsertSaved", () => {
  it("replaces a test with the same name", () => {
    const a = upsertSaved([], { name: "Manhã", kind: "forward", rounds: ["12"] });
    const b = upsertSaved(a, { name: "manhã ", kind: "lns", rounds: ["1A"] });
    expect(b).toHaveLength(1);
    expect(b[0]!.kind).toBe("lns");
  });
});
