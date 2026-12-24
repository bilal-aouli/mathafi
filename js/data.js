/* ===== بيانات مشتركة بين الموقع والجولة 3D (غادي تتعوض بـ Supabase من بعد) ===== */
window.MATHAFI = window.MATHAFI || {};
(function (M) {
  'use strict';
  /* Piece of the day: add isToday:true or date:'YYYY-MM-DD' to a piece (2+ pieces rotate).
     Optional per piece: model:'models/name.glb', material, inv. */
  M.TODAY_SECONDS = 45;   // 30–60
  M.CATEGORIES = {
    photos: 'الصور القديمة', crafts: 'الصناعة التقليدية', clothes: 'الألبسة',
    manuscripts: 'المخطوطات', jewelry: 'الحلي التقليدية', historic: 'القطع التاريخية'
  };

  /* type = طريقة العرض فـ 3D: teapot | disc | tray | picture */
  M.ARTIFACTS = [
    { id:'a1', type:'teapot', category:'crafts', title:'إبريق فضي مغربي', region:'فاس', era:19, eraLabel:'القرن 19', origin:'ورشات الصاغة، فاس',
      img:'assets/hero-teapot.png', forSale:false, hero:true, fr:{ title:"Théière en argent marocaine", era:"XIXe siècle", origin:"Ateliers d’orfèvres, Fès", region:"Fès", story:"Façonnée par les orfèvres de Fès, cette théière servait lors des grandes réceptions familiales. Ses gravures racontent les symboles de l’hospitalité marocaine." },
      story:'صيغ هاد الإبريق عند صاغة فاس، وكان كيتقدم فـ مجالس الشاي ديال العائلات الكبيرة. النقوش المحفورة على بطنو كتحكي رموز الضيافة المغربية، والسلسلة الصغيرة كتربط الغطاء بالمقبض.' },
    { id:'a2', type:'disc', category:'historic', title:'طبق خزفي أزرق', region:'فاس', era:18, eraLabel:'القرن 18', origin:'قرية الفخارين، فاس',
      img:'assets/piece-of-day.jpg', forSale:false, hero:true, material:'خزف مطلي', condition:'جيدة جدًا', fr:{ material:"Céramique émaillée", condition:"Très bon état", title:"Plat en céramique bleue", era:"XVIIIe siècle", origin:"Quartier des potiers, Fès", region:"Fès", story:"Plat peint à la main au cobalt bleu de Fès, orné d’une étoile à huit branches. Il a traversé quatre générations de la même famille." },
      story:'طبق مرسوم باليد بالكوبالت الأزرق الفاسي، تتوسطو نجمة ثمانية كتحيط بيها أوراق نباتية متشابكة. حافظات عليه أربعة أجيال من نفس العائلة وبقات ألوانو كما هي.' },
    { id:'m1', type:'tray', category:'crafts', title:'صينية نحاسية', region:'مراكش', era:20, eraLabel:'بداية القرن 20', origin:'سوق النحاسين، مراكش',
      img:'assets/market-tray.jpg', forSale:true, price:1200, seller:'محمد — مراكش', hero:false, fr:{ title:"Plateau en cuivre", era:"Début XXe siècle", origin:"Souk des dinandiers, Marrakech", region:"Marrakech", story:"Plateau de cuivre doré aux motifs végétaux finement ciselés, utilisé pour servir le thé lors des mariages." },
      story:'صينية نحاسية مذهبة بنقوش نباتية دقيقة ومقبضين مزخرفين، كانت كتستعمل لتقديم الشاي فـ الأعراس والمناسبات.' },
    { id:'m2', type:'picture', category:'manuscripts', title:'مخطوطة نادرة', region:'فاس', era:17, eraLabel:'القرن 17', origin:'خزانة القرويين، فاس',
      img:'assets/market-manuscript.jpg', forSale:true, price:3500, seller:'خزانة الأمين — فاس', hero:true, fr:{ title:"Manuscrit rare", era:"XVIIe siècle", origin:"Bibliothèque Al Quaraouiyine, Fès", region:"Fès", story:"Manuscrit en écriture maghrébine avec marges enluminées, posé sur un rehal en bois. Très bien conservé." },
      story:'مخطوطة بخط مغربي أصيل وحواشي مذهبة، موضوعة على كرسي خشبي تقليدي. محفوظة فـ حالة جيدة وكتحمل ختم مالكها القديم.' },
    { id:'m3', museum:'c2', type:'picture', category:'jewelry', title:'علبة مجوهرات', region:'الصويرة', era:19, eraLabel:'القرن 19', origin:'الصويرة',
      img:'assets/market-jewelbox.jpg', forSale:true, price:850, seller:'سلمى — الصويرة', hero:true, fr:{ title:"Coffret à bijoux", era:"XIXe siècle", origin:"Essaouira", region:"Essaouira", story:"Coffret serti de pierres rouges et vertes et de filigrane doré, qui abritait les bijoux de la mariée." },
      story:'علبة مرصعة بأحجار حمراء وخضراء وخيوط ذهبية، كانت كتحفظ حلي العروس. القفل الأصلي ما زال خدام.' },
    { id:'p1', type:'picture', category:'photos', title:'صور باب بوجلود', region:'فاس', era:20, eraLabel:'أوائل القرن 20', origin:'فاس العتيقة',
      img:'assets/coll-photos.jpg', forSale:false, hero:false, fr:{ title:"Photos de Bab Bou Jeloud", era:"Début XXe siècle", origin:"Médina de Fès", region:"Fès", story:"Photographies anciennes des portes et ruelles de Fès : charrettes, marchands et passants en djellaba blanche." },
      story:'مجموعة صور فوتوغرافية قديمة لأبواب فاس وأزقتها، فيها عربات وتجار ومارة بجلابيب بيضاء. وثيقة بصرية على حياة المدينة قبل قرن.' },
    { id:'p2', museum:'c3', type:'picture', category:'jewelry', title:'حلي أمازيغية بالعنبر والمرجان', region:'مراكش', era:19, eraLabel:'القرن 19', origin:'الأطلس',
      img:'assets/coll-jewelry.jpg', forSale:true, price:4200, seller:'تعاونية الأطلس', hero:false, fr:{ title:"Bijoux amazighes ambre et corail", era:"XIXe siècle", origin:"Atlas", region:"Marrakech", story:"Bracelets, bagues et fibule en argent ciselé, sertis d’ambre et de corail : la richesse de la famille." },
      story:'أساور وخواتم وفيبولا (خلالة) من الفضة المنقوشة بأحجار العنبر والمرجان، كانت كتلبسها النساء فـ المناسبات وكتعتبر ثروة العائلة.' },
    { id:'p3', type:'picture', category:'historic', title:'أسطرلاب نحاسي', region:'الرباط', era:17, eraLabel:'القرن 17', origin:'العالم الأندلسي المغربي',
      img:'assets/room-3.jpg', forSale:false, hero:false, fr:{ title:"Astrolabe en laiton", era:"XVIIe siècle", origin:"Monde andalou-maghrébin", region:"Rabat", story:"Astrolabe servant à déterminer les heures de prière et les directions, posé près d’une boussole et d’une sphère armillaire." },
      story:'أسطرلاب كان كيستعمل لتحديد أوقات الصلاة والاتجاهات الفلكية، موضوع بجانب بوصلة وكرة فلكية فـ ركن مجمّع.' },
    { id:'p4', type:'picture', category:'clothes', title:'أقمشة وزرابي تقليدية', region:'طنجة', era:19, eraLabel:'القرن 19', origin:'شمال المغرب',
      img:'assets/coll-clothes.jpg', forSale:true, price:2100, seller:'دار الحرير — طنجة', hero:false, fr:{ title:"Tissus et tapis traditionnels", era:"XIXe siècle", origin:"Nord du Maroc", region:"Tanger", story:"Étoffes tissées main et tapis pliés sur des étagères de bois, en laine et soie aux motifs géométriques." },
      story:'أقمشة منسوجة يدويًا وزرابي مطوية على رفوف خشبية، من الصوف والحرير، بألوان طبيعية وزخارف هندسية.' },
    { id:'p5', type:'picture', category:'photos', title:'معلّم النحاس فـ الورشة', region:'فاس', era:20, eraLabel:'القرن 20', origin:'حي الصفارين، فاس',
      img:'assets/coll-crafts.jpg', forSale:false, hero:false, fr:{ title:"Maître dinandier à l’atelier", era:"XXe siècle", origin:"Quartier des Saffarine, Fès", region:"Fès", story:"Un maître cuivrier martèle un plateau sur l’enclume, avec les mêmes outils que son grand-père." },
      story:'لحظة من ورشة نحاس: المعلم كيطرق الصينية على السندان بنفس العدة اللي كان كيخدم بيها جدو.' },
    { id:'t2', museum:'c1', type:'picture', category:'clothes', title:'خزانة الزرابي', region:'فاس', era:19, eraLabel:'القرن 19', origin:'بيت فاسي عتيق',
      img:'assets/room-1.jpg', forSale:false, hero:false, fr:{ title:"Armoire aux tapis", era:"XIXe siècle", origin:"Maison fassie ancienne", region:"Fès", story:"Salle d’un musée personnel : étagères de tapis, cuivres et céramiques, et un fauteuil en cuir." },
      story:'غرفة فـ متحف شخصي فيها رفوف مليانة بالزرابي والأواني النحاسية والخزفية، وكرسي جلدي للاستراحة.' },
    { id:'x1', type:'picture', category:'manuscripts', title:'رفوف الخزانة', region:'فاس', era:19, eraLabel:'القرن 19', origin:'دار قديمة، فاس',
      img:'assets/room-2.jpg', forSale:false, hero:false, fr:{ title:"Étagères de la bibliothèque", era:"XIXe siècle", origin:"Ancienne demeure, Fès", region:"Fès", story:"Coin de bibliothèque décoré de zellige, avec céramiques, lampes et manuscrits exposés sur des étagères en bois." },
      story:'ركن خزانة بقاعة مزينة بالزليج، فيها أواني خزفية ومصابيح ومخطوطات معروضة على رفوف خشبية.' },
    { id:'j1', type:'fibula', category:'jewelry', title:'تبزيمت فضية بالمرجان', region:'الأطلس', era:19, eraLabel:'القرن 19', origin:'جبال الأطلس',
      ai:true, img:'assets/pieces/j1.jpg', hero:true, material:'فضة منقوشة، مرجان أحمر', condition:'حالة جيدة',
      fr:{ title:'Fibule en argent et corail', era:'XIXe siècle', origin:'Atlas', region:'Atlas', material:'Argent niellé, corail', condition:'Bon état', story:'Grande fibule triangulaire en argent, gravée et niellée, à trois cabochons de corail et cinq clochettes.' },
      story:'تبزيمت كبيرة مثلثة من الفضة، منقوشة ومزينة بالمرجان الأحمر، وفيها خمس حجلات كيتحركو مع المشية.' },
    { id:'j2', type:'necklace', category:'jewelry', title:'عقد من العنبر والمرجان', region:'مراكش', era:19, eraLabel:'القرن 19', origin:'سوق الصاغة، مراكش',
      ai:true, img:'assets/pieces/j2.jpg', material:'عنبر، مرجان، فضة', condition:'حالة جيدة',
      fr:{ title:'Collier ambre et corail', era:'XIXe siècle', origin:'Souk des bijoutiers, Marrakech', region:'Marrakech', material:'Ambre, corail, argent', condition:'Bon état', story:'Collier de grosses perles d’ambre séparées par du corail et des intercalaires d’argent.' },
      story:'عقد من حبات العنبر الكبيرة، بيناتهم مرجان أحمر وفواصل من الفضة، وفي الوسط حجرة معلقة.' },
    { id:'j3', type:'bracelets', category:'jewelry', title:'زوج دملج فضي منقوش', region:'فاس', era:19, eraLabel:'القرن 19', origin:'ورشات الصاغة، فاس',
      ai:true, img:'assets/pieces/j3.jpg', material:'فضة مطروقة', condition:'جيدة',
      fr:{ title:'Paire de bracelets en argent', era:'XIXe siècle', origin:'Ateliers d’orfèvrerie, Fès', region:'Fès', material:'Argent martelé', condition:'Bon état', story:'Paire de bracelets massifs en argent martelé, décor de bandes ciselées et de niello.' },
      story:'زوج دملج من الفضة المطروقة، ثقيل، عليه خطوط محفورة ونقش أسود. كيتلبس زوج، واحد فـ كل يد.' },
    { id:'j4', type:'jbox', category:'jewelry', title:'علبة مجوهرات من الأرز', region:'الصويرة', era:19, eraLabel:'القرن 19', origin:'الصويرة',
      ai:true, img:'assets/pieces/j4.jpg', material:'خشب الأرز، نحاس، مخمل', condition:'حالة جيدة',
      fr:{ title:'Coffret à bijoux en cèdre', era:'XIXe siècle', origin:'Essaouira', region:'Essaouira', material:'Cèdre, laiton, velours', condition:'Bon état', story:'Petit coffret en cèdre à coins de laiton, intérieur de velours rouge.' },
      story:'علبة صغيرة من خشب الأرز، زواياها نحاس، وداخلها مخمل أحمر. كانت كتحفظ فيها المرأة الحلي ديالها.' },
    { id:'j5', type:'diadem', category:'jewelry', title:'تاج الجبين بالمرجان', region:'تطوان', era:19, eraLabel:'القرن 19', origin:'شمال المغرب',
      ai:true, img:'assets/pieces/j5.jpg', material:'فضة، مرجان', condition:'جيدة',
      fr:{ title:'Diadème de front en corail', era:'XIXe siècle', origin:'Nord du Maroc', region:'Tétouan', material:'Argent, corail', condition:'Bon état', story:'Bande de front en argent filigrané, cabochons de corail et pendants mobiles.' },
      story:'تاج كيتحط على الجبين، من الفضة المخرومة والمرجان، وعليه حويطات صغار كيتحركو.' },
    { id:'q1', type:'msopen', category:'manuscripts', title:'صفحة مذهّبة مفتوحة', region:'فاس', era:19, eraLabel:'القرن 19', origin:'خزانة فاس',
      ai:true, img:'assets/pieces/q1.jpg', hero:true, material:'ورق، ذهب، لازورد', condition:'حالة جيدة',
      fr:{ title:'Page enluminée ouverte', era:'XIXe siècle', origin:'Bibliothèque de Fès', region:'Fès', material:'Papier, or, lapis', condition:'Bon état', story:'Page liminaire entièrement enluminée : entrelacs géométriques à l’or et au lapis, rosace centrale à huit branches, large bordure dorée. Posée ouverte sur un lutrin de bois, comme la laissait le copiste.' },
      story:'صفحة كاملة التذهيب: تشابك هندسي بالذهب واللازورد، ووردة ثمانية فـ الوسط، وإطار ذهبي عريض. معمولة على كرسي القراءة الخشبي مفتوحة كيف كان كيخليها الناسخ.' },
    { id:'q2', type:'codex', category:'manuscripts', title:'مجلّد بجلد مذهّب', region:'فاس', era:19, eraLabel:'القرن 19', origin:'ورشة التجليد، فاس',
      ai:true, img:'assets/pieces/q2.jpg', material:'جلد الماعز، ذهب', condition:'جيدة',
      fr:{ title:'Reliure de cuir dorée', era:'XIXe siècle', origin:'Atelier de reliure, Fès', region:'Fès', material:'Maroquin, or', condition:'Bon état', story:'Reliure en maroquin rouge sombre, encadrement et médaillon central dorés à froid, nerfs apparents au dos. Le volume est présenté fermé dans la niche.' },
      story:'تجلد بجلد الماعز الأحمر الغامق، الإطار والميدالية فـ الوسط مذهّبين بالحرارة، والكعب فيه عقد بارزة. المجلد معروض مسدود فـ المحراب.' },
    { id:'q3', type:'qalam', category:'manuscripts', title:'محبرة وقصبات القلم', region:'فاس', era:19, eraLabel:'القرن 19', origin:'دار الكتابة، فاس',
      ai:true, img:'assets/pieces/q3.jpg', material:'نحاس، قصب، زجاج', condition:'جيدة',
      fr:{ title:'Encrier et roseaux à calame', era:'XIXe siècle', origin:'Maison d’écriture, Fès', region:'Fès', material:'Laiton, roseau, verre', condition:'Bon état', story:'Encrier de laiton à couvercle bombé, faisceau de roseaux taillés et petite fiole d’encre, posés sur un plateau de laiton. L’outillage du copiste, à côté de la page ouverte.' },
      story:'محبرة نحاسية بغطاء مقبّب، وحزمة قصبات القلم مشحوذة، وقنينة حبر صغيرة، كلشي على صينية نحاس. هي العدة ديال الناسخ، محطوطة حدا الصفحة المفتوحة.' },
    { id:'w1', type:'handira', category:'crafts', title:'حنديرة منسوجة على المنسج', region:'الأطلس', era:20, eraLabel:'القرن 20', origin:'الأطلس المتوسط',
      ai:true, img:'assets/pieces/c1.jpg', hero:true, material:'صوف، خيوط ملونة، خرز', condition:'جيدة',
      fr:{ title:'Handira tissée sur métier', era:'XXe siècle', origin:'Moyen Atlas', region:'Atlas', material:'Laine, fils teints, sequins', condition:'Bon état', story:'Couverture de mariage tissée à la main : fond de laine écrue, bandes de losanges indigo, safran et garance, franges et sequins cousus une à une. Tendue sur le métier à tisser, comme au dernier rang.' },
      story:'حنديرة ديال العرس، منسوجة باليد: أرضية صوف بيض، وخطوط فيها معيّنات بالأزرق النيلي والزعفراني والأحمر، والشراشب والخرز مخيّطين واحد بواحد. مشدودة على المنسج كيف ما كتكون فـ آخر نهار ديال النسج.' },
    { id:'w2', type:'jar', category:'crafts', title:'جرّة فخارية للما', region:'فاس', era:20, eraLabel:'القرن 20', origin:'قرية الفخارين، فاس',
      ai:true, img:'assets/pieces/c2.jpg', material:'طين غير مزجّج', condition:'جيدة',
      fr:{ title:'Jarre à eau en terre cuite', era:'XXe siècle', origin:'Quartier des potiers, Fès', region:'Fès', material:'Argile non émaillée', condition:'Bon état', story:'Jarre à eau à panse large et deux anses, décorée de bandes peintes au rouge et au noir. La terre poreuse garde l’eau fraîche par évaporation.' },
      story:'جرّة للما، كرشها عريض وكتحمل جوج آذان، ومزيّنة بخطوط مرسومين بالأحمر والأسود. الطين المسامّي كيخلي الما بارد بالتبخير.' },
    { id:'w3', type:'basin', category:'crafts', title:'طاسة نحاسية مطروقة', region:'مراكش', era:20, eraLabel:'القرن 20', origin:'سوق النحاسين، مراكش',
      ai:true, img:'assets/pieces/c3.jpg', material:'نحاس مطروق', condition:'جيدة',
      fr:{ title:'Cuvette en cuivre martelé', era:'XXe siècle', origin:'Souk des dinandiers, Marrakech', region:'Marrakech', material:'Cuivre martelé', condition:'Bon état', story:'Cuvette de cuivre façonnée au marteau, bord roulé, traces de martelage encore visibles. Le marteau du dinandier est resté posé dedans.' },
      story:'طاسة من النحاس مصنوعة بالمطرق، حافتها ملولبة، وآثار الطرق باقية باينة. مطرقة النحّاس بقات محطوطة داخلها.' },
    { id:'h1', type:'armillary', category:'historic', title:'كرة فلكية نحاسية', region:'فاس', era:18, eraLabel:'القرن 18', origin:'بيت علماء فاس',
      ai:true, img:'assets/pieces/h1.jpg', hero:true, material:'نحاس، خشب', condition:'جيدة',
      fr:{ title:'Sphère armillaire en laiton', era:'XVIIIe siècle', origin:'Maison de savants, Fès', region:'Fès', material:'Laiton, bois', condition:'Bon état', story:'Sphère armillaire de laiton : trois cercles imbriqués, horizon gravé, petite sphère centrale, sur un pied de bois tourné. Elle servait à situer les étoiles et à retrouver les heures de prière.' },
      story:'كرة فلكية من النحاس: تلات دوائر داخلة فـ بعضها، دائرة الأفق منقوشة، وكرة صغيرة فـ الوسط، على قاعدة خشبية مدوّرة. كانت كتستعمل لتحديد مواقع النجوم وأوقات الصلاة.' },
    { id:'h2', type:'chest', category:'historic', title:'صندوق أرز منقوش', region:'الصويرة', era:19, eraLabel:'القرن 19', origin:'ورشة نجارة، الصويرة',
      ai:true, img:'assets/pieces/h2.jpg', material:'خشب الأرز، نحاس', condition:'حالة جيدة',
      fr:{ title:'Coffre en cèdre sculpté', era:'XIXe siècle', origin:'Atelier d’ébénisterie, Essaouira', region:'Essaouira', material:'Cèdre, laiton', condition:'Bon état', story:'Coffre de cèdre à couvercle, panneaux sculptés d’entrelacs géométriques, coins et serrure en laiton. Il servait à ranger les pièces de tissu et les actes de la famille.' },
      story:'صندوق من خشب الأرز بغطاء، الوجوه ديالو منقوشة بتشابك هندسي، والزوايا والقفل نحاس. كان كيتحط فيه القماش ووثائق العائلة.' },
    { id:'h3', type:'inscription', category:'historic', title:'لوح أرز منقوش', region:'فاس', era:19, eraLabel:'القرن 19', origin:'دار فاسية',
      ai:true, img:'assets/pieces/h3.jpg', material:'خشب الأرز', condition:'جيدة',
      fr:{ title:'Panneau de cèdre sculpté', era:'XIXe siècle', origin:'Maison fassie', region:'Fès', material:'Cèdre', condition:'Bon état', story:'Panneau de cèdre sculpté en relief : étoiles et polygones entrelacés dans un cadre mouluré. Il ornait le mur d’une salle de réception.' },
      story:'لوح من الأرز منقوش بالحفر: نجوم ومضلعات متشابكة داخل إطار. كان كيزين حيط ديوان فـ دار فاسية.' },
    { id:'v1', type:'camera', category:'photos', title:'آلة تصوير خشبية', region:'طنجة', era:20, eraLabel:'أوائل القرن 20', origin:'استوديو طنجة',
      ai:true, img:'assets/pieces/v1.jpg', hero:true, material:'خشب الماهوغني، نحاس، جلد', condition:'جيدة',
      fr:{ title:'Chambre photographique en bois', era:'Début XXe siècle', origin:'Studio de Tanger', region:'Tanger', material:'Acajou, laiton, cuir', condition:'Bon état', story:'Chambre à soufflet en acajou, garnitures de laiton, objectif à barrel et châssis négatif à l’arrière, montée sur un trépied de bois. Avec elle, les photographes de Tanger ont fixé les rues de la ville.' },
      story:'آلة تصوير خشبية بالمنفاخ، من الماهوغني، عليها حديد نحاس وعدسة نحاسية، وظهرها كيتحط فيه لوح الزجاج، مركّبة على حامل خشبي تلاتي. بيها صوّر المصوّرين فـ طنجة أزقة المدينة.' },
    { id:'v2', type:'album', category:'photos', title:'ألبوم صور عائلي مفتوح', region:'فاس', era:20, eraLabel:'القرن 20', origin:'دار فاسية',
      ai:true, img:'assets/pieces/v2.jpg', material:'ورق، جلد، صور فضية', condition:'جيدة',
      fr:{ title:'Album de famille ouvert', era:'XXe siècle', origin:'Maison fassie', region:'Fès', material:'Papier, cuir, tirages argentiques', condition:'Bon état', story:'Album à couverture de cuir, pages épaisses et tirages montés sur coins : une porte de la médina, une rue, un portrait de famille. Ouvert sur la table de consultation.' },
      story:'ألبوم بغلاف جلدي، وراقو غلاظ وصور مركّبين على الزوايا: باب من أبواب المدينة، زقاق، وصورة عائلية. مفتوح على طاولة المشاهدة.' },
    { id:'k1', type:'kaftan', category:'clothes', title:'قفطان فاسي بالطرز الذهبي', region:'فاس', era:19, eraLabel:'القرن 19', origin:'دار الطرز، فاس',
      ai:true, img:'assets/pieces/k1.jpg', hero:true, material:'حرير مطرّز بالخيط الذهبي', condition:'حالة جيدة جدًا',
      fr:{ title:'Kaftan fassi brodé or', era:'XIXe siècle', origin:'Maison de broderie, Fès', region:'Fès', material:'Soie brodée fil d’or', condition:'Très bon état', story:'Kaftan de cérémonie en brocart de soie verte, brodé au fil d’or autour de l’encolure et des poignets. Porté par la mariée lors de la nuit du henné.' },
      story:'قفطان ديال الحفلات من بروكار الحرير الأخضر، مطرّز بالخيط الذهبي حول الرقبة والأكمام. كانت كتلبسو العروسة فـ ليلة الحنة، وكيتعرض اليوم على مانيكان بلا راس باش القماش يبان على طبيعته.' },
    { id:'k2', type:'djellaba', category:'clothes', title:'جلابة رجالية بالطرز', region:'فاس', era:19, eraLabel:'القرن 19', origin:'فاس العتيقة',
      ai:true, img:'assets/pieces/k2.jpg', hero:false, material:'صوف منسوج باليد', condition:'جيدة',
      fr:{ title:'Djellaba brodée', era:'XIXe siècle', origin:'Médina de Fès', region:'Fès', material:'Laine tissée main', condition:'Bon état', story:'Djellaba en laine écrue, capuche relevée, ouverture brodée de soie brune et or. Le vêtement quotidien des lettrés de Fès.' },
      story:'جلابة من الصوف الأبيض الطبيعي، القب مرفوع للور، والفتحة الأمامية مطرزة بالحرير البني والذهبي. كانت لباس الطلبة والعلماء فـ فاس، وكتبان اليوم على مانيكان كيف كانت كتعلق فـ الدار.' },
    { id:'k3', type:'haik', category:'clothes', title:'حايك صوفي', region:'طنجة', era:19, eraLabel:'القرن 19', origin:'شمال المغرب',
      ai:true, img:'assets/pieces/k3.jpg', hero:false, material:'صوف طبيعي غير مصبوغ', condition:'جيدة',
      fr:{ title:'Haïk de laine', era:'XIXe siècle', origin:'Nord du Maroc', region:'Tanger', material:'Laine naturelle', condition:'Bon état', story:'Grand voile de laine écrue porté par les femmes pour sortir, drapé sur un support de bois comme dans les réserves du musée.' },
      story:'حايك كبير من الصوف غير المصبوغ، كانت المرأة كتلفو على راسها وجسدها ملي كتخرج. معروض هنا مطوي على حامل خشبي، كيف كيتخزن فـ مخازن المتحف.' },
    { id:'k4', type:'belt', category:'clothes', title:'مضمة من المخمل والذهب', region:'فاس', era:19, eraLabel:'القرن 19', origin:'ورشات الطرز، فاس',
      ai:true, img:'assets/pieces/k4.jpg', hero:false, material:'مخمل وخيط ذهبي', condition:'حالة جيدة',
      fr:{ title:'Mudamma velours et or', era:'XIXe siècle', origin:'Ateliers de broderie, Fès', region:'Fès', material:'Velours et fil d’or', condition:'Bon état', story:'Ceinture de mariage en velours cramoisi brodée d’or, enroulée en spirale et fermée par une boucle de laiton.' },
      story:'مضمة العرس: حزام من المخمل الأحمر مطرّز بالخيط الذهبي، كيتلف على الوسط فوق القفطان وكيتشد بالبكل النحاسي. معروضة ملفوفة على شكل حلزون فـ الفيترين.' },
    { id:'k5', type:'babouches', category:'clothes', title:'بلغة جلدية مطرزة', region:'فاس', era:20, eraLabel:'القرن 20', origin:'سوق الجلد، فاس',
      ai:true, img:'assets/pieces/k5.jpg', hero:false, material:'جلد الماعز', condition:'جيدة',
      fr:{ title:'Babouches brodées', era:'XXe siècle', origin:'Souk du cuir, Fès', region:'Fès', material:'Cuir de chèvre', condition:'Bon état', story:'Paire de babouches en cuir jaune moutarde, brodées de fil clair sur le coup de pied, semelle de cuir cousue main.' },
      story:'زوج بلغة من جلد الماعز بلون الخردل، مطرزة بالخيط الفاتح على ظهر الرجل، والنعل مخيط باليد. كتتصنع فـ دباغة فاس وكتلبس فـ الدار والجامع.' },
  ];

  /* أقسام المتحف 3D (ترتيبها فـ الممر) */
  M.SECTIONS = [
    { key:'jewelry', fr:'Bijoux traditionnels',     name:'الحلي التقليدية', items:['j1','j2','j3','j4','j5','p2','m3'] },
    { key:'clothes', fr:'Vêtements',     name:'الألبسة',          items:['k1','k2','k3','k4','k5'] },
    { key:'manuscripts', fr:'Manuscrits', name:'المخطوطات',        items:['m2','x1','q1','q2','q3'] },
    { key:'crafts', fr:'Artisanat',      name:'الصناعة التقليدية', items:['a1','m1','w1','w2','w3'] },
    { key:'historic', fr:'Pièces historiques',    name:'القطع التاريخية',   items:['a2','p3','h1','h2','h3'] },
    { key:'photos', fr:'Photos anciennes',      name:'الصور القديمة',     items:['p1','p5','v1','v2'] }
  ];

  M.REGIONS = { tanger:'طنجة', rabat:'الرباط', fes:'فاس', marrakech:'مراكش', essaouira:'الصويرة', dakhla:'الداخلة' };

  /* متاحف المجتمع (كتبان فـ الصفحة الرئيسية، وأرقام الـ hero كتتحسب منها).
     غادي تتعوض بـ Supabase من بعد. */
  M.COMMUNITY = [
    { id:'c1', name:'متحف الحاج إدريس', fr:'Musée du Hadj Idriss', region:'فاس',     extra:47, cover:'assets/room-1.jpg', avatar:'assets/user-1.jpg' },
    { id:'c2', name:'خزانة سلمى',        fr:'Le cabinet de Salma',  region:'الصويرة', extra:30, cover:'assets/room-2.jpg', avatar:'assets/user-2.jpg' },
    { id:'c3', name:'ذاكرة الأطلس',      fr:'Mémoire de l’Atlas',   region:'ميدلت',   extra:66, cover:'assets/room-3.jpg', avatar:'assets/user-3.jpg' }
  ];
  /* متحف المجتمع: القطع ديالو = القطع اللي فيها museum:'<id>' + extra (قطع إضافية ما مدخلاش بعد فـ M.ARTIFACTS) */
  M.museumItems = id => M.ARTIFACTS.filter(a => a.museum === id);
  M.museumCount = c => M.museumItems(c.id).length + (c.extra || 0);
  M.byId = id => M.ARTIFACTS.find(a => a.id === id);

  /* ───── توحيد + تحقق (باش المقالات الحقيقية ديالك تخدم بلا مشاكل) ─────
     1) قطعة بلا type كتولي 'picture'.
     2) كل قطعة ما كاينة فـ حتى قسم كتتزاد أوتوماتيكيا للقسم اللي key ديالو = category (باش تبان فـ الجولة 3D).
     3) M.validate() كيطبع تحذيرات فـ console إلا كان شي حقل ناقص أو id مكرر. */
  M.ARTIFACTS.forEach(a => { a.type = a.type || 'picture'; });
  (function () {
    const inSec = new Set(); M.SECTIONS.forEach(s => s.items.forEach(i => inSec.add(i)));
    M.ARTIFACTS.forEach(a => { const s = !inSec.has(a.id) && M.SECTIONS.find(x => x.key === a.category); if (s) { s.items.push(a.id); inSec.add(a.id); } });
  })();
  M.validate = function () {
    const ids = new Set(), w = [], mus = new Set((M.COMMUNITY || []).map(c => c.id));
    M.ARTIFACTS.forEach(a => {
      ['id', 'title', 'category', 'region', 'eraLabel', 'img', 'story'].forEach(k => { if (!a[k]) w.push(`${a.id || '?'}: حقل ناقص «${k}»`); });
      if (ids.has(a.id)) w.push(`id مكرر: ${a.id}`); ids.add(a.id);
      if (a.category && !M.CATEGORIES[a.category]) w.push(`${a.id}: category غير معروفة «${a.category}»`);
      if (a.museum && !mus.has(a.museum)) w.push(`${a.id}: museum غير موجود «${a.museum}»`);
      if (a.forSale && !(a.price > 0)) w.push(`${a.id}: forSale بلا price`);
      if (!a.fr) w.push(`${a.id}: ما عندهاش ترجمة fr`);
    });
    w.forEach(x => console.warn('[mathafi data] ' + x)); return w;
  };
  M.validate();
})(window.MATHAFI);
