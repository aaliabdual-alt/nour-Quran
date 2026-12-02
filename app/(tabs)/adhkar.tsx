import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import { Linking, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { Card, Icon, PageTitle } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";
import { ADHKAR, ADHKAR_NOTE } from "@/constants/adhkar";
import { ADHKAR_PROGRESS_KEY, migrateAdhkarProgress, parseAdhkarProgress, stableAdhkarId, type AdhkarProgress } from "@/lib/adhkar-progress";
import { matchesArabicSearch } from "@/lib/quran-search";

const OLD_KEYS = [ADHKAR_PROGRESS_KEY, "noor.adhkar.counts", "noor.adhkar.favorites", "noor.adhkar.category-progress.v1"] as const;

export default function AdhkarScreen() {
  const { colors, count, total, addDhikr, resetDhikr, navigate } = useNoor();
  const [activeCategory, setActiveCategory] = useState("الكل");
  const [query, setQuery] = useState("");
  const [progress, setProgress] = useState<AdhkarProgress>({ counts: {}, favorites: [] });
  const [savedStateLoaded, setSavedStateLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void AsyncStorage.multiGet([...OLD_KEYS]).then(([saved, oldCounts, oldFavorites, oldPanel]) => {
      if (!active) return;
      if (saved[1]) setProgress(parseAdhkarProgress(saved[1]));
      else setProgress(migrateAdhkarProgress(ADHKAR, oldCounts[1], oldFavorites[1], oldPanel[1]));
    }).catch(() => undefined).finally(() => { if (active) setSavedStateLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (savedStateLoaded) void AsyncStorage.setItem(ADHKAR_PROGRESS_KEY, JSON.stringify(progress));
  }, [progress, savedStateLoaded]);

  const categories = useMemo(() => ["الكل", ...Array.from(new Set(ADHKAR.map((item) => item.category)))], []);
  const items = useMemo(() => ADHKAR.filter((item) =>
    (activeCategory === "الكل" || item.category === activeCategory)
    && matchesArabicSearch(`${item.text} ${item.source} ${item.category} ${item.title}`, query),
  ), [activeCategory, query]);
  const updateProgress = (recipe: (previous: AdhkarProgress) => AdhkarProgress) => {
    setProgress((previous) => {
      const next = recipe(previous);
      if (savedStateLoaded) void AsyncStorage.setItem(ADHKAR_PROGRESS_KEY, JSON.stringify(next));
      return next;
    });
  };

  return (
    <ScreenContainer style={{ backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }} showsVerticalScrollIndicator={false}>
        <PageTitle title="أذكاري" subtitle="أذكار مأثورة وأدعية قرآنية مع مصادرها" />
        <TouchableOpacity onPress={() => navigate("audio")} accessibilityRole="button">
          <Card style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ color: colors.primary, fontWeight: "700" }}>افتح مشغل التلاوات</Text>
            <Icon name="radio-button-unchecked" color={colors.accent} />
          </Card>
        </TouchableOpacity>
        <Card style={{ alignItems: "center", paddingVertical: 22, gap: 8 }}>
          <Text style={{ color: colors.muted, fontSize: 13 }}>المسبحة الإلكترونية</Text>
          <Text accessibilityLabel={`عدد التسبيحات ${count}`} style={{ color: colors.primary, fontSize: 54, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{count}</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>إجمالي التسبيحات المحفوظة: {total}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="زيادة التسبيح" onPress={addDhikr} style={{ width: 158, height: 58, marginTop: 9, borderRadius: 22, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", flexDirection: "row-reverse", gap: 8 }}>
            <Icon name="plus" color="white" size={20} /><Text style={{ color: "white", fontWeight: "800", fontSize: 16 }}>سبّح</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="تصفير عداد التسبيح" onPress={resetDhikr} style={{ marginTop: 4, padding: 8, flexDirection: "row-reverse", gap: 6 }}>
            <Icon name="restart" color={colors.accent} size={17} /><Text style={{ color: colors.accent, fontWeight: "700" }}>تصفير العدّاد</Text>
          </TouchableOpacity>
        </Card>
        <Text style={{ color: colors.text, textAlign: "right", fontWeight: "800", fontSize: 17 }}>أذكار وأدعية</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: "row-reverse", gap: 8, paddingBottom: 3 }}>
          {categories.map((category) => <TouchableOpacity key={category} accessibilityRole="button" accessibilityState={{ selected: activeCategory === category }} onPress={() => setActiveCategory(category)} style={{ backgroundColor: activeCategory === category ? colors.primary : colors.card, borderRadius: 13, paddingHorizontal: 12, paddingVertical: 9 }}>
            <Text style={{ color: activeCategory === category ? "white" : colors.text, fontWeight: "700", fontSize: 12 }}>{category}</Text>
          </TouchableOpacity>)}
        </ScrollView>
        <TextInput value={query} onChangeText={setQuery} placeholder="ابحث في الأذكار والأدعية" placeholderTextColor={colors.muted} accessibilityLabel="بحث في الأذكار" style={{ backgroundColor: colors.card, color: colors.text, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, textAlign: "right" }} />
        <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>{items.length} ذكرًا أو دعاء</Text>
        {items.map((item) => {
          const key = stableAdhkarId(item);
          const n = progress.counts[key] ?? 0;
          const fav = progress.favorites.includes(key);
          const sourceUrl = "url" in item && typeof item.url === "string" ? item.url : null;
          return <Card key={key} style={{ gap: 8 }}>
            <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: colors.primary, textAlign: "right", fontWeight: "800" }}>{item.category}</Text>
              <TouchableOpacity onPress={() => updateProgress((previous) => ({ ...previous, favorites: fav ? previous.favorites.filter((value) => value !== key) : [...previous.favorites, key] }))}>
                <Icon name={fav ? "favorite" : "favorite-border"} color={colors.accent} />
              </TouchableOpacity>
            </View>
            <Text style={{ color: colors.text, textAlign: "right", fontSize: 18, lineHeight: 32 }}>{item.text}</Text>
            <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, lineHeight: 18 }}>{item.source}</Text>
            {sourceUrl ? <TouchableOpacity accessibilityRole="link" onPress={() => void Linking.openURL(sourceUrl)} style={{ alignSelf: "flex-end", paddingVertical: 3 }}><Text style={{ color: colors.accent, fontSize: 11, fontWeight: "700" }}>المصدر ←</Text></TouchableOpacity> : null}
            <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", borderTopColor: colors.background, borderTopWidth: 1, paddingTop: 8 }}>
              <Text style={{ color: colors.primary, fontWeight: "800" }}>{n}</Text>
              <TouchableOpacity onPress={() => updateProgress((previous) => ({ ...previous, counts: { ...previous.counts, [key]: n + 1 } }))} style={{ flexDirection: "row-reverse", gap: 5, alignItems: "center", backgroundColor: colors.background, borderRadius: 12, padding: 8 }}>
                <Icon name="plus" color={colors.primary} size={17} /><Text style={{ color: colors.primary, fontWeight: "700" }}>عداد</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => updateProgress((previous) => ({ ...previous, counts: { ...previous.counts, [key]: 0 } }))}><Text style={{ color: colors.accent, fontWeight: "700" }}>تصفير</Text></TouchableOpacity>
              <Text style={{ color: colors.muted, fontSize: 11 }}>الصوت غير مرفق</Text>
            </View>
          </Card>;
        })}
        {items.length === 0 ? <Card><Text style={{ color: colors.muted, textAlign: "right" }}>لا توجد نتيجة مطابقة.</Text></Card> : null}
        <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, lineHeight: 18 }}>{ADHKAR_NOTE} النصوص والمراجع مدرجة محليًا؛ فتح رابط المصدر يحتاج إلى الإنترنت.</Text>
      </ScrollView>
    </ScreenContainer>
  );
}
