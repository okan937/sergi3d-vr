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
    detaylar: ['seref_holu'],      // detaylar.js: Şeref Holü'nün taş duvarı, nişler, meşaleler, mermer zemin,
                                   // tavan, pencere kafesi, mermer lahit ve kordonlar
};

export const SAHNELER = [
  {
    ...ANITKABIR,
    id: 'anitkabir-aslanli-yol',
    ad: 'Anıtkabir – Aslanlı Yol',
    tur: 'gercek',
    alanYazi: '≈20 m yürüme',
    bilgi: 'Yolun iki yanında 24 aslan heykeli vardır. İleride Tören Meydanı.',
    baslangic: { x: -19.1, z: -229, bakis: 0 },      // yolun ortası, meydana doğru bakar
    alan: { x1: -31, x2: -7, z1: -230, z2: -209 }      // 2 çift aslan: z -213,7 ve -220,5
  },
  {
    ...ANITKABIR,
    id: 'anitkabir-toren-meydani',
    ad: 'Anıtkabir – Tören Meydanı',
    tur: 'gercek',
    alanYazi: '≈20 m yürüme',
    bilgi: 'Resmî törenlerin yapıldığı meydan. Karşıda Mozole, sağda bayrak direği.',
    baslangic: { x: -10, z: -131, bakis: 90 },       // meydanın ortası, Mozole'ye bakar
    alan: { x1: -11, x2: 11, z1: -141, z2: -121 }
  },
  {
    ...ANITKABIR,
    id: 'anitkabir-mozole',
    ad: 'Anıtkabir – Mozole',
    tur: 'gercek',
    alanYazi: 'Şeref Holü, lahde kadar',
    bilgi: 'Şeref Holü. Önde sembolik lahit; asıl mezar bunun altındaki odadadır.',
    baslangic: { x: 79, z: -131, bakis: 90, ust: -15 }, // holün ortası, lahde bakar (ust: tavanın altından zemin ara)
    alan: { x1: 78, x2: 99.5, z1: -139.3, z2: -122.5 }  // holün iki duvarı arası, lahit platformuna kadar
  }
];
