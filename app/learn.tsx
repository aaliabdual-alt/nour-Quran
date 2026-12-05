import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import { Linking, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Card, Icon, PageTitle } from "@/components/noor-ui";
import { ScreenContainer } from "@/components/screen-container";
import { SECTION_CATALOG } from "@/constants/section-catalog";
import namesJson from "@/assets/data/names-99.json";
import quranData from "@/assets/data/quran.json";
import { ADHKAR } from "@/constants/adhkar";
import { loadHadith, loadNawawi, type HadithImportState } from "@/assets/data/loader";
import { useNoor } from "@/lib/noor-provider";
import { MemorizationWorkbench } from "@/components/memorization-workbench";
import { QuranStoryPassages } from "@/components/quran-story-passages";
import { PrayerAdhkarCounter } from "@/components/prayer-adhkar-counter";
import { AdhanPlayer } from "@/components/adhan-player";
import { QuranEvidenceSearch } from "@/components/quran-evidence-search";
import { HijriCalendarPanel } from "@/components/hijri-calendar-panel";
import { AdhkarCategoryPanel } from "@/components/adhkar-category-panel";
import { LearningTopicEvidence } from "@/components/learning-topic-evidence";

const FAV_KEY = "noor.sections.favorites";
const DONE_KEY = "noor.sections.done";
const NAME_COUNT_KEY = "noor.names.counts";
const HADITH_TOPICS = ["البخاري", "مسلم", "بحث", "حديث اليوم"];
const TOPICS: Record<string, string[]> = {
  tajweed: ["المدود", "القلقلة", "الإدغام", "الإخفاء", "الإقلاب", "الغنة", "أمثلة صوتية"],
  memorization: ["اختيار سورة للحفظ", "اختبار الحفظ", "مراجعة يومية", "تتبع التقدم"],
  "quran-stories": ["أصحاب الكهف", "ذو القرنين", "قارون", "فرعون", "أصحاب الفيل"],
  "prayer-adhkar": ["بعد الأذان", "الإقامة", "الركوع", "السجود", "بين السجدتين", "التشهد", "بعد الصلاة — عداد 99"],
  adhan: ["اختيار صوت الأذان", "معاينة الصوت", "مواقيت الصلاة", "التذكيرات"],
  widgets: ["الصلاة القادمة", "كل الصلوات", "ذكر اليوم", "آية اليوم", "اللون والحجم"],
  sunan: ["سنن النبي", "سنن اليوم والليلة", "سنن الجمعة", "السنن الرواتب"],
  "daily-adhkar": ["الصباح", "المساء", "النوم", "بعد الصلاة", "السفر", "الاستغفار"],
  "life-duas": ["الرزق", "العمل", "الزواج", "المدرسة", "السفر", "المرض", "الهم", "الدين", "النجاح"],
  ruqyah: ["آيات الرقية", "أدعية الرقية", "رقية الأطفال", "رقية البيت"],
  "answered-dua": ["أوقات الاستجابة", "شروط الدعاء", "دعاء المظلوم", "دعاء المسافر"],
  aqeedah: ["التوحيد", "الملائكة", "الكتب", "الرسل", "اليوم الآخر", "القدر", "نواقض الإسلام"],
  rulings: ["الحلال", "الحرام", "المكروه", "المباح", "الواجب"],
  "good-evil": ["تعريف المعروف", "تعريف المنكر", "الأدلة", "أمثلة حياتية", "موقف اليوم"],
  nawawi: Array.from({ length: 40 }, (_, i) => `الحديث ${i + 1}`),
  fatwas: ["الصلاة", "الصيام", "الزكاة", "الحج", "البيع", "الزواج", "أسئلة شائعة"],
  prophets: ["آدم", "نوح", "إبراهيم", "موسى", "عيسى", "محمد ﷺ", "باقي الأنبياء"],
  seerah: ["الولادة", "الوحي", "الهجرة", "الغزوات", "فتح مكة", "الوفاة", "الخط الزمني"],
  companions: ["أبو بكر", "عمر", "عثمان", "علي", "العشرة المبشرون"],
  mothers: ["خديجة", "عائشة", "حفصة", "باقي أمهات المؤمنين"],
  battles: ["بدر", "أحد", "الخندق", "فتح مكة", "تبوك", "حنين"],
  "hijri-calendar": ["التقويم", "المناسبات", "الأيام البيض", "عاشوراء", "عرفة"],
  zakat: ["حاسبة الزكاة", "النصاب", "مصارف الزكاة", "زكاة الفطر", "الصدقة"],
  fiqh: ["الوضوء المصور", "صفة الصلاة", "أركان الإسلام", "أركان الإيمان", "الفرائض", "السنن الرواتب", "سنن الجمعة", "الصيام", "الزكاة", "الحج", "البيوع", "الزواج", "الميراث"],
  ramadan: ["عداد رمضان", "الإمساكية", "دعاء الإفطار", "ختمة 30 يوم"],
  pilgrimage: ["الحج", "العمرة", "المناسك"],
  ethics: ["الأخلاق والآداب"],
  "morning-evening": ["الصباح", "المساء"],
  hadith: HADITH_TOPICS,
  qibla: ["تحديد الموقع", "اتجاه القبلة", "المعايرة"],
  prayer: ["الفجر", "الظهر", "العصر", "المغرب", "العشاء", "التنبيهات", "التعديل اليدوي"],
  audio: ["مشاري العفاسي", "الحصري", "المنشاوي", "السديس", "المعيقلي", "التنزيلات"],
  downloads: ["التلاوات", "الأذان", "إدارة التنزيلات"],
  developer: ["عن المطور", "الإبلاغ عن خطأ", "طلب ميزة"],
  settings: ["الثيمات", "الخط", "الأذان", "التذكيرات", "التنزيلات", "الويدجات", "المسبحة"],
};
const SOURCE_DOMAINS: Record<string, string[]> = {
  tajweed: ["quran.ksu.edu.sa", "islamweb.net"], aqeedah: ["islamqa.info", "islamweb.net"], rulings: ["islamqa.info", "islamweb.net"], fatwas: ["islamqa.info", "islamweb.net"], fiqh: ["islamweb.net", "islamqa.info"], ruqyah: ["quran.ksu.edu.sa", "islamqa.info"], sunan: ["sunnah.com", "dorar.net"], nawawi: ["sunnah.com", "dorar.net"], prophets: ["islamweb.net", "dorar.net"], seerah: ["islamweb.net", "dorar.net"], companions: ["islamweb.net", "dorar.net"], mothers: ["islamweb.net", "dorar.net"], battles: ["islamweb.net", "dorar.net"], "good-evil": ["islamqa.info", "islamweb.net"], "life-duas": ["sunnah.com", "dorar.net"], "answered-dua": ["islamqa.info", "islamweb.net"], ethics: ["islamweb.net", "islamqa.info"], pilgrimage: ["islamqa.info", "islamweb.net"], ramadan: ["islamqa.info", "islamweb.net"],
};
const ROUTES: Record<string, string> = { quran: "/(tabs)/quran", adhkar: "/(tabs)/adhkar", prayer: "/(tabs)/prayer", qibla: "/(tabs)/qibla", audio: "/(tabs)/audio", settings: "/(tabs)/settings", developer: "/(tabs)/settings", downloads: "/(tabs)/audio" };
const PANEL_SECTION_IDS = new Set(["memorization", "quran-stories", "widgets", "zakat", "prayer-adhkar", "hijri-calendar", "daily-adhkar", "morning-evening", "adhan"]);
const DIRECT_CONTENT_IDS = new Set(["names", "hadith", "nawawi", ...PANEL_SECTION_IDS]);
type HadithRow = { text: string; narrator?: string; source?: string; number?: string; id: string; collection: string };
function rowsFrom(data: unknown, collection: string): HadithRow[] {
  const root = data && typeof data === "object" ? data as Record<string, unknown> : {};
  const arr = Array.isArray(data) ? data : [root.hadiths, root.data, root.items, root.results].find(Array.isArray) as unknown[] | undefined;
  if (!arr) return [];
  return arr.flatMap((item, index) => {
    if (!item || typeof item !== "object") return [];
    const r = item as Record<string, unknown>;
    const text = [r.hadith, r.text, r.arab, r.arabic, r.content, r.matn].find((v) => typeof v === "string") as string | undefined;
    if (!text) return [];
    return [{ id: `${collection}-${index}`, text, narrator: [r.narrator, r.rawi, r.by].find((v) => typeof v === "string") as string | undefined, source: [r.book, r.source, r.collection, (r.reference as Record<string, unknown> | undefined)?.book].find((v) => typeof v === "string") as string | undefined, number: [r.number, r.id, r.hadithNumber, (r.reference as Record<string, unknown> | undefined)?.number].find((v) => typeof v === "string" || typeof v === "number")?.toString(), collection }];
  });
}
export default function LearnScreen() {
  const { colors, navigate } = useNoor();
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [nameCounts, setNameCounts] = useState<Record<string, number>>({});
  const [nameTarget, setNameTarget] = useState(33);
  const [zakatValues, setZakatValues] = useState({ cash: "", gold: "", goldPrice: "", trade: "", nisab: "" });
  const [widgetScale, setWidgetScale] = useState(1);
  const [widgetColor, setWidgetColor] = useState("#0D7377");
  const [hadithState, setHadithState] = useState<HadithImportState | null>(null);
  const [hadithLoading, setHadithLoading] = useState(false);
  const [nawawiState, setNawawiState] = useState<{ available: boolean; data: unknown; message: string } | null>(null);
  const [nawawiLoading, setNawawiLoading] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => { AsyncStorage.multiGet([FAV_KEY, DONE_KEY, NAME_COUNT_KEY]).then(([f, d, n]) => { try { if (f[1]) setFavorites(JSON.parse(f[1])); if (d[1]) setDone(JSON.parse(d[1])); if (n[1]) setNameCounts(JSON.parse(n[1])); } catch { /* preserve defaults */ } }).finally(() => setReady(true)); }, []);
  useEffect(() => { if (ready) void AsyncStorage.multiSet([[FAV_KEY, JSON.stringify(favorites)], [DONE_KEY, JSON.stringify(done)], [NAME_COUNT_KEY, JSON.stringify(nameCounts)]]); }, [favorites, done, nameCounts, ready]);
  useEffect(() => {
    let active = true;
    if (activeId === "hadith") {
      void loadHadith().then((value) => { if (active) { setHadithState(value); setHadithLoading(false); } }).catch(() => { if (active) { setHadithState(null); setHadithLoading(false); } });
    }
    if (activeId === "nawawi") {
      void loadNawawi().then((value) => { if (active) { setNawawiState(value); setNawawiLoading(false); } }).catch(() => { if (active) { setNawawiState(null); setNawawiLoading(false); } });
    }
    return () => { active = false; };
  }, [activeId]);
  const visibleSections = useMemo(() => SECTION_CATALOG.filter((s) => s.title.includes(query.trim())), [query]);
  const selected = SECTION_CATALOG.find((s) => s.id === activeId);
  const topics = selected ? selected.id === "names" ? namesJson.items.map((i) => i.title) : TOPICS[selected.id] ?? [] : [];
  const sectionDone = selected ? selected.id === "names" ? namesJson.items.filter((i) => (nameCounts[`name:${i.title}`] ?? 0) >= nameTarget).length : topics.filter((t) => done.includes(`${selected.id}:${t}`)).length : 0;
  const toggle = (list: string[], set: (v: string[]) => void, key: string) => set(list.includes(key) ? list.filter((x) => x !== key) : [...list, key]);
  const open = (id: string) => { if (ROUTES[id]) router.push(ROUTES[id] as never); else { if (id === "hadith") setHadithLoading(true); if (id === "nawawi") setNawawiLoading(true); setActiveId(id); } };
  const hadithRows = hadithState?.available ? [...rowsFrom(hadithState.bukhari, "البخاري"), ...rowsFrom(hadithState.muslim, "مسلم")] : [];
  const nawawiRows = nawawiState?.available ? rowsFrom(nawawiState.data, "الأربعون النووية") : [];
  const widgetVerse = quranData.verses.find((verse) => verse.surah === 2 && verse.ayah === 186) ?? quranData.verses[0];
  const widgetDhikr = ADHKAR.find((item) => item.category === "الصباح") ?? ADHKAR[0];
  return <ScreenContainer style={{ backgroundColor: colors.background }}><ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 30, gap: 14 }} showsVerticalScrollIndicator={false}>
    <TouchableOpacity onPress={() => activeId ? setActiveId(null) : router.back()} style={{ alignSelf: "flex-start", flexDirection: "row-reverse", alignItems: "center", gap: 7, paddingVertical: 7 }}><Icon name="arrow-back" color={colors.primary} size={18}/><Text style={{ color: colors.primary, fontWeight: "700" }}>{activeId ? "كل الأقسام" : "رجوع"}</Text></TouchableOpacity>
    <PageTitle title={selected?.title ?? "كل الأقسام"} subtitle={selected ? "موضوعات ومحتوى محلي موثق حيث تتوفر البيانات" : `${SECTION_CATALOG.length} قسمًا • بحث ووصول سريع`} />
    {!selected ? <><TextInput value={query} onChangeText={setQuery} placeholder="ابحث في الأقسام" placeholderTextColor={colors.muted} style={{ backgroundColor: colors.card, color: colors.text, borderRadius: 16, padding: 12, textAlign: "right" }}/><View style={{ flexDirection: "row-reverse", flexWrap: "wrap", justifyContent: "space-between", gap: 8 }}>{visibleSections.map((section) => <TouchableOpacity key={section.id} onPress={() => open(section.id)} style={{ width: "31.5%", minHeight: 96, borderRadius: 16, backgroundColor: colors.card, padding: 9, alignItems: "center", justifyContent: "center", gap: 7 }}><Icon name={section.icon} color={section.id === "good-evil" ? colors.accent : colors.primary} size={22}/><Text style={{ color: colors.text, fontWeight: "700", fontSize: 11, textAlign: "center" }}>{section.title}</Text></TouchableOpacity>)}</View></> : <>
      {!DIRECT_CONTENT_IDS.has(selected.id) ? <Card style={{ gap: 8 }}><View style={{ flexDirection: "row-reverse", justifyContent: "space-between" }}><Text style={{ color: colors.text, fontWeight: "800" }}>التقدم</Text><Text style={{ color: colors.primary, fontWeight: "700" }}>{sectionDone}/{topics.length}</Text></View><View style={{ height: 7, backgroundColor: colors.background, borderRadius: 8, overflow: "hidden" }}><View style={{ height: 7, width: `${topics.length ? sectionDone / topics.length * 100 : 0}%`, backgroundColor: colors.primary }}/></View><Text style={{ color: colors.muted, textAlign: "right", fontSize: 12 }}>تظهر في البطاقات الآيات والتفسير المحليان الأقرب إلى الموضوع. المطابقة تساعد على الاستكشاف ولا تُعد فتوى أو حكمًا شرعيًا.</Text></Card> : null}
      {!PANEL_SECTION_IDS.has(selected.id) ? <TextInput value={query} onChangeText={setQuery} placeholder={`بحث في ${selected.title}`} placeholderTextColor={colors.muted} style={{ backgroundColor: colors.card, color: colors.text, borderRadius: 16, padding: 12, textAlign: "right" }}/> : null}
      {selected.id === "names" ? <><Card style={{ gap: 8 }}><Text style={{ color: colors.muted, textAlign: "right", fontSize: 12, lineHeight: 22 }}>{namesJson.note}</Text><View style={{ flexDirection: "row-reverse", justifyContent: "space-around" }}>{[33, 99, 100].map((n) => <TouchableOpacity key={n} onPress={() => setNameTarget(n)} style={{ padding: 8, borderRadius: 10, backgroundColor: nameTarget === n ? colors.primary : colors.background }}><Text style={{ color: nameTarget === n ? "white" : colors.text, fontWeight: "700" }}>{n}</Text></TouchableOpacity>)}</View></Card>{namesJson.items.filter((i) => `${i.title} ${i.text}`.includes(query.trim())).map((item, index) => { const key = `name:${item.title}`; const n = nameCounts[key] ?? 0; const fav = favorites.includes(key); return <Card key={key} style={{ gap: 8 }}><View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: colors.primary, fontSize: 20, fontWeight: "800", textAlign: "right" }}>{index + 1}. {item.title}</Text><TouchableOpacity onPress={() => toggle(favorites, setFavorites, key)}><Icon name={fav ? "favorite" : "favorite-border"} color={colors.accent}/></TouchableOpacity></View><Text style={{ color: colors.text, textAlign: "right", lineHeight: 23 }}>{item.text}</Text><Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>{item.source}</Text><View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: n >= nameTarget ? colors.accent : colors.primary, fontWeight: "800" }}>{n}/{nameTarget}</Text><TouchableOpacity onPress={() => setNameCounts((old) => ({ ...old, [key]: Math.min(nameTarget, n + 1) }))} style={{ borderRadius: 12, backgroundColor: colors.background, paddingHorizontal: 14, paddingVertical: 8 }}><Text style={{ color: colors.primary, fontWeight: "800" }}>+1</Text></TouchableOpacity><TouchableOpacity onPress={() => setNameCounts((old) => ({ ...old, [key]: 0 }))}><Text style={{ color: colors.accent, fontWeight: "700" }}>تصفير</Text></TouchableOpacity><Text style={{ color: colors.muted, fontSize: 11 }}>المراجعة محفوظة محليًا</Text></View><TouchableOpacity onPress={() => void Linking.openURL(item.url)} style={{ alignSelf: "flex-end" }}><Text style={{ color: colors.accent, fontSize: 11, fontWeight: "700" }}>المصدر ←</Text></TouchableOpacity></Card>; })}</> : selected.id === "hadith" ? hadithState?.available && hadithRows.length > 0 ? hadithRows.filter((h) => `${h.text} ${h.narrator ?? ""} ${h.source ?? ""} ${h.collection}`.includes(query.trim())).slice(0, 80).map((h) => <Card key={h.id} style={{ gap: 8 }}><View style={{ flexDirection: "row-reverse", justifyContent: "space-between" }}><Text style={{ color: colors.primary, fontWeight: "800" }}>{h.collection} {h.number ?? ""}</Text><TouchableOpacity onPress={() => toggle(favorites, setFavorites, `hadith:${h.id}`)}><Icon name={favorites.includes(`hadith:${h.id}`) ? "favorite" : "favorite-border"} color={colors.accent}/></TouchableOpacity></View><Text style={{ color: colors.text, textAlign: "right", lineHeight: 27 }}>{h.text}</Text>{h.narrator ? <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12 }}>الراوي: {h.narrator}</Text> : null}{h.source ? <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12 }}>المصدر: {h.source}</Text> : null}</Card>) : <Card style={{ gap: 9 }}><Text style={{ color: colors.text, textAlign: "right", fontWeight: "700", lineHeight: 22 }}>{hadithLoading ? "جارٍ تحميل الأحاديث من المصدر؛ ستظهر رسالة المصدر عند اكتمال المحاولة." : hadithState?.available ? "وصلت البيانات لكن لم تُطابق صيغة السجلات المعروفة؛ لا توجد أحاديث معروضة." : hadithState?.message ?? "تعذر تحميل بيانات الحديث. تحقق من اتصالك أو أعد المحاولة."}</Text><TouchableOpacity disabled={hadithLoading} onPress={() => { setHadithLoading(true); void loadHadith().then(setHadithState).catch(() => setHadithState(null)).finally(() => setHadithLoading(false)); }} style={{ alignSelf: "flex-end", padding: 8 }}><Text style={{ color: colors.primary, fontWeight: "700" }}>{hadithLoading ? "جارٍ المحاولة…" : "إعادة المحاولة"}</Text></TouchableOpacity></Card> : selected.id === "nawawi" ? nawawiState?.available && nawawiRows.length ? nawawiRows.filter((h) => `${h.text} ${h.number ?? ""} ${h.source ?? ""}`.includes(query.trim())).map((h) => <Card key={h.id} style={{ gap: 9 }}><Text style={{ color: colors.primary, textAlign: "right", fontWeight: "800" }}>الحديث {h.number ?? ""}</Text><Text style={{ color: colors.text, textAlign: "right", fontSize: 19, lineHeight: 30 }}>{h.text}</Text>{h.source ? <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12 }}>{h.source}</Text> : null}<Text style={{ color: colors.muted, textAlign: "right", fontSize: 12 }}>الشرح المبسط غير متوفر من المصدر المحمّل.</Text><TouchableOpacity onPress={() => toggle(favorites, setFavorites, `nawawi:${h.id}`)} style={{ alignSelf: "flex-start" }}><Icon name={favorites.includes(`nawawi:${h.id}`) ? "favorite" : "favorite-border"} color={colors.accent}/></TouchableOpacity></Card>) : <Card><Text style={{ color: colors.muted, textAlign: "right", lineHeight: 22 }}>{nawawiLoading ? "جارٍ تحميل الأربعين النووية…" : nawawiState?.message ?? "تعذر تحميل بيانات الأربعين النووية. تحقق من اتصالك أو أعد المحاولة."}</Text><TouchableOpacity disabled={nawawiLoading} onPress={() => { setNawawiLoading(true); void loadNawawi().then(setNawawiState).catch(() => setNawawiState(null)).finally(() => setNawawiLoading(false)); }} style={{ alignSelf: "flex-end", padding: 8 }}><Text style={{ color: colors.primary, fontWeight: "700" }}>{nawawiLoading ? "جارٍ المحاولة…" : "إعادة المحاولة"}</Text></TouchableOpacity></Card> : selected.id === "adhan" ? <><AdhanPlayer /><TouchableOpacity onPress={() => navigate("prayer")} style={{ borderRadius: 13, padding: 13, backgroundColor: colors.primary }}><Text style={{ color: "white", textAlign: "center", fontWeight: "800" }}>ضبط مواقيت الصلاة والتذكيرات المحلية</Text></TouchableOpacity></> : PANEL_SECTION_IDS.has(selected.id) ? null : topics.filter((t) => t.includes(query.trim())).map((topic, index) => { const key = `${selected.id}:${topic}`; const fav = favorites.includes(key); const complete = done.includes(key); return <Card key={key} style={{ gap: 9 }}><View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 8 }}><View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}><Text style={{ color: colors.primary, fontWeight: "800", fontSize: 11 }}>{index + 1}</Text></View><Text style={{ flex: 1, color: colors.text, textAlign: "right", fontWeight: "800" }}>{topic}</Text><TouchableOpacity onPress={() => toggle(favorites, setFavorites, key)}><Icon name={fav ? "favorite" : "favorite-border"} color={colors.accent}/></TouchableOpacity></View><LearningTopicEvidence sectionId={selected.id} topic={topic} /><View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}><TouchableOpacity onPress={() => toggle(done, setDone, key)} style={{ flexDirection: "row-reverse", gap: 6, alignItems: "center", padding: 8, borderRadius: 11, backgroundColor: colors.background }}><Icon name={complete ? "check-circle" : "bookmark-outline"} color={complete ? colors.primary : colors.muted} size={17}/><Text style={{ color: complete ? colors.primary : colors.muted, fontWeight: "700", fontSize: 12 }}>{complete ? "تمت المراجعة" : "علّم كمكتمل"}</Text></TouchableOpacity><Text style={{ color: colors.muted, fontSize: 11 }}>المراجعة محفوظة محليًا</Text></View></Card>; })}
      {selected.id === "zakat" ? <Card style={{ gap: 10 }}><Text style={{ color: colors.text, textAlign: "right", fontWeight: "800" }}>حاسبة تقديرية (أدخل القيم بنفسك)</Text>{([ ["cash", "النقد والمدخرات"], ["gold", "وزن الذهب بالجرام"], ["goldPrice", "سعر جرام الذهب"], ["trade", "قيمة عروض التجارة"], ["nisab", "قيمة النصاب التي تعتمدها"] ] as const).map(([field, label]) => <View key={field} style={{ gap: 5 }}><Text style={{ color: colors.muted, textAlign: "right", fontSize: 12 }}>{label}</Text><TextInput keyboardType="decimal-pad" value={zakatValues[field]} onChangeText={(v) => setZakatValues((old) => ({ ...old, [field]: v }))} placeholder="0" placeholderTextColor={colors.muted} style={{ backgroundColor: colors.background, color: colors.text, textAlign: "right", borderRadius: 12, padding: 10 }}/></View>)}<Text style={{ color: colors.primary, textAlign: "right", fontWeight: "800" }}>المجموع المدخل: {(Number(zakatValues.cash || 0) + Number(zakatValues.gold || 0) * Number(zakatValues.goldPrice || 0) + Number(zakatValues.trade || 0)).toLocaleString("ar")} </Text><Text style={{ color: colors.accent, textAlign: "right", fontWeight: "800" }}>الحساب الرياضي 2.5%: {((Number(zakatValues.cash || 0) + Number(zakatValues.gold || 0) * Number(zakatValues.goldPrice || 0) + Number(zakatValues.trade || 0)) >= Number(zakatValues.nisab || 0) && Number(zakatValues.nisab || 0) > 0 ? (Number(zakatValues.cash || 0) + Number(zakatValues.gold || 0) * Number(zakatValues.goldPrice || 0) + Number(zakatValues.trade || 0)) * 0.025 : 0).toLocaleString("ar")}</Text><Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, lineHeight: 20 }}>الحاسبة تنفذ العملية الحسابية فقط وتعتمد على القيم والنصاب الذي أدخلته؛ لا تقرر وجوب الزكاة ولا تُغني عن سؤال مختص.</Text></Card> : null}
      {selected.id === "widgets" ? <Card style={{ gap: 10 }}><Text style={{ color: colors.text, textAlign: "right", fontWeight: "800" }}>معاينة عناصر الويدجت داخل التطبيق</Text><View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}><Text style={{ color: colors.muted }}>حجم المعاينة</Text><View style={{ flexDirection: "row-reverse", gap: 12 }}><TouchableOpacity onPress={() => setWidgetScale(Math.max(.8, widgetScale - .1))}><Text style={{ color: colors.accent, fontWeight: "800" }}>−</Text></TouchableOpacity><Text style={{ color: colors.text }}>{Math.round(widgetScale * 100)}%</Text><TouchableOpacity onPress={() => setWidgetScale(Math.min(1.4, widgetScale + .1))}><Text style={{ color: colors.primary, fontWeight: "800" }}>+</Text></TouchableOpacity></View></View><View style={{ flexDirection: "row-reverse", justifyContent: "space-around" }}>{["#0D7377", "#087F5B", "#2458A6", "#987019", "#7251A1", "#52677A", "#19272C", "#14919B"].map((c) => <TouchableOpacity key={c} onPress={() => setWidgetColor(c)} style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c, borderWidth: widgetColor === c ? 3 : 0, borderColor: colors.accent }}/>)}</View>{[{ label: "الصلاة القادمة", content: "افتح صفحة الصلاة لضبط الموقع وعرض الموعد المحلي التالي." }, { label: "كل الصلوات", content: "الفجر • الظهر • العصر • المغرب • العشاء — الأوقات الدقيقة من صفحة الصلاة." }, { label: "ذكر محفوظ", content: widgetDhikr.text }, { label: "آية من القرآن", content: `${widgetVerse.text} (سورة ${widgetVerse.surah}، الآية ${widgetVerse.ayah})` }].map(({ label, content }) => <View key={label} style={{ borderRadius: 14, backgroundColor: colors.card, padding: 12, borderColor: widgetColor, borderWidth: 1 }}><Text style={{ color: widgetColor, textAlign: "right", fontSize: 14 * widgetScale, fontWeight: "800" }}>{label}</Text><Text style={{ color: colors.text, textAlign: "right", fontSize: 13 * widgetScale, lineHeight: 22 * widgetScale, marginTop: 5 }}>{content}</Text></View>)}<Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>هذه معاينة داخل التطبيق تستخدم بيانات القرآن والأذكار المحلية. لم تُنفذ ويدجات الشاشة الرئيسية لنظام Android/iOS بعد.</Text></Card> : null}
      {SOURCE_DOMAINS[selected.id] ? <Card style={{ gap: 8 }}><Text style={{ color: colors.text, textAlign: "right", fontWeight: "800" }}>روابط بحث لمراجعة المصادر</Text><Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, lineHeight: 20 }}>هذه روابط بحث إلى مواقع خارجية وليست محتوى تم التحقق منه أو فتوى داخل التطبيق. راجع المصدر والمرجع قبل الاعتماد.</Text>{SOURCE_DOMAINS[selected.id].map((domain) => <TouchableOpacity key={domain} onPress={() => void Linking.openURL(`https://www.google.com/search?q=${encodeURIComponent(`site:${domain} ${selected.title} ${query}`)}`)} style={{ backgroundColor: colors.background, padding: 10, borderRadius: 10 }}><Text style={{ color: colors.primary, textAlign: "right", fontWeight: "700" }}>البحث في {domain} ←</Text></TouchableOpacity>)}</Card> : null}
      {selected.id === "memorization" ? <MemorizationWorkbench /> : null}
      {selected.id === "hijri-calendar" ? <HijriCalendarPanel /> : null}
      {selected.id === "daily-adhkar" ? <AdhkarCategoryPanel /> : null}
      {selected.id === "morning-evening" ? <View style={{ gap: 12 }}><AdhkarCategoryPanel category="الصباح" /><AdhkarCategoryPanel category="المساء" /></View> : null}
      {selected.id === "prayer-adhkar" ? <AdhkarCategoryPanel category="بعد الصلاة" /> : null}
      {selected.id === "quran-stories" ? <QuranStoryPassages /> : null}
      {selected.id === "prayer-adhkar" ? <PrayerAdhkarCounter /> : null}
      {!["names", "hadith", "nawawi", "memorization", "quran-stories", "widgets", "zakat", "prayer-adhkar", "hijri-calendar", "daily-adhkar", "morning-evening"].includes(selected.id) ? <QuranEvidenceSearch /> : null}
    </>}
    <View style={{ height: 8 }}/>
  </ScrollView></ScreenContainer>;
}
