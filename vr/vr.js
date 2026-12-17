// Sanal Tur — Meta Quest (WebXR) + bilgisayar önizlemesi
import * as THREE from 'three';
import { GLTFLoader } from './kutuphane/three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from './kutuphane/three/addons/loaders/RGBELoader.js';
import { SAHNELER, SERGI_ADI } from './sahneler.js';
import { DETAYLAR, gokKubbe, tabela } from './detaylar.js';
import { computeBoundsTree, acceleratedRaycast } from './kutuphane/three-mesh-bvh/index.module.js';

// büyük modelde ışın testlerini hızlandırır (zemin takibi her karede ışın atar)
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const $ = (id) => document.getElementById(id);
const Y = new THREE.Vector3(0, 1, 0);
const DERECE = Math.PI / 180;

// ---------- temel kurulum ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const GOK = new THREE.Color(0xa9cbe3);
const UZAY = new THREE.Color(0x000000);
scene.background = GOK;
scene.fog = new THREE.Fog(GOK, 400, 2200);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 4000);
camera.position.set(0, 1.6, 0);
scene.add(camera);

const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7b62, 1.1);
scene.add(hemi);
const gunes = new THREE.DirectionalLight(0xfff1dc, 1.6);
gunes.position.set(-0.5, 1, 0.35);
scene.add(gunes);

new RGBELoader().load('../kutuphane/gunes.hdr', (hdr) => {
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(hdr).texture;
  scene.environmentIntensity = 0.6;
  hdr.dispose(); pm.dispose();
}, undefined, () => {});

// ufka doğru açılan gökyüzü (kameranın etrafında durur)
const gok = gokKubbe();
scene.add(gok);

// maket modunda ve sahnenin kendi zemini yokken görünen geniş zemin
const yer = new THREE.Mesh(new THREE.CircleGeometry(2500, 64), new THREE.MeshLambertMaterial({ color: 0x8f8b7c }));
yer.rotation.x = -Math.PI / 2;
scene.add(yer);

// sahne modelleri bu grubun içinde; ölçek/döndürme/taşıma hep bu grupla yapılır
const dunya = new THREE.Group();
scene.add(dunya);

// ---------- karartma (ışınlanırken) ----------
const karartma = new THREE.Mesh(
  new THREE.SphereGeometry(0.3, 16, 12),
  new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false })
);
karartma.renderOrder = 999;
camera.add(karartma);
let karartmaHedef = 0, karartmaBitti = null;
function karart(hedef) { karartmaHedef = hedef; return new Promise((r) => (karartmaBitti = r)); }

// ---------- yazı panelleri (canvas) ----------
function yaziPaneli(genislikM, yukseklikM, px = 1024) {
  const c = document.createElement('canvas');
  c.width = px; c.height = Math.round(px * yukseklikM / genislikM);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(genislikM, yukseklikM),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, fog: false }));
  m.renderOrder = 900;
  m.yaz = (baslik, satirlar = [], ust = '') => {
    const g = c.getContext('2d'), W = c.width, H = c.height;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(14,12,10,0.86)'; yuvarlak(g, 0, 0, W, H, 28); g.fill();
    g.strokeStyle = '#c9a96e'; g.lineWidth = 4; yuvarlak(g, 2, 2, W - 4, H - 4, 26); g.stroke();
    let y = 22;
    if (ust) { g.fillStyle = '#c9a96e'; g.font = '600 34px sans-serif'; g.fillText(ust.toUpperCase(), 40, y + 34); y += 52; }
    g.fillStyle = '#f3ece0'; g.font = 'bold 64px serif'; g.fillText(baslik, 40, y + 62); y += 90;
    g.font = '40px sans-serif'; g.fillStyle = '#ddd2bf';
    for (const s of satirlar) for (const parca of sar(g, s, W - 80)) { g.fillText(parca, 40, y + 40); y += 52; }
    tex.needsUpdate = true;
  };
  return m;
}
function yuvarlak(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function sar(g, metin, en) {
  const kelimeler = metin.split(' '), out = []; let s = '';
  for (const k of kelimeler) { const t = s ? s + ' ' + k : k; if (g.measureText(t).width > en && s) { out.push(s); s = k; } else s = t; }
  if (s) out.push(s); return out;
}

// bilekteki yardım paneli (sol kumanda) ve önde beliren başlık
const bilek = yaziPaneli(0.24, 0.17);
bilek.position.set(0, 0.06, 0.06); bilek.rotation.x = -1.0;
const baslikPanel = yaziPaneli(1.2, 0.45);
baslikPanel.visible = false; baslikPanel.renderOrder = 1000;
scene.add(baslikPanel);
let baslikSure = 0;

// ---------- durum ----------
let sahne = null;         // seçili sahne ayarı
let model = null;         // yüklenen glTF sahnesi
let mod = 'maket';        // 'maket' | 'gercek'
let durakNo = -1;
let karma = false;        // salonda (passthrough) mı
let yerlesBekle = 0;      // oturum açılınca kaç kare sonra maket yerleşsin
let onizleme = false;

// ---------- yardımcılar: kullanıcının ayağı ve bakışı ----------
const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
function bakisKamerasi() { return renderer.xr.isPresenting ? renderer.xr.getCamera() : camera; }
// ayakY: gerçek boyutta "ayağın" dünyadaki yüksekliği. Gözlükte sahne başında göz yüksekliği ölçülür ve
// ayak, gözün GOZ_BOYU metre altına konur: oturan, kısa ya da gözlüğün zemin ayarı yanlış olan ziyaretçi de
// sahneyi ayakta duran bir yetişkinin gözünden görür (eğilip doğrulmak yine işler).
const GOZ_BOYU = 1.62;
let ayakY = 0;
function ayak() { const p = new THREE.Vector3(); bakisKamerasi().getWorldPosition(p); p.y = ayakY; return p; }
function gozOlc() {
  if (!renderer.xr.isPresenting || karma) { ayakY = 0; return; }
  const g = bakisKamerasi().getWorldPosition(new THREE.Vector3()).y;
  ayakY = g > 0.3 ? g - GOZ_BOYU : 0;            // ölçüm anlamsızsa (izleme yok) dokunma
}
function ileri() {
  const d = new THREE.Vector3(0, 0, -1).applyQuaternion(bakisKamerasi().getWorldQuaternion(_q));
  d.y = 0; if (d.lengthSq() < 1e-6) d.set(0, 0, -1); return d.normalize();
}
const aci = (v) => Math.atan2(v.x, v.z);           // yatay vektörün açısı
const yonVektor = (derece) => new THREE.Vector3(Math.sin(derece * DERECE), 0, Math.cos(derece * DERECE));

// model içindeki p noktası (model metresi) dünyada F noktasına gelsin
function dunyaKur(olcek, yaw, p, F) {
  dunya.scale.setScalar(olcek);
  dunya.rotation.set(0, yaw, 0);
  dunya.updateMatrix();
  const ofset = p.clone().multiplyScalar(olcek).applyAxisAngle(Y, yaw);
  dunya.position.copy(F).sub(ofset);
  dunya.updateMatrixWorld(true);
}
// dünyayı, dünya koordinatındaki bir nokta etrafında döndür
function etrafindaDondur(merkez, a) {
  dunya.position.sub(merkez).applyAxisAngle(Y, a).add(merkez);
  dunya.rotation.y += a;
  dunya.updateMatrixWorld(true);
}

function gorunurlukAyarla() {
  if (!model) return;
  hedefListe = null;
  const gizle = new Set([...(mod === 'maket' ? sahne.maketteGizle || [] : []), ...(karma ? sahne.karmadaGizle || [] : [])]);
  (model.userData.icerik || model).children.forEach((o) => (o.visible = !gizle.has(o.name)));
  // VR'da maket modunda düz zemin; gerçek boyutta modelin kendi zemini (yoksa yine düz zemin)
  const kendiZemini = (sahne.maketteGizle || []).some((n) => model.getObjectByName(n));
  // ortam: 'uzay' (yer, gök ve sis yok; karanlık, güçlü güneş) · 'deniz' (düz yer yok, sahnenin denizi var)
  const ortam = sahne.ortam || 'kara', uzay = ortam === 'uzay';
  yer.visible = !karma && ortam === 'kara' && (mod === 'maket' || !kendiZemini);
  scene.background = karma ? null : (uzay ? UZAY : GOK);
  gok.visible = !karma && !uzay;
  scene.fog = karma || uzay ? null : scene.fog || new THREE.Fog(GOK, 400, 2200);
  if (scene.fog) scene.fog.near = mod === 'maket' ? 60 : 400;
  hemi.intensity = uzay ? 0.3 : 1.1;
  gunes.intensity = uzay ? 3.2 : 1.6;
}

// ---------- ışın testi ----------
const ray = new THREE.Raycaster();
let hedefListe = null;   // görünürlük değişince yeniden kurulur
function hedefler() {
  if (!hedefListe) { hedefListe = []; model.traverse((o) => { if (o.isMesh && gorunurZincir(o) && !carpmaz(o)) hedefListe.push(o); }); }
  return hedefListe;
}
// ışının değdiği ilk "basılabilir" yüzey (yukarı bakan); duvar ve tavan alt yüzleri atlanır.
// esik: yüzey normalinin en az dikliği (0.5 ≈ 60°'ye kadar eğim)
const _n = new THREE.Vector3();
function ustYuzey(isabetler, esik = 0.5) {
  for (const h of isabetler) {
    if (!h.face) return h;
    _n.copy(h.face.normal).transformDirection(h.object.matrixWorld);
    if (_n.y > esik) return h;
  }
  return null;
}
// kodla eklenen ayrıntılar (meşale, kordon…) ışın testine girmez
function carpmaz(o) { for (let x = o; x; x = x.parent) if (x.userData.carpmaz) return true; return false; }
function gorunurZincir(o) { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; }

// model içinde (x,z) noktasında, ustY'den aşağı bakınca ilk yüzeyin yüksekliği (model metresi)
function zeminBul(x, z, ustY) {
  const o = dunya.localToWorld(new THREE.Vector3(x, ustY, z));
  ray.set(o, new THREE.Vector3(0, -1, 0));
  ray.far = (ustY - sahne.zeminY + 5) * dunya.scale.x;
  const h = ustYuzey(ray.intersectObjects(hedefler(), false));
  return h ? dunya.worldToLocal(h.point.clone()).y : sahne.zeminY;
}

// ---------- gerçek boyutta zemin takibi ve duvar ----------
// Ayağın altındaki zemin her karede bulunur; dünya yumuşakça yukarı/aşağı kaydırılır.
// En fazla "adim" metre yukarı çıkılır (merdiven basamağı); daha yüksek yerler duvar sayılır.
// sahne.merdivenler: modelde merdivenin dik bir rampa/blok olduğu yerler; orada daha yüksek adım
// ve dik yüzeyler (≈85°'ye kadar) zemin sayılır.
function bolge(x, z) {
  for (const m of sahne.merdivenler || []) if (x >= m.x1 && x <= m.x2 && z >= m.z1 && z <= m.z2) return { adim: m.adim, esik: 0.08, ust: m.ust };
  return { adim: sahne.adim || 1, esik: 0.5, ust: Infinity };
}
const ORNEK = [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]];   // ince yarıklara düşmemek için
const _asagi = new THREE.Vector3(0, -1, 0), _o = new THREE.Vector3();
function zeminTakip(dt) {
  if (mod !== 'gercek' || mesgul || !model) return;
  const a = dunya.worldToLocal(ayak());          // a.y: şu an üstünde durulan yükseklik (model metresi)
  const { adim: s, esik, ust } = bolge(a.x, a.z);
  let en = -Infinity;
  for (const [dx, dz] of ORNEK) {
    dunya.localToWorld(_o.set(a.x + dx, a.y + s, a.z + dz));
    ray.set(_o, _asagi); ray.far = s + 40;
    const h = ustYuzey(ray.intersectObjects(hedefler(), false), esik);
    if (h) en = Math.max(en, dunya.worldToLocal(h.point.clone()).y);
  }
  if (en === -Infinity) return;                    // altında yüzey yok: yüksekliği koru
  en = Math.min(en, ust);                          // merdiven bölgesinde duvara tırmanmayı önler
  const fark = en - a.y;
  if (Math.abs(fark) < 0.003) return;
  dunya.position.y -= fark * Math.min(1, dt * 10);
  dunya.updateMatrixWorld(true);
}
// önizlemede W/S ile yürürken önde duvar var mı? Varsa duvarın yatay normalini döndürür.
const _duvarN = new THREE.Vector3();
function engel(yon, mesafe) {
  if (mod !== 'gercek') return null;
  const a = dunya.worldToLocal(ayak());
  const h = bolge(a.x, a.z).adim + 0.1;           // basamaktan yüksek ilk nokta
  for (const y of h >= 1.5 ? [h] : [h, 1.5]) {
    _o.copy(ayak()); _o.y = y;
    ray.set(_o, yon); ray.far = mesafe + 0.35;
    const isabet = ray.intersectObjects(hedefler(), false)[0];
    if (isabet) {
      _duvarN.copy(isabet.face.normal).transformDirection(isabet.object.matrixWorld); _duvarN.y = 0;
      if (_duvarN.lengthSq() < 1e-6) _duvarN.copy(yon).negate();
      return _duvarN.normalize();
    }
  }
  return null;
}
// v (dünya, yatay) kadar yürü; önde duvar varsa duvar boyunca kay (kürsü, sütun etrafından dolaşmak için)
function yuru(v) {
  const boy = v.length(); if (boy < 1e-6) return;
  const n = engel(v.clone().divideScalar(boy), boy);
  if (!n) { camera.position.add(v); return; }
  const kay = v.clone().addScaledVector(n, -v.dot(n));
  const kb = kay.length();
  if (kb > boy * 0.05 && !engel(kay.clone().divideScalar(kb), kb)) camera.position.add(kay);
}

// ---------- model düzeltmeleri (sahneler.js'ten) ----------
// modeldeki bir parçanın malzemesini al (eklenen basamak/duvar aynı taş görünsün)
function malzeme(ad) {
  let mat = null;
  const kaynak = model.getObjectByName(ad || '');
  if (kaynak) kaynak.traverse((o) => { if (!mat && o.isMesh) mat = o.material; });
  return mat || new THREE.MeshStandardMaterial({ color: 0xd3c7aa, roughness: 0.85 });
}

// sahne.kaldir: kutunun tamamen içinde kalan dik yüzeyleri siler (orijinalde olmayan sütunlar).
// Yatay yüzeyler (zemin, tavan) silinmez; böylece yerde/tavanda delik kalmaz.
function parcaKaldir() {
  const kutular = (sahne.kaldir || []).map((b) => new THREE.Box3(new THREE.Vector3(b.x1, b.y1, b.z1), new THREE.Vector3(b.x2, b.y2, b.z2)));
  if (!kutular.length) return;
  model.updateMatrixWorld(true);
  const ters = model.matrixWorld.clone().invert(), m = new THREE.Matrix4(), gk = new THREE.Box3();
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], n = new THREE.Vector3(), e = new THREE.Vector3();
  model.traverse((o) => {
    if (!o.isMesh) return;
    m.multiplyMatrices(ters, o.matrixWorld);
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
    gk.copy(g.boundingBox).applyMatrix4(m);
    const ilgili = kutular.filter((k) => k.intersectsBox(gk)); if (!ilgili.length) return;
    const pos = g.attributes.position, idx = g.index ? g.index.array : null, say = idx ? idx.length : pos.count;
    const yeni = []; let silinen = 0;
    for (let t = 0; t < say; t += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, idx ? idx[t + k] : t + k).applyMatrix4(m);
      n.subVectors(v[1], v[0]).cross(e.subVectors(v[2], v[0])).normalize();
      const sil = Math.abs(n.y) < 0.9 && ilgili.some((k) => k.containsPoint(v[0]) && k.containsPoint(v[1]) && k.containsPoint(v[2]));
      if (sil) silinen++; else for (let k = 0; k < 3; k++) yeni.push(idx ? idx[t + k] : t + k);
    }
    if (silinen) g.setIndex(yeni);
  });
}

// sahne.ekDuvarlar: düz duvar kutuları (girintili/çıkıntılı duvarları kapatmak için)
// sahne.kaldir içinde "yama" yüksekliği verilen kutuların altına zemin yaması, "tavan" verilenlerin
// üstüne tavan yaması konur (model zemini/tavanı silinen sütunların altına/üstüne uzanmıyorsa delik kalmasın).
function kutu(b, y1, y2, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(b.x2 - b.x1, y2 - y1, b.z2 - b.z1), mat);
  m.position.set((b.x1 + b.x2) / 2, (y1 + y2) / 2, (b.z1 + b.z2) / 2);
  return m;
}
function duvarEkle() {
  const grup = new THREE.Group(); grup.name = 'ek_duvar';
  const dMat = malzeme(sahne.duvarMalzemesi);
  for (const b of sahne.ekDuvarlar || []) grup.add(kutu(b, b.y1, b.y2, dMat));
  const zMat = malzeme(sahne.zeminMalzemesi);
  for (const b of sahne.kaldir || []) {
    if (b.yama != null) grup.add(kutu(b, b.yama - 0.2, b.yama + 0.004, zMat));
    if (b.tavan) grup.add(kutu(b, b.tavan[0] - 0.004, b.tavan[1] + 0.004, dMat));   // [alt yüz, üst yüz]
  }
  if (grup.children.length) model.add(grup);
}

// Modelde merdivenin dik bir blok olarak geldiği yerlere gerçek basamaklar ekler (sahne.ekBasamaklar).
// Basamaklar +Z yönünde yükselir; her basamak zSon'a kadar uzanan bir kutudur (üst üste binerler).
function basamakEkle() {
  const liste = sahne.ekBasamaklar || [];
  if (!liste.length) return;
  const mat = malzeme(sahne.basamakMalzemesi);
  const grup = new THREE.Group(); grup.name = 'ek_basamak';
  for (const b of liste) {
    const h = (b.yUst - b.yAlt) / b.adet, en = b.x2 - b.x1;
    for (let i = 0; i < b.adet; i++) {
      const ust = b.yAlt + (i + 1) * h, alt = b.yAlt - 0.3, z0 = b.zBas + i * b.derinlik;
      const kutu = new THREE.Mesh(new THREE.BoxGeometry(en, ust - alt, b.zSon - z0), mat);
      kutu.position.set((b.x1 + b.x2) / 2, (ust + alt) / 2, (z0 + b.zSon) / 2);
      grup.add(kutu);
    }
  }
  model.add(grup);
}

// ---------- modlar ----------
function maketKur() {
  mod = 'maket'; durakNo = -1; ayakY = 0; gorunurlukAyarla();
  const b = sahne.baslangic;
  const F = ayak().addScaledVector(ileri(), 0.5); F.y = 0.01;
  const yaw = aci(ileri()) - aci(yonVektor(b.bakis));
  dunyaKur(sahne.maketOlcek, yaw, new THREE.Vector3(b.x, sahne.zeminY, b.z), F);
  bilgiGoster(sahne.ad, ['Maketin etrafında yürü.', 'Tetik: o noktaya gerçek boyutta git', 'Çubuk: maketi döndür', 'A / X: duraklar'], 'Maket 1:' + Math.round(1 / sahne.maketOlcek));
}

// gerçek boyut sahnesi: başlangıç noktasına, bakış yönüne çevrilmiş olarak yerleş
function gercekBaslat() {
  const b = sahne.baslangic;
  mod = 'gercek'; durakNo = -1; gozOlc(); gorunurlukAyarla();
  const y = zeminBul(b.x, b.z, b.ust ?? sahne.zeminY + 8);
  gercekYerles(new THREE.Vector3(b.x, y, b.z), aci(ileri()) - aci(yonVektor(b.bakis)));
  bilgiGoster(sahne.ad, [sahne.bilgi || 'Yürüyerek gez.', ...(sahne.dondur ? ['Sol çubuk: modeli döndür'] : []), 'B / Y: başlangıca dön · basılı tut: sahne menüsü'], 'Gerçek boyut');
  durumYolla();
}
function baslat() { if (sahne.tur === 'maket') maketKur(); else gercekBaslat(); }

// yürüme alanı (sahne.alan, model metresi): p bu kutunun içinde mi?
function alanda(p) {
  const a = sahne.alan;
  return !a || (p.x >= a.x1 && p.x <= a.x2 && p.z >= a.z1 && p.z <= a.z2);
}
// önizlemede alanın dışına çıkılmasın: ayak dışarıdaysa kenara geri çek (kenar boyunca kayar)
function alandaTut() {
  const a = sahne.alan; if (!a || mod !== 'gercek') return;
  const p = dunya.worldToLocal(ayak()), q = p.clone();
  q.x = THREE.MathUtils.clamp(q.x, a.x1, a.x2); q.z = THREE.MathUtils.clamp(q.z, a.z1, a.z2);
  if (q.equals(p)) return;
  camera.position.add(dunya.localToWorld(q).sub(dunya.localToWorld(p)).setY(0));
}

function gercekYerles(p, yaw) {
  mod = 'gercek'; gorunurlukAyarla();
  dunyaKur(1, yaw, p, ayak());
}

let mesgul = false;
async function durakGit(i) {
  if (mesgul) return; mesgul = true;
  const d = sahne.duraklar[i];
  await karart(1);
  mod = 'gercek'; gorunurlukAyarla();
  const y = zeminBul(d.x, d.z, d.ust ?? sahne.zeminY + 8);   // ust: kapalı yerlerde tavanın altından ara
  gercekYerles(new THREE.Vector3(d.x, y, d.z), aci(ileri()) - aci(yonVektor(d.yon)));
  durakNo = i;
  bilgiGoster(d.ad, [d.bilgi], `Durak ${i + 1} / ${sahne.duraklar.length}`);
  await karart(0); mesgul = false;
}

async function maketeDon() { if (mesgul || !model) return; mesgul = true; await karart(1); baslat(); await karart(0); mesgul = false; }

// tetik: ışının değdiği yere git (maketteyken gerçek boyuta geçerek)
async function isinla(origin, dir) {
  if (!model || mesgul) return;
  ray.set(origin, dir); ray.far = Infinity;
  const h = ray.intersectObjects(hedefler(), false)[0];
  if (!h) return;
  const p = dunya.worldToLocal(h.point.clone());
  if (!alanda(p)) return;                 // yürüme alanının dışına ışınlanılmaz
  const tersQ = dunya.quaternion.clone().invert();
  const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld).applyQuaternion(tersQ) : Y.clone();
  const isinYonu = dir.clone().applyQuaternion(tersQ); isinYonu.y = 0; isinYonu.normalize();
  const yaw = dunya.rotation.y;

  mesgul = true;
  await karart(1);
  if (mod !== 'gercek') gozOlc();
  mod = 'gercek'; gorunurlukAyarla();
  const ESIK = sahne.zeminY + 8;          // bundan yüksek yüzeylere çıkılmaz (çatı, kule tepesi)
  let c = p.clone();
  if (n.y < 0.6) c.addScaledVector(isinYonu, -1.2);   // duvara tıklandı: biraz geri çekil
  let y = n.y < 0.6 ? zeminBul(c.x, c.z, p.y + 0.5) : p.y;
  for (let k = 0; y > ESIK && k < 25; k++) { c.addScaledVector(isinYonu, -3); y = zeminBul(c.x, c.z, ESIK + 40); }
  if (y > ESIK) y = sahne.zeminY;
  c.y = y;
  dunyaKur(1, yaw, c, ayak());
  durakNo = -1;
  bilgiGoster(sahne.ad, ['Gerçek boyut', 'Tetik: gitmek istediğin yeri göster', 'A / X: sonraki durak   B / Y: maket'], 'Gerçek boyut');
  await karart(0); mesgul = false;
}

function bilgiGoster(baslik, satirlar, ust) {
  bilek.yaz(baslik, satirlar, ust);
  baslikPanel.yaz(baslik, satirlar.slice(0, 1), ust);
  const F = bakisKamerasi().getWorldPosition(new THREE.Vector3());
  baslikPanel.position.copy(F).addScaledVector(ileri(), 2.2); baslikPanel.position.y = F.y - 0.55;
  baslikPanel.lookAt(F);
  baslikPanel.visible = true; baslikPanel.material.opacity = 1; baslikSure = 5;
}

function sonrakiDurak() { if (sahne.duraklar && sahne.duraklar.length) durakGit((durakNo + 1) % sahne.duraklar.length); }

// ---------- VR içinde sahne menüsü (B/Y basılı tut) ----------
const MENU_SUTUN = 2, MENU_SATIR_H = 86, MENU_UST = 150;
const vrMenuTuval = document.createElement('canvas');
vrMenuTuval.width = 1024;
vrMenuTuval.height = MENU_UST + Math.ceil(SAHNELER.length / MENU_SUTUN) * MENU_SATIR_H + 130;
const vrMenuDoku = new THREE.CanvasTexture(vrMenuTuval); vrMenuDoku.colorSpace = THREE.SRGBColorSpace;
const vrMenu = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3 * vrMenuTuval.height / 1024),
  new THREE.MeshBasicMaterial({ map: vrMenuDoku, transparent: true, depthTest: false, fog: false }));
vrMenu.renderOrder = 1001; vrMenu.visible = false; scene.add(vrMenu);
function vrMenuDugmeler() {      // [x, y, w, h, eylem] (tuval pikseli)
  const l = [], w = (1024 - 60 - 20) / MENU_SUTUN;
  SAHNELER.forEach((s, i) => l.push([30 + (i % MENU_SUTUN) * (w + 20), MENU_UST + Math.floor(i / MENU_SUTUN) * MENU_SATIR_H, w, MENU_SATIR_H - 16, i]));
  const y = vrMenuTuval.height - 110;
  l.push([30, y, 472, 80, 'kapat'], [522, y, 472, 80, 'cik']);
  return l;
}
function vrMenuCiz() {
  const g = vrMenuTuval.getContext('2d'), W = vrMenuTuval.width, H = vrMenuTuval.height;
  g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(14,12,10,0.94)'; yuvarlak(g, 0, 0, W, H, 30); g.fill();
  g.strokeStyle = '#c9a96e'; g.lineWidth = 4; yuvarlak(g, 2, 2, W - 4, H - 4, 28); g.stroke();
  g.fillStyle = '#c9a96e'; g.font = '600 30px sans-serif'; g.fillText('SAHNE SEÇ', 34, 56);
  g.fillStyle = '#f3ece0'; g.font = 'bold 50px serif'; g.fillText(SERGI_ADI || 'Sanal Tur', 34, 112);
  for (const [x, y, w, h, e] of vrMenuDugmeler()) {
    const secili = typeof e === 'number' && SAHNELER[e] === sahne;
    g.fillStyle = secili ? 'rgba(201,169,110,0.35)' : (e === 'cik' ? 'rgba(120,40,30,0.55)' : 'rgba(255,255,255,0.07)');
    yuvarlak(g, x, y, w, h, 14); g.fill();
    g.strokeStyle = secili ? '#c9a96e' : '#5a4a30'; g.lineWidth = 2; yuvarlak(g, x, y, w, h, 14); g.stroke();
    g.fillStyle = '#f3ece0'; g.font = (typeof e === 'number' ? '600 34px' : 'bold 34px') + ' sans-serif';
    const yazi = typeof e === 'number' ? SAHNELER[e].ad : (e === 'kapat' ? 'Kapat' : 'Gözlükten çık (ana menü)');
    let t = yazi; while (g.measureText(t).width > w - 36 && t.length > 4) t = t.slice(0, -2);
    if (t !== yazi) t = t.slice(0, -1) + '…';
    g.fillText(t, x + 18, y + h / 2 + 12);
  }
  vrMenuDoku.needsUpdate = true;
}
function vrMenuAc() {
  vrMenuCiz();
  const F = bakisKamerasi().getWorldPosition(new THREE.Vector3());
  vrMenu.position.copy(F).addScaledVector(ileri(), 1.5); vrMenu.position.y = F.y - 0.15;
  vrMenu.lookAt(F.x, vrMenu.position.y, F.z);
  vrMenu.visible = true;
}
function vrMenuKapat() { vrMenu.visible = false; }
function vrMenuTikla(o, d) {
  const r = new THREE.Raycaster(o, d); const h = r.intersectObject(vrMenu)[0];
  if (!h) { vrMenuKapat(); return; }                   // menünün dışına tetik: kapat
  const px = h.uv.x * vrMenuTuval.width, py = (1 - h.uv.y) * vrMenuTuval.height;
  for (const [x, y, w, hh, e] of vrMenuDugmeler()) {
    if (px < x || px > x + w || py < y || py > y + hh) continue;
    vrMenuKapat();
    if (e === 'kapat') return;
    if (e === 'cik') { const ss = renderer.xr.getSession(); if (ss) ss.end(); return; }
    sahneAc(e);
    return;
  }
}

// Sahne değiştir: menüde seçer; gözlükteyken kararıp yeni sahneyi yükler ve başlatır (uzaktan kumanda da bunu kullanır)
let vrBaslatBekle = false;
async function sahneAc(i) {
  if (i < 0 || i >= SAHNELER.length) return;
  seciliNo = i; menuCiz();
  if (renderer.xr.isPresenting) {
    if (mesgul) return;
    mesgul = true;
    baslikPanel.yaz(SAHNELER[i].ad, ['Yükleniyor…'], 'Sıradaki sahne');
    const F = bakisKamerasi().getWorldPosition(new THREE.Vector3());
    baslikPanel.position.copy(F).addScaledVector(ileri(), 2.2); baslikPanel.position.y = F.y - 0.1; baslikPanel.lookAt(F);
    baslikPanel.visible = true; baslikPanel.material.opacity = 1; baslikSure = 60;
    await karart(1);
    vrBaslatBekle = true;
    sahneYukle(i, true);                      // hazır olunca döngü başlatır ve aydınlatır
  } else if (onizleme) {
    vrBaslatBekle = true; sahneYukle(i, true);
  } else sahneYukle(i);
  durumYolla();
}
async function vrSahneBaslat() {
  vrBaslatBekle = false;
  if (onizleme && !renderer.xr.isPresenting) {
    camera.position.set(0, 1.6, 0); yawK = 0; pitchK = sahne.tur === 'maket' ? -0.35 : -0.05;
    camera.rotation.set(pitchK, yawK, 0, 'YXZ'); camera.updateMatrixWorld(true);
    baslat(); mesgul = false; return;
  }
  baslat();
  await karart(0); mesgul = false;
}

// ---------- uzaktan kumanda (telefon/bilgisayar: kumanda.html) ----------
let kumanda = null;
const KOD = (() => { try { return localStorage.getItem('sanaltur_kod'); } catch (e) { return null; } })();
function durumYolla() {
  if (!kumanda || IZLE) return;
  kumanda.gonder({ sahne: sahne ? sahne.id : null, vr: renderer.xr.isPresenting, onizleme, mod, durak: durakNo,
    duraklar: (sahne && sahne.duraklar || []).length, dondur: !!(sahne && sahne.dondur), zaman: Date.now() });
}
function komutAl(k) {
  if (!k || !k.tip) return;
  if (k.tip === 'sahne') { const i = SAHNELER.findIndex((s) => s.id === k.id); if (i >= 0) sahneAc(i); }
  else if (k.tip === 'basa') maketeDon();
  else if (k.tip === 'durak') sonrakiDurak();
  else if (k.tip === 'dondur' && sahne && sahne.dondur) modelDondur((k.derece || 0) * DERECE);
  else if (k.tip === 'sor') durumYolla();
  else if (k.tip === 'izle') izleyiciSon = performance.now();     // biri kumanda sayfasından görüntüyü izliyor
}
// ---- görüntü yansıtma: gözlük baktığı yeri (sahneye göre konum + yön) saniyede 10 kez yollar;
// kumanda sayfasındaki izleyici aynı sahneyi o bakıştan kendisi çizer. Yalnızca izleyen varken yollanır.
let izleyiciSon = -1e9, pozSon = 0;
const _pp = new THREE.Vector3(), _pq = new THREE.Quaternion(), _dq = new THREE.Quaternion();
function pozYolla(zaman) {
  if (!kumanda || !model || zaman - izleyiciSon > 9000 || zaman - pozSon < 100) return;
  if (!renderer.xr.isPresenting && !onizleme) return;
  pozSon = zaman;
  const k = bakisKamerasi(); k.getWorldPosition(_pp); k.getWorldQuaternion(_pq);
  dunya.updateMatrixWorld(true);
  const yerel = dunya.worldToLocal(_pp.clone());
  dunya.getWorldQuaternion(_dq); const q = _dq.invert().multiply(_pq);
  const ic = model.userData.icerik, r = (v) => Math.round(v * 1000) / 1000;
  kumanda.poz({ s: sahne.id, m: mod, p: [r(yerel.x), r(yerel.y), r(yerel.z)], q: [r(q.x), r(q.y), r(q.z), r(q.w)], d: ic ? r(ic.rotation.y) : 0, k: karartma.material.opacity > 0.5 ? 1 : 0 });
}
// ---- izleyici kipi (index.html?izle=KOD): menü yok, gözlüğün bakışını izler
const IZLE = (() => { try { return new URLSearchParams(location.search).get('izle'); } catch (e) { return null; } })();
let izHedef = null, izDondur = 0;
const izP = new THREE.Vector3(), izQ = new THREE.Quaternion();
function izleyiciMesaj(v, konu) {
  if (!v) return;
  const id = konu === 'poz' ? v.s : v.sahne;
  if (id && (!sahne || sahne.id !== id)) { const i = SAHNELER.findIndex((x) => x.id === id); if (i >= 0) { seciliNo = i; izHedef = null; sahneYukle(i); } }
  if (konu === 'durum' && v.mod && v.mod !== mod) { mod = v.mod; gorunurlukAyarla(); }
  if (konu === 'poz') {
    if (v.m && v.m !== mod) { mod = v.m; gorunurlukAyarla(); }
    const ilk = !izHedef; izHedef = v; izDondur = v.d || 0;
    izP.fromArray(v.p); izQ.set(v.q[0], v.q[1], v.q[2], v.q[3]);
    if (ilk) { camera.position.copy(izP); camera.quaternion.copy(izQ); }
    const d = $('izDurum'); if (d) d.style.display = 'none';
  }
}
function izleyiciAdim(dt) {
  if (!model) return;
  dunya.position.set(0, 0, 0); dunya.rotation.set(0, 0, 0); dunya.scale.setScalar(1); dunya.updateMatrixWorld(true);
  if (!izHedef) return;
  const a = 1 - Math.exp(-dt * 14);
  camera.position.lerp(izP, a); camera.quaternion.slerp(izQ, a);
  const ic = model.userData.icerik; if (ic) { ic.rotation.y += (izDondur - ic.rotation.y) * a; ic.updateMatrixWorld(true); }
  karartma.material.opacity = izHedef.k ? 1 : 0;
}
if (IZLE) {
  document.body.classList.add('izleyici');
  $('giris').style.display = 'none'; if ($('yardim')) $('yardim').style.display = 'none';
  const d = document.createElement('div'); d.id = 'izDurum'; d.textContent = 'Gözlükten görüntü bekleniyor… (gözlükte tur açık ve bir sahnede olmalı)';
  d.style.cssText = 'position:fixed;inset:auto 0 12px 0;text-align:center;color:#efe7da;font:15px sans-serif;z-index:9;text-shadow:0 1px 3px #000';
  document.body.appendChild(d);
  camera.fov = 75; camera.updateProjectionMatrix();
  // TV penceresi: çift tık ya da F tuşu tam ekran yapar
  const tamEkran = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else document.documentElement.requestFullscreen().catch(() => {}); };
  addEventListener('dblclick', tamEkran);
  addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') tamEkran(); });
  document.title = 'Sanal Tur — Görüntü';
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  import('./kumanda.js').then(({ baglan }) => {
    kumanda = baglan(IZLE, 'izleyici', { onMesaj: izleyiciMesaj, onDurum: (b) => { if (b) { kumanda.komut({ tip: 'izle' }); } } });
    setInterval(() => kumanda && kumanda.komut({ tip: 'izle' }), 4000);
  });
} else import('./kumanda.js').then(({ odaKodu, baglan }) => {
  const kod = odaKodu();
  const yaz = (b) => { const d = $('kumandaBilgi'); if (d) d.innerHTML = `Kumanda kodu<br><b>${kod}</b><br>${b ? '<span class="acik">● bağlı</span>' : 'bağlanıyor…'}`; };
  yaz(false);
  kumanda = baglan(kod, 'gozluk', { onDurum: (b) => { yaz(b); if (b) durumYolla(); }, onMesaj: komutAl });
}).catch(() => { const d = $('kumandaBilgi'); if (d) d.textContent = 'Uzaktan kumanda kullanılamıyor (internet yok).'; });
void KOD;

// ---------- kumandalar ----------
const kumandalar = [];
for (let i = 0; i < 2; i++) {
  const k = renderer.xr.getController(i);
  const cizgi = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]),
    new THREE.LineBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.8 }));
  cizgi.scale.z = 4; k.add(cizgi); k.cizgi = cizgi;
  const tutamak = renderer.xr.getControllerGrip(i);
  const govde = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.5 }));
  govde.rotation.x = -Math.PI / 2 + 0.6; tutamak.add(govde);
  k.addEventListener('connected', (e) => {
    k.kaynak = e.data; k.el = e.data.handedness; k.onceki = [];
    cizgi.visible = e.data.targetRayMode === 'tracked-pointer';
    if (k.el === 'left') tutamak.add(bilek);
  });
  k.addEventListener('disconnected', () => { k.kaynak = null; });
  k.addEventListener('select', () => {
    const o = new THREE.Vector3(), q = new THREE.Quaternion();
    k.getWorldPosition(o); k.getWorldQuaternion(q);
    const d = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    if (vrMenu.visible) { vrMenuTikla(o, d); return; }
    isinla(o, d);
  });
  scene.add(k, tutamak);
  kumandalar.push(k);
}
let donmeKilidi = false;
function kumandaOku(dt) {
  for (const k of kumandalar) {
    const gp = k.kaynak && k.kaynak.gamepad; if (!gp) continue;
    k.cizgi.scale.z = mod === 'maket' ? 4 : 80;
    const b = gp.buttons.map((x) => x && x.pressed), once = k.onceki || [];
    if (b[4] && !once[4]) sonrakiDurak();          // A / X
    // B / Y: kısa bas = başlangıca dön; 0,7 sn basılı tut = sahne menüsü (aç/kapat)
    if (b[5] && !once[5]) k.basBas = performance.now(), k.uzunOldu = false;
    if (b[5] && !k.uzunOldu && performance.now() - k.basBas > 700) { k.uzunOldu = true; vrMenu.visible ? vrMenuKapat() : vrMenuAc(); }
    if (!b[5] && once[5] && !k.uzunOldu && !vrMenu.visible) maketeDon();
    k.onceki = b;
    if (vrMenu.visible) continue;                   // menü açıkken çubuklar sahneyi oynatmaz
    const ax = gp.axes[2] || 0;
    if (mod === 'maket') {
      if (Math.abs(ax) > 0.25) etrafindaDondur(dunya.localToWorld(new THREE.Vector3(sahne.maketMerkez.x, sahne.zeminY, sahne.maketMerkez.z)), -ax * 50 * DERECE * dt);
    } else if (sahne.dondur && k.el === 'left') {
      if (Math.abs(ax) > 0.2) modelDondur(-ax * 60 * DERECE * dt);     // sol çubuk: model kendi ekseninde döner
    } else if (k.el === 'right' || !kumandalar.some((x) => x !== k && x.el === 'right')) {
      if (Math.abs(ax) > 0.7 && !donmeKilidi) { donmeKilidi = true; etrafindaDondur(ayak(), -Math.sign(ax) * 30 * DERECE); }
      if (Math.abs(ax) < 0.3) donmeKilidi = false;
    }
  }
}

// ---------- bilgisayar önizlemesi ----------
let suruk = null, yawK = 0, pitchK = 0; const tuslar = {};
renderer.domElement.addEventListener('pointerdown', (e) => { suruk = { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY }; });
addEventListener('pointerup', (e) => {
  if (!suruk || !onizleme) { suruk = null; return; }
  if (Math.hypot(e.clientX - suruk.ox, e.clientY - suruk.oy) < 5) {
    const m = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    const r = new THREE.Raycaster(); r.setFromCamera(m, camera); isinla(r.ray.origin.clone(), r.ray.direction.clone());
  }
  suruk = null;
});
addEventListener('pointermove', (e) => {
  if (!suruk || !onizleme) return;
  yawK -= (e.clientX - suruk.x) * 0.004; pitchK = THREE.MathUtils.clamp(pitchK - (e.clientY - suruk.y) * 0.004, -1.4, 1.4);
  suruk.x = e.clientX; suruk.y = e.clientY;
});
addEventListener('keydown', (e) => {
  if (!onizleme) return; tuslar[e.code] = true;
  if (e.code === 'KeyN' || e.code === 'Space') sonrakiDurak();
  if (e.code === 'KeyM') maketeDon();
  if (e.code === 'Escape') menuyeDon();
  if (mod === 'gercek' && e.code === 'ArrowLeft') etrafindaDondur(ayak(), 30 * DERECE);
  if (mod === 'gercek' && e.code === 'ArrowRight') etrafindaDondur(ayak(), -30 * DERECE);
});
addEventListener('keyup', (e) => (tuslar[e.code] = false));
// sahne.dondur: model (kaidesi değil) kendi dikey ekseninde döner
function modelDondur(a) {
  const ic = model && model.userData.icerik; if (!ic) return;
  ic.rotation.y += a; ic.updateMatrixWorld(true);
}
function onizlemeHareket(dt) {
  if (sahne.dondur && (tuslar.KeyQ || tuslar.KeyE)) modelDondur((tuslar.KeyQ ? 1 : -1) * 60 * DERECE * dt);
  camera.rotation.set(pitchK, yawK, 0, 'YXZ');
  const hiz = 1.4 * dt, f = ileri();
  if (tuslar.KeyW) yuru(f.clone().multiplyScalar(hiz));
  if (tuslar.KeyS) yuru(f.clone().multiplyScalar(-hiz));
  const sag = new THREE.Vector3(-f.z, 0, f.x);                 // A/D: yana adım
  if (tuslar.KeyD) yuru(sag.clone().multiplyScalar(hiz));
  if (tuslar.KeyA) yuru(sag.clone().multiplyScalar(-hiz));
  alandaTut();
  if (mod === 'maket' && (tuslar.ArrowLeft || tuslar.ArrowRight))
    etrafindaDondur(dunya.localToWorld(new THREE.Vector3(sahne.maketMerkez.x, sahne.zeminY, sahne.maketMerkez.z)), (tuslar.ArrowLeft ? 1 : -1) * 50 * DERECE * dt);
}

// ---------- menü ve oturum ----------
$('sergiAdi').textContent = SERGI_ADI;
let seciliNo = 0;
function menuCiz() {
  $('sahneler').innerHTML = '';
  SAHNELER.forEach((s, i) => {
    const d = document.createElement('div'); d.className = 'kart' + (i === seciliNo ? ' secili' : '');
    d.innerHTML = `<b>${s.ad}</b><span>${s.tur === 'maket' ? 'Maket + gerçek boyut' : (s.alanYazi || 'Gerçek boyut')}</span>`;
    d.onclick = () => { seciliNo = i; menuCiz(); sahneYukle(i); };
    $('sahneler').appendChild(d);
  });
}
const loader = new GLTFLoader();
let yuklenen = -1;
const modeller = {};   // aynı model dosyasını kullanan sahneler (Anıtkabir'in 3 alanı) bir kez yüklenir
const yukleniyor = new Set();
const anahtar = (s) => s.model || 'kod:' + s.id;   // önbellek anahtarı
function sahneYukle(i, zorla = false) {
  if (yuklenen === i && !zorla) return;
  if (yuklenen === i && model) { if (vrBaslatBekle) vrSahneBaslat(); return; }
  yuklenen = i; sahne = SAHNELER[i];
  ['vrDugme', 'karmaDugme', 'onizleDugme'].forEach((id) => ($(id).disabled = true));
  if (model) { dunya.remove(model); model = null; }
  const hazir = () => {
    model = modeller[anahtar(sahne)]; dunya.add(model); hedefListe = null;
    // sahnenin bilgi tabelası (aynı modeli kullanan sahnelerde her birinin kendi tabelası)
    const eski = model.getObjectByName('sahne_tabelasi'); if (eski) model.remove(eski);
    if (sahne.tabela) {
      const t = tabela(sahne.tabela);
      if (sahne.tabela.y == null) { dunya.updateMatrixWorld(true); t.position.y = zeminBul(sahne.tabela.x, sahne.tabela.z, sahne.tabela.zeminUst ?? sahne.zeminY + 8); }
      t.name = 'sahne_tabelasi'; model.add(t);
    }
    $('durum').textContent = sahne.ad + ' hazır.';
    xrKontrol();
    $('onizleDugme').disabled = false;
    if (vrBaslatBekle) vrSahneBaslat();
    durumYolla();
  };
  if (modeller[anahtar(sahne)]) { hazir(); return; }
  $('durum').textContent = sahne.ad + ' yükleniyor…';
  const yol = anahtar(sahne), ayar = sahne;
  if (yukleniyor.has(yol)) return;          // aynı dosya zaten iniyor; bitince hazir() çağrılır
  yukleniyor.add(yol);
  // model dosyası olmayan sahne (ör. kodla kurulan TCG Anadolu): boş bir modelle aynı yoldan geçer
  const yukle = ayar.model ? (f, ...r) => loader.load(ayar.model, f, ...r) : (f) => setTimeout(() => f({ scene: new THREE.Group() }), 0);
  // sahneye eklenen öbür modeller (ör. gardaki trenler): hepsi inince sahne kurulur
  const ekYukle = (g, f) => {
    const ek = ayar.ekModeller || [];
    if (!ek.length) return f(g, []);
    Promise.all(ek.map((e) => new Promise((ok) => loader.load(e.model, (x) => ok(x.scene), undefined, () => ok(null))))).then((l) => f(g, l));
  };
  yukle((g0) => ekYukle(g0, (g, ekler) => {
    yukleniyor.delete(yol);
    // model bir kök grubun içine konur: modelOlcek ile gerçek metreye büyütülür, modelKonum ile taşınır.
    // Detaylar (kaide vb.) köke metre olarak eklenir; döndürülen yalnızca model (userData.icerik).
    const m = new THREE.Group(), ic = g.scene, o = ayar.modelOlcek || 1;
    if (typeof o === 'number') ic.scale.setScalar(o); else ic.scale.set(o.x, o.y, o.z);   // eksen başına (gemi gibi)
    if (ayar.modelKonum) ic.position.set(ayar.modelKonum.x || 0, ayar.modelKonum.y || 0, ayar.modelKonum.z || 0);
    if (ayar.modelYon) ic.rotation.y = ayar.modelYon * DERECE;
    m.add(ic); m.userData.icerik = ic; m.updateMatrixWorld(true);   // düzeltmeler (sahneler.js) bir kez uygulanır
    (ayar.ekModeller || []).forEach((e, i) => {      // kök metresinde yerleşir; y verilmezse ana modelin üstüne oturur
      if (!ekler[i]) return;
      const w = new THREE.Group(); w.name = e.ad || 'ek' + i; w.add(ekler[i]);
      w.scale.setScalar(e.olcek || 1); w.rotation.y = (e.yon || 0) * DERECE;
      let y = e.y;
      if (y == null) {
        const r = new THREE.Raycaster(new THREE.Vector3(e.x, 500, e.z), new THREE.Vector3(0, -1, 0));
        const h = r.intersectObject(ic, true)[0]; y = (h ? h.point.y : 0) + (e.yukari || 0);
      }
      w.position.set(e.x || 0, y, e.z || 0); m.add(w);
    });
    m.updateMatrixWorld(true);
    const secili = sahne; sahne = ayar;      // düzeltme ayarları yüklemeyi başlatan sahneden
    model = m; parcaKaldir(); duvarEkle(); basamakEkle(); model = null;
    for (const ad of ayar.detaylar || []) if (DETAYLAR[ad]) m.add(DETAYLAR[ad](m));   // detaylar.js
    sahne = secili;
    m.traverse((o) => { if (o.isMesh) o.geometry.computeBoundsTree(); });
    modeller[yol] = m;
    if (anahtar(sahne) === yol) hazir();      // bu arada aynı modeli kullanan başka alan seçildiyse o açılır
  }), (e) => {
    if (!e.total) return;
    const yuzde = Math.round(e.loaded / e.total * 100);
    $('durum').textContent = `${sahne.ad} yükleniyor… %${yuzde}`;
    if (vrBaslatBekle && renderer.xr.isPresenting && (yuzde % 10 === 0)) baslikPanel.yaz(sahne.ad, [`Yükleniyor… %${yuzde}`], 'Sıradaki sahne');
  },
  () => {
    $('durum').textContent = 'Model yüklenemedi: ' + sahne.model; yukleniyor.delete(yol);
    if (vrBaslatBekle) { vrBaslatBekle = false; baslikPanel.yaz(sahne.ad, ['Yüklenemedi.'], 'Hata'); karart(0).then(() => (mesgul = false)); }
  });
}
async function xrKontrol() {
  if (!navigator.xr) { $('durum').textContent += ' (Bu tarayıcıda VR yok — önizleme kullanılabilir. Gözlükte HTTPS adresinden açın.)'; return; }
  $('vrDugme').disabled = !(await navigator.xr.isSessionSupported('immersive-vr').catch(() => false));
  $('karmaDugme').disabled = !(await navigator.xr.isSessionSupported('immersive-ar').catch(() => false));
}
async function oturumBaslat(tip) {
  const s = await navigator.xr.requestSession(tip, { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
  karma = tip === 'immersive-ar';
  s.addEventListener('end', () => { karma = false; ayakY = 0; vrMenu.visible = false; mesgul = false; vrBaslatBekle = false; karartma.material.opacity = 0; karartmaHedef = 0; menuyeDon(); durumYolla(); });
  await renderer.xr.setSession(s);
  renderer.xr.setFoveation(1);
  $('giris').style.display = 'none';
  yerlesBekle = 3;
}
$('vrDugme').onclick = () => oturumBaslat('immersive-vr').catch((e) => ($('durum').textContent = 'VR açılamadı: ' + e.message));
$('karmaDugme').onclick = () => oturumBaslat('immersive-ar').catch((e) => ($('durum').textContent = 'Karma mod açılamadı: ' + e.message));
$('onizleDugme').onclick = () => {
  onizleme = true; $('giris').style.display = 'none'; $('yardim').style.display = 'block'; if ($('kumandaBilgi')) $('kumandaBilgi').style.visibility = 'hidden';
  camera.position.set(0, 1.6, 0); yawK = 0; pitchK = sahne.tur === 'maket' ? -0.35 : -0.05;
  camera.rotation.set(pitchK, yawK, 0, 'YXZ'); camera.updateMatrixWorld(true);
  baslat();
};
function menuyeDon() {
  onizleme = false; $('giris').style.display = 'flex'; $('yardim').style.display = 'none'; if ($('kumandaBilgi')) $('kumandaBilgi').style.visibility = 'visible';
  baslikPanel.visible = false; durumYolla();
}
menuCiz(); if (!IZLE) sahneYukle(0);       // izleyici, gözlükte hangi sahne açıksa onu yükler

// ---------- döngü ----------
const saat = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(saat.getDelta(), 0.1);
  if (renderer.xr.isPresenting) {
    if (yerlesBekle > 0 && --yerlesBekle === 0 && model) baslat();
    if (model && yerlesBekle === 0) { kumandaOku(dt); zeminTakip(dt); }
  } else if (IZLE) { izleyiciAdim(dt); }
  else if (onizleme && model) { onizlemeHareket(dt); zeminTakip(dt); }
  pozYolla(performance.now());

  const m = karartma.material;
  if (m.opacity !== karartmaHedef) {
    m.opacity = THREE.MathUtils.clamp(m.opacity + Math.sign(karartmaHedef - m.opacity) * dt / 0.18, 0, 1);
    if ((karartmaHedef === 1 && m.opacity >= 1) || (karartmaHedef === 0 && m.opacity <= 0)) { m.opacity = karartmaHedef; }
  }
  if (karartmaBitti && m.opacity === karartmaHedef) { const r = karartmaBitti; karartmaBitti = null; r(); }

  if (baslikPanel.visible) {
    baslikSure -= dt;
    if (baslikSure < 1) baslikPanel.material.opacity = Math.max(0, baslikSure);
    if (baslikSure <= 0) baslikPanel.visible = false;
  }
  gok.position.copy(bakisKamerasi().getWorldPosition(_v));
  if (model && model.userData.guncelle) for (const f of model.userData.guncelle) f(dt, bakisKamerasi());   // deniz, Dünya…
  renderer.render(scene, camera);
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
