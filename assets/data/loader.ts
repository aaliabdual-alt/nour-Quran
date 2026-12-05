/** Static bundled content is available offline. Hadith import is attempted on first access and cached. */
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import quran from "./quran.json";
import adhkar from "./adhkar.json";
import hadithStatus from "./hadith.json";
import tafsir from "./tafsir-muyassar.json";
import asma from "./names-99.json";
const CACHE_KEY = "noor.hadith.cache.v1";
const NAWAWI_CACHE_KEY = "noor.nawawi.cache.v1";
const NAWAWI_SOURCES = [
  "https://hadith-json.vercel.app/book/forties/nawawi40.json",
  "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-nawawi.json",
  "https://raw.githubusercontent.com/osamayy/40-hadith-nawawi-db/main/40-hadith-nawawi.json",
] as const;
const CACHE_FILE = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}hadith-cache.json` : null;
const SOURCES = {
  bukhari: "https://raw.githubusercontent.com/a0m0rajab/hadith-api/main/data/bukhari.json",
  muslim: "https://raw.githubusercontent.com/a0m0rajab/hadith-api/main/data/muslim.json",
  fallback: "https://cdn.jsdelivr.net/gh/a0m0rajab/hadith-api@main/data/bukhari.json",
};
export const localData = { quran, adhkar, hadithStatus, tafsir, asma };
export async function loadQuran() { return quran; }
export async function loadAdhkar() { return adhkar; }
export async function loadTafsir() { return tafsir; }
export async function loadAsma() { return asma; }
export type HadithImportState = { available: boolean; status: "ready" | "loading" | "error"; bukhari: unknown; muslim: unknown; message: string };
const FETCH_TIMEOUT_MS = 10_000;
async function fetchJson(url: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json() as Promise<unknown>;
  } finally {
    clearTimeout(timeout);
  }
}
export async function loadHadith(): Promise<HadithImportState> {
  try { if (CACHE_FILE) { const info = await FileSystem.getInfoAsync(CACHE_FILE); if (info.exists) { const parsed = JSON.parse(await FileSystem.readAsStringAsync(CACHE_FILE)) as HadithImportState; if (parsed.available && parsed.status === "ready") return parsed; } } const cache = await AsyncStorage.getItem(CACHE_KEY); if (cache) { const parsed = JSON.parse(cache) as HadithImportState; if (parsed.available && parsed.status === "ready") return parsed; } } catch { /* use network */ }
  try {
    let bukhari: unknown;
    try { bukhari = await fetchJson(SOURCES.bukhari); } catch { bukhari = await fetchJson(SOURCES.fallback); }
    const muslim = await fetchJson(SOURCES.muslim);
    const result: HadithImportState = { available: true, status: "ready", bukhari, muslim, message: "تم تحميل المصدرين وحفظ نسخة محلية." };
    const serialized = JSON.stringify(result);
    if (CACHE_FILE) await FileSystem.writeAsStringAsync(CACHE_FILE, serialized).catch(() => undefined);
    await AsyncStorage.setItem(CACHE_KEY, serialized).catch(() => undefined);
    return result;
  } catch { return { available: false, status: "error", bukhari: null, muslim: null, message: "تعذر تحميل بيانات الحديث. تحقق من اتصالك بالإنترنت ثم أعد المحاولة." }; }
}

/** Load the Forty Nawawi collection from a documented public JSON endpoint, cache it for offline use. */
export async function loadNawawi(): Promise<{ available: boolean; data: unknown; message: string; source?: string }> {
  // Return the verified cached response first, allowing the collection to work offline.
  try {
    const cached = await AsyncStorage.getItem(NAWAWI_CACHE_KEY);
    if (cached) return { available: true, data: JSON.parse(cached), message: "نسخة محلية محفوظة" };
  } catch { /* continue to sources */ }
  // Try independent published JSON mirrors; never synthesize missing hadith text.
  for (const source of NAWAWI_SOURCES) {
    try {
      const data = await fetchJson(source);
      const serialized = JSON.stringify(data);
      await AsyncStorage.setItem(NAWAWI_CACHE_KEY, serialized).catch(() => undefined);
      return { available: true, data, message: "تم استيراد البيانات وحفظ نسخة محلية", source };
    } catch { /* try next mirror */ }
  }
  return { available: false, data: null, message: "تعذر الاتصال بمصادر الأربعين النووية. تحقق من الإنترنت ثم أعد المحاولة." };
}
export const learningContentSources = {
  nawawi: NAWAWI_SOURCES,
  quran: "ملف القرآن العثماني المرفق محليًا",
  tafsir: "ملف التفسير الميسر المرفق محليًا",
  adhkar: "ملف الأذكار المرفق محليًا",
  asma: "ملف أسماء الله الحسنى المرفق محليًا",
} as const;
