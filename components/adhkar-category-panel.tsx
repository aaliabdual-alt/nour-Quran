import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import { Linking, Text, TextInput, TouchableOpacity, View } from "react-native";
import adhkarData from "@/assets/data/adhkar.json";
import { Card, Icon } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";
import { ADHKAR_PROGRESS_KEY, migrateAdhkarProgress, parseAdhkarProgress, stableAdhkarId, type AdhkarProgress } from "@/lib/adhkar-progress";
import { matchesArabicSearch } from "@/lib/quran-search";

type Item = { title: string; text: string; source: string; url: string; category: string };
const OLD_KEYS = [ADHKAR_PROGRESS_KEY, "noor.adhkar.counts", "noor.adhkar.favorites", "noor.adhkar.category-progress.v1"] as const;
const all = (adhkarData as { items: Item[] }).items;

export function AdhkarCategoryPanel({ category }: { category?: string }) {
  const { colors } = useNoor();
  const [query, setQuery] = useState("");
  const [progress, setProgress] = useState<AdhkarProgress>({ counts: {}, favorites: [] });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void AsyncStorage.multiGet([...OLD_KEYS]).then(([saved, oldCounts, oldFavorites, oldPanel]) => {
      if (!active) return;
      if (saved[1]) setProgress(parseAdhkarProgress(saved[1]));
      else setProgress(migrateAdhkarProgress(all, oldCounts[1], oldFavorites[1], oldPanel[1]));
    }).catch(() => undefined).finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (loaded) void AsyncStorage.setItem(ADHKAR_PROGRESS_KEY, JSON.stringify(progress));
  }, [progress, loaded]);

  const categories = useMemo(() => Array.from(new Set(all.map((item) => item.category))), []);
  const filtered = useMemo(() => all.filter((item) =>
    (!category || item.category === category)
    && matchesArabicSearch(`${item.title} ${item.text} ${item.category} ${item.source}`, query),
  ), [category, query]);
  const updateProgress = (recipe: (previous: AdhkarProgress) => AdhkarProgress) => {
    setProgress((previous) => {
      const next = recipe(previous);
      if (loaded) void AsyncStorage.setItem(ADHKAR_PROGRESS_KEY, JSON.stringify(next));
      return next;
    });
  };

  return <View style={{ gap: 10 }}>
    {!category ? <Card style={{ gap: 8 }}>
      <Text style={{ color: colors.text, textAlign: "right", fontWeight: "800" }}>فئات الأذكار المحلية</Text>
      <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 7 }}>
        {categories.map((itemCategory) => <TouchableOpacity key={itemCategory} onPress={() => setQuery(itemCategory)} style={{ backgroundColor: colors.card, borderRadius: 10, padding: 8 }}>
          <Text style={{ color: colors.primary, fontSize: 12, fontWeight: "700" }}>{itemCategory}</Text>
        </TouchableOpacity>)}
      </View>
    </Card> : null}
    <TextInput value={query} onChangeText={setQuery} placeholder="بحث في الأذكار" placeholderTextColor={colors.muted} style={{ backgroundColor: colors.card, color: colors.text, borderRadius: 12, padding: 11, textAlign: "right" }} />
    {filtered.map((item) => {
      const id = stableAdhkarId(item);
      const count = progress.counts[id] ?? 0;
      const favorite = progress.favorites.includes(id);
      return <Card key={id} style={{ gap: 8 }}>
        <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ color: colors.primary, fontWeight: "800", textAlign: "right", flex: 1 }}>{item.title}</Text>
          <TouchableOpacity onPress={() => updateProgress((previous) => ({ ...previous, favorites: favorite ? previous.favorites.filter((value) => value !== id) : [...previous.favorites, id] }))}>
            <Icon name={favorite ? "favorite" : "favorite-border"} color={colors.accent} />
          </TouchableOpacity>
        </View>
        <Text style={{ color: colors.text, textAlign: "right", fontSize: 17, lineHeight: 30 }}>{item.text}</Text>
        <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>{item.source}</Text>
        <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
          <TouchableOpacity onPress={() => updateProgress((previous) => ({ ...previous, counts: { ...previous.counts, [id]: count + 1 } }))} style={{ backgroundColor: colors.primary, paddingVertical: 9, paddingHorizontal: 16, borderRadius: 10 }}>
            <Text style={{ color: "white", fontWeight: "800" }}>+1 • {count}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => updateProgress((previous) => ({ ...previous, counts: { ...previous.counts, [id]: 0 } }))}><Text style={{ color: colors.accent, fontWeight: "700" }}>تصفير</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => void Linking.openURL(item.url)}><Text style={{ color: colors.primary, fontWeight: "700" }}>المصدر</Text></TouchableOpacity>
        </View>
      </Card>;
    })}
    {filtered.length === 0 ? <Card><Text style={{ color: colors.muted, textAlign: "center" }}>لا توجد نتيجة في ملف الأذكار المحلي لهذا البحث.</Text></Card> : null}
    <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>جميع النصوص والمراجع مأخوذة من assets/data/adhkar.json دون إضافة نصوص.</Text>
  </View>;
}
