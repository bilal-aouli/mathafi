# كيفاش تزيد قطعة حقيقية / Ajouter une pièce réelle

كلشي فـ `js/data.js` → `M.ARTIFACTS`. بمجرد ما تزيد القطعة، كتبان وحدها فـ: الكاتالوغ، الفلاتر، الخريطة، أرقام الـ hero، قطعة اليوم، سوق التحف (إلا `forSale`)، متحفها فـ المجتمع، والجولة 3D.

```js
{ id:'k1', category:'crafts', title:'...', region:'فاس', era:19, eraLabel:'القرن 19', origin:'...',
  img:'assets/k1.jpg', story:'...', forSale:true, price:900, seller:'...',
  added:'2026-12-20',            // تاريخ الإضافة: نهار ما تتزاد كتبان "قطعة اليوم"
  museum:'c1',                   // (اختياري) id ديال متحف من M.COMMUNITY
  material:'خشب', condition:'جيدة',   // (اختياري) كيبانو فـ قطعة اليوم
  fr:{ title:'...', story:'...', era:'XIXe siècle', origin:'...', region:'Fès', material:'Bois', condition:'Bonne' } }
```
- **قطعة اليوم**: كتتحدد مرة وحدة فـ النهار وكتبقى ثابتة. القطع الجداد (`added`) كتتقدم، وكل قطعة كتاخد دورها، ومللي كلشي يدوز كتبدا الدورة من جديد.
- **متحف مجتمع جديد**: زيد سطر فـ `M.COMMUNITY` (`id, name, fr, region, avatar`)، وحط `museum:'id'` على قطعو. `extra` = عدد قطع إضافية ما مدخلاش بعد (حيدو ملي تدخل كلشي).
- **category جديدة**: زيدها فـ `M.CATEGORIES` و `M.SECTIONS` (+ قاعة، انظر ADD-A-ROOM.md).
- فتح الموقع وشوف الـ console: `M.validate()` كيعلمك بأي حقل ناقص.
