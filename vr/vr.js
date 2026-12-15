// Sanal Tur — Meta Quest (WebXR) + bilgisayar önizlemesi
import * as THREE from 'three';
import { GLTFLoader } from './kutuphane/three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from './kutuphane/three/addons/loaders/RGBELoader.js';
import { SAHNELER, SERGI_ADI } from './sahneler.js';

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
scene.background = GOK;
scene.fog = new THREE.Fog(GOK, 400, 2200);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 4000);
camera.position.set(0, 1.6, 0);
scene.add(camera);

scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7b62, 1.1));
const gunes = new THREE.DirectionalLight(0xfff1dc, 1.6);
gunes.position.set(-0.5, 1, 0.35);
scene.add(gunes);

new RGBELoader().load('../kutuphane/gunes.hdr', (hdr) => {
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(hdr).texture;
  scene.environmentIntensity = 0.6;
  hdr.dispose(); pm.dispose();
}, undefined, () => {});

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
baslikPanel.visible = false;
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
function ayak() { const p = new THREE.Vector3(); bakisKamerasi().getWorldPosition(p); p.y = 0; return p; }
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
  const gizle = new Set([...(mod === 'maket' ? sahne.maketteGizle || [] : []), ...(karma ? sahne.karmadaGizle || [] : [])]);
  model.children.forEach((o) => (o.visible = !gizle.has(o.name)));
  // VR'da maket modunda düz zemin; gerçek boyutta modelin kendi zemini (yoksa yine düz zemin)
  const kendiZemini = (sahne.maketteGizle || []).some((n) => model.getObjectByName(n));
  yer.visible = !karma && (mod === 'maket' || !kendiZemini);
  scene.background = karma ? null : GOK;
  scene.fog = karma ? null : scene.fog || new THREE.Fog(GOK, 400, 2200);
  if (!karma) scene.fog.near = mod === 'maket' ? 60 : 400;
}

// ---------- ışın testi ----------
const ray = new THREE.Raycaster();
function hedefler() { const a = []; model.traverse((o) => { if (o.isMesh && gorunurZincir(o)) a.push(o); }); return a; }
function gorunurZincir(o) { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; }

// model içinde (x,z) noktasında, ustY'den aşağı bakınca ilk yüzeyin yüksekliği (model metresi)
function zeminBul(x, z, ustY) {
  const o = dunya.localToWorld(new THREE.Vector3(x, ustY, z));
  ray.set(o, new THREE.Vector3(0, -1, 0));
  ray.far = (ustY - sahne.zeminY + 5) * dunya.scale.x;
  const h = ray.intersectObjects(hedefler(), false)[0];
  return h ? dunya.worldToLocal(h.point.clone()).y : sahne.zeminY;
}

// ---------- modlar ----------
function maketKur() {
  mod = 'maket'; durakNo = -1; gorunurlukAyarla();
  const b = sahne.baslangic;
  const F = ayak().addScaledVector(ileri(), 0.5); F.y = 0.01;
  const yaw = aci(ileri()) - aci(yonVektor(b.bakis));
  dunyaKur(sahne.maketOlcek, yaw, new THREE.Vector3(b.x, sahne.zeminY, b.z), F);
  bilgiGoster(sahne.ad, ['Maketin etrafında yürü.', 'Tetik: o noktaya gerçek boyutta git', 'Çubuk: maketi döndür', 'A / X: duraklar'], 'Maket 1:' + Math.round(1 / sahne.maketOlcek));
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
  const y = zeminBul(d.x, d.z, sahne.zeminY + 8);
  gercekYerles(new THREE.Vector3(d.x, y, d.z), aci(ileri()) - aci(yonVektor(d.yon)));
  durakNo = i;
  bilgiGoster(d.ad, [d.bilgi], `Durak ${i + 1} / ${sahne.duraklar.length}`);
  await karart(0); mesgul = false;
}

async function maketeDon() { if (mesgul) return; mesgul = true; await karart(1); maketKur(); await karart(0); mesgul = false; }

// tetik: ışının değdiği yere git (maketteyken gerçek boyuta geçerek)
async function isinla(origin, dir) {
  if (!model || mesgul) return;
  ray.set(origin, dir); ray.far = Infinity;
  const h = ray.intersectObjects(hedefler(), false)[0];
  if (!h) return;
  const p = dunya.worldToLocal(h.point.clone());
  const tersQ = dunya.quaternion.clone().invert();
  const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld).applyQuaternion(tersQ) : Y.clone();
  const isinYonu = dir.clone().applyQuaternion(tersQ); isinYonu.y = 0; isinYonu.normalize();
  const yaw = dunya.rotation.y;

  mesgul = true;
  await karart(1);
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

function sonrakiDurak() { durakGit((durakNo + 1) % sahne.duraklar.length); }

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
    isinla(o, new THREE.Vector3(0, 0, -1).applyQuaternion(q));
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
    if (b[5] && !once[5] && mod === 'gercek') maketeDon(); // B / Y
    k.onceki = b;
    const ax = gp.axes[2] || 0;
    if (mod === 'maket') {
      if (Math.abs(ax) > 0.25) etrafindaDondur(dunya.localToWorld(new THREE.Vector3(sahne.maketMerkez.x, sahne.zeminY, sahne.maketMerkez.z)), -ax * 50 * DERECE * dt);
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
function onizlemeHareket(dt) {
  camera.rotation.set(pitchK, yawK, 0, 'YXZ');
  const hiz = 1.4 * dt, f = ileri();
  if (tuslar.KeyW) camera.position.addScaledVector(f, hiz);
  if (tuslar.KeyS) camera.position.addScaledVector(f, -hiz);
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
    d.innerHTML = `<b>${s.ad}</b><span>${s.tur === 'maket' ? 'Maket + gerçek boyut' : 'Gerçek boyut'}</span>`;
    d.onclick = () => { seciliNo = i; menuCiz(); sahneYukle(i); };
    $('sahneler').appendChild(d);
  });
}
const loader = new GLTFLoader();
let yuklenen = -1;
function sahneYukle(i) {
  if (yuklenen === i) return;
  yuklenen = i; sahne = SAHNELER[i];
  ['vrDugme', 'karmaDugme', 'onizleDugme'].forEach((id) => ($(id).disabled = true));
  if (model) { dunya.remove(model); model = null; }
  $('durum').textContent = sahne.ad + ' yükleniyor…';
  loader.load(sahne.model, (g) => {
    if (yuklenen !== i) return;
    model = g.scene; dunya.add(model);
    $('durum').textContent = sahne.ad + ' hazır.';
    xrKontrol();
    $('onizleDugme').disabled = false;
  }, (e) => { if (e.total) $('durum').textContent = `${sahne.ad} yükleniyor… %${Math.round(e.loaded / e.total * 100)}`; },
  () => { $('durum').textContent = 'Model yüklenemedi: ' + sahne.model; });
}
async function xrKontrol() {
  if (!navigator.xr) { $('durum').textContent += ' (Bu tarayıcıda VR yok — önizleme kullanılabilir. Gözlükte HTTPS adresinden açın.)'; return; }
  $('vrDugme').disabled = !(await navigator.xr.isSessionSupported('immersive-vr').catch(() => false));
  $('karmaDugme').disabled = !(await navigator.xr.isSessionSupported('immersive-ar').catch(() => false));
}
async function oturumBaslat(tip) {
  const s = await navigator.xr.requestSession(tip, { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
  karma = tip === 'immersive-ar';
  s.addEventListener('end', () => { karma = false; menuyeDon(); });
  await renderer.xr.setSession(s);
  renderer.xr.setFoveation(1);
  $('giris').style.display = 'none';
  yerlesBekle = 3;
}
$('vrDugme').onclick = () => oturumBaslat('immersive-vr').catch((e) => ($('durum').textContent = 'VR açılamadı: ' + e.message));
$('karmaDugme').onclick = () => oturumBaslat('immersive-ar').catch((e) => ($('durum').textContent = 'Karma mod açılamadı: ' + e.message));
$('onizleDugme').onclick = () => {
  onizleme = true; $('giris').style.display = 'none'; $('yardim').style.display = 'block';
  camera.position.set(0, 1.6, 0); yawK = 0; pitchK = -0.35; camera.rotation.set(pitchK, yawK, 0, 'YXZ'); camera.updateMatrixWorld(true);
  maketKur();
};
function menuyeDon() {
  onizleme = false; $('giris').style.display = 'flex'; $('yardim').style.display = 'none';
  baslikPanel.visible = false;
}
menuCiz(); sahneYukle(0);

// ---------- döngü ----------
const saat = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(saat.getDelta(), 0.1);
  if (renderer.xr.isPresenting) {
    if (yerlesBekle > 0 && --yerlesBekle === 0 && model) maketKur();
    if (model && yerlesBekle === 0) kumandaOku(dt);
  } else if (onizleme && model) onizlemeHareket(dt);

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
  renderer.render(scene, camera);
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
