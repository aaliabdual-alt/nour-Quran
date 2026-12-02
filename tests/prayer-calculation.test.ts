import { describe, expect, it } from "vitest";
import { CalculationMethod, Coordinates, Prayer, PrayerTimes, Qibla } from "adhan";
import { createPrayerTimes, normalizeCalculationId } from "../lib/prayer-calculations";
import { hasQiblaBearing } from "../lib/qibla";

const coordinates = { latitude: 15.3694, longitude: 44.191 };
const date = new Date(2026, 10, 30, 12, 0, 0);

describe("offline prayer calculation", () => {
  it("calculates finite prayer times for supported methods", () => {
    for (const id of ["MuslimWorldLeague", "Egyptian", "UmmAlQura"] as const) {
      const times = createPrayerTimes(coordinates, date, id);
      for (const prayer of [Prayer.Fajr, Prayer.Sunrise, Prayer.Dhuhr, Prayer.Asr, Prayer.Maghrib, Prayer.Isha]) {
        expect(times.timeForPrayer(prayer)?.getTime()).toBeTypeOf("number");
      }
    }
  });

  it("uses the same stored calculation-method key for every screen", () => {
    expect(normalizeCalculationId("Egyptian")).toBe("Egyptian");
    expect(normalizeCalculationId("UmmAlQura")).toBe("UmmAlQura");
    expect(normalizeCalculationId("unknown")).toBe("MuslimWorldLeague");
    const shared = createPrayerTimes(coordinates, date, "Egyptian");
    const params = CalculationMethod.Egyptian();
    params.madhab = "shafi";
    const previous = new PrayerTimes(new Coordinates(coordinates.latitude, coordinates.longitude), date, params);
    expect(shared.timeForPrayer(Prayer.Fajr)?.getTime()).toBe(previous.timeForPrayer(Prayer.Fajr)?.getTime());
  });

  it("accepts a zero-degree Qibla bearing as a valid bearing", () => {
    expect(hasQiblaBearing(0)).toBe(true);
    expect(hasQiblaBearing(359.99)).toBe(true);
    expect(hasQiblaBearing(null)).toBe(false);
    expect(hasQiblaBearing(Number.NaN)).toBe(false);
    const bearing = Qibla(new Coordinates(15.3694, 44.191));
    expect(hasQiblaBearing(bearing)).toBe(true);
  });
});
