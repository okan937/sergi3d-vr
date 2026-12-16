// Sanal Tur — çevrimdışı paket listesi (hem sw.js hem index.html kullanır).
// Modeller (.glb) buraya yazılmaz: sahneler.js içinden otomatik bulunur.
// Model dosyasının İÇERİĞİNİ aynı adla değiştirirseniz SURUM'u bir artırın (gözlükteki eski kopya yenilensin).
self.SURUM = 'sanaltur-5';
self.DOSYALAR = [
  './', './index.html', './vr.js', './sahneler.js', './detaylar.js', './cevrimdisi.js',
  './manifest.webmanifest', './kumanda.html', './kumanda.js', './kutuphane/mqtt/mqtt.esm.js', './simge-192.png', './simge-512.png',
  './kutuphane/three/three.module.min.js',
  './kutuphane/three/addons/loaders/GLTFLoader.js',
  './kutuphane/three/addons/loaders/RGBELoader.js',
  './kutuphane/three/addons/utils/BufferGeometryUtils.js',
  './kutuphane/three-mesh-bvh/index.module.js',
  '../kutuphane/fontlar.css', '../kutuphane/gunes.hdr',
  './kutuphane/uzay/dunya.jpg', './kutuphane/uzay/dunya_puruz.jpg', './kutuphane/uzay/bulut.jpg',
  ...['cormorant-garamond-latin-500-italic', 'cormorant-garamond-latin-500-normal', 'cormorant-garamond-latin-600-italic',
      'cormorant-garamond-latin-600-normal', 'cormorant-garamond-latin-ext-500-italic', 'cormorant-garamond-latin-ext-500-normal',
      'cormorant-garamond-latin-ext-600-italic', 'cormorant-garamond-latin-ext-600-normal', 'manrope-latin-400-normal',
      'manrope-latin-500-normal', 'manrope-latin-600-normal', 'manrope-latin-700-normal', 'manrope-latin-ext-400-normal',
      'manrope-latin-ext-500-normal', 'manrope-latin-ext-600-normal', 'manrope-latin-ext-700-normal']
    .map((f) => `../kutuphane/fontlar/${f}.woff2`)
];
// sahneler.js metninden '../modeller/....glb' yollarını çıkar
self.modelListesi = async () => {
  const metin = await (await fetch('./sahneler.js', { cache: 'no-store' })).text();
  return [...new Set([...metin.matchAll(/'(\.\.\/modeller\/[^']+\.glb)'/g)].map((m) => m[1]))];
};
