import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { Coordinates, Qibla } from "adhan";
import { useEffect, useMemo, useState } from "react";
import { Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { Card, Icon, PageTitle } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";
import { hasQiblaBearing } from "@/lib/qibla";

type Coords = { latitude: number; longitude: number };
const normalize = (degree: number) => ((degree % 360) + 360) % 360;

export default function QiblaScreen() {
  const { colors } = useNoor();
  const [coords, setCoords] = useState<Coords | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("حدد موقعك للحصول على اتجاه القبلة.");

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem("noor.location").then((value) => {
      if (!active || !value) return;
      const parsed = JSON.parse(value) as Coords;
      if (Number.isFinite(parsed.latitude) && Number.isFinite(parsed.longitude)) setCoords(parsed);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  const bearing = useMemo(() => coords ? Qibla(new Coordinates(coords.latitude, coords.longitude)) : null, [coords]);

  useEffect(() => {
    if (!coords || Platform.OS === "web") return;
    let subscription: Location.LocationSubscription | undefined;
    let active = true;
    void Location.watchHeadingAsync((result) => {
      const degree = result.trueHeading >= 0 ? result.trueHeading : result.magHeading;
      if (active && Number.isFinite(degree) && degree >= 0) setHeading(degree);
    }).then((value) => { if (active) subscription = value; else value.remove(); }).catch(() => setMessage("تعذر قراءة البوصلة. اعرضنا اتجاه القبلة من الشمال مع تدوير الجهاز يدويًا."));
    return () => { active = false; subscription?.remove(); };
  }, [coords]);

  const locate = async () => {
    setBusy(true); setMessage("");
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") { setMessage("لم يُمنح إذن الموقع. افتح مواقيت الصلاة وحدد الإحداثيات يدويًا أولًا."); return; }
      const value = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const next = { latitude: value.coords.latitude, longitude: value.coords.longitude };
      await AsyncStorage.setItem("noor.location", JSON.stringify(next));
      setCoords(next); setMessage("حُفظ موقعك محليًا وحُسب الاتجاه إلى الكعبة.");
    } catch { setMessage("تعذر تحديد الموقع. يمكنك ضبطه من شاشة مواقيت الصلاة."); }
    finally { setBusy(false); }
  };

  const relative = bearing === null ? 0 : normalize(bearing - (heading ?? 0));
  return (
    <ScreenContainer style={{ backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
        <PageTitle title="اتجاه القبلة" subtitle="حساب محلي من الإحداثيات وبوصلة الجهاز عند دعمها" />
        <Card style={{ alignItems: "center", padding: 24, gap: 14 }}>
          <View style={{ width: 190, height: 190, borderRadius: 95, borderWidth: 2, borderColor: colors.primary, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
            <View style={{ position: "absolute", top: 7 }}><Text style={{ color: colors.muted, fontWeight: "800" }}>شمال</Text></View>
            <View style={{ transform: [{ rotate: `${relative}deg` }], alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: colors.accent, fontSize: 54, fontWeight: "800", lineHeight: 60 }}>↑</Text>
              <Icon name="explore" color={colors.primary} size={35} />
            </View>
            <View style={{ position: "absolute", bottom: 8 }}><Text style={{ color: colors.primary, fontWeight: "800" }}>الكعبة</Text></View>
          </View>
          {bearing !== null ? <Text style={{ color: colors.primary, fontSize: 18, fontWeight: "800" }}>{bearing.toFixed(1)}° من الشمال</Text> : null}
          {bearing !== null && heading !== null ? <Text style={{ color: colors.muted, fontSize: 12 }}>اتجاه الهاتف: {heading.toFixed(0)}° • حرّك الهاتف أفقيًا لمعايرة البوصلة</Text> : null}
          {bearing !== null && Platform.OS === "web" ? <Text style={{ color: colors.muted, textAlign: "center", fontSize: 12, lineHeight: 19 }}>معاينة الويب لا توفر بوصلة موثوقة؛ السهم يمثل الاتجاه محسوبًا من الشمال، وليس اتجاه الهاتف الفعلي.</Text> : null}
          {!hasQiblaBearing(bearing) ? <Text style={{ color: colors.muted, textAlign: "center", lineHeight: 21 }}>{message}</Text> : null}
          <TouchableOpacity onPress={() => void locate()} disabled={busy} style={{ backgroundColor: colors.primary, borderRadius: 13, paddingHorizontal: 17, paddingVertical: 12 }}><Text style={{ color: "white", fontWeight: "800" }}>{busy ? "جارٍ تحديد الموقع…" : "حدّث الموقع والاتجاه"}</Text></TouchableOpacity>
          {coords ? <Text style={{ color: colors.muted, fontSize: 11 }}>الموقع المحفوظ: {coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)}</Text> : null}
        </Card>
        {message && bearing !== null ? <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12 }}>{message}</Text> : null}
        <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, lineHeight: 18 }}>دقة الاتجاه تعتمد على إذن الموقع ومعايرة الجهاز ومجال الحساس. أوقف المعدن أو الغطاء المغناطيسي عند الحاجة، وتحقق ميدانيًا من الاتجاه.</Text>
      </ScrollView>
    </ScreenContainer>
  );
}
