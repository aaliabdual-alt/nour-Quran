import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { CalculationMethod, Coordinates, Prayer, PrayerTimes } from "adhan";
import { useEffect, useMemo, useState } from "react";
import { Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { Card, Icon, PageTitle } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";

type CalculationId = keyof typeof CalculationMethod;
type Coords = { latitude: number; longitude: number };
const METHODS: { id: CalculationId; label: string }[] = [
  { id: "MuslimWorldLeague", label: "رابطة العالم الإسلامي" },
  { id: "Egyptian", label: "الهيئة المصرية" },
  { id: "UmmAlQura", label: "أم القرى" },
];
const PRAYERS = [
  ["الفجر", Prayer.Fajr], ["الشروق", Prayer.Sunrise], ["الظهر", Prayer.Dhuhr],
  ["العصر", Prayer.Asr], ["المغرب", Prayer.Maghrib], ["العشاء", Prayer.Isha],
] as const;
const ALERT_PRAYERS = PRAYERS.filter(([, key]) => key !== Prayer.Sunrise);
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
          setCoords(saved); setLatText(String(saved.latitude)); setLonText(String(saved.longitude));
        }
      }
      if (method[1] && method[1] in CalculationMethod) setMethodId(method[1] as CalculationId);
      if (reminders[1] === "on") setReminderState("on");
    }).catch(() => { if (active) setNotice("تعذر قراءة الإعدادات المحفوظة."); });
    return () => { active = false; };
  }, []);

  const prayerTimes = useMemo(() => {
    if (!coords) return null;
    const calc = CalculationMethod[methodId]();
    calc.madhab = "shafi";
    return new PrayerTimes(new Coordinates(coords.latitude, coords.longitude), new Date(), calc);
  }, [coords, methodId]);

  const saveCoords = async (value: Coords) => {
    setCoords(value); setLatText(String(value.latitude)); setLonText(String(value.longitude));
    await AsyncStorage.setItem("noor.location", JSON.stringify(value));
    setNotice("حُفظ الموقع على هذا الجهاز. اختر طريقة الحساب المناسبة لمدينتك.");
  };

  const locateUsingGps = async () => {
    setBusy(true); setNotice("");
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") { setNotice("لم يُمنح إذن الموقع. يمكنك إدخال خط العرض والطول يدويًا."); return; }
      const result = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await saveCoords({ latitude: result.coords.latitude, longitude: result.coords.longitude });
    } catch { setNotice("تعذر تحديد الموقع الآن. تحقق من إعدادات الجهاز أو أدخل الإحداثيات يدويًا."); }
    finally { setBusy(false); }
  };

  const saveManualLocation = async () => {
    const latitude = Number(latText.trim()), longitude = Number(lonText.trim());
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      setNotice("أدخل خط عرض بين ‎-90 و90 وخط طول بين ‎-180 و180."); return;
    }
    await saveCoords({ latitude, longitude });
  };

  const selectMethod = (id: CalculationId) => {
    setMethodId(id); void AsyncStorage.setItem("noor.prayer.method", id);
    setNotice("حُفظت طريقة الحساب. قد تختلف الأوقات دقائق بحسب الجهة المعتمدة في مدينتك.");
  };

  const toggleReminders = async () => {
    setBusy(true); setNotice("");
    try {
      if (reminderState === "on") {
        const stored = await AsyncStorage.getItem("noor.prayer.notificationIds");
        const ids: string[] = stored ? JSON.parse(stored) as string[] : [];
        await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined)));
        await AsyncStorage.multiSet([["noor.prayer.notificationIds", "[]"], ["noor.prayer.reminders", "off"]]);
        setReminderState("off"); setNotice("أُوقفت التذكيرات المحلية المسجلة من التطبيق."); return;
      }
      if (!coords) { setNotice("حدّد موقعك أولًا لحساب الأوقات قبل تفعيل التذكير."); return; }
      if (Platform.OS === "web") { setNotice("تذكيرات أوقات الصلاة متاحة في نسخة Android/iOS بعد بناء التطبيق، وليست مدعومة كتذكير خلفي من معاينة الويب."); return; }
      let permission = await Notifications.getPermissionsAsync();
      if (!permission.granted) permission = await Notifications.requestPermissionsAsync();
      if (!permission.granted) { setNotice("لم يُمنح إذن الإشعارات. يمكنك تفعيله من إعدادات الجهاز."); return; }
      if (Platform.OS === "android") await Notifications.setNotificationChannelAsync("prayer-times", { name: "تذكيرات الصلاة", importance: AndroidImportance.DEFAULT, sound: "default" });
      const previous = await AsyncStorage.getItem("noor.prayer.notificationIds");
      const oldIds: string[] = previous ? JSON.parse(previous) as string[] : [];
      await Promise.all(oldIds.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined)));
      const ids: string[] = [];
      const now = new Date();
      for (let day = 0; day < 7; day++) {
        const date = new Date(now); date.setDate(now.getDate() + day);
        const times = new PrayerTimes(new Coordinates(coords.latitude, coords.longitude), date, CalculationMethod[methodId]());
        for (const [name, key] of ALERT_PRAYERS) {
          const at = times.timeForPrayer(key);
          if (!at || at.getTime() <= Date.now()) continue;
          const id = await Notifications.scheduleNotificationAsync({
            content: { title: `حان وقت صلاة ${name}`, body: "تذكير محلي محسوب بطريقة الصلاة التي اخترتها.", sound: true },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: Platform.OS === "android" ? "prayer-times" : undefined },
          });
          ids.push(id);
        }
      }
      await AsyncStorage.multiSet([["noor.prayer.notificationIds", JSON.stringify(ids)], ["noor.prayer.reminders", "on"]]);
      setReminderState("on");
      setNotice(`جُدولت ${ids.length} تذكيرًا للأيام السبعة القادمة. افتح التطبيق وجدّدها بعد انتهائها؛ صوت التنبيه هو صوت النظام وليس ملف أذان كاملًا، وقد تختلف دقة التسليم حسب إعدادات الجهاز.`);
    } catch (error) {
      setNotice(`تعذر إعداد التذكيرات: ${error instanceof Error ? error.message : "خطأ غير معروف"}`);
    } finally { setBusy(false); }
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
            {METHODS.map((method) => <TouchableOpacity key={method.id} onPress={() => selectMethod(method.id)} style={{ borderRadius: 12, backgroundColor: methodId === method.id ? colors.primary : colors.background, paddingHorizontal: 10, paddingVertical: 9 }}><Text style={{ color: methodId === method.id ? "white" : colors.text, fontSize: 11, fontWeight: "700" }}>{method.label}</Text></TouchableOpacity>)}
          </View>
        </Card>
        {prayerTimes ? (
          <Card style={{ gap: 9 }}>
            <Text style={{ color: colors.text, fontWeight: "800", textAlign: "right", fontSize: 16 }}>مواقيت اليوم</Text>
            {PRAYERS.map(([name, key]) => <View key={key} style={{ flexDirection: "row-reverse", alignItems: "center", gap: 9, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.background }}><Icon name="clock-outline" color={colors.primary} size={18} /><Text style={{ color: colors.text, fontWeight: "700", flex: 1, textAlign: "right" }}>{name}</Text><Text style={{ color: colors.primary, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{formatTime(prayerTimes.timeForPrayer(key))}</Text></View>)}
            <TouchableOpacity disabled={busy} onPress={() => void toggleReminders()} style={{ marginTop: 5, borderRadius: 13, padding: 12, backgroundColor: reminderState === "on" ? colors.accent : colors.primary, alignItems: "center" }}><Text style={{ color: "white", fontWeight: "800" }}>{reminderState === "on" ? "إيقاف تذكيرات الصلاة" : "تفعيل تذكيرات الصلاة للأسبوع"}</Text></TouchableOpacity>
            <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, lineHeight: 18 }}>تنبيه النظام ليس أذانًا كاملًا. لا تتوفر دقة مضمونة أو تشغيل مستمر في الخلفية على كل جهاز. تحقّق من مواقيت الجهة الرسمية لمدينتك.</Text>
          </Card>
        ) : (
          <Card style={{ alignItems: "center", padding: 22, gap: 8 }}><Icon name="access-time" color={colors.primary} size={30} /><Text style={{ color: colors.text, fontWeight: "800" }}>أدخل موقعك لعرض الأوقات</Text><Text style={{ color: colors.muted, textAlign: "center", lineHeight: 20, fontSize: 12 }}>لن تُعرض أوقات افتراضية قبل تحديد الإحداثيات، حتى لا تظهر أوقات غير مناسبة لمدينتك.</Text></Card>
        )}
        {notice ? <Text accessibilityRole="alert" style={{ color: colors.accent, textAlign: "right", lineHeight: 20, fontSize: 12 }}>{notice}</Text> : null}
      </ScrollView>
    </ScreenContainer>
  );
}
