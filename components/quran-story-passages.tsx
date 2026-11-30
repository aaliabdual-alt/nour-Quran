import { useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import quranData from "@/assets/data/quran.json";
import { SURAHS } from "@/constants/surahs";
import { Card } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";

type Verse = { surah: number; ayah: number; text: string };
const verses = (quranData as { verses: Verse[] }).verses;
// Passage ranges point to the Qur'an itself; no narrative text is authored here.
const STORIES = [
  { title: "أصحاب الكهف", refs: [{ surah: 18, from: 9, to: 26 }] },
  { title: "ذو القرنين", refs: [{ surah: 18, from: 83, to: 98 }] },
  { title: "قارون", refs: [{ surah: 28, from: 76, to: 82 }] },
  { title: "فرعون", refs: [{ surah: 28, from: 3, to: 42 }, { surah: 20, from: 9, to: 79 }, { surah: 26, from: 10, to: 68 }, { surah: 79, from: 15, to: 26 }] },
  { title: "أصحاب الفيل", refs: [{ surah: 105, from: 1, to: 5 }] },
];
export function QuranStoryPassages() {
  const { colors } = useNoor();
  const [storyIndex, setStoryIndex] = useState(0);
  const story = STORIES[storyIndex];
  const matches = useMemo(() => verses.filter((v) => story.refs.some((r) => v.surah === r.surah && v.ayah >= r.from && v.ayah <= r.to)), [story]);
  return <View style={{ gap: 12 }}>
    <Card style={{ gap: 10 }}><Text style={{ color: colors.text, textAlign: "right", fontWeight: "800" }}>اختر القصة</Text><View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 7 }}>{STORIES.map((item, index) => <TouchableOpacity key={item.title} onPress={() => setStoryIndex(index)} style={{ padding: 9, borderRadius: 11, backgroundColor: index === storyIndex ? colors.primary : colors.background }}><Text style={{ color: index === storyIndex ? "white" : colors.text, fontWeight: "700", fontSize: 12 }}>{item.title}</Text></TouchableOpacity>)}</View><Text style={{ color: colors.muted, textAlign: "right", fontSize: 12 }}>النتائج أدناه آيات من المصحف المحلي تطابق ألفاظ البحث. المقاطع محددة من المصحف للاستدلال والقراءة، وليست تفسيرًا أو سردًا من إنشاء التطبيق.</Text></Card>
    <Card style={{ gap: 8 }}><Text style={{ color: colors.primary, textAlign: "right", fontWeight: "800" }}>{story.title} — {matches.length} آية مطابقة</Text>{matches.length ? matches.slice(0, 120).map((v) => <View key={`${v.surah}:${v.ayah}`} style={{ gap: 5, borderBottomWidth: 1, borderBottomColor: colors.background, paddingBottom: 9 }}><Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>سورة {SURAHS[v.surah - 1]?.[0]} • آية {v.ayah}</Text><Text style={{ color: colors.text, textAlign: "right", fontSize: 19, lineHeight: 34 }}>{v.text}</Text></View>) : <Text style={{ color: colors.muted, textAlign: "right" }}>لا توجد آيات تطابق هذه الكلمات في النص المحلي.</Text>}</Card>
  </View>;
}
