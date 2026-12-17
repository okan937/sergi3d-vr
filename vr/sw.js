// Sanal Tur — hizmet çalışanı: turu ve modelleri gözlüğe kaydeder, internetsiz açılmasını sağlar.
// Kod dosyaları (html, js, css): önce internet (en güncel sürüm), yoksa ya da 3 sn'de yanıt gelmezse kayıtlı kopya.
// Modeller, yazı tipleri, resimler: önce kayıtlı kopya (hızlı), yoksa internetten alınıp kaydedilir.
importScripts('./cevrimdisi.js');
const kanal = new BroadcastChannel('sanaltur');

async function hepsiniKaydet() {
  const c = await caches.open(SURUM);
  let modeller = []; try { modeller = await modelListesi(); } catch (e) {}
  const liste = [...DOSYALAR, ...modeller];
  let tamam = 0;
  for (const yol of liste) {
    try {
      const url = new URL(yol, self.location).href;
      if (!(await c.match(url))) { const y = await fetch(url, { cache: 'no-store' }); if (y.ok) await c.put(url, y); }
      tamam++;
    } catch (e) {}
    kanal.postMessage({ tamam, toplam: liste.length });
  }
  return { tamam, toplam: liste.length };
}

self.addEventListener('install', (e) => { e.waitUntil(hepsiniKaydet()); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const ad of await caches.keys()) if (ad !== SURUM && ad.startsWith('sanaltur-')) await caches.delete(ad);
    await self.clients.claim();
  })());
});
// sayfa "eksikleri tamamla" derse (ör. yeni model eklendiğinde)
self.addEventListener('message', (e) => { if (e.data === 'tamamla') e.waitUntil(hepsiniKaydet()); });

const kodMu = (u) => /\.(html|js|css|webmanifest)$/.test(u.pathname) || u.pathname.endsWith('/');
function zamanAsimi(ms) { return new Promise((_, red) => setTimeout(() => red(new Error('zaman aşımı')), ms)); }

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(SURUM);
    const kayitli = () => c.match(e.request, { ignoreSearch: true }).then((y) => y || (e.request.mode === 'navigate' ? c.match(new URL('./index.html', self.location).href) : undefined));
    if (kodMu(u)) {
      try {
        // tarayıcının kendi önbelleğindeki eski kopyayı değil, sunucudaki güncel dosyayı al
        const istek = e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' });
        const y = await Promise.race([fetch(istek), zamanAsimi(3000)]);
        if (y.ok) c.put(e.request, y.clone());
        return y;
      } catch (err) { const k = await kayitli(); if (k) return k; throw err; }
    }
    const k = await kayitli(); if (k) return k;
    const y = await fetch(e.request);
    if (y.ok) c.put(e.request, y.clone());
    return y;
  })());
});
