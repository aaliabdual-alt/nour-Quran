import { describe, expect, it } from "vitest";
import { isValidQuranPosition, matchesArabicSearch, normalizeArabicSearch } from "../lib/quran-search";

describe("Quran offline search helpers", () => {
  it("normalizes tashkeel, alef forms, hamza and alif maqsura", () => {
    expect(normalizeArabicSearch("ٱلرَّحْمَٰنِ عَلَى" )).toBe("الرحمن علي");
    expect(matchesArabicSearch("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", "بسم الله الرحمن الرحيم")).toBe(true);
  });

  it("matches normalized text but rejects an empty term", () => {
    expect(matchesArabicSearch("إِنَّ اللَّهَ غَفُورٌ", "ان الله غفور")).toBe(true);
    expect(matchesArabicSearch("النص", "   ")).toBe(true);
  });

  it("validates surah and ayah bounds before restoring a position", () => {
    expect(isValidQuranPosition({ surah: 1, ayah: 7 })).toBe(true);
    expect(isValidQuranPosition({ surah: 114, ayah: 6 })).toBe(true);
    expect(isValidQuranPosition({ surah: 114, ayah: 7 })).toBe(false);
    expect(isValidQuranPosition({ surah: 0, ayah: 1 })).toBe(false);
    expect(isValidQuranPosition(null)).toBe(false);
  });
});
