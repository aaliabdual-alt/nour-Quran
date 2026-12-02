import { useMemo, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import quranData from "@/assets/data/quran.json";
import tafsirData from "@/assets/data/tafsir-muyassar.json";
import { SURAHS } from "@/constants/surahs";
import { Card } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";
import { matchesArabicSearch } from "@/lib/quran-search";

type Verse = { surah: number; ayah: number; text: string };
type Tafsir = { surah: number; ayah: number; tafsir: string };
const verses = (quranData as { verses: Verse[] }).verses;
const tafsir = new Map((tafsirData as { verses: Tafsir[] }).verses.map((item) => [`${item.surah}:${item.ayah}`, item.tafsir]));

type Props = { initialQuery?: string; title?: string };

export function QuranEvidenceSearch({ initialQuery = "", title = "البحث المحلي في القرآن والتفسير" }: Props) {
  const { colors } = useNoor();
  const [query, setQuery] = useState(initialQuery);
  const [shown, setShown] = useState(false);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return verses.flatMap((verse) => {
      const explanation = tafsir.get(`${verse.surah}:${verse.ayah}`) ?? "";
      const verseMatch = matchesArabicSearch(verse.text, query);
      const tafsirMatch = matchesArabicSearch(explanation, query);
      return verseMatch || tafsirMatch ? [{ verse, explanation, verseMatch, tafsirMatch }] : [];
    }).slice(0, 30);
  }, [query]);

  return <Card style={{ gap: 9 }}>
    <Text style={{ color: colors.text, textAlign: "right", fontWeight: "800" }}>{title}</Text>
    <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12, lineHeight: 20 }}>بحث يعمل دون إنترنت في نص المصحف والتفسير الميسّر المحفوظين داخل التطبيق. النتائج مطابقة لفظية، وليست تفسيرًا مستقلًا أو فتوى.</Text>
    <TextInput value={query} onChangeText={setQuery} placeholder="اكتب كلمة أو عبارة للبحث" placeholderTextColor={colors.muted} style={{ backgroundColor: colors.background, color: colors.text, borderRadius: 12, padding: 11, textAlign: "right" }} />
    {query.trim() ? <Text style={{ color: colors.primary, textAlign: "right", fontWeight: "700" }}>نتائج مطابقة: {results.length}{results.length === 30 ? "+" : ""}</Text> : null}
    {results.map(({ verse, explanation, verseMatch, tafsirMatch }) => <View key={`${verse.surah}-${verse.ayah}`} style={{ borderTopColor: colors.background, borderTopWidth: 1, paddingTop: 8, gap: 4 }}>
      <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>سورة {SURAHS[verse.surah - 1]?.[0]} • آية {verse.ayah} {verseMatch && tafsirMatch ? "• مطابقة في النص والتفسير" : tafsirMatch ? "• مطابقة في التفسير" : "• مطابقة في نص الآية"}</Text>
      <Text style={{ color: colors.text, textAlign: "right", fontSize: 18, lineHeight: 32 }}>{verse.text}</Text>
      {tafsirMatch ? <Text style={{ color: colors.muted, textAlign: "right", fontSize: 13, lineHeight: 22 }}>التفسير الميسّر: {explanation}</Text> : null}
    </View>)}
    {query.trim() && results.length === 0 ? <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12 }}>لا يوجد تطابق حرفي بهذه العبارة في النسخة المحلية.</Text> : null}
    <TouchableOpacity onPress={() => setShown((value) => !value)}><Text style={{ color: colors.accent, textAlign: "right", fontWeight: "700" }}>{shown ? "إخفاء ملاحظة المصدر" : "ملاحظة المصدر"}</Text></TouchableOpacity>
    {shown ? <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>الآيات من ملف Tanzil المحلي، والتفسير من التفسير الميسر المحلي. نتائج البحث لا تحدد الحكم الشرعي ولا تغني عن الرجوع إلى أهل العلم.</Text> : null}
  </Card>;
}
