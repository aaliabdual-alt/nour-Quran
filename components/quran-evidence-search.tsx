import { useMemo, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import quranData from "@/assets/data/quran.json";
import { SURAHS } from "@/constants/surahs";
import { Card } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";

type Verse = { surah: number; ayah: number; text: string };
const verses = (quranData as { verses: Verse[] }).verses;
const normalize = (s: string) => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "").replace(/[ٱأإآ]/g, "ا").replace(/ى/g, "ي");
export function QuranEvidenceSearch() {
  const { colors } = useNoor();
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(false);
  const results = useMemo(() => { const q = normalize(query.trim()); return q ? verses.filter((v) => normalize(v.text).includes(q)).slice(0, 30) : []; }, [query]);
  return <Card style={{ gap: 9 }}>
    <Text style={{ color: colors.text, textAlign: "right", fontWeight: "800" }}>البحث عن دليل من القرآن</Text>
    <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12 }}>ابحث بكلمة أو عبارة في النص القرآني المحلي؛ لا يصنّف البحث الآيات كفتوى أو تفسير.</Text>
    <TextInput value={query} onChangeText={setQuery} placeholder="اكتب كلمة للبحث في الآيات" placeholderTextColor={colors.muted} style={{ backgroundColor: colors.background, color: colors.text, borderRadius: 12, padding: 11, textAlign: "right" }}/>
    {query.trim() ? <Text style={{ color: colors.primary, textAlign: "right", fontWeight: "700" }}>نتائج: {results.length}{results.length === 30 ? "+" : ""}</Text> : null}
    {results.map((v) => <View key={`${v.surah}-${v.ayah}`} style={{ borderTopColor: colors.background, borderTopWidth: 1, paddingTop: 8, gap: 4 }}><Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>سورة {SURAHS[v.surah - 1]?.[0]} • آية {v.ayah}</Text><Text style={{ color: colors.text, textAlign: "right", fontSize: 18, lineHeight: 32 }}>{v.text}</Text></View>)}
    <TouchableOpacity onPress={() => setShown((v) => !v)}><Text style={{ color: colors.accent, textAlign: "right", fontWeight: "700" }}>{shown ? "إخفاء ملاحظة المصدر" : "ملاحظة المصدر"}</Text></TouchableOpacity>
    {shown ? <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>النص من ملف القرآن المحلي المضمّن بالمشروع. نتائج البحث لفظية ولا تعني أنها دليل مباشر على المسألة المحددة.</Text> : null}
  </Card>;
}
