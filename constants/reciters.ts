export const RECITERS = [
  { id: "ar.alafasy", name: "مشاري راشد العفاسي", source: "cdn.islamic.network" },
  { id: "ar.abdulbasitmurattal", name: "عبدالباسط عبدالصمد", source: "cdn.islamic.network" },
  { id: "ar.abdurrahmaansudais", name: "عبدالرحمن السديس", source: "cdn.islamic.network" },
  { id: "ar.mahermuaiqly", name: "ماهر المعيقلي", source: "cdn.islamic.network" },
  { id: "everyayah.ghamadi", name: "سعد الغامدي", source: "EveryAyah" },
  { id: "mp3quran.khalid", name: "خالد الجليل", source: "MP3Quran" },
  { id: "everyayah.faresabbad", name: "فارس عباد", source: "EveryAyah" },
  { id: "ar.minshawi", name: "محمد صديق المنشاوي", source: "cdn.islamic.network" },
] as const;

export type ReciterId = (typeof RECITERS)[number]["id"];
export const DEFAULT_RECITER_ID: ReciterId = "ar.alafasy";

export function isReciterId(value: string | null | undefined): value is ReciterId {
  return RECITERS.some((reciter) => reciter.id === value);
}

export function getReciter(id: string) {
  return RECITERS.find((reciter) => reciter.id === id) ?? RECITERS[0];
}
