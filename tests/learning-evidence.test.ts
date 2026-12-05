import { describe, expect, it } from "vitest";
import { findLearningAdhkar, findLearningVerses } from "../lib/learning-evidence";

describe("offline learning topic evidence", () => {
  it("shows Quran evidence for the response to supplication", () => {
    expect(findLearningVerses("answered-dua", "أوقات الاستجابة")).toEqual(
      expect.arrayContaining([expect.objectContaining({ surah: 2, ayah: 186 })]),
    );
  });

  it("shows the Quranic guidance on making supplication", () => {
    expect(findLearningVerses("answered-dua", "شروط الدعاء")).toEqual(
      expect.arrayContaining([expect.objectContaining({ surah: 7, ayah: 55 })]),
    );
  });

  it("links the topic of the wronged person to a Quranic passage", () => {
    expect(findLearningVerses("answered-dua", "دعاء المظلوم")).toEqual(
      expect.arrayContaining([expect.objectContaining({ surah: 4, ayah: 148 })]),
    );
  });

  it("shows the Quranic travel passage and authentic local travel adhkar", () => {
    const verses = findLearningVerses("answered-dua", "دعاء المسافر");
    expect(verses.some((verse) => verse.surah === 43 && verse.ayah === 13)).toBe(true);
    expect(findLearningAdhkar("answered-dua", "دعاء المسافر").map((item) => item.title)).toContain("دعاء السفر");
  });
});
