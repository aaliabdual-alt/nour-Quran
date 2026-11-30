import { describe, expect, it } from "vitest";
import quran from "../assets/data/quran.json";
import tafsir from "../assets/data/tafsir-muyassar.json";
import names from "../assets/data/names-99.json";
import adhkar from "../assets/data/adhkar.json";
import hadith from "../assets/data/hadith.json";
import { SURAHS } from "../constants/surahs";
import { SECTION_CATALOG } from "../constants/section-catalog";

describe("Noor Quran local content integrity", () => {
  it("includes 114 surahs and 6236 verses", () => {
    expect(SURAHS).toHaveLength(114);
    expect(quran.verses).toHaveLength(6236);
    expect(new Set(quran.verses.map((v) => `${v.surah}:${v.ayah}`)).size).toBe(6236);
  });
  it("has complete matching tafsir keys", () => {
    const qKeys = new Set(quran.verses.map((v) => `${v.surah}:${v.ayah}`));
    const tKeys = new Set(tafsir.verses.map((v) => `${v.surah}:${v.ayah}`));
    expect(tafsir.verses).toHaveLength(6236);
    expect(tKeys).toEqual(qKeys);
  });
  it("has local source metadata for adhkar and 99 names", () => {
    expect(adhkar.items.length).toBeGreaterThan(0);
    expect(adhkar.items.every((i) => i.text && i.source && i.url.startsWith("https://"))).toBe(true);
    expect(names.items).toHaveLength(99);
    expect(names.items.every((i) => i.text && i.source && i.url.startsWith("https://"))).toBe(true);
  });
  it("does not pretend hadith import is already bundled", () => {
    expect(hadith.available).toBe(false);
    expect(hadith.items).toHaveLength(0);
    expect(hadith.message).toContain("جاري التحميل");
  });
  it("keeps exactly 38 unique catalog sections", () => {
    expect(SECTION_CATALOG).toHaveLength(38);
    expect(new Set(SECTION_CATALOG.map((s) => s.id)).size).toBe(38);
  });
});
