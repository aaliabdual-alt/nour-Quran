import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import { Linking, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { Card, Icon, PageTitle } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";
import { ADHKAR, ADHKAR_NOTE } from "@/constants/adhkar";

export default function AdhkarScreen() {
  const { colors, count, total, addDhikr, resetDhikr, navigate } = useNoor();
  const [activeCategory, setActiveCategory] = useState("الكل");
  const [query, setQuery] = useState("");
  const [itemCounts, setItemCounts] = useState<Record<string, number>>({});
  const [favorites, setFavorites] = useState<string[]>([]);
  const [savedStateLoaded, setSavedStateLoaded] = useState(false);
  useEffect(() => { AsyncStorage.multiGet(["noor.adhkar.counts", "noor.adhkar.favorites"]).then(([c, f]) => { try { if (c[1]) setItemCounts(JSON.parse(c[1])); if (f[1]) setFavorites(JSON.parse(f[1])); } catch { /* preserve defaults */ } }).catch(() => undefined).finally(() => setSavedStateLoaded(true)); }, []);
  useEffect(() => { if (!savedStateLoaded) return; void AsyncStorage.multiSet([["noor.adhkar.counts", JSON.stringify(itemCounts)], ["noor.adhkar.favorites", JSON.stringify(favorites)]]); }, [itemCounts, favorites, savedStateLoaded]);
  const categories = useMemo(() => ["الكل", ...Array.from(new Set(ADHKAR.map((item) => item.category)))], []);
  const items = useMemo(() => ADHKAR.filter((item) => (activeCategory === "الكل" || item.category === activeCategory) && `${item.text} ${item.source} ${item.category}`.includes(query.trim())), [activeCategory, query]);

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
          {categories.map((category) => <TouchableOpacity key={category} accessibilityRole="button" accessibilityState={{ selected: activeCategory === category }} onPress={() => setActiveCategory(category)} style={{ backgroundColor: activeCategory === category ? colors.primary : colors.card, borderRadius: 13, paddingHorizontal: 12, paddingVertical: 9 }}><Text style={{ color: activeCategory === category ? "white" : colors.text, fontWeight: "700", fontSize: 12 }}>{category}</Text></TouchableOpacity>)}
        </ScrollView>
        <TextInput value={query} onChangeText={setQuery} placeholder="ابحث في الأذكار والأدعية" placeholderTextColor={colors.muted} accessibilityLabel="بحث في الأذكار" style={{ backgroundColor: colors.card, color: colors.text, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, textAlign: "right" }} />
        <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>{items.length} ذكرًا أو دعاء</Text>
        {items.map((item, index) => {
          const key = `${item.category}-${item.title}-${index}`; const n = itemCounts[key] ?? 0; const fav = favorites.includes(key);
          const sourceUrl = "url" in item && typeof item.url === "string" ? item.url : null;
          return <Card key={key} style={{ gap: 8 }}>
          <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: colors.primary, textAlign: "right", fontWeight: "800" }}>{item.category}</Text><TouchableOpacity onPress={() => setFavorites((old) => fav ? old.filter((v) => v !== key) : [...old, key])}><Icon name={fav ? "favorite" : "favorite-border"} color={colors.accent}/></TouchableOpacity></View>
          <Text style={{ color: colors.text, textAlign: "right", fontSize: 18, lineHeight: 32 }}>{item.text}</Text>
          <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, lineHeight: 18 }}>{item.source}</Text>
          {sourceUrl ? <TouchableOpacity accessibilityRole="link" onPress={() => void Linking.openURL(sourceUrl)} style={{ alignSelf: "flex-end", paddingVertical: 3 }}><Text style={{ color: colors.accent, fontSize: 11, fontWeight: "700" }}>المصدر ←</Text></TouchableOpacity> : null}
          <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", borderTopColor: colors.background, borderTopWidth: 1, paddingTop: 8 }}><Text style={{ color: colors.primary, fontWeight: "800" }}>{n}</Text><TouchableOpacity onPress={() => setItemCounts((old) => ({ ...old, [key]: n + 1 }))} style={{ flexDirection: "row-reverse", gap: 5, alignItems: "center", backgroundColor: colors.background, borderRadius: 12, padding: 8 }}><Icon name="plus" color={colors.primary} size={17}/><Text style={{ color: colors.primary, fontWeight: "700" }}>عداد</Text></TouchableOpacity><TouchableOpacity onPress={() => setItemCounts((old) => ({ ...old, [key]: 0 }))}><Text style={{ color: colors.accent, fontWeight: "700" }}>تصفير</Text></TouchableOpacity><Text style={{ color: colors.muted, fontSize: 11 }}>الصوت غير متوفر</Text></View>
          </Card>;
        })}
        <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, lineHeight: 18 }}>{ADHKAR_NOTE} النصوص والمراجع مدرجة محليًا؛ فتح رابط المصدر يحتاج إلى الإنترنت.</Text>
      </ScrollView>
    </ScreenContainer>
  );
}
