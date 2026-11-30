import { Linking, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { Card, Icon, PageTitle } from "@/components/noor-ui";
import { THEMES, useNoor } from "@/lib/noor-provider";
import { RECITERS } from "@/constants/reciters";

export default function SettingsScreen() {
  const { colors, themeId, setTheme, fontScale, setFontScale, reciterId, setReciterId } = useNoor();
  const call = () => Linking.openURL("tel:+967773562476");

  return (
    <ScreenContainer style={{ backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
        <PageTitle title="الإعدادات" subtitle="خصّص تجربتك كما تحب" />
        <Card>
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 9, marginBottom: 10 }}>
            <Icon name="palette-outline" color={colors.primary} />
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>الألوان والثيمات</Text>
          </View>
          <View style={{ gap: 7 }}>
            {THEMES.map((theme) => (
              <TouchableOpacity key={theme.id} onPress={() => setTheme(theme.id)} style={{ borderRadius: 14, backgroundColor: colors.background, padding: 11, flexDirection: "row-reverse", alignItems: "center", gap: 10, borderWidth: themeId === theme.id ? 1.5 : 1, borderColor: themeId === theme.id ? colors.accent : "transparent" }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: theme.primary, borderColor: theme.accent, borderWidth: 3 }} />
                <Text style={{ color: colors.text, flex: 1, textAlign: "right", fontSize: 13, fontWeight: "600" }}>{theme.label}</Text>
                {themeId === theme.id ? <Icon name="check-circle" color={colors.accent} size={19} /> : null}
              </TouchableOpacity>
            ))}
          </View>
        </Card>
        <Card>
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <Icon name="headphones" color={colors.primary} />
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>القارئ الافتراضي</Text>
          </View>
          <Text style={{ color: colors.muted, textAlign: "right", lineHeight: 20, marginBottom: 7 }}>يُحفظ اختيارك تلقائيًا للتلاوات القادمة.</Text>
          {RECITERS.map((reciter) => (
            <TouchableOpacity key={reciter.id} accessibilityRole="radio" accessibilityState={{ selected: reciterId === reciter.id }} onPress={() => setReciterId(reciter.id)} style={{ flexDirection: "row-reverse", alignItems: "center", gap: 9, paddingVertical: 9 }}>
              <Icon name={reciterId === reciter.id ? "check-circle" : "radio-button-unchecked"} color={reciterId === reciter.id ? colors.accent : colors.muted} />
              <Text style={{ color: colors.text, flex: 1, textAlign: "right" }}>{reciter.name}</Text>
            </TouchableOpacity>
          ))}
        </Card>
        <Card>
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 8 }}>
            <Icon name="format-size" color={colors.primary} />
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>حجم خط القراءة</Text>
          </View>
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 14, marginTop: 14 }}>
            <TouchableOpacity onPress={() => setFontScale(Math.max(0.9, fontScale - 0.1))}><Text style={{ color: colors.accent, fontSize: 18, fontWeight: "800" }}>أ−</Text></TouchableOpacity>
            <Text style={{ color: colors.muted }}>{Math.round(fontScale * 100)}%</Text>
            <TouchableOpacity onPress={() => setFontScale(Math.min(1.4, fontScale + 0.1))}><Text style={{ color: colors.primary, fontSize: 18, fontWeight: "800" }}>أ+</Text></TouchableOpacity>
          </View>
        </Card>
        <Card>
          <View style={{ flexDirection: "row-reverse", gap: 9, alignItems: "center" }}>
            <Icon name="account-circle-outline" color={colors.primary} size={24} />
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>عن المطور</Text>
          </View>
          <Text style={{ color: colors.text, textAlign: "right", fontWeight: "700", marginTop: 13 }}>محمد نايف فرحان</Text>
          <Text style={{ color: colors.muted, textAlign: "right", lineHeight: 22, marginTop: 7 }}>مبرمج وصانع تطبيق نور القرآن، صُمم هذا التطبيق ليكون صدقة جارية ورفيقًا للمسلم في يومه وليلته، نسألكم الدعاء بظهر الغيب</Text>
          <Text style={{ color: colors.muted, textAlign: "right", marginTop: 10, fontSize: 12 }}>للإبلاغ عن خطأ أو اقتراح ميزة: +967773562476</Text>
          <View style={{ flexDirection: "row-reverse", gap: 9, marginTop: 13 }}>
            <TouchableOpacity onPress={() => Linking.openURL("https://wa.me/967773562476?text=" + encodeURIComponent("الإبلاغ عن خطأ في تطبيق نور القرآن"))} style={{ flex: 1, flexDirection: "row-reverse", gap: 7, alignItems: "center", justifyContent: "center", borderRadius: 13, padding: 12, backgroundColor: colors.primary }}>
              <Icon name="whatsapp" color="white" size={18} /><Text style={{ color: "white", fontWeight: "700" }}>الإبلاغ عن خطأ</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => Linking.openURL("https://wa.me/967773562476?text=" + encodeURIComponent("طلب ميزة جديدة في تطبيق نور القرآن"))} style={{ flex: 1, flexDirection: "row-reverse", gap: 7, alignItems: "center", justifyContent: "center", borderRadius: 13, padding: 12, backgroundColor: colors.accent }}>
              <Icon name="whatsapp" color="white" size={18} /><Text style={{ color: "white", fontWeight: "700" }}>طلب ميزة</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={call} style={{ marginTop: 8, padding: 10, alignSelf: "center" }}><Text style={{ color: colors.primary, fontWeight: "700" }}>اتصال بالمطور</Text></TouchableOpacity>
        </Card>
        <Text style={{ color: colors.muted, textAlign: "center", fontSize: 11 }}>نور القرآن • وردك اليومي بين يديك</Text>
      </ScrollView>
    </ScreenContainer>
  );
}
