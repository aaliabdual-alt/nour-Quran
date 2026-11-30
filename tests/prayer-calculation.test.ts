import { describe, expect, it } from "vitest";
import { CalculationMethod, Coordinates, Prayer, PrayerTimes, Qibla } from "adhan";

describe("offline prayer calculation", () => {
  const coordinates = new Coordinates(15.3694, 44.1910);
  const date = new Date(2026, 10, 30, 12, 0, 0);

  it("calculates finite prayer times for supported methods", () => {
    for (const method of [CalculationMethod.MuslimWorldLeague(), CalculationMethod.Egyptian(), CalculationMethod.UmmAlQura()]) {
      const times = new PrayerTimes(coordinates, date, method);
      for (const prayer of [Prayer.Fajr, Prayer.Sunrise, Prayer.Dhuhr, Prayer.Asr, Prayer.Maghrib, Prayer.Isha]) {
        expect(times.timeForPrayer(prayer)?.getTime()).toBeTypeOf("number");
      }
    }
  });

  it("calculates a Qibla bearing in the compass range", () => {
    const bearing = Qibla(coordinates);
    expect(Number.isFinite(bearing)).toBe(true);
    expect(bearing).toBeGreaterThanOrEqual(0);
    expect(bearing).toBeLessThan(360);
  });
});
