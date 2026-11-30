import { describe, expect, it } from "vitest";
import { DEFAULT_RECITER_ID, RECITERS, getReciter, isReciterId } from "../constants/reciters";
import { buildEveryAyahTracks, buildEveryAyahUrl, buildMp3QuranSurahUrl, buildOfflineTrackUris, expectedAudioTrackCount, getAyahCount, isCdnAudioUrl } from "../lib/audio-sources";

describe("Quran audio reciters and sources", () => {
  it("keeps all eight requested reciters distinct and defaults to Alafasy", () => {
    expect(RECITERS).toHaveLength(8);
    expect(new Set(RECITERS.map((reciter) => reciter.id)).size).toBe(8);
    expect(DEFAULT_RECITER_ID).toBe("ar.alafasy");
    expect(RECITERS.map((reciter) => reciter.name)).toEqual([
      "مشاري راشد العفاسي",
      "عبدالباسط عبدالصمد",
      "عبدالرحمن السديس",
      "ماهر المعيقلي",
      "سعد الغامدي",
      "خالد الجليل",
      "فارس عباد",
      "محمد صديق المنشاوي",
    ]);
    expect(isReciterId("ar.saoodshuraym")).toBe(false);
    expect(isReciterId("ar.aymanswoaid")).toBe(false);
    expect(isReciterId("ar.muhammadsiddiqalminshawi")).toBe(false);
    expect(getReciter("ar.saoodshuraym").name).toBe("مشاري راشد العفاسي");
  });

  it("builds the verified EveryAyah filename pattern for Saad Al-Ghamdi", () => {
    expect(buildEveryAyahUrl(1, 1)).toBe("https://everyayah.com/data/Ghamadi_40kbps/001001.mp3");
    expect(buildEveryAyahUrl(2, 286)).toBe("https://everyayah.com/data/Ghamadi_40kbps/002286.mp3");
    expect(buildEveryAyahTracks(1)).toHaveLength(7);
    expect(buildEveryAyahTracks(1)[6].title).toBe("الآية 7");
    expect(buildEveryAyahUrl(1, 1, "everyayah.faresabbad")).toBe("https://everyayah.com/data/Fares_Abbad_64kbps/001001.mp3");
    expect(buildEveryAyahTracks(1, "everyayah.faresabbad")).toHaveLength(7);
  });

  it("builds the verified Khalid Al-Jalil full-surah stream and offline count", () => {
    expect(buildMp3QuranSurahUrl(1)).toBe("https://cdn.mp3quran.net/audio/khalid-jalil/r1/001.mp3");
    expect(expectedAudioTrackCount(1, "mp3quran.khalid")).toBe(1);
    expect(expectedAudioTrackCount(1, "everyayah.ghamadi")).toBe(7);
    expect(expectedAudioTrackCount(1, "everyayah.faresabbad")).toBe(7);
  });

  it("allows audio only from the requested CDN and validates local file paths", () => {
    expect(isCdnAudioUrl("https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3")).toBe(true);
    expect(isCdnAudioUrl("https://cdn.islamic.network/quran/audio/128/ar.minshawi/1.mp3")).toBe(true);
    expect(isCdnAudioUrl("https://example.com/audio/1.mp3")).toBe(false);
    expect(getAyahCount(114)).toBe(6);
    expect(() => buildEveryAyahUrl(115, 1)).toThrow(RangeError);
    expect(() => buildEveryAyahUrl(1, 8)).toThrow(RangeError);
    expect(buildOfflineTrackUris("file:///quran/", 2)).toEqual(["file:///quran/001.mp3", "file:///quran/002.mp3"]);
  });
});
