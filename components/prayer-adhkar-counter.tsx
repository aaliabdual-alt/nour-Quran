import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Card } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";

const KEY = "noor.prayer-adhkar-counter.v1";
type Saved = { count: number; total: number; target: number; date: string; todayCount: number };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const initial: Saved = { count: 0, total: 0, target: 99, date: today(), todayCount: 0 };
export function PrayerAdhkarCounter() {
  const { colors } = useNoor();
  const [state, setState] = useState<Saved>(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { AsyncStorage.getItem(KEY).then((s) => { if (s) { const v = JSON.parse(s) as Saved; setState({ ...initial, ...v, date: v.date || today(), todayCount: v.date === today() ? v.todayCount || 0 : 0 }); } }).catch(() => {}).finally(() => setLoaded(true)); }, []);
  useEffect(() => { if (loaded) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {}); }, [state, loaded]);
  const inc = () => { setState((s) => ({ ...s, count: Math.min(s.target, s.count + 1), total: s.total + 1, date: today(), todayCount: (s.date === today() ? s.todayCount : 0) + 1 })); void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
  const reset = () => setState((s) => ({ ...s, count: 0 }));
  return <Card style={{ gap: 12 }}>
    <Text style={{ textAlign: "right", color: colors.text, fontWeight: "800" }}>عداد التسبيح بعد الصلاة</Text>
    <View style={{ flexDirection: "row-reverse", justifyContent: "center", gap: 8 }}>{[33, 99, 100, 1000].map((n) => <TouchableOpacity key={n} onPress={() => setState((s) => ({ ...s, target: n, count: Math.min(s.count, n) }))} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, backgroundColor: state.target === n ? colors.primary : colors.background }}><Text style={{ color: state.target === n ? "white" : colors.text, fontWeight: "800" }}>{n}</Text></TouchableOpacity>)}</View>
    <Text style={{ textAlign: "center", color: colors.primary, fontSize: 48, fontWeight: "900", fontVariant: ["tabular-nums"] }}>{state.count} / {state.target}</Text>
    <View style={{ height: 8, backgroundColor: colors.background, borderRadius: 10, overflow: "hidden" }}><View style={{ height: 8, width: `${Math.min(100, state.count / state.target * 100)}%`, backgroundColor: colors.primary }}/></View>
    <TouchableOpacity onPress={inc} style={{ alignSelf: "center", minWidth: 150, padding: 16, borderRadius: 18, backgroundColor: colors.primary }}><Text style={{ textAlign: "center", color: "white", fontWeight: "900", fontSize: 18 }}>+1 تسبيحة</Text></TouchableOpacity>
    <View style={{ flexDirection: "row-reverse", justifyContent: "space-between" }}><Text style={{ color: colors.muted }}>مجموع الجهاز: {state.total}</Text><Text style={{ color: colors.muted }}>اليوم: {state.date === today() ? state.todayCount : 0}</Text></View>
    <TouchableOpacity onPress={reset} style={{ alignSelf: "center", padding: 8 }}><Text style={{ color: colors.accent, fontWeight: "700" }}>تصفير عداد الجلسة</Text></TouchableOpacity>
    {state.count === state.target ? <Text style={{ color: colors.primary, textAlign: "center", fontWeight: "800" }}>اكتمل الهدف الذي اخترته.</Text> : null}
    <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>العداد يحفظ تقدمك محليًا ويستخدم اهتزازًا خفيفًا عند الضغط. لا يحتوي هذا المكوّن على نصوص أذكار.</Text>
  </Card>;
}
