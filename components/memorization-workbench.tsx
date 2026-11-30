import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import quranData from "@/assets/data/quran.json";
import { SURAHS } from "@/constants/surahs";
import { Card, Icon } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";

const KEY = "noor.memorization.progress.v1";
type Verse = { surah: number; ayah: number; text: string };
const verses = (quranData as { verses: Verse[] }).verses;
type Progress = Record<string, { memorized: number[]; review: number; lastDate: string }>;
const today = () => new Date().toISOString().slice(0, 10);
export function MemorizationWorkbench() {
  const { colors } = useNoor();
  const [surah, setSurah] = useState(1);
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(3);
  const [quizVerse, setQuizVerse] = useState<number | null>(null);
  const [quizSeed, setQuizSeed] = useState(1729);
  const [revealed, setRevealed] = useState(false);
  const [progress, setProgress] = useState<Progress>({});
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { AsyncStorage.getItem(KEY).then((s) => { if (s) setProgress(JSON.parse(s) as Progress); }).catch(() => {}).finally(() => setLoaded(true)); }, []);
  useEffect(() => { if (loaded) AsyncStorage.setItem(KEY, JSON.stringify(progress)).catch(() => {}); }, [progress, loaded]);
  const max = SURAHS[surah - 1]?.[1] ?? 1;
  const validFrom = Math.min(Math.max(from, 1), max);
  const validTo = Math.min(Math.max(to, validFrom), max);
  const key = `${surah}:${validFrom}-${validTo}`;
  const current = progress[key] ?? { memorized: [], review: 0, lastDate: "" };
  const range = useMemo(() => verses.filter((v) => v.surah === surah && v.ayah >= validFrom && v.ayah <= validTo), [surah, validFrom, validTo]);
  const selectSurah = (next: number) => { const id = Math.min(114, Math.max(1, next)); setSurah(id); setFrom(1); setTo(Math.min(3, SURAHS[id - 1][1])); setQuizVerse(null); setRevealed(false); };
  const changeRange = (which: "from" | "to", delta: number) => { if (which === "from") { const n = Math.min(max, Math.max(1, from + delta)); setFrom(n); if (to < n) setTo(n); } else setTo(Math.min(max, Math.max(from, to + delta))); setQuizVerse(null); setRevealed(false); };
  const update = (patch: Partial<typeof current>) => setProgress((old) => ({ ...old, [key]: { ...current, ...patch } }));
  const nextQuiz = () => { if (!range.length) return; const nextSeed = (quizSeed * 48271) % 2147483647; const chosen = range[nextSeed % range.length]; setQuizSeed(nextSeed); setQuizVerse(chosen.ayah); setRevealed(false); };
  const quiz = range.find((v) => v.ayah === quizVerse);
  const completed = range.filter((v) => current.memorized.includes(v.ayah)).length;
  const smallButton = (label: string, action: () => void, disabled = false) => <TouchableOpacity disabled={disabled} onPress={action} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: disabled ? colors.card : colors.background, opacity: disabled ? 0.45 : 1 }}><Text style={{ color: colors.primary, fontWeight: "800" }}>{label}</Text></TouchableOpacity>;
  return <View style={{ gap: 12 }}>
    <Card style={{ gap: 12 }}>
      <Text style={{ textAlign: "right", color: colors.text, fontWeight: "800" }}>اختر سورة ومقطعًا للحفظ</Text>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
        {smallButton("السابق", () => selectSurah(surah - 1), surah === 1)}
        <View style={{ alignItems: "center", gap: 2 }}><Text style={{ color: colors.primary, fontWeight: "800", fontSize: 17 }}>{SURAHS[surah - 1][0]}</Text><Text style={{ color: colors.muted, fontSize: 11 }}>سورة {surah} • {max} آية</Text></View>
        {smallButton("التالي", () => selectSurah(surah + 1), surah === 114)}
      </View>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-around" }}>
        <View style={{ alignItems: "center", gap: 5 }}><Text style={{ color: colors.muted, fontSize: 12 }}>من آية</Text><View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 9 }}>{smallButton("−", () => changeRange("from", -1), from <= 1)}<Text style={{ color: colors.text, fontWeight: "800" }}>{validFrom}</Text>{smallButton("+", () => changeRange("from", 1), from >= max)}</View></View>
        <View style={{ alignItems: "center", gap: 5 }}><Text style={{ color: colors.muted, fontSize: 12 }}>إلى آية</Text><View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 9 }}>{smallButton("−", () => changeRange("to", -1), to <= from)}<Text style={{ color: colors.text, fontWeight: "800" }}>{validTo}</Text>{smallButton("+", () => changeRange("to", 1), to >= max)}</View></View>
      </View>
      <Text style={{ color: colors.primary, textAlign: "right", fontWeight: "700" }}>حفظ المقطع: {completed}/{range.length} آية</Text>
      <View style={{ height: 7, borderRadius: 8, backgroundColor: colors.background, overflow: "hidden" }}><View style={{ height: 7, width: `${range.length ? completed / range.length * 100 : 0}%`, backgroundColor: colors.primary }}/></View>
    </Card>
    <Card style={{ gap: 10 }}>
      <Text style={{ color: colors.text, textAlign: "right", fontWeight: "800" }}>آيات المقطع — من نص القرآن المرفق</Text>
      {range.map((v) => { const isDone = current.memorized.includes(v.ayah); return <View key={`${v.surah}:${v.ayah}`} style={{ gap: 8, borderBottomWidth: 1, borderBottomColor: colors.background, paddingBottom: 10 }}><Text style={{ color: colors.text, textAlign: "right", fontSize: 20, lineHeight: 36 }}>{v.text} <Text style={{ color: colors.primary, fontSize: 12 }}>۞ {v.ayah}</Text></Text><TouchableOpacity onPress={() => update({ memorized: isDone ? current.memorized.filter((a) => a !== v.ayah) : [...current.memorized, v.ayah], lastDate: today() })} style={{ alignSelf: "flex-start", flexDirection: "row-reverse", gap: 6, alignItems: "center", padding: 8, borderRadius: 10, backgroundColor: colors.background }}><Icon name={isDone ? "check-circle" : "bookmark-border"} color={isDone ? colors.accent : colors.primary} size={17}/><Text style={{ color: isDone ? colors.accent : colors.primary, fontWeight: "700", fontSize: 12 }}>{isDone ? "محفوظة — اضغط لإلغاء" : "علّم الآية محفوظة"}</Text></TouchableOpacity></View>; })}
      <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>النص يعرض كما هو من ملف القرآن المحلي. تقدّم الحفظ محفوظ على الجهاز.</Text>
    </Card>
    <Card style={{ gap: 10 }}>
      <Text style={{ color: colors.text, textAlign: "right", fontWeight: "800" }}>اختبار استرجاع عشوائي</Text>
      {smallButton("اختر آية للاختبار", nextQuiz)}
      {quiz ? <View style={{ gap: 9 }}><Text style={{ color: colors.primary, textAlign: "right", fontWeight: "700" }}>سورة {SURAHS[quiz.surah - 1][0]} — الآية {quiz.ayah}</Text>{revealed ? <Text style={{ color: colors.text, textAlign: "right", fontSize: 20, lineHeight: 36 }}>{quiz.text}</Text> : <Text style={{ color: colors.muted, textAlign: "right" }}>حاول تسميع الآية من حفظك ثم اكشف النص للتحقق.</Text>}{smallButton(revealed ? "إخفاء النص" : "كشف الآية", () => setRevealed((v) => !v))}</View> : <Text style={{ color: colors.muted, textAlign: "right" }}>اضغط زر الاختبار لبدء تمرين من المقطع المحدد.</Text>}
    </Card>
    <Card style={{ gap: 6 }}><Text style={{ color: colors.text, textAlign: "right", fontWeight: "800" }}>سجل المراجعة</Text><Text style={{ color: colors.muted, textAlign: "right" }}>عدد جلسات المراجعة المسجلة للمقطع: {current.review}</Text><Text style={{ color: colors.muted, textAlign: "right" }}>آخر مراجعة: {current.lastDate || "لم تسجل بعد"}</Text>{smallButton("سجل مراجعة اليوم", () => update({ review: current.review + 1, lastDate: today() }))}</Card>
  </View>;
}
