import AsyncStorage from "@react-native-async-storage/async-storage";
import { Prayer } from "adhan";
import { useEffect, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import Svg, { Defs, LinearGradient, Stop, Rect } from "react-native-svg";
import { ScreenContainer } from "@/components/screen-container";
import { useNoor } from "@/lib/noor-provider";
import { Icon } from "@/components/noor-ui";
import { createPrayerTimes, normalizeCalculationId } from "@/lib/prayer-calculations";

const NEXT_PRAYERS = [
  ["الفجر", Prayer.Fajr], ["الظهر", Prayer.Dhuhr], ["العصر", Prayer.Asr], ["المغرب", Prayer.Maghrib], ["العشاء", Prayer.Isha],
] as const;
const countdownText = (milliseconds: number) => {
  const totalMinutes = Math.max(0, Math.floor(milliseconds / 60000));
  return `${Math.floor(totalMinutes / 60)}س ${String(totalMinutes % 60).padStart(2, "0")}د`;
};

export default function HomeScreen() {
  const { colors, navigate, lastRead } = useNoor();
  const [nextPrayer, setNextPrayer] = useState("حدّد موقعك في مواقيت الصلاة");
  const [date] = useState(() => {
    const now = new Date();
    const gregorian = new Intl.DateTimeFormat("ar", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
    const hijri = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(now);
    return `${gregorian}  •  ${hijri} هـ`;
  });

  useEffect(() => {
    let active = true;
    const updateNextPrayer = async () => {
      try {
        const [location, methodValue] = await AsyncStorage.multiGet(["noor.location", "noor.prayer.method"]);
        if (!active) return;
        if (!location[1]) { setNextPrayer("حدّد موقعك في مواقيت الصلاة"); return; }
        const coords = JSON.parse(location[1]) as { latitude: number; longitude: number };
        if (!Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude)) { setNextPrayer("حدّث موقعك في مواقيت الصلاة"); return; }
        const methodId = normalizeCalculationId(methodValue[1]);
        const now = new Date();
        const today = createPrayerTimes(coords, now, methodId);
        let upcoming = NEXT_PRAYERS.map(([label, prayer]) => ({ label, time: today.timeForPrayer(prayer) })).find((entry) => entry.time && entry.time.getTime() > now.getTime());
        if (!upcoming) {
          const tomorrow = new Date(now);
          tomorrow.setDate(tomorrow.getDate() + 1);
          const nextDay = createPrayerTimes(coords, tomorrow, methodId);
          upcoming = { label: "الفجر", time: nextDay.timeForPrayer(Prayer.Fajr) };
        }
        if (active && upcoming.time) setNextPrayer(`${upcoming.label} بعد ${countdownText(upcoming.time.getTime() - now.getTime())}`);
      } catch {
        if (active) setNextPrayer("تعذر حساب الصلاة القادمة");
      }
    };
    void updateNextPrayer();
    const interval = setInterval(() => void updateNextPrayer(), 30000);
    return () => { active = false; clearInterval(interval); };
  }, []);

  const quickItems = [
    { title: "أذكاري", subtitle: "أذكار ودعاء", icon: "favorite-border", color: colors.accent, screen: "adhkar" },
    { title: "المسبحة", subtitle: "ورد التسبيح", icon: "radio-button-unchecked", color: colors.primary, screen: "adhkar" },
    { title: "القبلة", subtitle: "اتجاه الصلاة", icon: "explore", color: colors.primary, screen: "qibla" },
    { title: "مواقيت الصلاة", subtitle: "نظرة يومية", icon: "access-time", color: colors.accent, screen: "prayer" },
  ];

  return (
    <ScreenContainer style={{ backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30, gap: 18 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ alignItems: "flex-end", gap: 5 }}>
            <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "700" }}>نور القرآن</Text>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: "800" }}>السلام عليكم</Text>
          </View>
          <View style={{ width: 44, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.card }}><Icon name="auto-awesome" color={colors.primary} size={23} /></View>
        </View>

        <View style={{ alignItems: "flex-end", paddingHorizontal: 2 }}>
          <Text style={{ color: colors.muted, fontSize: 12, textAlign: "right" }}>{date || "اليوم • التاريخ الهجري والميلادي"}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6, textAlign: "right" }}>تذكير يومي</Text>
        </View>

        <View style={{ overflow: "hidden", borderRadius: 24, padding: 20, backgroundColor: colors.primary }}>
          <Svg pointerEvents="none" style={{ position: "absolute", width: "100%", height: "100%", top: 0, left: 0 }}><Defs><LinearGradient id="noorHomeGradient" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#0D7377"/><Stop offset="1" stopColor="#14919B"/></LinearGradient></Defs><Rect width="100%" height="100%" fill="url(#noorHomeGradient)"/><Rect x="-40" y="-60" width="155" height="155" rx="78" fill="#FFFFFF" opacity="0.06"/></Svg>
          <Text style={{ color: "#D8F3F1", textAlign: "right", fontSize: 12 }}>وِردك اليومي</Text>
          <Text style={{ color: "white", textAlign: "right", fontSize: 24, fontWeight: "800", marginTop: 8 }}>اجعل لقلبك نورًا</Text>
          <Text style={{ color: "#E5FBF8", textAlign: "right", fontSize: 13, lineHeight: 21, marginTop: 6 }}>لحظات يسيرة من الذكر تملأ يومك طمأنينة</Text>
          <TouchableOpacity onPress={() => navigate("adhkar")} style={{ alignSelf: "flex-end", marginTop: 18, flexDirection: "row-reverse", alignItems: "center", gap: 8, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 15, backgroundColor: "rgba(255,255,255,0.18)" }}><Text style={{ color: "white", fontWeight: "700" }}>ابدأ الذكر</Text><Icon name="arrow-back" color="white" size={17} /></TouchableOpacity>
        </View>

        <View style={{ borderRadius: 20, padding: 17, backgroundColor: colors.card }}>
          <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ alignItems: "flex-end" }}><Text style={{ color: colors.muted, fontSize: 12 }}>الصلاة القادمة</Text><Text style={{ color: colors.text, fontSize: 18, fontWeight: "800", marginTop: 4 }}>{nextPrayer}</Text></View>
            <Icon name="access-time" color={colors.accent} size={25} />
          </View>
          <TouchableOpacity onPress={() => navigate("prayer")} style={{ alignSelf: "flex-end", marginTop: 12 }}><Text style={{ color: colors.primary, fontWeight: "700", fontSize: 13 }}>عرض المواقيت ←</Text></TouchableOpacity>
        </View>

        <TouchableOpacity onPress={() => navigate("quran")} style={{ borderRadius: 20, padding: 17, backgroundColor: colors.card }}>
          <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ flexDirection: "row-reverse", gap: 12, alignItems: "center" }}><View style={{ width: 43, height: 43, borderRadius: 14, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}><Icon name="menu-book" color={colors.primary} size={23} /></View><View style={{ alignItems: "flex-end" }}><Text style={{ color: colors.text, fontWeight: "800", fontSize: 15 }}>استمر في القراءة</Text><Text numberOfLines={1} style={{ color: colors.muted, fontSize: 12, marginTop: 4, maxWidth: 210 }}>{lastRead === "لم تبدأ القراءة بعد" ? "افتح المصحف وابدأ وِردك" : lastRead}</Text></View></View>
            <Icon name="chevron-left" color={colors.muted} size={20} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity accessibilityRole="button" accessibilityLabel="فتح مشغل تلاوات القرآن" onPress={() => navigate("audio")} style={{ borderRadius: 18, padding: 15, backgroundColor: colors.card, flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderColor: colors.background }}>
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 11 }}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}><Icon name="headphones" color={colors.primary} size={22} /></View>
            <View style={{ alignItems: "flex-end", gap: 3 }}>
              <Text style={{ color: colors.text, fontWeight: "800", fontSize: 14 }}>استمع للقرآن</Text>
              <Text style={{ color: colors.muted, fontSize: 11 }}>بث مباشر أو تنزيل اختياري للاستماع دون اتصال</Text>
            </View>
          </View>
          <Icon name="chevron-left" color={colors.muted} size={19} />
        </TouchableOpacity>

        <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginTop: 2 }}><Text style={{ color: colors.muted, fontSize: 12 }}>اذكر الله في كل حين</Text><Text style={{ color: colors.text, fontSize: 17, fontWeight: "800" }}>الوصول السريع</Text></View>
        <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 10 }}>
          {quickItems.map((item) => <TouchableOpacity key={item.title} onPress={() => navigate(item.screen)} style={{ width: "48%", flexGrow: 1, minHeight: 94, borderRadius: 18, padding: 13, backgroundColor: colors.card, alignItems: "flex-end", justifyContent: "space-between" }}><Icon name={item.icon} color={item.color} size={22} /><View style={{ alignItems: "flex-end" }}><Text style={{ color: colors.text, fontWeight: "700", fontSize: 14 }}>{item.title}</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>{item.subtitle}</Text></View></TouchableOpacity>)}
        </View>
        <TouchableOpacity onPress={() => navigate("learn")} style={{ borderRadius: 18, padding: 16, backgroundColor: colors.card, flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 11 }}><Icon name="menu-book" color={colors.primary} size={23} /><View style={{ alignItems: "flex-end", gap: 3 }}><Text style={{ color: colors.text, fontWeight: "800", fontSize: 14 }}>كل الأقسام (38)</Text><Text style={{ color: colors.muted, fontSize: 11 }}>شبكة الأقسام مع البحث والوصول لكل قسم</Text></View></View>
          <Icon name="chevron-left" color={colors.muted} size={19} />
        </TouchableOpacity>
        <View style={{ height: 10 }} />
      </ScrollView>
    </ScreenContainer>
  );
}
