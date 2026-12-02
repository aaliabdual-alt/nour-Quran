import { CalculationMethod, Coordinates, PrayerTimes } from "adhan";

export const PRAYER_METHOD_IDS = ["MuslimWorldLeague", "Egyptian", "UmmAlQura"] as const;
export type CalculationId = (typeof PRAYER_METHOD_IDS)[number];
export type PrayerCoordinates = { latitude: number; longitude: number };

export function normalizeCalculationId(value: string | null | undefined): CalculationId {
  return PRAYER_METHOD_IDS.includes(value as CalculationId) ? (value as CalculationId) : "MuslimWorldLeague";
}

export function createPrayerTimes(coords: PrayerCoordinates, date: Date, methodId: CalculationId) {
  const params = CalculationMethod[methodId]();
  params.madhab = "shafi";
  return new PrayerTimes(new Coordinates(coords.latitude, coords.longitude), date, params);
}
