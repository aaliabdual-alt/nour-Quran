import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { Alert, Platform } from "react-native";
import { router } from "expo-router";
import { DEFAULT_RECITER_ID, isReciterId, type ReciterId } from "@/constants/reciters";

export const THEMES = [
  { id: "teal", label: "التركوازي الأصلي", primary: "#0D7377", accent: "#C81D25", background: "#F8FAFC", card: "#F1F5F9", text: "#172B3A", muted: "#718096" },
  { id: "emerald", label: "الأخضر الزمردي", primary: "#087F5B", accent: "#B42332", background: "#F7FBF8", card: "#EAF4ED", text: "#172D25", muted: "#718078" },
  { id: "royal", label: "الأزرق الملكي", primary: "#2458A6", accent: "#C81D25", background: "#F7F9FD", card: "#ECF1FA", text: "#1B2B45", muted: "#71809A" },
  { id: "gold", label: "الذهبي الدافئ", primary: "#987019", accent: "#B42332", background: "#FCFAF5", card: "#F5F0E3", text: "#352D1B", muted: "#877C65" },
  { id: "violet", label: "البنفسجي الهادئ", primary: "#7251A1", accent: "#C81D25", background: "#FAF8FD", card: "#F1EDF8", text: "#30253E", muted: "#82758F" },
  { id: "stone", label: "الرمادي الحجري", primary: "#52677A", accent: "#B42332", background: "#F8F9FA", card: "#ECEFF1", text: "#24313B", muted: "#77828B" },
  { id: "night", label: "ليلي داكن", primary: "#153F43", accent: "#EF6A70", background: "#10191D", card: "#19272C", text: "#E8F0F0", muted: "#9AABAF" },
  { id: "day", label: "نهاري ساطع", primary: "#14919B", accent: "#C81D25", background: "#FFFFFF", card: "#F4F8FA", text: "#102A38", muted: "#627985" },
] as const;
export type ThemeColors = { primary: string; accent: string; background: string; card: string; text: string; muted: string };
type State = { themeId: string; colors: ThemeColors; count: number; total: number; lastRead: string; fontScale: number; reciterId: ReciterId; setTheme: (id: string) => void; addDhikr: () => void; resetDhikr: () => void; navigate: (to: string) => void; setLastRead: (v: string) => void; setFontScale: (v: number) => void; setReciterId: (id: ReciterId) => void };
const fallback = THEMES[0];
const Context = createContext<State | null>(null);
export function NoorProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useState<string>(fallback.id);
  const [count, setCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [lastRead, setLastReadState] = useState("لم تبدأ القراءة بعد");
  const [fontScale, setFontScaleState] = useState(1);
  const [reciterId, setReciterIdState] = useState<ReciterId>(DEFAULT_RECITER_ID);
  useEffect(() => { AsyncStorage.multiGet(["noor.theme", "noor.count", "noor.total", "noor.lastRead", "noor.fontScale", "noor.reciter"]).then((values) => { const data = Object.fromEntries(values); if (data["noor.theme"] && THEMES.some((t) => t.id === data["noor.theme"])) setThemeId(data["noor.theme"]!); if (data["noor.count"]) setCount(Number(data["noor.count"])); if (data["noor.total"]) setTotal(Number(data["noor.total"])); if (data["noor.lastRead"]) setLastReadState(data["noor.lastRead"]!); if (data["noor.fontScale"]) setFontScaleState(Number(data["noor.fontScale"])); if (isReciterId(data["noor.reciter"])) setReciterIdState(data["noor.reciter"]); }).catch(() => undefined); }, []);
  const setTheme = (id: string) => { setThemeId(id); void AsyncStorage.setItem("noor.theme", id); };
  const setLastRead = (value: string) => { setLastReadState(value); void AsyncStorage.setItem("noor.lastRead", value); };
  const setFontScale = (value: number) => { setFontScaleState(value); void AsyncStorage.setItem("noor.fontScale", String(value)); };
  const setReciterId = (id: ReciterId) => { setReciterIdState(id); void AsyncStorage.setItem("noor.reciter", id); };
  const addDhikr = () => { const c = count + 1, t = total + 1; setCount(c); setTotal(t); void AsyncStorage.multiSet([["noor.count", String(c)], ["noor.total", String(t)]]); if (Platform.OS !== "web") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); };
  const resetDhikr = () => { setCount(0); void AsyncStorage.setItem("noor.count", "0"); };
  const colors = THEMES.find((t) => t.id === themeId) ?? fallback;
  const state = useMemo(() => ({ themeId, colors, count, total, lastRead, fontScale, reciterId, setTheme, addDhikr, resetDhikr, navigate: (to: string) => router.push(to === "learn" ? "/learn" : (`/(tabs)/${to}` as never)), setLastRead, setFontScale, setReciterId }), [themeId, colors, count, total, lastRead, fontScale, reciterId]);
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function useNoor() { const value = useContext(Context); if (!value) throw new Error("useNoor must be used within NoorProvider"); return value; }
export function askExit(onExit: () => void) { if (Platform.OS === "web" && typeof window !== "undefined") { if (window.confirm("هل تود الخروج من تطبيق نور القرآن؟ لا تنسَ نصيبك من الذكر اليومي، جعل الله وقتك في ميزان حسناتك")) onExit(); } else Alert.alert("نور القرآن", "هل تود الخروج من تطبيق نور القرآن؟ لا تنسَ نصيبك من الذكر اليومي، جعل الله وقتك في ميزان حسناتك", [{ text: "بقاء", style: "cancel" }, { text: "خروج", style: "destructive", onPress: onExit }]); }
