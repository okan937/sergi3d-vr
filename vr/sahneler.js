/* SANAL TUR — SAHNE AYARLARI
   Her sahne bir model. Koordinatlar modelin kendi metre ölçüsündedir.
   yon / bakis (derece): 0 = modelin +Z yönü, 90 = +X yönü, 180 = -Z, 270 = -X.

   Anıtkabir modelinde:  kuleler Z≈-428 → Aslanlı Yol (+Z yönünde) → Tören Meydanı Z≈-130,
   Mozole meydanın +X tarafında (X≈52…110). Yer seviyesi Y = -33.16.                     */

export const SERGI_ADI = 'Köklü Geçmişten Güçlü Geleceğe';

export const SAHNELER = [
  {
    id: 'anitkabir',
    ad: 'Anıtkabir',
    tur: 'maket',                  // maket: küçük ölçekte yürü, tıklanan yere gerçek boyutta ışınlan
    model: '../modeller/03-anitkabir.glb',
    maketOlcek: 1 / 30,            // 1:30 → kompleks yaklaşık 12,5 m × 6 m yer kaplar
    zeminY: -33.16,                // modelde yerin yüksekliği
    maketMerkez: { x: 25, z: -254 },          // kumandayla döndürürken dönme ekseni
    baslangic: { x: -19.1, z: -446, bakis: 0 }, // maket bu nokta ayağının önüne gelecek şekilde açılır
    maketteGizle: ['zemin'],       // maket modunda gizlenen parçalar (node adı)
    karmadaGizle: ['zemin'],       // salonda (karma gerçeklik) gizlenen parçalar
    duraklar: [
      { ad: 'Aslanlı Yol Girişi', x: -19.1, z: -425, yon: 0,
        bilgi: 'İstiklal ve Hürriyet kuleleri arasından Aslanlı Yol başlar.' },
      { ad: 'Aslanlı Yol', x: -19.1, z: -305, yon: 0,
        bilgi: 'Yolun iki yanında 24 aslan heykeli vardır.' },
      { ad: 'Tören Meydanı', x: -45, z: -130, yon: 90,
        bilgi: 'Resmî törenlerin yapıldığı geniş meydan.' },
      { ad: 'Mozole', x: 0, z: -131, yon: 90,
        bilgi: 'Atatürk\'ün sembolik lahdinin bulunduğu Şeref Holü buradadır.' }
    ]
  }
];
