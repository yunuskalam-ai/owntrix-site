import { describe, expect, it } from "vitest";
import { matches } from "../../src/demo/views/assistant.ts";

describe("Assistant search", () => {
  it("finds a whole title in any script, as Notes does", () => {
    expect(matches("東京旅行 sample", "東京旅行")).toBe(true);
    expect(matches("بجٹ کا جائزہ", "بجٹ")).toBe(true);
    expect(matches("Café menu", "CAFÉ")).toBe(true);
  });

  it("matches two-letter words and ignores surrounding spaces", () => {
    expect(matches("AI review of the call", "  ai  ")).toBe(true);
    expect(matches("Budget review", "what about the budget?")).toBe(true);
  });

  it("treats composed and decomposed accents alike", () => {
    expect(matches("Cafe\u0301 menu", "café")).toBe(true);
  });

  it("does not match on single letters or an empty query", () => {
    expect(matches("Budget review", "x")).toBe(false);
    expect(matches("Budget review", "   ")).toBe(false);
    expect(matches("東京旅行", "大阪")).toBe(false);
  });
});
