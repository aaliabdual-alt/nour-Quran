import { describe, expect, it } from "vitest";
import { migrateAdhkarProgress, parseAdhkarProgress, stableAdhkarId } from "../lib/adhkar-progress";

const items = [
  { category: "الصباح", title: "ذكر واحد", text: "سبحان الله" },
  { category: "المساء", title: "ذكر اثنين", text: "الحمد لله" },
];

describe("stable adhkar progress", () => {
  it("uses identity derived from content rather than list index", () => {
    expect(stableAdhkarId(items[0])).toBe(stableAdhkarId({ ...items[0] }));
    expect(stableAdhkarId(items[0])).not.toBe(stableAdhkarId(items[1]));
  });

  it("migrates counts and favorites from both older storage layouts", () => {
    const result = migrateAdhkarProgress(
      items,
      JSON.stringify({ "الصباح-ذكر واحد-0": 4 }),
      JSON.stringify(["الصباح-ذكر واحد-0"]),
      JSON.stringify({ counts: { "المساء:ذكر اثنين": 8 }, favorites: ["المساء:ذكر اثنين"] }),
    );
    expect(result.counts[stableAdhkarId(items[0])]).toBe(4);
    expect(result.counts[stableAdhkarId(items[1])]).toBe(8);
    expect(result.favorites).toContain(stableAdhkarId(items[0]));
    expect(result.favorites).toContain(stableAdhkarId(items[1]));
  });

  it("preserves the stored identity when correcting the misleading istighfar title", () => {
    const corrected = { category: "الاستغفار", title: "الإكثار من الاستغفار والتوبة", text: "وَاللَّهِ إِنِّي أَسْتَغْفِرُ اللَّهَ أَكْثَرَ مِنْ سَبْعِينَ مَرَّةً." };
    const previous = { ...corrected, title: "استغفار مئة مرة" };
    expect(stableAdhkarId(corrected)).toBe(stableAdhkarId(previous));

    const migrated = migrateAdhkarProgress(
      [corrected],
      JSON.stringify({ "الاستغفار-استغفار مئة مرة-0": 12 }),
      JSON.stringify(["الاستغفار-استغفار مئة مرة-0"]),
      JSON.stringify({ counts: { "الاستغفار:استغفار مئة مرة": 8 }, favorites: ["الاستغفار:استغفار مئة مرة"] }),
    );
    expect(migrated.counts[stableAdhkarId(corrected)]).toBe(12);
    expect(migrated.favorites).toContain(stableAdhkarId(corrected));
  });

  it("drops malformed saved state", () => {
    expect(parseAdhkarProgress("not-json")).toEqual({ counts: {}, favorites: [] });
    expect(parseAdhkarProgress(JSON.stringify({ counts: { good: 3, bad: -1, text: "x" }, favorites: ["good", 1] }))).toEqual({ counts: { good: 3 }, favorites: ["good"] });
  });
});
