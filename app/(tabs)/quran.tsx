import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import { useAudioPlayer, setAudioModeAsync } from "expo-audio";
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { Card, Icon, PageTitle } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";
import { SURAHS } from "@/constants/surahs";
import quranData from "@/assets/data/quran.json";
import tafsirData from "@/assets/data/tafsir-muyassar.json";
const tafsirMap = new Map(tafsirData.verses.map((v) => [`${v.surah}:${v.ayah}`, v]));
const BOOKMARKS_KEY = "noor.quran.bookmarks";
export default function QuranScreen() {
  const { colors, lastRead, setLastRead, fontScale, navigate } = useNoor();
  const [query, setQuery] = useState("");
  const [surah, setSurah] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [bookmarksLoaded, setBookmarksLoaded] = useState(false);
  const versePlayer = useAudioPlayer(null);
  useEffect(() => { void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true }).catch(() => undefined); }, []);
  const playVerse = (s: number, a: number) => { const absolute = SURAHS.slice(0, s - 1).reduce((sum, row) => sum + Number(row[1]), 0) + a; versePlayer.replace({ uri: `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${absolute}.mp3` }); versePlayer.play(); };
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(BOOKMARKS_KEY).then((value) => {
      if (!active) return;
      if (value) {
        const saved: unknown = JSON.parse(value);
        if (Array.isArray(saved) && saved.every((item) => typeof item === "string")) setBookmarks(saved);
      }
      setBookmarksLoaded(true);
    }).catch(() => { if (active) setBookmarksLoaded(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (bookmarksLoaded) void AsyncStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
  }, [bookmarks, bookmarksLoaded]);
  const toggleBookmark = (id: string) => {
    setBookmarks((previous) => {
      return previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id];
    });
  };
  const results = useMemo(() => SURAHS.map((v, i) => ({ name: v[0], ayahs: v[1], origin: v[2], index: i + 1 })).filter((v) => v.name.includes(query.trim())), [query]);
  const verseResults = useMemo(() => {
    const term = query.trim();
    if (term.length < 3) return [];
    return quranData.verses.filter((verse) => {
      const interpretation = tafsirMap.get(`${verse.surah}:${verse.ayah}`)?.tafsir ?? "";
      return verse.text.includes(term) || interpretation.includes(term);
    }).slice(0, 60);
  }, [query]);
  const verses = surah ? quranData.verses.filter((v) => v.surah === surah) : [];
  return <ScreenContainer style={{ backgroundColor: colors.background }}><ScrollView contentContainerStyle={{ padding: 20, gap: 13 }}>
    <PageTitle title="المصحف الشريف" subtitle="نص عثماني وتفسير ميسّر • محفوظان ضمن التطبيق" />
    <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 9, backgroundColor: colors.card, borderRadius: 15, paddingHorizontal: 13 }}>
      <Icon name="magnify" color={colors.muted} /><TextInput value={query} onChangeText={setQuery} placeholder="ابحث في السور والآيات والتفسير" placeholderTextColor={colors.muted} style={{ flex: 1, color: colors.text, textAlign: "right", paddingVertical: 12 }} />
      {surah !== null && <TouchableOpacity onPress={() => { setSurah(null); setExpanded(null); }}><Text style={{ color: colors.accent }}>الفهرس</Text></TouchableOpacity>}
    </View>
    <Card><Text style={{ color: colors.text, textAlign: "right", fontWeight: "800", fontSize: 15 }}>آخر موضع قراءة</Text><Text style={{ color: colors.muted, textAlign: "right", marginTop: 5 }}>{lastRead}</Text></Card>
    {surah === null && query.trim().length >= 3 ? <>
          <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12 }}>نتائج مطابقة، بحد أقصى 60 آية</Text>
          {verseResults.map((verse) => <TouchableOpacity key={`${verse.surah}:${verse.ayah}`} onPress={() => { setSurah(verse.surah); setExpanded(verse.ayah); setLastRead(`${SURAHS[verse.surah - 1]?.[0]} • الآية ${verse.ayah}`); }}><Card style={{ gap: 6 }}><Text style={{ color: colors.primary, textAlign: "right", fontWeight: "800" }}>{SURAHS[verse.surah - 1]?.[0]} • الآية {verse.ayah}</Text><Text numberOfLines={3} style={{ color: colors.text, textAlign: "right", fontSize: 18, lineHeight: 29 }}>{verse.text}</Text></Card></TouchableOpacity>)}
          {verseResults.length === 0 ? <Card><Text style={{ color: colors.muted, textAlign: "right" }}>لا توجد نتيجة بهذه العبارة.</Text></Card> : null}
    </> : surah === null ? <>
      <View style={{ flexDirection: "row-reverse", justifyContent: "space-between" }}><Text style={{ color: colors.muted, fontSize: 12 }}>114 سورة • 30 جزءًا • 60 حزبًا</Text><Text style={{ color: colors.text, fontWeight: "800", fontSize: 16 }}>فهرس السور</Text></View>
      {results.map(({ name, ayahs, origin, index }) => <TouchableOpacity key={name} onPress={() => { setSurah(index); setLastRead(`${name} • بداية السورة`); }}><Card style={{ paddingVertical: 12 }}><View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: colors.primary, fontWeight: "800" }}>{String(index).padStart(3, "0")}</Text><View style={{ alignItems: "flex-end" }}><Text style={{ color: colors.text, fontSize: 16 * fontScale, fontWeight: "700" }}>{name}</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>{ayahs} آية • {origin}</Text></View></View></Card></TouchableOpacity>)}
    </> : <>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}><TouchableOpacity onPress={() => navigate("audio")}><Text style={{ color: colors.accent, fontWeight: "700" }}>استمع للسورة</Text></TouchableOpacity><Text style={{ color: colors.primary, fontWeight: "800", fontSize: 22 }}>{SURAHS[surah - 1]?.[0]}</Text></View>
      <Text style={{ color: colors.muted, textAlign: "center", fontSize: 11 }}>اضغط نص الآية لعرض التفسير الميسّر</Text>
      {verses.map((v) => {
        const id = `${v.surah}:${v.ayah}`; const tafsir = tafsirMap.get(id); const isOpen = expanded === v.ayah;
        return <Card key={id} style={{ gap: 10 }}>
          <View style={{ flexDirection: "row-reverse", alignItems: "flex-start", gap: 12 }}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`عرض تفسير الآية ${v.ayah}`} onPress={() => { setExpanded(isOpen ? null : v.ayah); setLastRead(`${SURAHS[v.surah - 1]?.[0]} • الآية ${v.ayah}`); }} style={{ flex: 1 }}>
              <Text style={{ color: colors.text, textAlign: "right", fontSize: 23 * fontScale, lineHeight: 42 }}>{v.text}</Text>
              <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12, marginTop: 5 }}>الآية {v.ayah} • {isOpen ? "إخفاء التفسير" : "عرض التفسير"}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`تشغيل الآية ${v.ayah}`} onPress={() => playVerse(v.surah, v.ayah)} style={{ padding: 4 }}>
              <Icon name="play-circle" color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`حفظ الآية ${v.ayah}`} onPress={() => { toggleBookmark(id); setLastRead(`${SURAHS[v.surah - 1]?.[0]} • الآية ${v.ayah}`); }} style={{ padding: 4 }}>
              <Icon name={bookmarks.includes(id) ? "check-circle" : "bookmark-outline"} color={bookmarks.includes(id) ? colors.accent : colors.primary} />
            </TouchableOpacity>
          </View>
          {isOpen && <View style={{ borderTopWidth: 1, borderTopColor: colors.background, paddingTop: 9, gap: 6 }}><Text style={{ color: colors.primary, textAlign: "right", fontWeight: "800" }}>التفسير الميسّر</Text><Text style={{ color: colors.text, textAlign: "right", lineHeight: 24 }}>{tafsir?.tafsir ?? "جاري التحميل..."}</Text>{tafsir?.footnotes ? <Text style={{ color: colors.muted, textAlign: "right", lineHeight: 21, fontSize: 12 }}>{tafsir.footnotes}</Text> : null}</View>}
        </Card>;
      })}
    </>}
    <Card style={{ gap: 5 }}><Text style={{ color: colors.text, textAlign: "right", fontWeight: "700" }}>مصادر البيانات</Text><Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, lineHeight: 18 }}>النص العثماني: Tanzil Project، إصدار 1.1؛ يُمنع تغيير النص. التفسير: At-Tafsir Al-Muyassar، QuranEnc. تفاصيل المصدر والترخيص في assets/data/DATA-SOURCES.md.</Text></Card>
  </ScrollView></ScreenContainer>;
}
