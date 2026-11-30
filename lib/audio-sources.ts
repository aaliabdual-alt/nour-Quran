import type { ReciterId } from "@/constants/reciters";
import { SURAHS } from "@/constants/surahs";

export type RemoteAudioTrack = { uri: string; title: string };

const EVERYAYAH_RECITER_DIRECTORIES: Partial<Record<ReciterId, string>> = {
  "everyayah.ghamadi": "Ghamadi_40kbps",
  "everyayah.faresabbad": "Fares_Abbad_64kbps",
};

export function getAyahCount(surahNumber: number): number {
  const surah = SURAHS[surahNumber - 1];
  if (!surah) throw new RangeError(`رقم السورة غير صالح: ${surahNumber}`);
  return surah[1];
}

export function expectedAudioTrackCount(surahNumber: number, reciterId: ReciterId): number {
  const ayahCount = getAyahCount(surahNumber);
  return reciterId === "mp3quran.khalid" ? 1 : ayahCount;
}

export function buildEveryAyahUrl(surahNumber: number, ayahNumber: number, reciterId: ReciterId = "everyayah.ghamadi"): string {
  const ayahCount = getAyahCount(surahNumber);
  if (!Number.isInteger(ayahNumber) || ayahNumber < 1 || ayahNumber > ayahCount) {
    throw new RangeError(`رقم الآية غير صالح للسورة ${surahNumber}: ${ayahNumber}`);
  }
  const directory = EVERYAYAH_RECITER_DIRECTORIES[reciterId];
  if (!directory) throw new Error(`لا يوجد مجلد EveryAyah معرّف للقارئ ${reciterId}.`);
  const surahPart = String(surahNumber).padStart(3, "0");
  const ayahPart = String(ayahNumber).padStart(3, "0");
  return `https://everyayah.com/data/${directory}/${surahPart}${ayahPart}.mp3`;
}

export function buildEveryAyahTracks(surahNumber: number, reciterId: ReciterId = "everyayah.ghamadi"): RemoteAudioTrack[] {
  return Array.from({ length: getAyahCount(surahNumber) }, (_, index) => ({
    uri: buildEveryAyahUrl(surahNumber, index + 1, reciterId),
    title: `الآية ${index + 1}`,
  }));
}

export function buildMp3QuranSurahUrl(surahNumber: number): string {
  getAyahCount(surahNumber);
  return `https://cdn.mp3quran.net/audio/khalid-jalil/r1/${String(surahNumber).padStart(3, "0")}.mp3`;
}

export function isCdnAudioUrl(uri: string): boolean {
  return /^https:\/\/cdn\.islamic\.network\/quran\/audio\/\d+\/[^/]+\/\d+\.mp3$/.test(uri);
}

export async function fetchSurahAudioTracks(surahNumber: number, reciterId: ReciterId): Promise<RemoteAudioTrack[]> {
  if (EVERYAYAH_RECITER_DIRECTORIES[reciterId]) return buildEveryAyahTracks(surahNumber, reciterId);
  if (reciterId === "mp3quran.khalid") {
    return [{ uri: buildMp3QuranSurahUrl(surahNumber), title: `سورة ${SURAHS[surahNumber - 1][0]}` }];
  }

  const response = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/${reciterId}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const payload = await response.json() as {
    code?: number;
    data?: { ayahs?: Array<{ audio?: string | null; numberInSurah?: number }> };
  };
  const ayahs = payload.data?.ayahs;
  if (payload.code !== 200 || !Array.isArray(ayahs) || ayahs.length !== getAyahCount(surahNumber)) {
    throw new Error("تعذر استلام قائمة الآيات الصوتية من المصدر.");
  }

  const tracks = ayahs.map((ayah, index) => ({
    uri: ayah.audio ?? "",
    title: `الآية ${ayah.numberInSurah ?? index + 1}`,
  }));
  if (tracks.some((track) => !isCdnAudioUrl(track.uri))) {
    throw new Error("رابط الآية لا ينتمي إلى cdn.islamic.network.");
  }
  return tracks;
}

export function buildOfflineTrackUris(directory: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => `${directory}${String(index + 1).padStart(3, "0")}.mp3`);
}
