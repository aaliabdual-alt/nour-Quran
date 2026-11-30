import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Card } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";

const KEY = "noor.calendar.marked.v1";
const pad = (n: number) => String(n).padStart(2, "0");
const monthTitle = (d: Date) => new Intl.DateTimeFormat("ar", { month: "long", year: "numeric" }).format(d);
const hijri = (d: Date) => new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(d);
const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export function HijriCalendarPanel() {
  const { colors } = useNoor();
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [marked, setMarked] = useState<string[]>([]);
  const [selected, setSelected] = useState(() => new Date());
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { AsyncStorage.getItem(KEY).then((v) => { if (v) setMarked(JSON.parse(v)); }).catch(() => {}).finally(() => setLoaded(true)); }, []);
  useEffect(() => { if (loaded) AsyncStorage.setItem(KEY, JSON.stringify(marked)).catch(() => {}); }, [marked, loaded]);
  const cells = useMemo(() => { const first = new Date(month.getFullYear(), month.getMonth(), 1); const start = (first.getDay()+6)%7; const count = new Date(month.getFullYear(), month.getMonth()+1, 0).getDate(); return [...Array(start).fill(null), ...Array.from({length:count}, (_,i)=>new Date(month.getFullYear(),month.getMonth(),i+1))]; }, [month]);
  const toggleMark = () => { const key = dateKey(selected); setMarked((old) => old.includes(key) ? old.filter((x)=>x!==key) : [...old,key]); };
  const move = (delta:number) => { const next = new Date(month.getFullYear(), month.getMonth()+delta, 1); setMonth(next); setSelected(next); };
  return <Card style={{ gap: 12 }}>
    <View style={{ flexDirection:"row-reverse", alignItems:"center", justifyContent:"space-between" }}>
      <TouchableOpacity onPress={()=>move(-1)}><Text style={{ color:colors.primary, fontWeight:"800", padding:8 }}>الشهر السابق</Text></TouchableOpacity>
      <Text style={{ color:colors.text, fontWeight:"900" }}>{monthTitle(month)}</Text>
      <TouchableOpacity onPress={()=>move(1)}><Text style={{ color:colors.primary, fontWeight:"800", padding:8 }}>التالي</Text></TouchableOpacity>
    </View>
    <View style={{ flexDirection:"row-reverse", flexWrap:"wrap" }}>
      {(["الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت","الأحد"]).map((w)=> <View key={w} style={{ width:"14.285%", paddingVertical:5 }}><Text style={{ color:colors.muted, textAlign:"center", fontSize:10 }}>{w.slice(0,2)}</Text></View>)}
      {cells.map((d,i)=> d ? <TouchableOpacity key={dateKey(d)} onPress={()=>setSelected(d)} style={{ width:"14.285%", minHeight:40, padding:2 }}><View style={{ flex:1, borderRadius:10, backgroundColor:dateKey(d)===dateKey(selected)?colors.primary:colors.card, alignItems:"center", justifyContent:"center", borderWidth:marked.includes(dateKey(d))?2:0, borderColor:colors.accent }}><Text style={{ color:dateKey(d)===dateKey(selected)?"white":colors.text, fontWeight:"700", fontSize:12 }}>{d.getDate()}</Text><Text style={{ color:dateKey(d)===dateKey(selected)?"#E5F6F5":colors.muted, fontSize:8 }}>{new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura",{day:"numeric"}).format(d)}</Text></View></TouchableOpacity> : <View key={`blank-${i}`} style={{ width:"14.285%", minHeight:40 }}/>) }
    </View>
    <View style={{ backgroundColor:colors.card, borderRadius:14, padding:12, gap:5 }}><Text style={{ color:colors.primary, textAlign:"right", fontWeight:"800" }}>{selected.toLocaleDateString("ar",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}</Text><Text style={{ color:colors.text, textAlign:"right" }}>{hijri(selected)} هـ</Text><Text style={{ color:colors.muted, textAlign:"right", fontSize:11 }}>تاريخ هجري محسوب محليًا باستخدام تقويم أم القرى؛ قد تختلف الرؤية الشرعية بحسب البلد.</Text></View>
    <TouchableOpacity onPress={toggleMark} style={{ backgroundColor:colors.primary, borderRadius:12, padding:12 }}><Text style={{ color:"white", textAlign:"center", fontWeight:"800" }}>{marked.includes(dateKey(selected))?"إلغاء تمييز هذا اليوم":"تمييز هذا اليوم كتذكير شخصي"}</Text></TouchableOpacity>
    <Text style={{ color:colors.muted, textAlign:"right", fontSize:11 }}>المناسبات الإسلامية لم تُملأ تلقائيًا لعدم توفر تقويم مناسبات موثق محلي؛ الأيام التي تميزها هنا تذكيرات شخصية فقط.</Text>
  </Card>;
}
