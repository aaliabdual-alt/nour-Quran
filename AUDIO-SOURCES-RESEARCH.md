# Audio source checks

Checked on 2026-11-30.

- Al Quran Cloud documents full-surah MP3 as `https://cdn.islamic.network/quran/audio-surah/{bitrate}/{edition}/{surah}.mp3`, but its available editions vary by reciter. It documents per-ayah URLs as `https://cdn.islamic.network/quran/audio/{bitrate}/{edition}/{ayah}.mp3`. Official source: https://alquran.cloud/cdn
- API `https://api.alquran.cloud/v1/surah/{surahNumber}/{edition}` returns each ayah and its `audio` URL. Sample: `https://api.alquran.cloud/v1/surah/1/ar.alafasy`. Official API overview: https://alquran.cloud/api
- The live audio-edition endpoint lists `ar.alafasy`, `ar.abdulbasitmurattal`, `ar.abdurrahmaansudais`, `ar.mahermuaiqly`, `ar.saoodshuraym`, and `ar.aymanswoaid`. `ar.saoodshuraym` is Saud Al-Shuraim; `ar.aymanswoaid` is Ayman Sowaid, not Saad Al-Ghamdi. Endpoint: https://api.alquran.cloud/v1/edition/format/audio
- Al Quran Cloud’s surah catalog confirms 114 MP3 tracks for the 128 kbps `ar.alafasy` and `ar.abdulbasitmurattal` directories. Other requested reciters are available as ayah-by-ayah editions, so the app should use the API playlist for consistent streaming.
- Direct HEAD checks to first ayah URLs for the five API editions listed above returned `200 audio/mpeg`. EveryAyah’s verified Saad Al-Ghamdi file is `https://everyayah.com/data/Ghamadi_40kbps/001001.mp3` (HEAD `200 audio/mpeg`). Its reciter directory is visible on https://everyayah.com/recitations_ayat.html.
- Expo SDK 58 docs require `expo-audio` config plugin `enableBackgroundPlayback: true`, `shouldPlayInBackground: true`, `interruptionMode: 'doNotMix'`, and `setActiveForLockScreen(...)` for sustained Android playback; lock-screen controls include `showNextTrack` and `showPreviousTrack`. Source: https://docs.expo.dev/versions/v58.0.0/sdk/audio/
- The installed `expo-audio` SDK provides `useAudioPlaylist` and `useAudioPlaylistStatus`; playlist loop values are `'none' | 'single' | 'all'` and status includes current index, track count, current time, duration, buffering and loaded flags.


## تحقق روابط القراء الخمسة المطلوبة

في 2026-11-30 تحققت مصادر مستقلة من قائمة Al Quran Cloud الرسمية ومن استجابات API وHEAD على روابط CDN. روابط الآية الأولى الأربعة المؤكدة هي:

- العفاسي، `ar.alafasy`: https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3
- عبدالباسط، `ar.abdulbasitmurattal`: https://cdn.islamic.network/quran/audio/192/ar.abdulbasitmurattal/1.mp3
- السديس، `ar.abdurrahmaansudais`: https://cdn.islamic.network/quran/audio/192/ar.abdurrahmaansudais/1.mp3
- ماهر المعيقلي، `ar.mahermuaiqly`: https://cdn.islamic.network/quran/audio/128/ar.mahermuaiqly/1.mp3

كل رابط أعلاه أعاد HTTP 200 و`audio/mpeg` عند اختبار HEAD. تستدعي الشاشة API السورة لجلب روابط الآيات، ثم تتأكد أن جميع روابط الصوت على المسار `cdn.islamic.network/quran/audio/` قبل إضافتها لقائمة البث. مصدر سعد الغامدي غير موجود ضمن قائمة إصدارات Al Quran Cloud الرسمية؛ بعد موافقة المستخدم تُستخدم له ملفات EveryAyah في `Ghamadi_40kbps` فقط. لم تُضمّن أو تُنزّل ملفات صوت أثناء تجهيز المشروع.

المراجع الأصلية: https://alquran.cloud/cdn ، https://api.alquran.cloud/v1/edition/format/audio ، https://api.alquran.cloud/v1/surah/1/ar.alafasy ، https://api.alquran.cloud/v1/surah/1/ar.abdulbasitmurattal ، https://api.alquran.cloud/v1/ayah/1/ar.abdurrahmaansudais ، https://api.alquran.cloud/v1/surah/1/ar.mahermuaiqly ، https://everyayah.com/recitations_ayat.html ، https://everyayah.com/data/Ghamadi_40kbps/001001.mp3 .


## التحقق من القراء الثلاثة المضافين في 2026-11-30

- **خالد الجليل:** رابط EveryAyah المقترح `https://everyayah.com/data/Khalid_AlJaleel_128kbps/001001.mp3` أعاد HTTP 404، كما أن فهرس EveryAyah الرسمي لا يسرد هذا القارئ. لا يظهر خالد في قائمة إصدارات Al Quran Cloud. واجهة API الرسمية لـ MP3Quran `https://www.mp3quran.net/api/v3/reciters?language=ar` تسجل خالد الجليل مع 114 سورة، وصفحة القارئ تعرض رابط الفاتحة. رابط البث `https://cdn.mp3quran.net/audio/khalid-jalil/r1/001.mp3` اختُبر وأعاد HTTP 200 و`audio/mpeg` ودعم `Accept-Ranges: bytes`. يستخدم التطبيق ملف السورة المباشر على هذا المضيف فقط.
- **فارس عباد:** فهرس EveryAyah الرسمي يدرج مجلد `Fares_Abbad_64kbps`. الرابط `https://everyayah.com/data/Fares_Abbad_64kbps/001001.mp3` أعاد HTTP 200 و`audio/mpeg`. معرّف Al Quran Cloud `ar.faresabbad` موجود في الفهرس، لكن endpoint السورة لا يعيد رابطًا صوتيًا للآيات؛ لذلك يعتمد التطبيق EveryAyah.
- **محمد صديق المنشاوي:** المعرّف الصحيح في Al Quran Cloud هو `ar.minshawi` (وليس `ar.muhammadsiddiqalminshawi`). endpoint `https://api.alquran.cloud/v1/surah/1/ar.minshawi` أعاد سبع آيات وروابط CDN؛ رابط الآية الأولى `https://cdn.islamic.network/quran/audio/128/ar.minshawi/1.mp3` أعاد HTTP 200 و`audio/mpeg`. رابط EveryAyah المقترح `Minshawi_Murattal_128kbps` أعاد HTTP 404، لذا يعتمد التطبيق بث CDN.

لم تُنزّل ملفات MP3 إلى المشروع. مصدر خالد البديل هو MP3Quran لأن المسار المقترح في EveryAyah غير موجود ولا يظهر خالد في فهرس CDN الخاص بـ Al Quran Cloud.

المراجع: https://everyayah.com/recitations_ayat.html ؛ https://api.alquran.cloud/v1/edition/format/audio ؛ https://api.alquran.cloud/v1/surah/1/ar.minshawi ؛ https://www.mp3quran.net/api/v3/reciters?language=ar ؛ https://www.mp3quran.net/ar/jleel .
