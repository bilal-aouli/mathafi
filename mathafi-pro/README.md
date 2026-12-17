# متحفي — MATHAFI

متحف رقمي مغربي: HTML5 + CSS3 + JavaScript Vanilla + Three.js (CDN).

## التشغيل
1. حل المجلد فـ **VS Code** وشغّل **Live Server** على `index.html`
   (ضروري باش صور الـ 3D تتحمل. بـ double-click الموقع كيخدم ولكن الصور فـ 3D ما كتبانش بسبب حماية المتصفح).
2. الـ intro كيبان مرة وحدة فـ الجلسة. باش تعاودو: `index.html?intro`

## الهيكلة
```
mathafi-pro/
├── index.html          الصفحة الرئيسية (intro + 10 أقسام + modals)
├── museum-3d.html      الجولة الافتراضية
├── css/
│   ├── style.css       التصميم الكامل (variables، responsive، dark/light)
│   └── intro.css       مقدمة سينمائية
├── js/
│   ├── data.js         البيانات (12 قطعة، 6 أقسام، جهات) — كتتبدل بـ Supabase من بعد
│   ├── i18n.js         قاموس FR + محرك الترجمة (كيترجم كل نصوص الصفحة، المفتاح = النص العربي)
│   ├── app.js          modals، catalogue + فلاتر، مفضلة، "أنشئ متحفك"، dashboard، AR/FR، ثيم
│   ├── intro.js        منطق الـ intro
│   └── museum3d.js     زيارة المتحف 3D: فناء + 7 قاعات، تنقل حر، minimap، HUD (انظر ADD-A-ROOM.md)
└── assets/             19 صورة (بنفس الأسماء المطلوبة)
```

## ملاحظات
- كلشي كيتحفظ فـ `localStorage` (مفضلة، قطع المستخدم، عروض، سلة، لغة، ثيم).
- من الجولة 3D، زر "اكتشف القصة" كيرجع لـ `index.html?piece=ID` وكيفتح تفاصيل القطعة.
- لإضافة قطعة جديدة للجولة: زيدها فـ `js/data.js` (type: teapot | disc | tray | picture) وحطها فـ قسم فـ `SECTIONS`.
- التحكم فـ 3D: سكرول / سحب / أسهم / W S / أزرار ▲▼، كليك على واجهة زجاجية للاقتراب، Esc للرجوع.

## أرقام الـ hero (حقيقية)
- كتتحسب من `js/data.js` + قطع المستخدم (`computeStats` فـ `app.js`): **قطع** = الكاتالوغ + قطع `M.COMMUNITY` + قطع المستخدم، **متاحف** = متاحف المجتمع + متحف المستخدم، **جهات** = الجهات المختلفة.
- كتبدا من 0 ملي كيبان الـ hero (من بعد الـ intro)، وكتعاود الدوران كل 10 ثواني. ملي تزيد/تحيد قطعة كتتبدل (حتى من tab أخرى).

## اللغات AR / FR
- زر `AR | FR` كيترجم **كلشي**: نصوص ثابتة (`i18n.js`)، modals، catalogue، dashboard، toasts، قطع data.js (حقل `fr`)، متاحف المجتمع (`fr`)، title/meta. نفس اللغة كتتحفظ للجولة 3D.
- نص جديد فـ `index.html`؟ زيد سطر فـ `FR` داخل `js/i18n.js` (المفتاح = النص العربي). عنصر كيتبنى بالـ JS؟ حط عليه `data-dyn` واستعمل `T()` فـ `app.js`.

## الـ intro والموسيقى
- الـ intro فيه العلم المغربي (SVG متموّج، ثابت إلا كان reduced-motion). كيبان مرة فـ الجلسة، `index.html?intro` باش تعاودو.
- **الموسيقى حسب القسم** (`js/music.js`، كتخدم فـ `index.html` والجولة 3D): مقطوعات أصلية مولّدة (Web Audio) — أندلسي (عود/كمنجة/ناي)، أمازيغي (رباب + لوتار سوسي)، كناوي (كنبري + قراقب)، شعبي (دربوكة/طعريجة/غيطة)، عود تأملي (ملي تفتح قطعة).
  ما كتبدا بوحدها؛ زر ▶/⏸ + مستوى الصوت. الاختيار كيتحفظ (`mathafi.music`, `mathafi.music.vol`)؛ انتقال ناعم بين المقطوعات ملي كيتبدل القسم.
  الربط قسم ← مزاج: `ROOM_MOOD` (قاعات 3D) و`SECTION_MOOD` (أقسام الصفحة) فـ أول الملف. مقطوعة مسجلة/مرخصة: `MOODS.gnawa.src = 'audio/gnawa.mp3'`.
- حدا كل واجهة زجاجية (vitrine) فـ القاعات: ما بقاوش الكراسي، تزادو **حواجز متحفية** (عمدان نحاس + حبل أحمر) كتمنع التقرب (`stanchions()` فـ `museum3d.js`).
- الـ intro بلا علم. الجولة 3D: صور القطع مدمجة فـ `js/assets-inline.js` (data URI) باش تبان حتى بـ double-click؛ ملي تبدل صورة فـ `data.js` عاود ولّد الملف (أو خلي Live Server).
- خرير النافورة فـ 3D كيتسمع مع الموسيقى (كيتبع زر ▶ والصوت)، `WATER` فـ `music.js`.

## GLB models and daily pieces
- Put files in `models/`, then set `model: 'models/teapot.glb'` on the piece in `js/data.js` (or map its id in `js/models.js`). Use Live Server; `file://` blocks GLB loading.
- Daily rotation: add `isToday: true` or `date: '2026-12-16'` to two or more pieces. Interval: `M.TODAY_SECONDS` (30–60).
- Meshy files with Draco compression need a DRACOLoader, which is not included.

## التصميم الجذّاب (css/polish.css + js/polish.js)
طبقة فوق `style.css` (ما كتبدل حتى شي فـ الكود القديم). كل ميزة كتطفّى من `CFG` فـ أول `js/polish.js`:
- **الهيرو**: دخول متدرّج ملي كيسالي الـ intro، Ken Burns على الخلفية، لمعة ذهبية على العنوان، ضو كيتبع الماوس، غبار ذهبي (canvas، كيوقف ملي الهيرو ما باينش)، scroll cue.
- **شريط تقدّم** فوق، و**scrollspy** فـ النافبار، **marquee** الجهات والمجموعات (كيتبنى من `data.js` وكيترجم).
- **بطاقات 3D** (ميلان + ظل) وأزرار "مغناطيسية" (desktop فقط)، لمعة على الأزرار الذهبية، فواصل زخرفية بين الأقسام.
- **أقسام جديدة**: "كيفاش كيخدم" (3 خطوات: تجوّل ← وثّق ← شارك) و"لعبة الكنوز" (كارطات كتتقلب بوحدها وكتودّي لـ `game.html`).
- **Dock**: زر CTA لاصق كيبان من بعد الهيرو وكيتبدل كل 9ث (جولة ← لعبة ← أنشئ متحفك) وتقدر تسدّو (كيتحفظ فـ الجلسة).
- **Exit hint**: بطاقة لطيفة وحدة (desktop، من بعد 25ث، مرة فـ الجلسة) كتقترح قطعة اليوم / الجولة / اللعبة.
- كلشي كيحترم `prefers-reduced-motion`، والثيم الفاتح، و AR/FR. نص جديد فـ HTML؟ زيد ترجمتو فـ `js/i18n.js`.
- الباب والشريط الأحمر تحيّدو: الـ intro السينمائي هو أول حاجة كتبان (مرة فـ الجلسة، أو `?intro`، وكيتخطى فـ الروابط العميقة).
