import { SURAHS } from "@/constants/surahs";

export type QuranPosition = { surah: number; ayah: number };

export function normalizeArabicSearch(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[ـ\s]+/g, " ")
    .trim()
    .toLocaleLowerCase("ar");
}

export function matchesArabicSearch(value: string, query: string): boolean {
  const term = normalizeArabicSearch(query);
  return term.length === 0 || normalizeArabicSearch(value).includes(term);
}

export function isValidQuranPosition(value: unknown): value is QuranPosition {
  if (!value || typeof value !== "object") return false;
  const position = value as Partial<QuranPosition>;
  if (!Number.isInteger(position.surah) || !Number.isInteger(position.ayah)) return false;
  const surah = SURAHS[(position.surah as number) - 1];
  return Boolean(surah && (position.ayah as number) >= 1 && (position.ayah as number) <= Number(surah[1]));
}
