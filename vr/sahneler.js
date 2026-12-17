/* SANAL TUR — SAHNE AYARLARI
   Her sahne bir model. Koordinatlar modelin kendi metre ölçüsündedir.
   yon / bakis (derece): 0 = modelin +Z yönü, 90 = +X yönü, 180 = -Z, 270 = -X.

   tur: 'gercek' → doğrudan gerçek boyutta "baslangic" noktasında açılır; "alan" kutusunun içinde
                   yürünür (gözlükte yürüme alanınız kadar). B / Y başlangıca döndürür.
        'maket'  → önce küçük maket, tetikle gerçek boyuta ışınlanma (maketOlcek, maketMerkez, duraklar).

   Anıtkabir modelinde:  kuleler Z≈-428 → Aslanlı Yol (+Z yönünde) → Tören Meydanı Z≈-130,
   Mozole meydanın +X tarafında (X≈52…110). Yer seviyesi Y = -33.16.                     */

export const SERGI_ADI = 'Köklü Geçmişten Güçlü Geleceğe';

// Anıtkabir'in üç alanı aynı modeli ve aynı düzeltmeleri kullanır (model bir kez yüklenir).
const ANITKABIR = {
    model: '../modeller/03-anitkabir.glb',
    zeminY: -33.16,                // modelde yerin yüksekliği
    adim: 1.0,                     // gerçek boyutta en fazla bu kadar yükseğe adım atılır (m)
    merdivenler: [],               // modelde merdivenin dik rampa olduğu yerler (gerekirse)
    // Aslanlı Yol'un sonunda modelde basamak yok, 2,5 m'lik dik bir yüzey var.
    // Geçidin (x -30…-10) önüne 15 basamak eklenir: -31,5'ten Tören Meydanı'na (-29,0).
    basamakMalzemesi: 'yol_tas',
    ekBasamaklar: [
      { x1: -29.8, x2: -10.2, zBas: -189.5, derinlik: 0.35, zSon: -183.3, yAlt: -31.5, yUst: -29.01, adet: 15 }
    ],
    // Mozole: modelde Şeref Holü kapısında 4 sütun var, orijinalinde yok → yüzeyleri silinir,
    // alt ve üstlerinde zemin/tavan olmadığı için "yama" ve "tavan" yükseklerinde yama konur.
    kaldir: [
      { ad: 'Kapı sütunu', x1: 57.5, x2: 59.35, y1: -21.4, y2: -2, yama: -21.23, tavan: [-6.6, -2.68], z1: -134.45, z2: -132.65 },
      { ad: 'Kapı sütunu', x1: 57.5, x2: 59.35, y1: -21.4, y2: -2, yama: -21.23, tavan: [-6.6, -2.68], z1: -129.15, z2: -127.35 },
      { ad: 'Kapı sütunu', x1: 61.8, x2: 63.65, y1: -21.4, y2: -2, yama: -21.23, tavan: [-6.6, -2.68], z1: -134.45, z2: -132.65 },
      { ad: 'Kapı sütunu', x1: 61.8, x2: 63.65, y1: -21.4, y2: -2, yama: -21.23, tavan: [-6.6, -2.68], z1: -129.15, z2: -127.35 }
    ],
    // Mozole: Şeref Holü'nün yan duvarlarındaki ayak ve nişler düz duvarla kapatılır.
    duvarMalzemesi: 'ana_trav',
    zeminMalzemesi: 'ana_zemin',
    ekDuvarlar: [
      { ad: 'Şeref Holü sağ duvar', x1: 63.4, x2: 99.0, y1: -21.25, y2: -6.6, z1: -144.9, z2: -139.6 },
      { ad: 'Şeref Holü sol duvar', x1: 63.4, x2: 99.0, y1: -21.25, y2: -6.6, z1: -122.2, z2: -116.8 }
    ],
    maketteGizle: ['zemin'],       // modelin kendi zemini (gerçek boyutta düz yer diski gizlenir)
    karmadaGizle: ['zemin'],       // salonda (karma gerçeklik) gizlenen parçalar
    detaylar: ['seref_holu', 'anitkabir_cevre', 'aslanli_yol_derz', 'aslan_olcek'],   // detaylar.js: Şeref Holü (taş duvar, nişler, meşaleler,
                                   // mermer zemin, tavan, pencere kafesi, lahit, kordonlar); meydanın kilim
                                   // desenli zemini; çevredeki park ağaçları
};

export const SAHNELER = [
  {
    ...ANITKABIR,
    id: 'anitkabir-aslanli-yol',
    ad: 'Anıtkabir – Aslanlı Yol',
    tur: 'gercek',
    alanYazi: 'Gerçek boyut · ≈20 m yürüme',
    bilgi: 'Yolun iki yanında 24 aslan heykeli vardır. İleride Tören Meydanı.',
    baslangic: { x: -19.1, z: -229, bakis: 0 },      // yolun ortası, meydana doğru bakar
    alan: { x1: -31, x2: -7, z1: -230, z2: -209 },     // 2 çift aslan: z -213,7 ve -220,5
    // tabela: başlangıçtaki bilgi panosu (y verilmezse zemine oturur; yon: panonun baktığı yön, derece)
    tabela: { x: -15.5, z: -226.5, yon: 180, ust: 'Anıtkabir', baslik: 'Aslanlı Yol',
      satirlar: ['262 m uzunluğunda tören yolu', 'İki yanında 24 aslan: 24 Oğuz boyu', 'Heykeltıraş: Hüseyin Anka Özkan', 'Mimarlar: Emin Onat · Orhan Arda'] }
  },
  {
    ...ANITKABIR,
    id: 'anitkabir-toren-meydani',
    ad: 'Anıtkabir – Tören Meydanı',
    tur: 'gercek',
    alanYazi: 'Gerçek boyut · ≈20 m yürüme',
    bilgi: 'Resmî törenlerin yapıldığı meydan. Karşıda Mozole, sağda bayrak direği.',
    baslangic: { x: -10, z: -131, bakis: 90 },       // meydanın ortası, Mozole'ye bakar
    alan: { x1: -11, x2: 11, z1: -141, z2: -121 },
    tabela: { x: -7, z: -134.5, yon: -90, ust: 'Anıtkabir', baslik: 'Tören Meydanı',
      satirlar: ['15 bin kişilik tören alanı', 'Zeminde 373 halı ve kilim deseni:', 'siyah, kırmızı, sarı, beyaz traverten', 'Yapım: 1944 – 1953'] }
  },
  {
    ...ANITKABIR,
    id: 'anitkabir-mozole',
    ad: 'Anıtkabir – Mozole',
    tur: 'gercek',
    alanYazi: 'Gerçek boyut · Şeref Holü, lahde kadar',
    bilgi: 'Şeref Holü. Önde sembolik lahit; asıl mezar bunun altındaki odadadır.',
    baslangic: { x: 79, z: -131, bakis: 90, ust: -15 }, // holün ortası, lahde bakar (ust: tavanın altından zemin ara)
    alan: { x1: 78, x2: 99.5, z1: -139.3, z2: -122.5 }, // holün iki duvarı arası, lahit platformuna kadar
    tabela: { x: 81.5, z: -135.2, yon: -90, ust: 'Anıtkabir', baslik: 'Şeref Holü', zeminUst: -15,
      satirlar: ['Sembolik lahit: 40 tonluk', 'tek parça mermer (Osmaniye)', 'Asıl mezar odası yaklaşık 7 m', 'aşağıdadır'] }
  },
  {
    id: 'galata',
    ad: 'Galata Kulesi',
    tur: 'gercek',
    alanYazi: 'Gerçek boyut, ≈67 m',
    model: '../modeller/01-eser-galata.glb',
    modelOlcek: 67,                // model 1 birim yüksekliğinde → 67 m (taban çapı ≈17 m)
    zeminY: 0,
    adim: 1.0,
    detaylar: ['galata_cevre'],    // parke taşı meydan, çevre binalar, sokak lambaları
    bilgi: 'Yukarı bak! Kule yaklaşık 67 m yüksekliğinde.',
    baslangic: { x: 0, z: 16, bakis: 180 },          // kuleden 16 m uzakta, kuleye bakar
    alan: { x1: -12, x2: 12, z1: 4, z2: 26 },
    tabela: { x: 3.2, z: 13.5, yon: 0, ust: 'Eser', baslik: 'Galata Kulesi',
      satirlar: ['Yapım: 1348 · Cenevizliler', 'Yükseklik: yaklaşık 67 m', 'Hezârfen Ahmed Çelebi\'nin buradan', 'uçtuğu anlatılır (rivayet)'] }
  },
  {
    id: 'kaan',
    ad: 'KAAN',
    tur: 'gercek',
    alanYazi: 'Gerçek boyut, döndürülebilir',
    model: '../modeller/01-yeni-kaan-boyali.glb',   // yeniden boyanmış (fotoğraftaki boya şeması)
    modelOlcek: 21.3,              // model boyu 0,984 → ≈21 m
    modelKonum: { y: 1.75 },       // iniş takımlarının üstünde (tekerler bu yüksekliğe göre ölçülür)
    dondur: true,                  // sol çubuk (önizlemede Q/E) uçağı döner tablada döndürür
    zeminY: 0,
    adim: 1.0,
    detaylar: ['kaan_cevre', 'kaan_teker'],   // beton apron, hangar, ışık direkleri, gölge; iniş takımları, döner tabla
    bilgi: 'Milli Muharip Uçak. Sol çubukla döner tablada döndür.',
    baslangic: { x: -19, z: 0, bakis: 90 },          // burnun önünde, uçağa bakar
    alan: { x1: -22, x2: 2, z1: -11, z2: 11 },
    tabela: { x: -16.5, z: 3, yon: -90, ust: 'Yeni teknoloji', baslik: 'KAAN',
      satirlar: ['Milli Muharip Uçak', 'Üretici: TUSAŞ', 'İlk uçuş: 2024', 'Boyu yaklaşık 21 m'] }
  },
  {
    id: 'anka3',
    ad: 'ANKA-3',
    tur: 'gercek',
    alanYazi: 'Gerçek boyut, döndürülebilir',
    model: '../modeller/anka3.glb',
    modelOlcek: 0.0897,            // model kanat açıklığı 146 birim → 13,1 m
    modelKonum: { y: 1.38, z: -5.16 },   // iniş takımları üstünde, merkezlenmiş (burun +z)
    dondur: true,
    zeminY: 0,
    adim: 1.0,
    detaylar: ['anka_cevre', 'anka_ayrinti'],   // apron; boya, turuncu podlar, kırmızı kapak, iniş takımları
    bilgi: 'Uçan kanat insansız savaş uçağı. Sol çubukla döndür.',
    baslangic: { x: 0, z: 14, bakis: 180 },          // burnun önünde, uçağa bakar
    alan: { x1: -11, x2: 11, z1: -6, z2: 16 },
    tabela: { x: 2.6, z: 11.6, yon: 0, ust: 'Yeni teknoloji', baslik: 'ANKA-3',
      satirlar: ['Uçan kanat insansız savaş uçağı', 'Kanat açıklığı 13,1 m · boy 8,9 m', 'İlk uçuş: 28 Aralık 2023', 'Üretici: TUSAŞ'] }
  },
  {
    id: 'altay',
    ad: 'Altay Tankı',
    tur: 'gercek',
    alanYazi: 'Gerçek boyut, döndürülebilir',
    model: '../modeller/altay-boyali.glb',   // yeniden boyanmış: yeşil zemin, kahverengi-siyah lekeler
    modelOlcek: 10.5,              // namlu dahil ≈10,3 m; gövde ≈7,8 m, en ≈4 m
    dondur: true,
    zeminY: 0,
    adim: 1.0,
    detaylar: ['altay_cevre'],     // arazi, palet izleri, tepeler, ağaçlar
    bilgi: 'Ana muharebe tankı. Sol çubukla döndür.',
    baslangic: { x: -7, z: 7, bakis: 135 },          // ön sol çaprazdan tanka bakar
    alan: { x1: -12, x2: 9, z1: -10, z2: 11 },
    tabela: { x: -4.6, z: 6.2, yon: -45, ust: 'Yeni teknoloji', baslik: 'Altay',
      satirlar: ['Ana muharebe tankı · BMC', '65 ton · 120 mm top', 'İlk seri üretim teslimatı:', 'Ekim 2025'] }
  },
  {
    id: 'turksat6a',
    ad: 'Türksat 6A',
    tur: 'gercek',
    ortam: 'uzay',
    alanYazi: 'Uzayda, gerçek boyut',
    model: '../modeller/turksat6a-boyali-vr.glb', // boyalı model; kanatlar ayrı parça (kodla temiz panellerle değiştirilir)
    modelOlcek: 23.5,              // iki 10 m'lik güneş paneli kanadıyla ≈23 m
    dondur: true,
    zeminY: 3.24,                  // uydunun ortası göz hizasında (uzayda süzülürsün)
    adim: 1.0,
    detaylar: ['turksat_uzay'],    // yıldızlar, Dünya, bulutlar, atmosfer, Güneş
    bilgi: 'İlk yerli haberleşme uydusu. Aşağıda Dünya. Sol çubukla döndür.',
    baslangic: { x: 0, z: 16, bakis: 180 },
    alan: { x1: -14, x2: 14, z1: 6, z2: 26 },
    tabela: { x: 3.2, z: 13.6, yon: 0, ust: 'Yeni teknoloji', baslik: 'Türksat 6A',
      satirlar: ['İlk yerli haberleşme uydusu', 'Yörünge: 42° Doğu', '≈4.250 kg · 2 × 10 m güneş paneli', 'TÜBİTAK UZAY · TUSAŞ · ASELSAN'] }
    },
  {
    id: 'haydarpasa',
    maketteGizle: ['zemin'],        // kendi zemini var: genel zemin gizlenir
    ad: 'Haydarpaşa Garı',
    tur: 'gercek',
    alanYazi: 'Peronlarda, gerçek boyut',
    model: '../modeller/06-eser-haydarpasa.glb',
    modelOlcek: 600,               // taban alanı ≈3.800 m²; cephe ≈90 m
    zeminY: 0,
    adim: 1.0,
    ekModeller: [                  // gardaki trenler (burunları binaya bakar)
      { ad: 'karatren', model: '../modeller/06-eski-karatren-boyali.glb', olcek: 12, x: 21, z: -9.9, yon: 90, yukari: 0.27 },
      { ad: 'millitren', model: '../modeller/06-yeni-millitren.glb', olcek: 13, x: 22, z: -3.2, yon: 90, yukari: 0.27 }
    ],
    detaylar: ['gar_cevre'],       // uzayan raylar, katener, rıhtım, deniz, Kadıköy
    bilgi: 'Peronlarda yürü: kara tren ve Milli Elektrikli Tren yan yana.',
    baslangic: { x: 41, z: -6.6, bakis: 270 },
    alan: { x1: 0, x2: 42, z1: -17, z2: 3 },
    tabela: { x: 38, z: -5, yon: 90, ust: 'Raylarda bir asır', baslik: 'Haydarpaşa Garı',
      satirlar: ['Açılış: 19 Ağustos 1908', 'Mimarlar: Otto Ritter · Helmuth Cuno', 'Milli Elektrikli Tren: 160 km/sa', '5 vagonlu set: 324 yolcu'] }
  },
  {
    id: 'haracoglu',
    maketteGizle: ['zemin'],        // kendi zemini var: genel zemin gizlenir
    ad: 'Haraçoğlu Camii ve Türbesi',
    tur: 'gercek',
    alanYazi: 'Avluda, gerçek boyut',
    model: '../modeller/haracoglu.glb',
    modelOlcek: 0.12,              // minare ≈23 m
    zeminY: 0,
    adim: 1.0,
    ekModeller: [
      { ad: 'degirmen', model: '../modeller/haracoglu-degirmen.glb', olcek: 68, x: -44, z: 14, yon: 90, y: 0 },
      { ad: 'milres', model: '../modeller/haracoglu-milres.glb', olcek: 30, x: 70, z: -110, yon: -32, y: 0 }
    ],
    detaylar: ['haracoglu_cevre'], // çayır, dere ve dönen çark, ağaçlar, dönen MİLRES pervanesi
    bilgi: 'İhsangazi, İsalar Mahallesi. Değirmen solda, MİLRES uzakta.',
    baslangic: { x: 0, z: 30, bakis: 180 },
    alan: { x1: -52, x2: 22, z1: 12, z2: 36 },
    tabela: { x: 3, z: 27, yon: 0, ust: 'Çarktan türbine', baslik: 'Haraçoğlu',
      satirlar: ['Cami ve sekizgen türbe · İhsangazi', '1874 salnamesinde: Haraçzâde Dergâhı', 'Su değirmeni: akan suyla un', 'MİLRES: 500 kW millî rüzgâr türbini'] }
  },
  {
    id: 'orhun',
    maketteGizle: ['zemin'],        // kendi zemini var: genel zemin gizlenir
    ad: 'Oktan Füzeye',
    tur: 'gercek',
    alanYazi: 'Orhun Yazıtları · Türk yayı · SOM',
    model: '../modeller/orhun-yazitlar.glb',
    modelOlcek: 22,                // büyük yazıt ≈4 m
    modelKonum: { x: -8 },
    zeminY: 0,
    adim: 1.0,
    ekModeller: [
      { ad: 'yay', model: '../modeller/orhun-yay-ok.glb', olcek: 6.2, x: 0, z: 0, y: 1.62 },
      { ad: 'som', model: '../modeller/orhun-som.glb', olcek: 20.8, x: 8, z: 0, y: 1.34 }
    ],
    detaylar: ['orhun_cevre'],     // bozkır, kaideler, otağlar, bayrak
    bilgi: 'Taştaki ilk yazılardan yerli seyir füzesine.',
    baslangic: { x: 0, z: 9, bakis: 180 },
    alan: { x1: -16, x2: 16, z1: -6, z2: 11 },
    tabela: { x: -2.4, z: 6.5, yon: 0, ust: 'Oktan füzeye', baslik: 'Orhun · Yay · SOM',
      satirlar: ['Orhun Yazıtları: 8. yüzyıl, Göktürk harfleri', 'Türk yayı: ağaç, boynuz, sinir', 'SOM: TÜBİTAK SAGE · ROKETSAN', 'SOM-A menzili 250 km'] }
  },
  {
    id: 'kizilelma',
    ad: 'Kızılelma',
    tur: 'gercek',
    alanYazi: 'Gerçek boyut, döndürülebilir',
    model: '../modeller/kizilelma.glb',
    modelOlcek: 0.0505,            // model boyu 291 birim → ≈14,7 m
    modelKonum: { y: 2.3 },        // iniş takımları üstünde
    dondur: true,
    zeminY: 0,
    adim: 1.0,
    detaylar: ['kizilelma_cevre', 'kizilelma_ayrinti'],   // apron; gri boya, kanopi, yazı, iniş takımları
    bilgi: 'İnsansız savaş uçağı. Sol çubukla döndür.',
    baslangic: { x: 13, z: 0, bakis: 270 },          // burnun önünde
    alan: { x1: -14, x2: 16, z1: -12, z2: 12 },
    tabela: { x: 11, z: 3, yon: 90, ust: 'Yeni teknoloji', baslik: 'Kızılelma',
      satirlar: ['İnsansız savaş uçağı · Baykar', 'İlk uçuş: 14 Aralık 2022', 'Faydalı yük: 1.500 kg', 'Kısa pistli gemiden kalkabilir'] }
  },
  {
    id: 'milden',
    ad: 'MİLDEN',
    tur: 'gercek',
    ortam: 'deniz',
    alanYazi: 'Rıhtımda, gerçek boyut',
    model: '../modeller/milden.glb',
    modelOlcek: 82,                // ≈80 m
    modelKonum: { y: -6.8 },       // su çekimi 6,8 m
    zeminY: 2.5,
    adim: 1.0,
    detaylar: ['milden_cevre'],    // deniz, rıhtım, babalar, halatlar, bayrak
    bilgi: 'Millî denizaltı. Rıhtımda yürü.',
    baslangic: { x: 21, z: 38, bakis: 222 },
    alan: { x1: 7.5, x2: 28, z1: -45, z2: 45 },
    tabela: { x: 18.6, z: 35.2, yon: 42, ust: 'Yeni teknoloji', baslik: 'MİLDEN',
      satirlar: ['Millî Denizaltı · Gölcük Tersanesi', 'İlk kaynak: Ocak 2025', 'Boyu ≈80 m · 2.700 ton', 'Havadan bağımsız tahrik'] }
  },
  {
    id: 'togg',
    maketteGizle: ['zemin'],        // kendi zemini var: genel zemin gizlenir
    ad: 'TOGG T10X',
    tur: 'gercek',
    alanYazi: 'Sergi salonu, döndürülebilir',
    model: '../modeller/togg.glb',
    modelOlcek: 3.924,             // 4.599 mm
    modelKonum: { y: 0.1 },        // döner platformun üstünde
    dondur: true,
    zeminY: 0,
    adim: 1.0,
    detaylar: ['togg_salon'],
    bilgi: 'Türkiye\'nin otomobili. Sol çubukla döndür.',
    baslangic: { x: 0, z: 6.2, bakis: 180 },
    alan: { x1: -20, x2: 20, z1: -20, z2: 20 },
    tabela: { x: 2.8, z: 4.6, yon: 0, ust: 'Kağnıdan TOGG\'a', baslik: 'TOGG T10X',
      satirlar: ['Elektrikli C-SUV', 'Boy 4.599 mm · dingil arası 2.890 mm', 'Satış: Mart 2023', 'Üretim: Gemlik, Bursa'] }
    },
  {
    id: 'kizkulesi',
    ad: 'Kız Kulesi ve Kadırga',
    tur: 'gercek',
    ortam: 'deniz',
    alanYazi: 'Adacıkta, gerçek boyut',
    model: '../modeller/kizkulesi.glb',
    modelOlcek: 32,                // kule ≈30 m
    modelKonum: { y: -0.6 },
    zeminY: 0,
    adim: 1.0,
    ekModeller: [
      { ad: 'kadirga', model: '../modeller/kadirga.glb', olcek: 43, x: -24, z: 50, y: -1.6 },            // ≈42 m, dalgada sallanır
      { ad: 'anadolu', model: '../modeller/tcganadolu.glb', olcek: 235, x: 90, z: 290, y: -7, yon: 90 },    // ≈231 m, açıkta (uzaktan bakılır, yanına gidilmez)
      { ad: 'kadirga2', model: '../modeller/kadirga.glb', olcek: 43, x: 140, z: 245, y: -1.6, yon: 180 },     // boy karşılaştırması: TCG Anadolu'nun yanında
      { ad: 'tb3', model: '../modeller/tb3.glb', olcek: 0.0934, x: 0, z: 0, y: -400 }                          // gizli kalıp: güvertedeki TB3'ler bundan kopyalanır
    ],
    detaylar: ['kizkulesi_cevre'], // deniz, kayalar, iki yakanın silüeti, martılar, gemilerin sallanması
    bilgi: 'Kız Kulesi\'nin adacığında. Önde kadırga; açıkta TCG Anadolu, güvertesinden TB3\'ler kalkıp iniyor.',
    baslangic: { x: 2, z: 6, bakis: 0 },
    alan: { x1: -9, x2: 9, z1: 4.3, z2: 7.6 },        // ön taraça (çatılara çıkılmaz)
    tabela: { x: 6.6, z: 7.2, yon: 200, ust: 'Denizlerde Türk gücü', baslik: 'Kız Kulesi',
      satirlar: ['Üsküdar kıyısına ≈200 m', 'İlk yapı: MÖ 410 (Alkibiades)', 'Kadırga: kürekli Osmanlı savaş gemisi', 'TCG Anadolu: 2023, Sedef Tersanesi'] }
  },
  {
    id: 'sahitopu',
    ad: 'Şahi Topu ve İstanbul Surları',
    tur: 'gercek',
    maketteGizle: ['zemin'],
    alanYazi: 'Top başında, gerçek boyut',
    model: '../modeller/sahitopu.glb',
    modelOlcek: 5.6,               // ≈5,5 m
    modelKonum: { y: 0.25 },       // ahşap platformun üstünde
    zeminY: 0,
    adim: 1.0,
    detaylar: ['sahi_sur'],        // Theodosius surları, ordugâh, atış: alev, duman, gülle, toz, enkaz, ses
    bilgi: '1453 kuşatması. Top 11 saniyede bir surlara ateş eder.',
    baslangic: { x: -3, z: 8, bakis: 105 },
    alan: { x1: -14, x2: 8, z1: -12, z2: 14 },
    tabela: { x: -1.2, z: 11.6, yon: -150, ust: 'Fethin izinde', baslik: 'Şahi Topu',
      satirlar: ['Döken: Macar usta Urban', 'Boyu ≈5,5 m · ağırlığı ≈18 ton', 'Gülle: yüzlerce kiloluk taş', 'İç sur 12 m yüksek, 96 kule'] }
  }
];
