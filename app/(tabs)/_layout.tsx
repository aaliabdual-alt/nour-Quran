import { Tabs } from "expo-router";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HapticTab } from "@/components/haptic-tab";
import { Icon } from "@/components/noor-ui";
import { useNoor } from "@/lib/noor-provider";

export default function TabLayout() {
  const { colors } = useNoor();
  const insets = useSafeAreaInsets();
  const bottom = Platform.OS === "web" ? 5 : Math.max(insets.bottom, 6);
  const icon = (name: string) => {
    function TabIcon({ color }: { color: import("react-native").ColorValue }) {
      return <Icon name={name} color={String(color ?? colors.muted)} size={21} />;
    }
    return TabIcon;
  };
  return <Tabs screenOptions={{ headerShown: false, tabBarButton: Platform.OS === "web" ? undefined : HapticTab, tabBarActiveTintColor: colors.accent, tabBarInactiveTintColor: colors.muted, tabBarLabelStyle: { fontSize: 10, fontWeight: "600", marginTop: 1 }, tabBarStyle: { height: 53 + bottom, paddingTop: 5, paddingBottom: bottom, backgroundColor: colors.background, borderTopColor: colors.card, borderTopWidth: 1, elevation: 5 } }}>
    <Tabs.Screen name="index" options={{ title: "الرئيسية", tabBarIcon: icon("home-outline") }} />
    <Tabs.Screen name="quran" options={{ title: "المصحف", tabBarIcon: icon("book-open-page-variant-outline") }} />
    <Tabs.Screen name="adhkar" options={{ title: "أذكاري", tabBarIcon: icon("hands-pray") }} />
    <Tabs.Screen name="settings" options={{ title: "الإعدادات", tabBarIcon: icon("cog-outline") }} />
    <Tabs.Screen name="prayer" options={{ href: null }} />
    <Tabs.Screen name="qibla" options={{ href: null }} />
    <Tabs.Screen name="audio" options={{ href: null }} />
  </Tabs>;
}
