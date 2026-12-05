import { useMemo } from "react";
import { Linking, Text, TouchableOpacity, View } from "react-native";
import { useNoor } from "@/lib/noor-provider";
import { findLearningAdhkar, findLearningVerses } from "@/lib/learning-evidence";

type Props = {
  sectionId: string;
  topic: string;
};

export function LearningTopicEvidence({ sectionId, topic }: Props) {
  const { colors } = useNoor();
  const verses = useMemo(() => findLearningVerses(sectionId, topic), [sectionId, topic]);
  const adhkar = useMemo(() => findLearningAdhkar(sectionId, topic), [sectionId, topic]);

  return (
    <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: colors.background, paddingTop: 11 }}>
      <Text style={{ color: colors.primary, textAlign: "right", fontWeight: "800", fontSize: 13 }}>
        مادة محلية مرتبطة بالموضوع
      </Text>
      {verses.map((item) => (
        <View key={`${item.surah}:${item.ayah}`} style={{ gap: 7, padding: 11, borderRadius: 12, backgroundColor: colors.background }}>
          <Text style={{ color: colors.primary, textAlign: "right", fontWeight: "800", fontSize: 12 }}>
            القرآن الكريم • سورة {item.surah} • الآية {item.ayah}
          </Text>
          <Text style={{ color: colors.text, textAlign: "right", fontSize: 19, lineHeight: 34 }}>{item.text}</Text>
          {item.tafsir ? (
            <Text style={{ color: colors.muted, textAlign: "right", fontSize: 13, lineHeight: 23 }}>
              التفسير الميسر (QuranEnc): {item.tafsir}
            </Text>
          ) : null}
        </View>
      ))}
      {adhkar.map((item) => (
        <View key={`${item.category}:${item.title}`} style={{ gap: 7, padding: 11, borderRadius: 12, backgroundColor: colors.background }}>
          <Text style={{ color: colors.primary, textAlign: "right", fontWeight: "800", fontSize: 12 }}>
            {item.title} • {item.category}
          </Text>
          <Text style={{ color: colors.text, textAlign: "right", fontSize: 17, lineHeight: 30 }}>{item.text}</Text>
          <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, lineHeight: 18 }}>{item.source}</Text>
          <TouchableOpacity onPress={() => void Linking.openURL(item.url)} style={{ alignSelf: "flex-end", paddingVertical: 3 }}>
            <Text style={{ color: colors.accent, fontSize: 11, fontWeight: "700" }}>فتح مرجع الذكر ←</Text>
          </TouchableOpacity>
        </View>
      ))}
      {!verses.length && !adhkar.length ? (
        <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12, lineHeight: 21 }}>
          لا توجد مادة محلية موثقة مطابقة لهذا العنوان حاليًا؛ لم نضع نصًا عامًا أو حكمًا غير مسند بدلًا منها.
        </Text>
      ) : null}
      <Text style={{ color: colors.muted, textAlign: "right", fontSize: 10, lineHeight: 17 }}>
        النص القرآني المحلي من Tanzil، والتفسير الميسر من QuranEnc. المطابقة الموضوعية آلية للمساعدة على الاستكشاف وليست فتوى.
      </Text>
    </View>
  );
}
