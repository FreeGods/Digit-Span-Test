import { describe, it, expect } from "vitest";
import { computeStats, type Session } from "@/lib/history";
const s = (kind: Session["kind"], span: number, hits: number, total: number): Session => ({ at: 0, kind, mode: "visual", span, hits, total });
describe("computeStats", () => {
  it("calcula porcentagem de acertos", () => {
    expect(computeStats([s("forward", 5, 3, 4), s("forward", 6, 1, 4)]).accuracy).toBe(50);
  });
  it("acha o teste mais jogado e o melhor", () => {
    const r = computeStats([s("lns", 4, 1, 2), s("backward", 7, 1, 2), s("lns", 3, 1, 2)]);
    expect(r.mostPlayed).toBe("lns");
    expect(r.best).toBe(7);
  });
});
