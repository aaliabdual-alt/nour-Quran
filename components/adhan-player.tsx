import { useEffect, useState } from "react";
import { Linking, Text, TouchableOpacity, View } from "react-native";
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { Card, Icon } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";

const ADHANS = [
  { id: "alafasy", name: "مشاري العفاسي", place: "تسجيل أذان", url: "https://cdn.aladhan.com/audio/adhans/a9.mp3" },
  { id: "ahmad", name: "أحمد النفيس", place: "تسجيل أذان", url: "https://cdn.aladhan.com/audio/adhans/a1.mp3" },
  { id: "makkah", name: "أذان مكة", place: "PrayTimes", url: "https://praytimes.org/audio/sunni/Adhan-Makkah.mp3" },
  { id: "madinah", name: "أذان المدينة", place: "PrayTimes", url: "https://praytimes.org/audio/sunni/Adhan-Madinah.mp3" },
] as const;

const formatSeconds = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export function AdhanPlayer() {
  const { colors } = useNoor();
  const [selectedId, setSelectedId] = useState<(typeof ADHANS)[number]["id"]>("alafasy");
  const [activeId, setActiveId] = useState<(typeof ADHANS)[number]["id"] | null>(null);
  const [message, setMessage] = useState("");
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const selected = ADHANS.find((item) => item.id === selectedId) ?? ADHANS[0];

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => setMessage("تعذر تهيئة مشغل الأذان على هذا الجهاز."));
    return () => player.pause();
  }, [player]);

  useEffect(() => {
    if (!status.isBuffering || activeId !== selectedId) return;
    const timer = setTimeout(() => setMessage("تعذر بث الأذان. تحقق من اتصالك بالإنترنت."), 15000);
    return () => clearTimeout(timer);
  }, [activeId, selectedId, status.isBuffering]);

  const play = () => {
    setMessage("");
    try {
      if (activeId === selected.id) {
        if (status.playing) player.pause();
        else player.play();
        return;
      }
      player.replace({ uri: selected.url });
      setActiveId(selected.id);
      player.play();
    } catch {
      setMessage("تعذر تشغيل الأذان. تحقق من اتصالك بالإنترنت.");
    }
  };

  const stop = () => {
    player.pause();
    void player.seekTo(0).catch(() => undefined);
  };

  return <Card style={{ gap: 11 }}>
    <Text style={{ color: colors.text, textAlign: "right", fontWeight: "800", fontSize: 16 }}>مشغل الأذان عبر الإنترنت</Text>
    <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12, lineHeight: 20 }}>اختر تسجيلًا وشغّله بالبث. ملفات MP3 لا تُضمّن في التطبيق ولا تُحفَظ تلقائيًا؛ التشغيل يحتاج إلى اتصال بالإنترنت.</Text>
    <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 7 }}>
      {ADHANS.map((item) => <TouchableOpacity key={item.id} accessibilityRole="radio" accessibilityState={{ selected: selectedId === item.id }} onPress={() => { if (status.playing) player.pause(); setSelectedId(item.id); setMessage(""); }} style={{ borderRadius: 11, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: selectedId === item.id ? colors.primary : colors.background }}>
        <Text style={{ color: selectedId === item.id ? "white" : colors.text, fontSize: 12, fontWeight: "700" }}>{item.name}</Text>
      </TouchableOpacity>)}
    </View>
    <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
      <View style={{ flex: 1, alignItems: "flex-end" }}>
        <Text style={{ color: colors.primary, fontWeight: "800" }}>{selected.name}</Text>
        <Text style={{ color: colors.muted, fontSize: 11 }}>{selected.place}</Text>
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={status.playing && activeId === selected.id ? "إيقاف مؤقت للأذان" : "تشغيل الأذان"} onPress={play} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}>
        <Icon name={status.playing && activeId === selected.id ? "pause-circle" : "play-circle"} color="white" size={22} />
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="إيقاف الأذان" onPress={stop} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: colors.primary, fontSize: 18 }}>■</Text>
      </TouchableOpacity>
    </View>
    {activeId === selected.id ? <Text style={{ color: colors.muted, textAlign: "center", fontSize: 11 }}>{formatSeconds(status.currentTime)} / {formatSeconds(status.duration)}</Text> : null}
    {message ? <Text accessibilityRole="alert" style={{ color: colors.accent, textAlign: "right", fontSize: 12 }}>{message}</Text> : null}
    <TouchableOpacity accessibilityRole="link" onPress={() => void Linking.openURL("https://aladhan.com/download-adhans")} style={{ alignSelf: "flex-end", paddingVertical: 3 }}>
      <Text style={{ color: colors.accent, fontSize: 11, fontWeight: "700" }}>صفحة مصدر تسجيلات الأذان ←</Text>
    </TouchableOpacity>
  </Card>;
}
