import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_LANGUAGE, itemText, LANGUAGE_KEY, loadLanguage, saveLanguage, speechLocale } from "@/lib/language";

describe("Language preferences", () => {
  beforeEach(() => localStorage.clear());
  it("defaults to English without inferring the device language", () => {
    expect(DEFAULT_LANGUAGE).toBe("en");
    expect(loadLanguage()).toBe("en");
    expect(speechLocale(loadLanguage())).toBe("en-US");
    expect(itemText("3", loadLanguage())).toBe("three");
  });
  it("saves and restores Portuguese for audio", () => {
    saveLanguage("pt");
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe("pt");
    expect(loadLanguage()).toBe("pt");
    expect(speechLocale(loadLanguage())).toBe("pt-BR");
    expect(itemText("3", loadLanguage())).toBe("três");
    expect(itemText("H", loadLanguage())).toBe("agá");
  });
  it("switches back to English including letter pronunciation", () => {
    saveLanguage("pt"); saveLanguage("en");
    expect(loadLanguage()).toBe("en");
    expect(itemText("H", loadLanguage())).toBe("aitch");
  });
});