// Uzaktan kumanda: gözlük ile telefon/bilgisayar arasında mesajlaşma (MQTT, WebSocket üzerinden).
// İki cihazın da internete bağlı olması yeterli (aynı Wi-Fi gerekmez). Eşleşme 4 haneli "oda kodu" ile.
// Mesajlar herkese açık bir deneme sunucusundan geçer: içinde yalnızca sahne komutları var, kişisel bilgi yok.
import mqtt from './kutuphane/mqtt/mqtt.esm.js';

const VARSAYILAN = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
// adres çubuğunda ?sunucu=wss://... verilirse o kullanılır (kendi sunucunuz ya da deneme için)
const OZEL = (() => { try { return new URLSearchParams(location.search).get('sunucu'); } catch (e) { return null; } })();
const SUNUCULAR = OZEL ? [OZEL] : VARSAYILAN;
const KOK = 'sanaltur-okan937';

// gözlüğün kalıcı oda kodu (ilk açılışta rastgele üretilir)
export function odaKodu() {
  let k = null;
  try { k = localStorage.getItem('sanaltur_kod'); } catch (e) {}
  if (!/^\d{4}$/.test(k || '')) {
    k = String(1000 + Math.floor(Math.random() * 9000));
    try { localStorage.setItem('sanaltur_kod', k); } catch (e) {}
  }
  return k;
}

// rol: 'gozluk' (komut dinler, durum yayınlar) | 'kumanda' (komut yollar, durum dinler)
// olaylar: onDurum(baglandi: bool, sunucu), onMesaj(veri)
export function baglan(kod, rol, { onDurum = () => {}, onMesaj = () => {} } = {}) {
  const komut = `${KOK}/${kod}/komut`, durum = `${KOK}/${kod}/durum`, poz = `${KOK}/${kod}/poz`;
  // gözlük komut dinler; kumanda durum dinler; izleyici (kumanda sayfasındaki görüntü) durum ve bakış (poz) dinler
  const dinle = rol === 'gozluk' ? [komut] : rol === 'izleyici' ? [durum, poz] : [durum];
  let istemci = null, sira = 0, bagli = false, kapali = false, sonDurum = null;

  function dene() {
    if (kapali) return;
    const url = SUNUCULAR[sira % SUNUCULAR.length];
    istemci = mqtt.connect(url, {
      clientId: `${rol}-${kod}-${Math.random().toString(16).slice(2, 8)}`,
      reconnectPeriod: 0, connectTimeout: 7000, keepalive: 30, clean: true
    });
    istemci.on('connect', () => {
      bagli = true; onDurum(true, url);
      istemci.subscribe(dinle, { qos: 0 });
      if (rol === 'gozluk' && sonDurum) yayinla(sonDurum);
    });
    istemci.on('message', (t, m) => { try { onMesaj(JSON.parse(m.toString()), t === poz ? 'poz' : t === durum ? 'durum' : 'komut'); } catch (e) {} });
    const bitti = () => {
      if (!istemci) return;
      const i = istemci; istemci = null; try { i.end(true); } catch (e) {}
      const bagliydi = bagli;
      if (bagli) { bagli = false; onDurum(false, url); }
      if (!bagliydi) sira++;                // bağlanamadıysa öbür sunucuyu dene
      if (!kapali) setTimeout(dene, 2500);
    };
    istemci.on('close', bitti);
    istemci.on('error', bitti);
  }
  function yayinla(veri) {
    if (rol === 'gozluk') sonDurum = veri;
    if (istemci && bagli) istemci.publish(rol === 'gozluk' ? durum : komut, JSON.stringify(veri), { qos: 0, retain: rol === 'gozluk' });
  }
  dene();
  // gözlüğün bakışı: sık gelir, saklanmaz (retain yok)
  const pozYolla = (veri) => { if (istemci && bagli) istemci.publish(poz, JSON.stringify(veri), { qos: 0, retain: false }); };
  // izleyici, gözlükten bakış istemek için komut kanalına "izle" yollar
  const komutYolla = (veri) => { if (istemci && bagli) istemci.publish(komut, JSON.stringify(veri), { qos: 0 }); };
  return { gonder: yayinla, poz: pozYolla, komut: komutYolla, kapat: () => { kapali = true; if (istemci) istemci.end(true); }, bagliMi: () => bagli };
}
