import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";
import { Prayer } from "adhan";
import { createPrayerTimes, type CalculationId, type PrayerCoordinates } from "@/lib/prayer-calculations";

const NOTIFICATION_IDS_KEY = "noor.prayer.notificationIds";
const ALERT_PRAYERS = [
  ["الفجر", Prayer.Fajr],
  ["الظهر", Prayer.Dhuhr],
  ["العصر", Prayer.Asr],
  ["المغرب", Prayer.Maghrib],
  ["العشاء", Prayer.Isha],
] as const;

async function readNotificationIds(): Promise<string[]> {
  try {
    const stored = await AsyncStorage.getItem(NOTIFICATION_IDS_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

async function cancelIds(ids: string[]): Promise<void> {
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined)));
}

export async function cancelPrayerReminders(): Promise<void> {
  const ids = await readNotificationIds();
  await cancelIds(ids);
  await AsyncStorage.multiSet([[NOTIFICATION_IDS_KEY, "[]"], ["noor.prayer.reminders", "off"]]);
}

/** Schedule a fresh seven-day set, then replace the previous schedule only after success. */
export async function reschedulePrayerReminders(coords: PrayerCoordinates, methodId: CalculationId): Promise<number> {
  if (Platform.OS === "web") throw new Error("تذكيرات أوقات الصلاة متاحة في Android وiOS فقط.");
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("prayer-times", {
      name: "تذكيرات الصلاة",
      importance: AndroidImportance.DEFAULT,
      sound: "default",
    });
  }

  const previousIds = await readNotificationIds();
  const newIds: string[] = [];
  const now = new Date();
  try {
    for (let day = 0; day < 7; day += 1) {
      const date = new Date(now);
      date.setDate(now.getDate() + day);
      const times = createPrayerTimes(coords, date, methodId);
      for (const [name, prayer] of ALERT_PRAYERS) {
        const at = times.timeForPrayer(prayer);
        if (!at || at.getTime() <= Date.now()) continue;
        const id = await Notifications.scheduleNotificationAsync({
          content: {
            title: `حان وقت صلاة ${name}`,
            body: "تذكير محلي محسوب بطريقة الصلاة التي اخترتها.",
            sound: true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: at,
            channelId: Platform.OS === "android" ? "prayer-times" : undefined,
          },
        });
        newIds.push(id);
      }
    }
    await AsyncStorage.multiSet([[NOTIFICATION_IDS_KEY, JSON.stringify(newIds)], ["noor.prayer.reminders", "on"]]);
    await cancelIds(previousIds.filter((id) => !newIds.includes(id)));
    return newIds.length;
  } catch (error) {
    await cancelIds(newIds);
    throw error;
  }
}
