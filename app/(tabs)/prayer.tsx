import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { Prayer } from "adhan";
import { useEffect, useMemo, useState } from "react";
import { Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { Card, Icon, PageTitle } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";
import { createPrayerTimes, normalizeCalculationId, type CalculationId, type PrayerCoordinates } from "@/lib/prayer-calculations";
import { cancelPrayerReminders, reschedulePrayerReminders } from "@/lib/prayer-reminders";

type Coords = PrayerCoordinates;
const METHODS: { id: CalculationId; label: string }[] = [
  { id: "MuslimWorldLeague", label: "رابطة العالم الإسلامي" },
  { id: "Egyptian", label: "الهيئة المصرية" },
  { id: "UmmAlQura", label: "أم القرى" },
];
const PRAYERS = [
  ["الفجر", Prayer.Fajr], ["الشروق", Prayer.Sunrise], ["الظهر", Prayer.Dhuhr],
  ["العصر", Prayer.Asr], ["المغرب", Prayer.Maghrib], ["العشاء", Prayer.Isha],
] as const;
const formatTime = (date: Date | null) => date ? new Intl.DateTimeFormat("ar", { hour: "2-digit", minute: "2-digit" }).format(date) : "—";

export default function PrayerScreen() {
  const { colors } = useNoor();
  const [coords, setCoords] = useState<Coords | null>(null);
  const [latText, setLatText] = useState("");
  const [lonText, setLonText] = useState("");
  const [methodId, setMethodId] = useState<CalculationId>("MuslimWorldLeague");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [reminderState, setReminderState] = useState<"off" | "on">("off");

  useEffect(() => {
    let active = true;
    void AsyncStorage.multiGet(["noor.location", "noor.prayer.method", "noor.prayer.reminders"]).then(([location, method, reminders]) => {
      if (!active) return;
      if (location[1]) {
        const saved = JSON.parse(location[1]) as Coords;
        if (Number.isFinite(saved.latitude) && Number.isFinite(saved.longitude)) {
          setCoords(saved);
          setLatText(String(saved.latitude));
          setLonText(String(saved.longitude));
        }
      }
      if (method[1]) setMethodId(normalizeCalculationId(method[1]));
      if (reminders[1] === "on") setReminderState("on");
    }).catch(() => { if (active) setNotice("تعذر قراءة الإعدادات المحفوظة."); });
    return () => { active = false; };
  }, []);

  const prayerTimes = useMemo(() => coords ? createPrayerTimes(coords, new Date(), methodId) : null, [coords, methodId]);

  const saveCoords = async (value: Coords) => {
    setCoords(value);
    setLatText(String(value.latitude));
    setLonText(String(value.longitude));
    await AsyncStorage.setItem("noor.location", JSON.stringify(value));
    if (reminderState === "on") {
      try {
        const count = await reschedulePrayerReminders(value, methodId);
        setNotice(`حُفظ الموقع وأُعيدت جدولة ${count} تذكيرًا وفق الإحداثيات الجديدة.`);
      } catch {
        setNotice("حُفظ الموقع، لكن تعذرت إعادة جدولة التنبيهات. أوقفها ثم فعّلها مجددًا.");
      }
    } else {
      setNotice("حُفظ الموقع على هذا الجهاز. اختر طريقة الحساب المناسبة لمدينتك.");
    }
  };

  const locateUsingGps = async () => {
    setBusy(true);
    setNotice("");
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") { setNotice("لم يُمنح إذن الموقع. يمكنك إدخال خط العرض والطول يدويًا."); return; }
      const result = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await saveCoords({ latitude: result.coords.latitude, longitude: result.coords.longitude });
    } catch {
      setNotice("تعذر تحديد الموقع الآن. تحقق من إعدادات الجهاز أو أدخل الإحداثيات يدويًا.");
    } finally {
      setBusy(false);
    }
  };

  const saveManualLocation = async () => {
    const latitude = Number(latText.trim());
    const longitude = Number(lonText.trim());
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      setNotice("أدخل خط عرض بين ‎-90 و90 وخط طول بين ‎-180 و180.");
      return;
    }
    try {
      await saveCoords({ latitude, longitude });
    } catch {
      setNotice("تعذر حفظ الإحداثيات على هذا الجهاز.");
    }
  };

  const selectMethod = async (id: CalculationId) => {
    setMethodId(id);
    setNotice("");
    try {
      await AsyncStorage.setItem("noor.prayer.method", id);
      if (reminderState === "on" && coords) {
        const count = await reschedulePrayerReminders(coords, id);
        setNotice(`حُفظت طريقة الحساب وأُعيدت جدولة ${count} تذكيرًا.`);
      } else {
        setNotice("حُفظت طريقة الحساب. قد تختلف الأوقات دقائق بحسب الجهة المعتمدة في مدينتك.");
      }
    } catch {
      setNotice("حُفظت طريقة الحساب، لكن تعذرت إعادة جدولة التنبيهات.");
    }
  };

  const toggleReminders = async () => {
    setBusy(true);
    setNotice("");
    try {
      if (reminderState === "on") {
        await cancelPrayerReminders();
        setReminderState("off");
        setNotice("أُوقفت التذكيرات المحلية المسجلة من التطبيق.");
        return;
      }
      if (!coords) { setNotice("حدّد موقعك أولًا لحساب الأوقات قبل تفعيل التذكير."); return; }
      if (Platform.OS === "web") { setNotice("تذكيرات أوقات الصلاة متاحة في Android/iOS بعد بناء التطبيق، وليست مدعومة كتذكير خلفي من معاينة الويب."); return; }
      let permission = await Notifications.getPermissionsAsync();
      if (!permission.granted) permission = await Notifications.requestPermissionsAsync();
      if (!permission.granted) { setNotice("لم يُمنح إذن الإشعارات. يمكنك تفعيله من إعدادات الجهاز."); return; }
      const count = await reschedulePrayerReminders(coords, methodId);
      setReminderState("on");
      setNotice(`جُدول ${count} تذكيرًا للأيام السبعة القادمة. التنبيه صوت نظام وليس ملف أذان كاملًا؛ افتح التطبيق وجدّدها بعد انتهاء الأسبوع.`);
    } catch (error) {
      setNotice(`تعذر إعداد التذكيرات: ${error instanceof Error ? error.message : "خطأ غير معروف"}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer style={{ backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }} showsVerticalScrollIndicator={false}>
        <PageTitle title="مواقيت الصلاة" subtitle="حساب محلي من موقعك وطريقة الحساب المختارة" />
        <Card style={{ gap: 10 }}>
          <Text style={{ color: colors.text, fontWeight: "800", textAlign: "right", fontSize: 16 }}>الموقع</Text>
          <Text style={{ color: colors.muted, textAlign: "right", lineHeight: 20, fontSize: 12 }}>يمكنك استخدام موقع الجهاز بإذنك أو إدخال الإحداثيات بنفسك. لا يُرسل الموقع إلى خادم من هذه الشاشة.</Text>
          <TouchableOpacity onPress={() => void locateUsingGps()} disabled={busy} style={{ borderRadius: 13, padding: 12, backgroundColor: colors.primary, alignItems: "center" }}>
            <Text style={{ color: "white", fontWeight: "800" }}>{busy ? "جارٍ التنفيذ…" : "استخدم موقعي الحالي"}</Text>
          </TouchableOpacity>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput value={latText} onChangeText={setLatText} placeholder="خط العرض" keyboardType="decimal-pad" placeholderTextColor={colors.muted} accessibilityLabel="خط العرض" style={{ flex: 1, padding: 11, backgroundColor: colors.background, color: colors.text, borderRadius: 12, textAlign: "center" }} />
            <TextInput value={lonText} onChangeText={setLonText} placeholder="خط الطول" keyboardType="decimal-pad" placeholderTextColor={colors.muted} accessibilityLabel="خط الطول" style={{ flex: 1, padding: 11, backgroundColor: colors.background, color: colors.text, borderRadius: 12, textAlign: "center" }} />
          </View>
          <TouchableOpacity onPress={() => void saveManualLocation()} style={{ alignSelf: "flex-end", padding: 6 }}><Text style={{ color: colors.accent, fontWeight: "800" }}>حفظ الإحداثيات</Text></TouchableOpacity>
          {coords ? <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11 }}>الموقع الحالي المحفوظ: {coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)}</Text> : null}
        </Card>
        <Card style={{ gap: 10 }}>
          <Text style={{ color: colors.text, fontWeight: "800", textAlign: "right" }}>طريقة الحساب</Text>
          <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 7 }}>
            {METHODS.map((method) => <TouchableOpacity key={method.id} onPress={() => void selectMethod(method.id)} style={{ borderRadius: 12, backgroundColor: methodId === method.id ? colors.primary : colors.background, paddingHorizontal: 10, paddingVertical: 9 }}>
              <Text style={{ color: methodId === method.id ? "white" : colors.text, fontSize: 11, fontWeight: "700" }}>{method.label}</Text>
            </TouchableOpacity>)}
          </View>
        </Card>
        {prayerTimes ? (
          <Card style={{ gap: 9 }}>
            <Text style={{ color: colors.text, fontWeight: "800", textAlign: "right", fontSize: 16 }}>مواقيت اليوم</Text>
            {PRAYERS.map(([name, key]) => <View key={key} style={{ flexDirection: "row-reverse", alignItems: "center", gap: 9, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.background }}>
              <Icon name="clock-outline" color={colors.primary} size={18} />
              <Text style={{ color: colors.text, fontWeight: "700", flex: 1, textAlign: "right" }}>{name}</Text>
              <Text style={{ color: colors.primary, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{formatTime(prayerTimes.timeForPrayer(key))}</Text>
            </View>)}
            <TouchableOpacity disabled={busy} onPress={() => void toggleReminders()} style={{ marginTop: 5, borderRadius: 13, padding: 12, backgroundColor: reminderState === "on" ? colors.accent : colors.primary, alignItems: "center" }}>
              <Text style={{ color: "white", fontWeight: "800" }}>{reminderState === "on" ? "إيقاف تذكيرات الصلاة" : "تفعيل تذكيرات الصلاة للأسبوع"}</Text>
            </TouchableOpacity>
            <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, lineHeight: 18 }}>تنبيه النظام ليس أذانًا كاملًا. لا تتوفر دقة مضمونة أو تشغيل مستمر في الخلفية على كل جهاز. تحقّق من مواقيت الجهة الرسمية لمدينتك.</Text>
          </Card>
        ) : (
          <Card style={{ alignItems: "center", padding: 22, gap: 8 }}>
            <Icon name="access-time" color={colors.primary} size={30} />
            <Text style={{ color: colors.text, fontWeight: "800" }}>أدخل موقعك لعرض الأوقات</Text>
            <Text style={{ color: colors.muted, textAlign: "center", lineHeight: 20, fontSize: 12 }}>لن تُعرض أوقات افتراضية قبل تحديد الإحداثيات، حتى لا تظهر أوقات غير مناسبة لمدينتك.</Text>
          </Card>
        )}
        {notice ? <Text accessibilityRole="alert" style={{ color: colors.accent, textAlign: "right", lineHeight: 20, fontSize: 12 }}>{notice}</Text> : null}
      </ScrollView>
    </ScreenContainer>
  );
}
