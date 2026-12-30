import { describe, expect, it } from "vitest";
import { formatUsd, getInitialLocale, getMessageSources, isLocale, localeStorageKey, t } from "./i18n";

describe("MORPH3D localization", () => {
  it("provides a non-empty translation in all supported locales for every message", () => {
    for (const source of getMessageSources()) {
      expect(t("en", source), source).toBeTruthy();
      expect(t("ja", source), source).toBeTruthy();
      expect(t("zh-TW", source), source).toBeTruthy();
    }
  });

  it("formats amounts as USD in every locale", () => {
    for (const locale of ["en", "ja", "zh-TW"] as const) {
      expect(formatUsd(locale, 1234).replace(/[\s\u00a0\u202f]/g, " ")).toContain("USD");
    }
  });

  it("restores only recognized locales and otherwise defaults to Traditional Chinese", () => {
    expect(getInitialLocale({ getItem: (key) => key === localeStorageKey ? "ja" : null })).toBe("ja");
    expect(getInitialLocale({ getItem: () => "fr" })).toBe("zh-TW");
    expect(getInitialLocale({ getItem: () => { throw new Error("storage unavailable"); } })).toBe("zh-TW");
    expect(isLocale("en")).toBe(true);
    expect(isLocale("fr")).toBe(false);
  });

  it("interpolates localized dynamic values", () => {
    expect(t("en", "{count} 項提醒", { count: 2 })).toBe("2 note(s)");
    expect(t("ja", "感謝 {name}！已完成本機示範流程。", { name: "Kai" })).toContain("Kai");
  });
});
