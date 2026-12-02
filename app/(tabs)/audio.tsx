/* eslint-disable react-hooks/immutability -- expo-audio exposes loop and playbackRate as mutable player properties. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, LayoutChangeEvent, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { setAudioModeAsync, useAudioPlaylist, useAudioPlaylistStatus } from "expo-audio";
import * as FileSystem from "expo-file-system/legacy";
import { ScreenContainer } from "@/components/screen-container";
import { Card, Icon, PageTitle } from "@/components/noor-ui";
import { RECITERS, type ReciterId } from "@/constants/reciters";
import { SURAHS } from "@/constants/surahs";
import { buildOfflineTrackUris, expectedAudioTrackCount, fetchSurahAudioTracks, getAyahCount, type RemoteAudioTrack } from "@/lib/audio-sources";
import { useNoor } from "@/lib/noor-provider";

type OfflineManifest = { version: 1; reciterId: ReciterId; surah: number; trackCount: number };
const TIMER_OPTIONS = [0, 10, 20, 30];
const formatSeconds = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const cacheDirectory = (reciterId: ReciterId, surah: number) => `${FileSystem.documentDirectory}noorquran-audio/${reciterId.replaceAll(".", "-")}/${String(surah).padStart(3, "0")}/`;

async function readOfflineTracks(reciterId: ReciterId, surah: number): Promise<string[] | null> {
  if (Platform.OS === "web" || !FileSystem.documentDirectory) return null;
  const directory = cacheDirectory(reciterId, surah);
  const manifestUri = `${directory}manifest.json`;
  try {
    const manifestInfo = await FileSystem.getInfoAsync(manifestUri);
    if (!manifestInfo.exists) return null;
    const manifest = JSON.parse(await FileSystem.readAsStringAsync(manifestUri)) as OfflineManifest;
    const allowedTrackCounts = new Set([expectedAudioTrackCount(surah, reciterId), getAyahCount(surah)]);
    if (manifest.version !== 1 || manifest.reciterId !== reciterId || manifest.surah !== surah || !allowedTrackCounts.has(manifest.trackCount)) return null;
    const uris = buildOfflineTrackUris(directory, manifest.trackCount);
    const files = await Promise.all(uris.map((uri) => FileSystem.getInfoAsync(uri)));
    return files.every((file) => file.exists) ? uris : null;
  } catch {
    return null;
  }
}

export default function AudioScreen() {
  const { colors, reciterId, setReciterId } = useNoor();
  const params = useLocalSearchParams<{ surah?: string }>();
  const requestedSurah = Array.isArray(params.surah) ? params.surah[0] : params.surah;
  const requestedSurahNumber = Number(requestedSurah);
  const initialSurah = Number.isInteger(requestedSurahNumber) && requestedSurahNumber >= 1 && requestedSurahNumber <= SURAHS.length ? requestedSurahNumber : 1;
  const selectedReciter = useMemo(() => RECITERS.find((item) => item.id === reciterId) ?? RECITERS[0], [reciterId]);
  const [surah, setSurah] = useState(initialSurah);
  const [rate, setRate] = useState(1);
  const [repeat, setRepeat] = useState(false);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [sleepRemaining, setSleepRemaining] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const [offlineAvailable, setOfflineAvailable] = useState(false);
  const [offlineActive, setOfflineActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [downloadBusy, setDownloadBusy] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState({ completed: 0, total: 0 });
  const [notice, setNotice] = useState("");
  const [progressWidth, setProgressWidth] = useState(0);
  const playlist = useAudioPlaylist({ sources: [], updateInterval: 250, loop: "none" });
  const status = useAudioPlaylistStatus(playlist);
  const requestSequence = useRef(0);
  const handledRouteSurah = useRef<number | null>(null);
  const currentKey = `${reciterId}:${surah}`;
  const surahName = SURAHS[surah - 1]?.[0] ?? "الفاتحة";

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: "doNotMix",
    }).catch(() => setNotice("تعذر تهيئة الصوت على هذا الجهاز."));
  }, []);

  useEffect(() => {
    playlist.loop = repeat ? "all" : "none";
  }, [playlist, repeat]);

  useEffect(() => {
    playlist.playbackRate = rate;
  }, [playlist, rate]);

  useEffect(() => {
    const subscription = playlist.addListener("playlistStatusUpdate", (event) => {
      const eventError = (event as typeof event & { error?: { message?: string } | string }).error;
      if (eventError) setNotice("تحقق من اتصالك");
    });
    return () => subscription.remove();
  }, [playlist]);

  useEffect(() => {
    let active = true;
    void readOfflineTracks(reciterId, surah).then((tracks) => {
      if (active) setOfflineAvailable(Boolean(tracks));
    });
    return () => { active = false; };
  }, [reciterId, surah]);

  useEffect(() => {
    if (!status.isBuffering) return;
    const timer = setTimeout(() => setNotice("تحقق من اتصالك"), 15000);
    return () => clearTimeout(timer);
  }, [status.isBuffering, status.currentIndex]);

  useEffect(() => {
    if (!status.playing || sleepMinutes <= 0 || sleepRemaining <= 0) return;
    const timer = setTimeout(() => {
      if (sleepRemaining <= 1) {
        playlist.pause();
        setSleepRemaining(0);
        setSleepMinutes(0);
      } else {
        setSleepRemaining((remaining) => remaining - 1);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [status.playing, sleepMinutes, sleepRemaining, playlist]);

  useEffect(() => {
    if (loadedKey !== currentKey || playlist.trackCount === 0) return;
    playlist.updateLockScreenMetadata({ title: `سورة ${surahName}`, artist: selectedReciter.name, albumTitle: "نور القرآن" });
  }, [loadedKey, currentKey, playlist, selectedReciter.name, status.currentIndex, surahName]);

  const showNetworkError = () => {
    setNotice("تحقق من اتصالك");
    if (Platform.OS !== "web") Alert.alert("تعذر تشغيل التلاوة", "تحقق من اتصالك");
  };

  const installTracks = (tracks: RemoteAudioTrack[] | string[], key: string, local: boolean, autoPlay: boolean, targetSurah: number, readerId: ReciterId) => {
    playlist.pause();
    playlist.clear();
    for (const track of tracks) playlist.add(typeof track === "string" ? track : track.uri);
    playlist.loop = repeat ? "all" : "none";
    playlist.playbackRate = rate;
    setLoadedKey(key);
    setOfflineActive(local);
    setSurah(targetSurah);
    setNotice("");
    if (autoPlay) {
      const reader = RECITERS.find((item) => item.id === readerId) ?? RECITERS[0];
      playlist.setActiveForLockScreen(true, { title: `سورة ${SURAHS[targetSurah - 1][0]}`, artist: reader.name, albumTitle: "نور القرآن" }, { showNextTrack: true, showPreviousTrack: true, showSeekBackward: true, showSeekForward: true });
      playlist.play();
    }
  };

  const loadSurah = async (targetSurah: number, autoPlay = true, readerId: ReciterId = reciterId) => {
    const safeSurah = Math.max(1, Math.min(SURAHS.length, targetSurah));
    const key = `${readerId}:${safeSurah}`;
    const requestId = ++requestSequence.current;
    setBusy(true);
    setNotice("");
    try {
      const localTracks = await readOfflineTracks(readerId, safeSurah);
      if (localTracks) {
        if (requestId === requestSequence.current) installTracks(localTracks, key, true, autoPlay, safeSurah, readerId);
        return;
      }
      const remoteTracks = await fetchSurahAudioTracks(safeSurah, readerId);
      if (requestId === requestSequence.current) installTracks(remoteTracks, key, false, autoPlay, safeSurah, readerId);
    } catch {
      if (requestId === requestSequence.current) showNetworkError();
    } finally {
      if (requestId === requestSequence.current) setBusy(false);
    }
  };

  const loadSurahRef = useRef(loadSurah);
  useEffect(() => {
    loadSurahRef.current = loadSurah;
  });

  useEffect(() => {
    if (!requestedSurah || !Number.isInteger(requestedSurahNumber) || requestedSurahNumber < 1 || requestedSurahNumber > SURAHS.length) return;
    if (handledRouteSurah.current === requestedSurahNumber) return;
    handledRouteSurah.current = requestedSurahNumber;
    setSurah(requestedSurahNumber);
    void loadSurahRef.current(requestedSurahNumber, true);
  }, [requestedSurah, requestedSurahNumber]);

  const togglePlayback = () => {
    if (busy || downloadBusy) return;
    setNotice("");
    if (status.playing) {
      playlist.pause();
      return;
    }
    if (loadedKey === currentKey && playlist.trackCount > 0) {
      playlist.setActiveForLockScreen(true, { title: `سورة ${surahName}`, artist: selectedReciter.name, albumTitle: "نور القرآن" }, { showNextTrack: true, showPreviousTrack: true, showSeekBackward: true, showSeekForward: true });
      playlist.play();
      return;
    }
    void loadSurah(surah, true, reciterId);
  };

  const stopPlayback = () => {
    playlist.pause();
    playlist.skipTo(0);
    void playlist.seekTo(0).catch(() => undefined);
  };

  const changeSurah = (value: number) => {
    if (value < 1 || value > SURAHS.length || busy || downloadBusy) return;
    setSurah(value);
    void loadSurah(value, true, reciterId);
  };

  const changeReciter = (id: ReciterId) => {
    if (busy || downloadBusy || id === reciterId) return;
    setReciterId(id);
    setLoadedKey("");
    setOfflineActive(false);
    playlist.pause();
    playlist.clear();
    setNotice("");
  };

  const handleProgressLayout = (event: LayoutChangeEvent) => setProgressWidth(event.nativeEvent.layout.width);
  const seekToTrack = (locationX: number) => {
    if (!status.trackCount || !progressWidth) return;
    const ratio = Math.max(0, Math.min(0.999, locationX / progressWidth));
    if (status.trackCount === 1 && status.duration > 0) {
      void playlist.seekTo(ratio * status.duration).catch(() => undefined);
      return;
    }
    playlist.skipTo(Math.floor(ratio * status.trackCount));
  };

  const manageDownload = async () => {
    if (Platform.OS === "web" || !FileSystem.documentDirectory) {
      setNotice("التنزيل المحلي متاح في نسخ Android وiOS فقط.");
      return;
    }
    setDownloadBusy(true);
    setDownloadProgress({ completed: 0, total: 0 });
    setNotice("");
    const directory = cacheDirectory(reciterId, surah);
    try {
      const existing = await readOfflineTracks(reciterId, surah);
      if (existing) {
        if (status.playing) playlist.pause();
        await FileSystem.deleteAsync(directory, { idempotent: true });
        setOfflineAvailable(false);
        setOfflineActive(false);
        if (loadedKey === currentKey) {
          playlist.clear();
          setLoadedKey("");
        }
        setNotice("حُذفت ملفات السورة المحفوظة من هذا الجهاز.");
        return;
      }

      const tracks = await fetchSurahAudioTracks(surah, reciterId);
      await FileSystem.deleteAsync(directory, { idempotent: true });
      await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
      const uris = buildOfflineTrackUris(directory, tracks.length);
      setDownloadProgress({ completed: 0, total: tracks.length });
      for (let index = 0; index < tracks.length; index += 1) {
        const result = await FileSystem.downloadAsync(tracks[index].uri, uris[index]);
        if (result.status < 200 || result.status >= 300) throw new Error(`HTTP ${result.status}`);
        setDownloadProgress({ completed: index + 1, total: tracks.length });
      }
      const manifest: OfflineManifest = { version: 1, reciterId, surah, trackCount: tracks.length };
      await FileSystem.writeAsStringAsync(`${directory}manifest.json`, JSON.stringify(manifest));
      setOfflineAvailable(true);
      setNotice("اكتمل تنزيل السورة للاستماع دون اتصال على هذا الجهاز.");
      if (loadedKey === currentKey) {
        const wasPlaying = status.playing;
        installTracks(uris, currentKey, true, wasPlaying, surah, reciterId);
      }
    } catch {
      await FileSystem.deleteAsync(directory, { idempotent: true }).catch(() => undefined);
      showNetworkError();
    } finally {
      setDownloadBusy(false);
      setDownloadProgress({ completed: 0, total: 0 });
    }
  };

  const toggleSleepTimer = () => {
    const index = TIMER_OPTIONS.indexOf(sleepMinutes);
    const next = TIMER_OPTIONS[(index + 1) % TIMER_OPTIONS.length];
    setSleepMinutes(next);
    setSleepRemaining(next * 60);
  };

  const progress = status.trackCount > 0
    ? Math.min(100, ((status.currentIndex + (status.duration > 0 ? status.currentTime / status.duration : 0)) / status.trackCount) * 100)
    : 0;

  return (
    <ScreenContainer style={{ backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }} showsVerticalScrollIndicator={false}>
        <PageTitle title="التلاوات" subtitle="اختر القارئ، ثم استمع بالبث المباشر أو نزّل السورة لهذا الجهاز" />

        <Card style={{ gap: 7 }}>
          <Text style={{ color: colors.text, textAlign: "right", fontWeight: "800", fontSize: 16, marginBottom: 3 }}>اختر القارئ</Text>
          {RECITERS.map((item) => (
            <TouchableOpacity key={item.id} accessibilityRole="radio" accessibilityState={{ selected: reciterId === item.id }} disabled={busy || downloadBusy} onPress={() => changeReciter(item.id)} style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", paddingVertical: 9, opacity: busy || downloadBusy ? 0.6 : 1 }}>
              <Icon name={reciterId === item.id ? "check-circle" : "radio-button-unchecked"} color={reciterId === item.id ? colors.accent : colors.muted} />
              <View style={{ flex: 1, marginRight: 9 }}>
                <Text style={{ color: colors.text, textAlign: "right", fontWeight: reciterId === item.id ? "800" : "500" }}>{item.name}</Text>
                <Text style={{ color: colors.muted, textAlign: "right", fontSize: 10, marginTop: 2 }}>{item.source}{item.id === "everyayah.ghamadi" ? " • سعد الغامدي" : ` • ${item.id}`}</Text>
              </View>
            </TouchableOpacity>
          ))}
          <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, marginTop: 2 }}>يُحفظ القارئ تلقائيًا ويظل اختيارك محفوظًا عند فتح التطبيق لاحقًا.</Text>
        </Card>

        <Card style={{ alignItems: "center", gap: 10, paddingVertical: 22 }}>
          <Text style={{ color: colors.muted }}>السورة الحالية</Text>
          <Text style={{ color: colors.primary, fontSize: 23, fontWeight: "800" }}>{surahName}</Text>
          <Text style={{ color: colors.muted }}>{selectedReciter.name}</Text>
          {offlineActive ? <Text style={{ color: colors.primary, fontSize: 11, fontWeight: "700" }}>تشغيل من النسخة المحلية دون إنترنت</Text> : null}
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 16, marginTop: 8 }}>
            <TouchableOpacity accessibilityLabel="السورة السابقة" disabled={surah <= 1 || busy || downloadBusy} onPress={() => changeSurah(surah - 1)}><Icon name="chevron-left" color={surah <= 1 ? colors.muted : colors.primary} size={28} /></TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={status.playing ? "إيقاف مؤقت" : "تشغيل التلاوة"} disabled={busy || downloadBusy} onPress={togglePlayback} style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", opacity: busy || downloadBusy ? 0.65 : 1 }}>
              <Text style={{ color: "white", fontSize: 22 }}>{busy ? "…" : status.playing ? "Ⅱ" : "▶"}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="إيقاف التلاوة" disabled={busy || downloadBusy || status.trackCount === 0} onPress={stopPlayback} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: colors.primary, fontSize: 18 }}>■</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityLabel="السورة التالية" disabled={surah >= SURAHS.length || busy || downloadBusy} onPress={() => changeSurah(surah + 1)}><Icon name="arrow-back" color={surah >= SURAHS.length ? colors.muted : colors.primary} size={27} /></TouchableOpacity>
          </View>
          {status.isBuffering ? <Text style={{ color: colors.muted, fontSize: 12 }}>جارٍ تحميل التلاوة…</Text> : null}
          {busy ? <Text style={{ color: colors.muted, fontSize: 12 }}>جارٍ تجهيز قائمة التلاوة…</Text> : null}
          {status.trackCount > 0 ? (
            <>
              <View onLayout={handleProgressLayout} style={{ width: "100%", marginTop: 9 }}>
                <TouchableOpacity accessibilityRole="adjustable" accessibilityLabel="التقدم خلال السورة" onPress={(event) => seekToTrack(event.nativeEvent.locationX)} style={{ height: 22, justifyContent: "center" }}>
                  <View style={{ height: 6, width: "100%", backgroundColor: colors.background, borderRadius: 4 }}>
                    <View style={{ width: `${progress}%`, height: 6, backgroundColor: colors.accent, borderRadius: 4 }} />
                  </View>
                </TouchableOpacity>
              </View>
              <Text style={{ color: colors.muted, fontSize: 11 }}>{status.trackCount === 1 ? `السورة كاملة • ${formatSeconds(status.currentTime)} / ${formatSeconds(status.duration)}` : `الآية ${Math.min(status.currentIndex + 1, status.trackCount)} من ${status.trackCount} • ${formatSeconds(status.currentTime)} / ${formatSeconds(status.duration)}`}</Text>
            </>
          ) : null}
          {notice ? <Text accessibilityRole="alert" style={{ color: notice === "تحقق من اتصالك" ? colors.accent : colors.muted, textAlign: "center", fontSize: 12, fontWeight: notice === "تحقق من اتصالك" ? "800" : "500" }}>{notice}</Text> : null}
        </Card>

        <Card style={{ gap: 12 }}>
          <Text style={{ color: colors.text, fontWeight: "800", textAlign: "right" }}>سرعة التلاوة</Text>
          <View style={{ flexDirection: "row-reverse", justifyContent: "space-around" }}>
            {[0.75, 1, 1.5, 2].map((value) => <TouchableOpacity key={value} accessibilityRole="button" accessibilityState={{ selected: rate === value }} onPress={() => setRate(value)}><Text style={{ color: rate === value ? colors.accent : colors.muted, fontWeight: "700" }}>{value}×</Text></TouchableOpacity>)}
          </View>
          <TouchableOpacity onPress={() => setRepeat((value) => !value)} style={{ flexDirection: "row-reverse", justifyContent: "space-between", paddingVertical: 7 }}><Text style={{ color: colors.text }}>تكرار السورة</Text><Text style={{ color: repeat ? colors.accent : colors.muted }}>{repeat ? "مفعّل" : "متوقف"}</Text></TouchableOpacity>
          <TouchableOpacity onPress={toggleSleepTimer} style={{ flexDirection: "row-reverse", justifyContent: "space-between", paddingVertical: 7 }}><Text style={{ color: colors.text }}>مؤقت إيقاف الصوت</Text><Text style={{ color: colors.primary }}>{sleepMinutes ? `${formatSeconds(sleepRemaining)} متبقية` : "إيقاف"}</Text></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" onPress={() => void manageDownload()} disabled={downloadBusy || busy} style={{ flexDirection: "row-reverse", justifyContent: "center", alignItems: "center", gap: 7, borderRadius: 12, padding: 12, backgroundColor: offlineAvailable ? colors.accent : colors.primary, opacity: downloadBusy || busy ? 0.65 : 1 }}>
            <Icon name={offlineAvailable ? "delete-outline" : "download-outline"} color="white" size={18} />
            <Text style={{ color: "white", fontWeight: "800", textAlign: "center" }}>{downloadBusy ? `جارٍ التنزيل ${downloadProgress.completed}/${downloadProgress.total}` : offlineAvailable ? "حذف ملفات السورة المحلية" : "تنزيل السورة للاستماع دون اتصال"}</Text>
          </TouchableOpacity>
          <Text style={{ color: colors.muted, textAlign: "right", fontSize: 11, lineHeight: 18 }}>الصوت لا يُضمّن في التطبيق. يبث من الإنترنت، ولا تُحفَظ مقاطع MP3 إلا عند طلب التنزيل. ملفات التنزيل تخص هذا الجهاز ويمكن حذفها من هنا.</Text>
        </Card>

        <Text style={{ color: colors.muted, fontSize: 11, textAlign: "right", lineHeight: 18 }}>قد يحتاج أول تشغيل إلى اتصال. عند تعذر الوصول إلى المصدر ستظهر رسالة «تحقق من اتصالك». التشغيل في الخلفية وشاشة القفل متاحان في نسخ Android وiOS المبنية بعد تفعيل إعداد Expo Audio.</Text>
      </ScrollView>
    </ScreenContainer>
  );
}
