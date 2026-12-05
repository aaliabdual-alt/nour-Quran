import quranData from "@/assets/data/quran.json";
import tafsirData from "@/assets/data/tafsir-muyassar.json";
import { ADHKAR } from "@/constants/adhkar";

export type LearningVerse = {
  surah: number;
  ayah: number;
  text: string;
  tafsir?: string;
};

export type LearningDhikr = {
  title: string;
  text: string;
  source: string;
  category: string;
  url: string;
};

const STOP_WORDS = new Set([
  "ال", "في", "من", "عن", "على", "الى", "إلى", "ما", "مع", "هذا", "هذه", "ذلك", "تلك", "كيف", "متى",
  "الذي", "التي", "الذين", "اللاتي", "باقي", "تعريف", "امثلة", "أمثلة", "المحتوى", "المصادر", "المتابعة",
]);

const SECTION_TERMS: Record<string, string[]> = {
  tajweed: ["القرآن", "ترتيل", "تلاوة", "اقرأ"],
  sunan: ["رسول", "أسوة", "أطيعوا"],
  "life-duas": ["ربنا", "دعاء", "رزق", "شفاء"],
  ruqyah: ["أعوذ", "شفاء", "حسد", "الفلق", "الناس"],
  "answered-dua": ["دعاء", "أجيب", "ادعوا", "تضرعا"],
  aqeedah: ["الله", "آمنوا", "الملائكة", "الرسل"],
  rulings: ["يسألونك", "أحل", "حرم", "كتب عليكم"],
  "good-evil": ["المعروف", "المنكر", "العدل", "الإحسان"],
  fatwas: ["يسألونك", "أحل", "حرم"],
  prophets: ["نوح", "إبراهيم", "موسى", "عيسى"],
  seerah: ["رسول", "محمد", "هجرة", "بدر"],
  companions: ["الأنصار", "هاجروا", "الذين معه", "رسول"],
  mothers: ["أمهات المؤمنين", "نساء النبي", "أزواجه"],
  battles: ["بدر", "أحد", "الأحزاب", "حنين"],
  fiqh: ["يسألونك", "الوضوء", "الصلاة", "الزكاة", "الحج"],
  ramadan: ["رمضان", "الصيام", "كتب عليكم"],
  pilgrimage: ["الحج", "البيت", "الصفا", "المروة"],
  ethics: ["العدل", "الإحسان", "الصدق", "العفو"],
};

const TOPIC_TERMS: Record<string, string[]> = {
  "answered-dua|أوقات الاستجابة": ["أجيب", "قريب", "دعوة"],
  "answered-dua|شروط الدعاء": ["ادعوا", "تضرعا", "خفية", "المعتدين"],
  "answered-dua|دعاء المظلوم": ["من ظلم", "السوء", "دعوة"],
  "answered-dua|دعاء المسافر": ["سخر لنا هذا", "وإنا إلى ربنا لمنقلبون"],
  "life-duas|الرزق": ["رزق", "يبسط", "يقدر"],
  "life-duas|العمل": ["اعملوا", "عمل", "سعي"],
  "life-duas|الزواج": ["أزواج", "سكينة", "مودة"],
  "life-duas|المدرسة": ["علم", "زدني علما", "يعلمون"],
  "life-duas|السفر": ["سخر لنا هذا", "وإنا إلى ربنا لمنقلبون"],
  "life-duas|المرض": ["شفاء", "مرضت", "يرحمني"],
  "life-duas|الهم": ["حزن", "غم", "كرب"],
  "life-duas|الدين": ["دين", "قرض", "يغفر"],
  "life-duas|النجاح": ["فلاح", "يفلح", "توفيق"],
  "ruqyah|آيات الرقية": ["الفلق", "الناس", "حسد", "شفاء"],
  "ruqyah|أدعية الرقية": ["أعوذ", "رب الناس", "شفاء"],
  "ruqyah|رقية الأطفال": ["أعوذ", "حفظ", "ذرية"],
  "ruqyah|رقية البيت": ["البيت", "الفلق", "الناس"],
};

const ADHKAR_TOPIC_CATEGORIES: Record<string, string[]> = {
  "answered-dua|دعاء المسافر": ["السفر"],
  "life-duas|السفر": ["السفر"],
  "life-duas|المدرسة": ["طلب العلم"],
  "life-duas|المرض": ["أدعية قرآنية ونبوية عامة"],
  "life-duas|الهم": ["أدعية قرآنية ونبوية عامة", "الاستغفار"],
  "life-duas|الدين": ["أدعية قرآنية ونبوية عامة"],
  "life-duas|الوالدان": ["الوالدان"],
};

function normalize(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\u0621-\u064A0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function variants(term: string): string[] {
  const normalized = normalize(term);
  const tokens = normalized.split(" ").filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
  const result = [normalized, ...tokens];
  for (const token of tokens) {
    if (token.startsWith("ال") && token.length > 4) result.push(token.slice(2));
  }
  return [...new Set(result.filter((item) => item.length >= 3))];
}

function prepareTerms(terms: string[]): string[][] {
  return terms.map(variants);
}

function scoreTerms(normalized: string, terms: string[][]): number {
  if (!normalized || !terms.length) return 0;
  let score = 0;
  for (const termVariants of terms) {
    if (normalized.includes(termVariants[0])) score += 3;
    else if (termVariants.slice(1).some((variant) => normalized.includes(variant))) score += 1;
  }
  return score;
}

const tafsirByAyah = new Map(
  tafsirData.verses.map((entry) => [`${entry.surah}:${entry.ayah}`, entry.tafsir] as const),
);

const indexedVerses = quranData.verses.map((verse) => ({
  verse,
  normalizedText: normalize(verse.text),
  tafsir: tafsirByAyah.get(`${verse.surah}:${verse.ayah}`) ?? "",
  normalizedTafsir: normalize(tafsirByAyah.get(`${verse.surah}:${verse.ayah}`) ?? ""),
}));

function getTopicTerms(sectionId: string, topic: string): string[] {
  const explicit = TOPIC_TERMS[`${sectionId}|${topic}`];
  if (explicit) return explicit;
  const words = normalize(topic).split(" ").filter((word) => word.length >= 3 && !STOP_WORDS.has(word));
  return [...new Set(words)];
}

export function findLearningVerses(sectionId: string, topic: string, limit = 2): LearningVerse[] {
  const topicTerms = prepareTerms(getTopicTerms(sectionId, topic));
  const sectionTerms = prepareTerms(SECTION_TERMS[sectionId] ?? []);
  const ranked = indexedVerses.flatMap(({ verse, normalizedText, tafsir, normalizedTafsir }) => {
    const topicScore = scoreTerms(normalizedText, topicTerms) * 3 + scoreTerms(normalizedTafsir, topicTerms);
    const sectionScore = scoreTerms(normalizedText, sectionTerms) * 0.7 + scoreTerms(normalizedTafsir, sectionTerms) * 0.25;
    const score = topicScore + sectionScore;
    return score > 0 ? [{ verse, tafsir, score, topicScore }] : [];
  });
  ranked.sort((a, b) => b.topicScore - a.topicScore || b.score - a.score || a.verse.surah - b.verse.surah || a.verse.ayah - b.verse.ayah);
  return ranked.slice(0, limit).map(({ verse, tafsir }) => ({
    surah: verse.surah,
    ayah: verse.ayah,
    text: verse.text,
    ...(tafsir ? { tafsir } : {}),
  }));
}

export function findLearningAdhkar(sectionId: string, topic: string, limit = 2): LearningDhikr[] {
  const categories = ADHKAR_TOPIC_CATEGORIES[`${sectionId}|${topic}`];
  if (!categories) return [];
  const categorySet = new Set(categories.map(normalize));
  return (ADHKAR as LearningDhikr[])
    .filter((item) => categorySet.has(normalize(item.category)))
    .slice(0, limit);
}
