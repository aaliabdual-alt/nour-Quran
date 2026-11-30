# مصادر المحتوى التعليمي في نور القرآن

قاعدة العمل: لا تنشئ نصوص قرآن/حديث/ذكر/فتوى/حكم من تلقاء نفسك. استخدم ملفات JSON الموثقة محليًا أو مصدرًا ينجح تنزيله، وأبقِ القسم في حالة تحميل عند تعذر المصدر.

- القرآن: `assets/data/quran.json` — ملف Tanzil المضمن؛ 6236 آية.
- التفسير: `assets/data/tafsir-muyassar.json` — التفسير الميسر المحلي.
- الأذكار: `assets/data/adhkar.json` — 34 عنصرًا مع مصدر وروابط.
- أسماء الله: `assets/data/names-99.json` — 99 اسمًا، مصدر/روابط بحسب الملف.
- الأربعون النووية: المصادر التي يحاول loader استيرادها بالتتابع:
  1. https://hadith-json.vercel.app/book/forties/nawawi40.json
  2. https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-nawawi.json
  3. https://raw.githubusercontent.com/osamayy/40-hadith-nawawi-db/main/40-hadith-nawawi.json
- البخاري ومسلم: الروابط المحددة في `assets/data/loader.ts`.

لا تعتبر مصدرًا بعيدًا موثوقًا/محمّلًا إلا بعد نجاح الاستيراد وفحص بنية البيانات ومراجعها. الاتصال الشبكي غير متاح في بيئة آخر تحديث؛ لذلك لم تُحمّل نصوص جديدة.
