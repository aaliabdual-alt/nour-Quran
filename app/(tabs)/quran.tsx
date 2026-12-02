import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAudioPlayer, setAudioModeAsync } from "expo-audio";
import { router } from "expo-router";
import { LayoutChangeEvent, ScrollView, Text, TextInput, TouchableOpacity, View, type ScrollViewInstance } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { Card, Icon, PageTitle } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";
import { SURAHS } from "@/constants/surahs";
import { fetchAyahAudioTrack } from "@/lib/audio-sources";
import { isValidQuranPosition, matchesArabicSearch, normalizeArabicSearch, type QuranPosition } from "@/lib/quran-search";
import { RECITERS, type ReciterId } from "@/constants/reciters";
import quranData from "@/assets/data/quran.json";
import tafsirData from "@/assets/data/tafsir-muyassar.json";

const tafsirMap = new Map(tafsirData.verses.map((verse) => [`${verse.surah}:${verse.ayah}`, verse]));
const BOOKMARKS_KEY = "noor.quran.bookmarks";
const POSITION_KEY = "noor.quran.position.v1";

export default function QuranScreen() {
  const { colors, lastRead, setLastRead, fontScale, reciterId } = useNoor();
  const [query, setQuery] = useState("");
  const [surah, setSurah] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [bookmarksLoaded, setBookmarksLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const versePlayer = useAudioPlayer(null);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const verseOffsets = useRef<Record<number, number>>({});
  const pendingScrollAyah = useRef<number | null>(null);

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true }).catch(() => undefined);
  }, []);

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

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(POSITION_KEY).then((value) => {
      if (!active || !value) return;
      const saved: unknown = JSON.parse(value);
      if (!isValidQuranPosition(saved)) return;
      pendingScrollAyah.current = saved.ayah;
      setSurah(saved.surah);
      setExpanded(saved.ayah);
      setLastRead(`${SURAHS[saved.surah - 1]?.[0]} • الآية ${saved.ayah}`);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [setLastRead]);

  const savePosition = (position: QuranPosition) => {
    const value = `${SURAHS[position.surah - 1]?.[0]} • الآية ${position.ayah}`;
    setLastRead(value);
    void AsyncStorage.setItem(POSITION_KEY, JSON.stringify(position));
  };

  const scrollToAyah = (ayah: number) => {
    const offset = verseOffsets.current[ayah];
    if (offset !== undefined) {
      scrollRef.current?.scrollTo({ y: Math.max(0, offset - 110), animated: true });
      pendingScrollAyah.current = null;
    }
  };

  const onVerseLayout = (ayah: number, event: LayoutChangeEvent) => {
    verseOffsets.current[ayah] = event.nativeEvent.layout.y;
    if (pendingScrollAyah.current === ayah) scrollToAyah(ayah);
  };

  const playVerse = async (targetSurah: number, ayah: number, readerId: ReciterId) => {
    setNotice("");
    try {
      const selected = await fetchAyahAudioTrack(targetSurah, ayah, readerId);
      versePlayer.replace({ uri: selected.uri });
      versePlayer.play();
    } catch (error) {
      if (error instanceof Error && error.message.includes("فقط")) {
        setNotice(`${error.message} افتح «استمع للسورة» لتشغيل السورة كاملة.`);
        return;
      }
      setNotice("تعذر تشغيل التلاوة. تحقق من اتصالك أو اختر قارئًا آخر.");
    }
  };

  const toggleBookmark = (id: string) => {
    setBookmarks((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]);
  };

  const results = useMemo(() => {
    const term = normalizeArabicSearch(query);
    return SURAHS.map((value, index) => ({ name: value[0], ayahs: value[1], origin: value[2], index: index + 1 }))
      .filter((value) => !term || matchesArabicSearch(value.name, query));
  }, [query]);

  const verseResults = useMemo(() => {
    const term = normalizeArabicSearch(query);
    if (term.length < 3) return [];
    return quranData.verses.filter((verse) => {
      const interpretation = tafsirMap.get(`${verse.surah}:${verse.ayah}`)?.tafsir ?? "";
      return matchesArabicSearch(verse.text, term) || matchesArabicSearch(interpretation, term);
    }).slice(0, 60);
  }, [query]);

  const verses = surah ? quranData.verses.filter((verse) => verse.surah === surah) : [];
  const selectedReader = RECITERS.find((reader) => reader.id === reciterId) ?? RECITERS[0];
  const openVerse = (position: QuranPosition) => {
    pendingScrollAyah.current = position.ayah;
    setSurah(position.surah);
    setExpanded(position.ayah);
    setQuery("");
    savePosition(position);
    setTimeout(() => scrollToAyah(position.ayah), 80);
  };

  return (
    <ScreenContainer style={{ backgroundColor: colors.background }}>
      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 20, gap: 13 }}>
        <PageTitle title="المصحف الشريف" subtitle="نص عثماني وتفسير ميسّر • محفوظان ضمن التطبيق" />
        <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 9, backgroundColor: colors.card, borderRadius: 15, paddingHorizontal: 13 }}>
          <Icon name="magnify" color={colors.muted} />
          <TextInput value={query} onChangeText={setQuery} placeholder="ابحث في السور والآيات والتفسير" placeholderTextColor={colors.muted} style={{ flex: 1, color: colors.text, textAlign: "right", paddingVertical: 12 }} />
          {surah !== null && <TouchableOpacity onPress={() => { setSurah(null); setExpanded(null); }}><Text style={{ color: colors.accent }}>الفهرس</Text></TouchableOpacity>}
        </View>
        <Card>
          <Text style={{ color: colors.text, textAlign: "right", fontWeight: "800", fontSize: 15 }}>آخر موضع قراءة</Text>
          <Text style={{ color: colors.muted, textAlign: "right", marginTop: 5 }}>{lastRead}</Text>
        </Card>
        {notice ? <Text accessibilityRole="alert" style={{ color: colors.accent, textAlign: "right", fontWeight: "700" }}>{notice}</Text> : null}
        {surah === null && query.trim().length >= 3 ? (
          <>
            <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12 }}>نتائج مطابقة بعد تجاهل التشكيل، بحد أقصى 60 آية</Text>
            {verseResults.map((verse) => <TouchableOpacity key={`${verse.surah}:${verse.ayah}`} onPress={() => openVerse({ surah: verse.surah, ayah: verse.ayah })}>
              <Card style={{ gap: 6 }}>
                <Text style={{ color: colors.primary, textAlign: "right", fontWeight: "800" }}>{SURAHS[verse.surah - 1]?.[0]} • الآية {verse.ayah}</Text>
                <Text numberOfLines={3} style={{ color: colors.text, textAlign: "right", fontSize: 18, lineHeight: 29 }}>{verse.text}</Text>
              </Card>
            </TouchableOpacity>)}
            {verseResults.length === 0 ? <Card><Text style={{ color: colors.muted, textAlign: "right" }}>لا توجد نتيجة بهذه العبارة.</Text></Card> : null}
          </>
        ) : surah === null ? (
          <>
            <View style={{ flexDirection: "row-reverse", justifyContent: "space-between" }}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>114 سورة • 30 جزءًا • 60 حزبًا</Text>
              <Text style={{ color: colors.text, fontWeight: "800", fontSize: 16 }}>فهرس السور</Text>
            </View>
            {results.map(({ name, ayahs, origin, index }) => <TouchableOpacity key={name} onPress={() => {
              setSurah(index);
              setExpanded(null);
              pendingScrollAyah.current = null;
              savePosition({ surah: index, ayah: 1 });
            }}>
              <Card style={{ paddingVertical: 12 }}>
                <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={{ color: colors.primary, fontWeight: "800" }}>{String(index).padStart(3, "0")}</Text>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={{ color: colors.text, fontSize: 16 * fontScale, fontWeight: "700" }}>{name}</Text>
                    <Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>{ayahs} آية • {origin}</Text>
                  </View>
                </View>
              </Card>
            </TouchableOpacity>)}
          </>
        ) : (
          <>
            <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
              <TouchableOpacity onPress={() => router.push({ pathname: "/(tabs)/audio", params: { surah: String(surah) } })}>
                <Text style={{ color: colors.accent, fontWeight: "700" }}>استمع للسورة</Text>
              </TouchableOpacity>
              <Text style={{ color: colors.primary, fontWeight: "800", fontSize: 22 }}>{SURAHS[surah - 1]?.[0]}</Text>
            </View>
            <Text style={{ color: colors.muted, textAlign: "center", fontSize: 11 }}>اضغط نص الآية لعرض التفسير الميسّر • القارئ: {selectedReader.name}</Text>
            {verses.map((verse) => {
              const id = `${verse.surah}:${verse.ayah}`;
              const tafsir = tafsirMap.get(id);
              const isOpen = expanded === verse.ayah;
              return <View key={id} onLayout={(event) => onVerseLayout(verse.ayah, event)}>
                <Card style={{ gap: 10 }}>
                  <View style={{ flexDirection: "row-reverse", alignItems: "flex-start", gap: 12 }}>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`عرض تفسير الآية ${verse.ayah}`} onPress={() => {
                      setExpanded(isOpen ? null : verse.ayah);
                      savePosition({ surah: verse.surah, ayah: verse.ayah });
                    }} style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, textAlign: "right", fontSize: 23 * fontScale, lineHeight: 42 }}>{verse.text}</Text>
                      <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12, marginTop: 5 }}>الآية {verse.ayah} • {isOpen ? "إخفاء التفسير" : "عرض التفسير"}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`تشغيل الآية ${verse.ayah} بصوت ${selectedReader.name}`} onPress={() => void playVerse(verse.surah, verse.ayah, reciterId)} style={{ padding: 4 }}>
                      <Icon name="play-circle" color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`حفظ الآية ${verse.ayah}`} onPress={() => {
                      toggleBookmark(id);
                      savePosition({ surah: verse.surah, ayah: verse.ayah });
                    }} style={{ padding: 4 }}>
                      <Icon name={bookmarks.includes(id) ? "check-circle" : "bookmark-outline"} color={bookmarks.includes(id) ? colors.accent : colors.primary} />
                    </TouchableOpacity>
                  </View>
                  {isOpen && <View style={{ borderTopWidth: 1, borderTopColor: colors.background, paddingTop: 9, gap: 6 }}>
                    <Text style={{ color: colors.primary, textAlign: "right", fontWeight: "800" }}>التفسير الميسّر</Text>
                    <Text style={{ color: colors.text, textAlign: "right", lineHeight: 24 }}>{tafsir?.tafsir ?? "لا يتوفر تفسير لهذه الآية في النسخة المحلية."}</Text>
                    {tafsir?.footnotes ? <Text style={{ color: colors.muted, textAlign: "right", lineHeight: 21, fontSize: 12 }}>{tafsir.footnotes}</Text> : null}
                  </View>}
                </Card>
              </View>;
            })}
          </>
        )}
        <Card style={{ gap: 5 }}>
          <Text style={{ color: colors.text, textAlign: "right", fontWeight: "700" }}>مصادر البيانات</Text>
          <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, lineHeight: 18 }}>النص العثماني: Tanzil Project، إصدار 1.1؛ يُمنع تغيير النص. التفسير: At-Tafsir Al-Muyassar، QuranEnc. تفاصيل المصدر والترخيص في assets/data/DATA-SOURCES.md.</Text>
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}
