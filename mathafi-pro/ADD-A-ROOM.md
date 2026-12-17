# كيفاش تزيد قاعة جديدة / Ajouter une nouvelle salle

كلشي كيتحدد فـ بلاصتين: `js/data.js` (المحتوى) و `js/museum3d.js` (الموقع فـ المخطط). ما كاين حتى كود ديال الرفوف باش تبدل.

## 1) زيد القسم فـ `js/data.js`
```js
M.SECTIONS.push({ key:'ceramics', name:'الخزف', fr:'Céramique', items:['a2','z1'] });   // index 6
M.CATEGORIES.ceramics = 'الخزف';
```
`items` = ids ديال القطع فـ `M.ARTIFACTS`. القطعة اللي فيها `hero:true` كتمشي لواجهة زجاجية وسط القاعة.
باقي القطع كتتوزع أوتوماتيكيا على الرفوف (2 → 4 مستويات، العدد كيتكيف)، والزائد كيتحط على قواعد صغيرة.

## 2) زيد القاعة فـ المخطط: مصفوفة `ROOMS` فـ `js/museum3d.js`
```js
{ key:'ceramics', sec:6, shape:'rect', x0:13, x1:25, z0:9, z1:23, h:4.8, pal:'sand',
  doors:[ { x:13, z:16, to:'historic' } ] }
```
- `shape:'rect'` (x0,x1,z0,z1) أو `'oct'` (cx,cz,ap = المسافة من الوسط للحيط).
- القاعة خاصها تلاصق حيط ديال قاعة أخرى؛ **الباب كيتحط بنفس الإحداثيات (x,z) فـ القاعتين**:
  زيد فـ القاعة القديمة `{ x:13, z:16, to:'ceramics' }` (هنا `historic`).
  إلا بغيتيها تتوصل من الفناء، حط الباب فـ `COURT.doors`.
- `pal` = واحد من `PAL` (court, ruby, ochre, emerald, copper, sand, sepia, indigo). تقدر تزيد لون جديد فـ `PAL`.
- `hang:true` = الصور كتتعلق على الحيطان بدل الرفوف (بحال قاعة الصور القديمة).
- مهم: القاعات ما خاصهاش تتداخل (كل مستطيل/مثمن فـ بلاصتو). الباب خاصو يكون على حيط مشترك، 0.5م+ بعيد على الزاوية.

## 3) (اختياري) ديكور خاص
فـ `buildRoom` آخر الدالة: `if (k === 'ceramics') { ... }` وزيد props (bench, column, rugAt, readingDesk…).

## اختبار
`museum-3d.html?debug` كيعرض `window.__m3d` (rooms, walkable, goToRoom…) باش تتأكد بلي القاعة الجديدة متصلة.
