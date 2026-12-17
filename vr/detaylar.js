// Sanal Tur — modellere kodla eklenen ayrıntılar (model dosyası değişmez).
// Her fonksiyon model koordinatlarında (metre) bir grup döndürür. Bu gruplar çarpışmaya katılmaz
// (userData.carpmaz): kordonların, meşalelerin üstüne çıkılmaz, yürüyüşü etkilemez.
import * as THREE from 'three';
import { mergeGeometries } from './kutuphane/three/addons/utils/BufferGeometryUtils.js';

// ---------- yardımcılar ----------
function rastgele(tohum) { let s = tohum >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function tuval(w, h, ciz) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  ciz(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// metre cinsinden düzlem: eksen 'x' → yüzü +x/-x'e bakar, 'z' → +z/-z, 'y' → yukarı/aşağı
function duzlem(mat, en, boy, konum, eksen, yon) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(en, boy), mat);
  m.position.copy(konum);
  if (eksen === 'x') m.rotation.y = yon > 0 ? Math.PI / 2 : -Math.PI / 2;
  if (eksen === 'z') m.rotation.y = yon > 0 ? 0 : Math.PI;
  if (eksen === 'y') m.rotation.x = yon > 0 ? -Math.PI / 2 : Math.PI / 2;
  return m;
}
// dokuyu düzlemin metre boyuna göre tekrarla (her doku "karo" metre kare)
function tekrarli(doku, en, boy, karo) { const t = doku.clone(); t.repeat.set(en / karo, boy / karo); t.needsUpdate = true; return t; }
function kutu(mat, x1, x2, y1, y2, z1, z2) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1), mat);
  m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  return m;
}
function damarlar(g, w, h, r, renk, adet, kalinlik, opak = 0.22) {
  g.strokeStyle = renk; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < adet; i++) {
    g.lineWidth = kalinlik * (0.3 + r() * 0.7);
    g.globalAlpha = opak * (0.4 + r() * 0.6);
    let x = r() * w, y = r() * h, a = r() * Math.PI * 2;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) {                    // yumuşak kıvrımlı damar
      a += (r() - 0.5) * 0.9;
      const nx = x + Math.cos(a) * w * 0.09, ny = y + Math.sin(a) * h * 0.09;
      g.quadraticCurveTo(x + (r() - 0.5) * w * 0.05, y + (r() - 0.5) * h * 0.05, nx, ny); x = nx; y = ny;
    }
    g.stroke();
  }
  g.globalAlpha = 1;
}

// ---------- dokular ----------
// gri-yeşil taş bloklar (4 m × 4 m karo, 0,6 m sıra)
function tasDuvar() {
  return tuval(1024, 1024, (g, w, h) => {
    const r = rastgele(7), sira = h / (4 / 0.6);
    g.fillStyle = '#3c423d'; g.fillRect(0, 0, w, h);
    for (let y = 0, i = 0; y < h; y += sira, i++) {
      let x = -(i % 2) * w * 0.17;
      while (x < w) {
        const uz = w * (0.24 + r() * 0.16), ton = 72 + r() * 26;
        g.fillStyle = `rgb(${ton * 0.92},${ton},${ton * 0.93})`;
        g.fillRect(x + 2, y + 2, uz - 4, sira - 4);
        g.globalAlpha = 0.18; g.fillStyle = r() > 0.5 ? '#8c9688' : '#2d332e';
        g.fillRect(x + 2 + r() * uz * 0.5, y + 2 + r() * sira * 0.5, uz * 0.4, sira * 0.4); g.globalAlpha = 1;
        x += uz;
      }
    }
    damarlar(g, w, h, r, '#b9c2b4', 14, 1.5, 0.12);
  });
}
// cilalı kırmızı-kahve mermer, panolu (4 m × 4 m karo)
function mermerZemin() {
  return tuval(1024, 1024, (g, w, h) => {
    const r = rastgele(11);
    const renkler = ['#7a3b2e', '#8c4a35', '#6b3328', '#9a5a3c', '#5e2c24'];
    const n = 8, p = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = renkler[(i * 3 + j * 2 + (r() * 2 | 0)) % renkler.length];
      g.fillRect(i * p, j * p, p, p);
    }
    for (let i = 0; i < 400; i++) {                  // bulutlu mermer lekeleri
      g.globalAlpha = 0.07; g.fillStyle = r() > 0.5 ? '#c78a62' : '#3a1a14';
      g.beginPath(); g.arc(r() * w, r() * h, 8 + r() * 40, 0, Math.PI * 2); g.fill();
    }
    damarlar(g, w, h, r, '#ead2b6', 30, 2, 0.25);
    g.strokeStyle = '#cdb48e'; g.lineWidth = 3; g.globalAlpha = 0.55;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * p, 0); g.lineTo(i * p, h); g.stroke(); g.beginPath(); g.moveTo(0, i * p); g.lineTo(w, i * p); g.stroke(); }
    g.globalAlpha = 1;
    // ortada siyah-beyaz baklava motifi
    const m = w / 2, s = p * 0.38;
    g.fillStyle = '#e4dccd'; g.beginPath(); g.moveTo(m, m - s); g.lineTo(m + s, m); g.lineTo(m, m + s); g.lineTo(m - s, m); g.closePath(); g.fill();
    g.fillStyle = '#1d1a18'; const s2 = s * 0.55;
    g.beginPath(); g.moveTo(m, m - s2); g.lineTo(m + s2, m); g.lineTo(m, m + s2); g.lineTo(m - s2, m); g.closePath(); g.fill();
  });
}
// koyu kirişli tavan, altın ve kırmızı şeritler (2,4 m karo)
function tavan() {
  return tuval(512, 512, (g, w, h) => {
    g.fillStyle = '#2b1d14'; g.fillRect(0, 0, w, h);
    const kiris = w / 2;
    for (let i = 0; i < 2; i++) {
      const x = i * kiris;
      g.fillStyle = '#4a2e1c'; g.fillRect(x + kiris * 0.12, 0, kiris * 0.76, h);
      g.fillStyle = '#c9a24a'; g.fillRect(x + kiris * 0.16, 0, kiris * 0.03, h); g.fillRect(x + kiris * 0.81, 0, kiris * 0.03, h);
      g.fillStyle = '#8e2a22'; g.fillRect(x + kiris * 0.22, 0, kiris * 0.05, h); g.fillRect(x + kiris * 0.73, 0, kiris * 0.05, h);
      g.fillStyle = '#c9a24a';
      for (let y = 0; y < h; y += h / 4) { g.beginPath(); g.arc(x + kiris / 2, y + h / 8, kiris * 0.09, 0, Math.PI * 2); g.fill(); }
    }
  });
}
// pencere kafesi: saydam zemin, bronz çubuklar ve halkalar (1,2 m karo)
function kafes() {
  const t = tuval(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#ffffff'; g.lineWidth = 18;
    g.strokeRect(0, 0, w, h);
    g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h / 2, w * 0.22, 0, Math.PI * 2); g.stroke();
    for (const [a, b] of [[0, 0], [w, 0], [0, h], [w, h]]) { g.beginPath(); g.arc(a, b, w * 0.22, 0, Math.PI * 2); g.stroke(); }
  });
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
// koyu kızıl mermer (lahit)
function lahitMermer() {
  return tuval(512, 512, (g, w, h) => {
    const r = rastgele(23);
    g.fillStyle = '#4a2b28'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) { g.globalAlpha = 0.15; g.fillStyle = r() > 0.5 ? '#6e403a' : '#2a1716'; g.beginPath(); g.arc(r() * w, r() * h, 20 + r() * 60, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
    damarlar(g, w, h, r, '#e9dfd6', 22, 2.5, 0.5);
  });
}
function beyazMermer() {
  return tuval(512, 512, (g, w, h) => {
    const r = rastgele(31);
    g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, w, h);
    damarlar(g, w, h, r, '#a9a59c', 16, 2, 0.35);
    g.strokeStyle = '#c9c4ba'; g.lineWidth = 3; g.strokeRect(0, 0, w, h);
  });
}
// duvarda meşale ışığı (yumuşak, sıcak hâle)
function hale() {
  const t = tuval(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h * 0.62, 4, w / 2, h * 0.55, w * 0.5);
    gr.addColorStop(0, 'rgba(255,190,110,0.55)'); gr.addColorStop(0.4, 'rgba(240,150,70,0.22)'); gr.addColorStop(1, 'rgba(220,130,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// ---------- Anıtkabir: Şeref Holü ----------
// Ölçüler model metresi: hol x 63,45–98,55 (kapıdan lahit platformuna), yan duvarlar z -139,6 / -122,2,
// zemin -21,23, tavan -6,6. Pencere açıklığı z -133,8…-128,0, x 99–104; lahit platformu -19,77.
export function seref_holu() {
  const G = new THREE.Group(); G.name = 'detay_seref_holu';
  const ZEMIN = -21.23, TAVAN = -6.6, SAG = -139.6, SOL = -122.2, ON = 63.45, ARKA = 98.55;
  const boy = TAVAN - ZEMIN, uz = ARKA - ON, en = SOL - SAG;

  // duvarlar
  const tas = tasDuvar();
  const duvarMat = (genis, yuk) => new THREE.MeshStandardMaterial({ map: tekrarli(tas, genis, yuk, 4), roughness: 0.55 });
  G.add(duzlem(duvarMat(uz, boy), uz, boy, new THREE.Vector3(ON + uz / 2, ZEMIN + boy / 2, SAG + 0.01), 'z', +1));
  G.add(duzlem(duvarMat(uz, boy), uz, boy, new THREE.Vector3(ON + uz / 2, ZEMIN + boy / 2, SOL - 0.01), 'z', -1));
  for (const [z1, z2] of [[SAG, -134.65], [-127.15, SOL]]) {         // arka duvar, pencere pervazının iki yanı
    const g = z2 - z1, y0 = -20.85, h = TAVAN - y0;
    G.add(duzlem(duvarMat(g, h), g, h, new THREE.Vector3(98.42, y0 + h / 2, (z1 + z2) / 2), 'x', -1));
  }
  for (const [z1, z2] of [[SAG, -136.9], [-124.9, SOL]]) {           // ön duvar, kapının iki yanı
    const g = z2 - z1;
    G.add(duzlem(duvarMat(g, boy), g, boy, new THREE.Vector3(ON + 0.01, ZEMIN + boy / 2, (z1 + z2) / 2), 'x', +1));
  }

  // zemin ve tavan
  const zg = 94.5 - ON;
  G.add(duzlem(new THREE.MeshStandardMaterial({ map: tekrarli(mermerZemin(), zg, en, 8), roughness: 0.18, metalness: 0.05 }),
    zg, en, new THREE.Vector3(ON + zg / 2, ZEMIN + 0.004, (SAG + SOL) / 2), 'y', +1));
  G.add(duzlem(new THREE.MeshStandardMaterial({ map: tekrarli(tavan(), uz, en, 2.4), roughness: 0.7 }),   // kirişler holün enine
    uz, en, new THREE.Vector3(ON + uz / 2, TAVAN - 0.01, (SAG + SOL) / 2), 'y', -1));

  // nişler: açık renk çerçeve + koyu, hafif aydınlık iç
  const cerceve = new THREE.MeshStandardMaterial({ color: 0xcdbb98, roughness: 0.6 });
  const icMat = new THREE.MeshStandardMaterial({ color: 0x3a322a, roughness: 0.8, emissive: 0x2a1a0c });
  const cerceveG = [], icler = [];
  const nisX = [67, 72, 77, 82, 87, 92];
  for (const [zDuvar, yon] of [[SAG, 1], [SOL, -1]]) {
    for (const x of nisX) {
      const w = 1.9, h = 3.5, b = 0.24, d = 0.12, z = zDuvar + yon * 0.02;
      const parca = (x1, x2, y1, y2) => {
        const g = new THREE.BoxGeometry(x2 - x1, y2 - y1, d);
        g.translate((x1 + x2) / 2, (y1 + y2) / 2, z + yon * d / 2); return g;
      };
      cerceveG.push(parca(x - w / 2, x - w / 2 + b, ZEMIN, ZEMIN + h), parca(x + w / 2 - b, x + w / 2, ZEMIN, ZEMIN + h),
        parca(x - w / 2, x + w / 2, ZEMIN + h - b, ZEMIN + h));
      const ic = new THREE.PlaneGeometry(w - 2 * b, h - b);
      if (yon < 0) ic.rotateY(Math.PI);
      ic.translate(x, ZEMIN + (h - b) / 2, z + yon * 0.005); icler.push(ic);
    }
  }
  G.add(new THREE.Mesh(mergeGeometries(cerceveG), cerceve));
  G.add(new THREE.Mesh(mergeGeometries(icler), icMat));

  // meşaleler: siyah direk, duvara bağlantı, çanak; duvarda sıcak ışık hâlesi
  const demir = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.45, metalness: 0.6 });
  const haleMat = new THREE.MeshBasicMaterial({ map: hale(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const demirG = [], haleler = [];
  for (const [zDuvar, yon] of [[SAG, 1], [SOL, -1]]) {
    for (const x of [69.5, 74.5, 79.5, 84.5, 89.5]) {
      const z = zDuvar + yon * 0.55;
      const direk = new THREE.CylinderGeometry(0.045, 0.06, 3.0, 10); direk.translate(x, ZEMIN + 1.5, z);
      const baglanti = new THREE.BoxGeometry(0.06, 0.06, 0.55); baglanti.translate(x, ZEMIN + 2.2, zDuvar + yon * 0.28);
      const canak = new THREE.CylinderGeometry(0.42, 0.08, 0.16, 16); canak.translate(x, ZEMIN + 3.08, z);
      demirG.push(direk, baglanti, canak);
      const hl = new THREE.PlaneGeometry(3.2, 3.6); if (yon < 0) hl.rotateY(Math.PI);
      hl.translate(x, ZEMIN + 4.4, zDuvar + yon * 0.03); haleler.push(hl);
    }
  }
  G.add(new THREE.Mesh(mergeGeometries(demirG), demir));
  const hm = new THREE.Mesh(mergeGeometries(haleler), haleMat); hm.renderOrder = 2; G.add(hm);

  // kordonlar: pirinç direkler ve kırmızı ip; ortada 5 m'lik koridor ve duvar boyunca
  const pirinc = new THREE.MeshStandardMaterial({ color: 0xc8a046, roughness: 0.3, metalness: 0.85 });
  const kirmizi = new THREE.MeshStandardMaterial({ color: 0x8a1420, roughness: 0.6 });
  const direkG = [], ipG = [];
  for (const zHat of [-133.6, -128.4, -137.9, -123.9]) {
    let onceki = null;
    for (let x = 65.0; x <= 93.2; x += 2.35) {
      const ust = new THREE.Vector3(x, ZEMIN + 0.92, zHat);
      const d = new THREE.CylinderGeometry(0.03, 0.03, 0.92, 8); d.translate(x, ZEMIN + 0.46, zHat);
      const taban = new THREE.CylinderGeometry(0.14, 0.16, 0.04, 14); taban.translate(x, ZEMIN + 0.02, zHat);
      const top = new THREE.SphereGeometry(0.05, 10, 8); top.translate(x, ZEMIN + 0.95, zHat);
      direkG.push(d, taban, top);
      if (onceki) {
        const orta = onceki.clone().add(ust).multiplyScalar(0.5); orta.y -= 0.22;
        ipG.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(onceki, orta, ust), 10, 0.022, 6));
      }
      onceki = ust;
    }
  }
  G.add(new THREE.Mesh(mergeGeometries(direkG), pirinc));
  G.add(new THREE.Mesh(mergeGeometries(ipG), kirmizi));

  // pencere: parlak buzlu cam, bronz kafes, üstte altın tonoz
  const PZ1 = -133.8, PZ2 = -128.0, PY0 = -19.77, PY1 = -9.4, PY2 = -7.5, pg = PZ2 - PZ1;
  G.add(duzlem(new THREE.MeshBasicMaterial({ color: 0xfff6e6, fog: false }), pg, PY2 - PY0,
    new THREE.Vector3(103.95, (PY0 + PY2) / 2, (PZ1 + PZ2) / 2), 'x', -1));
  const kf = kafes(); kf.repeat.set(pg / 1.2, (PY1 - PY0) / 1.2);
  G.add(duzlem(new THREE.MeshStandardMaterial({ color: 0x8a6a30, emissive: 0x3a2810, alphaMap: kf, alphaTest: 0.5, metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide }),
    pg, PY1 - PY0, new THREE.Vector3(103.85, (PY0 + PY1) / 2, (PZ1 + PZ2) / 2), 'x', -1));
  G.add(duzlem(new THREE.MeshStandardMaterial({ color: 0xd8ad3c, metalness: 0.8, roughness: 0.3, emissive: 0x3a2a08 }), pg, PY2 - PY1,
    new THREE.Vector3(103.8, (PY1 + PY2) / 2, (PZ1 + PZ2) / 2), 'x', -1));

  // platform: beyaz mermer üst yüz; lahit: koyu kızıl mermer blok ve kaidesi (modeldeki yuvarlak lahdi örter)
  G.add(duzlem(new THREE.MeshStandardMaterial({ map: tekrarli(beyazMermer(), 6.4, pg, 1.6), roughness: 0.25 }),
    6.4, pg, new THREE.Vector3(101.2, PY0 + 0.005, (PZ1 + PZ2) / 2), 'y', +1));
  const lm = new THREE.MeshStandardMaterial({ map: lahitMermer(), roughness: 0.2 });
  G.add(kutu(new THREE.MeshStandardMaterial({ color: 0x2e2422, roughness: 0.3 }), 99.35, 102.6, PY0, PY0 + 0.18, -131.85, -129.95));
  G.add(kutu(lm, 99.5, 102.45, PY0 + 0.18, -18.0, -131.7, -130.1));

  G.userData.carpmaz = true;
  return G;
}

// ---------- ortak: gökyüzü, ağaçlar, tabela, gölge ----------
// ufka doğru açılan gökyüzü kubbesi (sahneye eklenir, kameranın konumunu izler)
export function gokKubbe() {
  const t = tuval(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#3f78b8'); gr.addColorStop(0.42, '#8fbbe0'); gr.addColorStop(0.5, '#dfe8ee');
    gr.addColorStop(0.52, '#c9c7bd'); gr.addColorStop(1, '#8e8a7d');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16),
    new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -10; m.name = 'gok';
  return m;
}

// çam ve yuvarlak tepeli ağaçlar (InstancedMesh: yüzlercesi tek çizimde)
function agaclar(noktalar, zeminY, tohum = 3) {
  const r = rastgele(tohum), G = new THREE.Group(); G.name = 'agaclar';
  const govde = new THREE.CylinderGeometry(0.18, 0.28, 1, 6); govde.translate(0, 0.5, 0);
  const cam = new THREE.ConeGeometry(1, 1, 7); cam.translate(0, 0.5, 0);
  const yuvarlak = new THREE.IcosahedronGeometry(1, 1);
  const gMat = new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.9 });
  const cMat = new THREE.MeshStandardMaterial({ color: 0x2f4f2a, roughness: 0.85, flatShading: true });
  const yMat = new THREE.MeshStandardMaterial({ color: 0x4a6b32, roughness: 0.85, flatShading: true });
  const camlar = noktalar.filter(() => r() < 0.7);
  const digerleri = noktalar.filter((p) => !camlar.includes(p));
  const govdeI = new THREE.InstancedMesh(govde, gMat, noktalar.length);
  const camI = new THREE.InstancedMesh(cam, cMat, camlar.length);
  const yI = new THREE.InstancedMesh(yuvarlak, yMat, digerleri.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
  const boylar = new Map();
  noktalar.forEach((p, i) => {
    const h = 7 + r() * 7; boylar.set(p, h);
    Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
    M.compose(P.set(p[0], zeminY, p[1]), Q, S.set(1, camlar.includes(p) ? h * 0.35 : h * 0.55, 1)); govdeI.setMatrixAt(i, M);
  });
  camlar.forEach((p, i) => {
    const h = boylar.get(p);
    M.compose(P.set(p[0], zeminY + h * 0.25, p[1]), Q, S.set(h * 0.28, h * 0.8, h * 0.28)); camI.setMatrixAt(i, M);
  });
  digerleri.forEach((p, i) => {
    const h = boylar.get(p);
    M.compose(P.set(p[0], zeminY + h * 0.62, p[1]), Q, S.set(h * 0.32, h * 0.3, h * 0.32)); yI.setMatrixAt(i, M);
  });
  G.add(govdeI, camI, yI);
  return G;
}

// ızgara halinde nokta üret (biraz düzensiz)
function sira(x, z1, z2, adim, r, sapma = 1.2) {
  const a = []; for (let z = z1; z <= z2; z += adim) a.push([x + (r() - 0.5) * sapma, z + (r() - 0.5) * sapma]); return a;
}

// müze tarzı bilgi tabelası: { x, z, y, yon (derece), ust, baslik, satirlar[] }
export function tabela(t) {
  const G = new THREE.Group(); G.name = 'sahne_tabelasi'; G.userData.carpmaz = true;
  const yazi = tuval(1024, 640, (g, w, h) => {
    g.fillStyle = '#1b1712'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9a96e'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#c9a96e'; g.font = '600 38px sans-serif'; g.fillText((t.ust || '').toUpperCase(), 60, 100);
    g.fillStyle = '#f3ece0'; g.font = 'bold 88px serif'; g.fillText(t.baslik, 60, 200);
    g.fillStyle = '#ddd2bf'; g.font = '42px sans-serif';
    (t.satirlar || []).forEach((s, i) => g.fillText(s, 60, 290 + i * 66));
  });
  yazi.wrapS = yazi.wrapT = THREE.ClampToEdgeWrapping; yazi.anisotropy = 8;
  const pano = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.75), new THREE.MeshBasicMaterial({ map: yazi }));
  pano.position.set(0, 1.25, 0.03); pano.rotation.x = -0.25;
  const ayak = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.08), new THREE.MeshStandardMaterial({ color: 0x2a2520, metalness: 0.5, roughness: 0.5 }));
  ayak.position.y = 0.575;
  const arka = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.81, 0.04), ayak.material);
  arka.position.set(0, 1.25, 0); arka.rotation.x = -0.25;
  G.add(ayak, arka, pano);
  G.position.set(t.x, t.y ?? 0, t.z); G.rotation.y = (t.yon || 0) * Math.PI / 180;
  return G;
}

// yumuşak yer gölgesi (gerçek gölge yerine; ucuz)
function golge(en, boy, opak = 0.45) {
  const t = tuval(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, `rgba(0,0,0,${opak})`); gr.addColorStop(0.6, `rgba(0,0,0,${opak * 0.5})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(en, boy), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 1;
  return m;
}

// ---------- Anıtkabir: Tören Meydanı zemini (halı-kilim desenli taş) ve çevredeki park ----------
function kilim() {
  return tuval(1024, 1024, (g, w, h) => {
    const r = rastgele(41), K = '#8b3a2e', S = '#2b2826', B = '#d8ccb2', A = '#c9b994';
    g.fillStyle = B; g.fillRect(0, 0, w, h);
    const tas = w / 10;                                  // 0,9 m taşlar (9 m karo)
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
      g.fillStyle = r() > 0.5 ? B : A; g.globalAlpha = 0.35; g.fillRect(i * tas, j * tas, tas, tas);
    }
    g.globalAlpha = 1;
    // kenar şeridi: kırmızı-siyah zikzak
    const kenar = (y0, yatay) => {
      g.fillStyle = K;
      for (let i = 0; i < 20; i++) {
        g.beginPath();
        const a = i * w / 20, b = a + w / 40, c = a + w / 20, u = y0, v = y0 + 46;
        if (yatay) { g.moveTo(a, v); g.lineTo(b, u); g.lineTo(c, v); } else { g.moveTo(v, a); g.lineTo(u, b); g.lineTo(v, c); }
        g.closePath(); g.fill();
      }
      g.fillStyle = S; if (yatay) g.fillRect(0, y0 + 46, w, 10); else g.fillRect(y0 + 46, 0, 10, h);
    };
    kenar(20, true); kenar(20, false);
    // orta: "göz" baklavası, içinde koçboynuzu çengelleri
    const m = w / 2 + 33, s = w * 0.27;
    const baklava = (k, renk) => { g.fillStyle = renk; g.beginPath(); g.moveTo(m, m - k); g.lineTo(m + k, m); g.lineTo(m, m + k); g.lineTo(m - k, m); g.closePath(); g.fill(); };
    baklava(s, S); baklava(s * 0.86, K); baklava(s * 0.55, B); baklava(s * 0.3, S);
    g.strokeStyle = B; g.lineWidth = 16;
    for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      g.beginPath(); g.moveTo(m + dx * s * 0.62, m); g.lineTo(m + dx * s * 0.62, m + dy * s * 0.22); g.lineTo(m + dx * s * 0.45, m + dy * s * 0.22); g.stroke();
    }
    g.fillStyle = '#c9a24a'; for (const [x, y] of [[0.22, 0.22], [0.82, 0.22], [0.22, 0.82], [0.82, 0.82]]) {   // sarı traverten
      g.beginPath(); g.moveTo(w * x, h * y - 40); g.lineTo(w * x + 40, h * y); g.lineTo(w * x, h * y + 40); g.lineTo(w * x - 40, h * y); g.closePath(); g.fill();
    }
    // taş derzleri
    g.strokeStyle = 'rgba(70,60,45,0.45)'; g.lineWidth = 2;
    for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(i * tas, 0); g.lineTo(i * tas, h); g.stroke(); g.beginPath(); g.moveTo(0, i * tas); g.lineTo(w, i * tas); g.stroke(); }
  });
}
export function anitkabir_cevre(kok) {
  const G = new THREE.Group(); G.name = 'detay_anitkabir_cevre';
  // Tören Meydanı zemini: modelin "ana_zemin" parçasına yukarıdan izdüşümlü (x,z) doku
  const zemin = kok.getObjectByName('ana_zemin');
  if (zemin) {
    const doku = kilim(); doku.repeat.set(1, 1);
    const mat = new THREE.MeshStandardMaterial({ map: doku, roughness: 0.55 });
    kok.updateMatrixWorld(true);
    const ters = kok.matrixWorld.clone().invert(), v = new THREE.Vector3();
    zemin.traverse((o) => {
      if (!o.isMesh) return;
      const m = new THREE.Matrix4().multiplyMatrices(ters, o.matrixWorld), pos = o.geometry.attributes.position;
      const uv = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m); uv[i * 2] = v.x / 9; uv[i * 2 + 1] = v.z / 9; }
      o.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      o.material = mat;
    });
  }
  // park: Aslanlı Yol'un iki yanında çam sıraları, ana yapının çevresinde dağınık ağaçlar
  const r = rastgele(17), Y = -32.95, nk = [];
  for (const x of [-52, -60, 14, 22]) nk.push(...sira(x, -400, -196, 7.5, r));
  const disari = (x, z) => !(x > -100 && x < 124 && z > -196 && z < -66) && !(x > -50 && x < 12 && z < -180) && !(x > -70 && x < 32 && z < -405);
  for (let i = 0; nk.length < 360 && i < 4000; i++) {
    const x = -170 + r() * 330, z = -260 + r() * 230;
    if (disari(x, z) && !(z < -196 && x > -68 && x < 30)) nk.push([x, z]);
  }
  G.add(agaclar(nk, Y, 5));
  G.userData.carpmaz = true;
  return G;
}

// ---------- Galata: parke taşı meydan, eski İstanbul binaları, sokak lambaları ----------
function parke() {
  return tuval(512, 512, (g, w, h) => {
    const r = rastgele(53); g.fillStyle = '#5b5852'; g.fillRect(0, 0, w, h);
    const t = w / 8;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) {
      const x = i * t - (j % 2) * t / 2, y = j * t, c = 95 + r() * 45;
      g.fillStyle = `rgb(${c},${c * 0.97},${c * 0.92})`;
      g.beginPath(); g.roundRect(x + 4, y + 4, t - 8, t - 8, 10); g.fill();
    }
  });
}
function cephe(renk, kat) {
  return tuval(256, 512, (g, w, h) => {
    g.fillStyle = renk; g.fillRect(0, 0, w, h);
    const kh = h / kat;
    for (let k = 0; k < kat; k++) {
      const y = k * kh;
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(0, y + kh - 8, w, 6);          // kat silmesi
      for (let i = 0; i < 3; i++) {
        const x = 22 + i * (w - 44) / 3;
        g.fillStyle = '#f1ece2'; g.fillRect(x - 4, y + kh * 0.22 - 4, (w - 44) / 3 - 28, kh * 0.6 + 8);
        g.fillStyle = k === kat - 1 ? '#4a3a2c' : '#2c3238'; g.fillRect(x, y + kh * 0.22, (w - 44) / 3 - 36, kh * 0.6);
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, y + kh * 0.22, ((w - 44) / 3 - 36) / 2, kh * 0.6);
      }
    }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, w, 10);
  });
}
export function galata_cevre() {
  const G = new THREE.Group(); G.name = 'detay_galata';
  const r = rastgele(61);
  const yer = new THREE.Mesh(new THREE.CircleGeometry(70, 48), new THREE.MeshStandardMaterial({ map: tekrarli(parke(), 70, 70, 2.4), roughness: 0.8 }));
  yer.rotation.x = -Math.PI / 2; yer.position.y = 0.01; G.add(yer);
  const g = golge(30, 30, 0.35); g.position.y = 0.02; G.add(g);
  const renkler = ['#d9b26a', '#c98b6b', '#e2cfa3', '#b8735a', '#d7c2a0', '#a9b59a', '#e0b48a'];
  const cati = new THREE.MeshStandardMaterial({ color: 0x9c4a2e, roughness: 0.8 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + r() * 0.08, R = 34 + r() * 6;
    const en = 11 + r() * 4, der = 10, kat = 3 + (r() * 3 | 0), boy = kat * 3.6;
    const mat = new THREE.MeshStandardMaterial({ map: tekrarli(cephe(renkler[i % renkler.length], kat), en, boy, 1), roughness: 0.85 });
    mat.map.repeat.set(Math.round(en / 4), 1);
    const b = new THREE.Mesh(new THREE.BoxGeometry(en, boy, der), mat);
    b.position.set(Math.sin(a) * R, boy / 2, Math.cos(a) * R); b.rotation.y = a; G.add(b);
    const c = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(en, der) / 2, 3, 4), cati);
    c.position.set(b.position.x, boy + 1.5, b.position.z); c.rotation.y = a + Math.PI / 4; c.scale.set(1, 1, der / en); G.add(c);
  }
  const demir = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, metalness: 0.6, roughness: 0.5 });
  const fener = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffc870, emissiveIntensity: 0.8 });
  const dG = [], fG = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2, R = 15;
    const x = Math.sin(a) * R, z = Math.cos(a) * R;
    const d = new THREE.CylinderGeometry(0.07, 0.1, 4, 8); d.translate(x, 2, z); dG.push(d);
    const f = new THREE.BoxGeometry(0.35, 0.5, 0.35); f.translate(x, 4.2, z); fG.push(f);
    const t = new THREE.ConeGeometry(0.32, 0.3, 4); t.rotateY(Math.PI / 4); t.translate(x, 4.6, z); dG.push(t);
  }
  G.add(new THREE.Mesh(mergeGeometries(dG), demir), new THREE.Mesh(mergeGeometries(fG), fener));
  G.userData.carpmaz = true;
  return G;
}

// ---------- KAAN: beton apron, kaide, hangar, ışık direkleri, gölge ----------
function beton() {
  return tuval(512, 512, (g, w, h) => {
    const r = rastgele(71); g.fillStyle = '#9a9890'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { g.globalAlpha = 0.06; g.fillStyle = r() > 0.5 ? '#c4c1b6' : '#6f6d66'; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 30, 0, 6.3); g.fill(); }
    g.globalAlpha = 1; g.strokeStyle = '#5e5c56'; g.lineWidth = 4; g.strokeRect(0, 0, w, h);
  });
}
function oluklu() {
  return tuval(256, 64, (g, w, h) => {
    for (let x = 0; x < w; x++) { const c = 150 + 40 * Math.sin(x / w * Math.PI * 16); g.fillStyle = `rgb(${c},${c + 4},${c + 8})`; g.fillRect(x, 0, 1, h); }
  });
}
function kaan_cevre_ic() {
  const G = new THREE.Group(); G.name = 'detay_apron';
  const yer = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: tekrarli(beton(), 240, 240, 6), roughness: 0.9 }));
  yer.rotation.x = -Math.PI / 2; yer.position.y = 0.01; G.add(yer);
  const sari = new THREE.MeshBasicMaterial({ color: 0xe3b524 });
  const cizgi = new THREE.Mesh(new THREE.PlaneGeometry(220, 0.3), sari); cizgi.rotation.x = -Math.PI / 2; cizgi.position.set(0, 0.02, 0); G.add(cizgi);
  const cizgi2 = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 60), sari); cizgi2.rotation.x = -Math.PI / 2; cizgi2.position.set(-30, 0.02, 30); G.add(cizgi2);
  const celik = new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.7, roughness: 0.35 });
  // hangar: kemerli oluklu sac, uçağın arkasında
  const hMat = new THREE.MeshStandardMaterial({ map: tekrarli(oluklu(), 60, 40, 4), roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide });
  const kubbe = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 60, 32, 1, true, 0, Math.PI), hMat);   // üst yarım silindir
  kubbe.rotation.z = Math.PI / 2; kubbe.position.set(70, 0, 0); G.add(kubbe);
  const arkaDuvar = new THREE.Mesh(new THREE.CircleGeometry(22, 32, 0, Math.PI), hMat);
  arkaDuvar.rotation.y = -Math.PI / 2; arkaDuvar.position.set(100, 0, 0); G.add(arkaDuvar);
  const ic = new THREE.Mesh(new THREE.CircleGeometry(21.5, 32, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x23262a }));
  ic.rotation.y = -Math.PI / 2; ic.position.set(99.5, 0, 0); G.add(ic);
  // ışık direkleri
  const dG = [], lG = [];
  for (const [x, z] of [[-45, -40], [-45, 40], [30, -45], [30, 45]]) {
    dG.push(new THREE.CylinderGeometry(0.18, 0.3, 18, 10).translate(x, 9, z));
    lG.push(new THREE.BoxGeometry(2.4, 0.8, 0.6).translate(x, 18.2, z));
  }
  G.add(new THREE.Mesh(mergeGeometries(dG), celik));
  G.add(new THREE.Mesh(mergeGeometries(lG), new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xfff0c8, emissiveIntensity: 0.7 })));
  G.userData.carpmaz = true;
  return G;
}

// ---------- iniş takımları ve döner tabla (KAAN, ANKA-3) ----------
// Tekerler modelle birlikte döner (modelin içine eklenir). Her tekerin dikme boyu, model yüklenirken
// tam üstündeki gövde altına ışın atılarak ölçülür: teker havada kalmaz, gövdeye gömülmez.
// liste: [x, z, teker yarıçapı, teker sayısı] (kök metresi); eksen: uçağın boyu 'x' ya da 'z' boyunca
function inisTakimi(kok, liste, { eksen = 'x', tablaR = 13, kurdele = false, kapakli = true } = {}) {
  const ic = kok.userData.icerik; if (!ic) return;
  kok.updateMatrixWorld(true);
  const s = ic.scale.x, yukari = new THREE.Vector3(0, 1, 0), ray = new THREE.Raycaster();
  const G = new THREE.Group(); G.name = 'inis_takimi'; G.userData.carpmaz = true;
  G.scale.setScalar(1 / s); G.position.copy(ic.position).multiplyScalar(-1 / s);   // kök metresiyle çiz
  const lastik = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.9 });
  const jant = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.7, roughness: 0.35 });
  const dikme = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 0.6, roughness: 0.4 });
  const kapak = new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.6 });
  const lG = [], jG = [], dG = [], kG = [], rG = [];
  const dondur = (g) => (eksen === 'x' ? g.rotateX(Math.PI / 2) : g.rotateZ(Math.PI / 2));   // aks yanlamasına
  for (const [x, z, R, cift] of liste) {
    ray.set(new THREE.Vector3(x, 0.05, z), yukari); ray.far = 10;
    const h = ray.intersectObject(ic, true)[0]; if (!h) continue;
    const govdeAlti = h.point.y, en = 0.22;
    for (let k = 0; k < cift; k++) {
      const d = cift === 2 ? (k ? 0.17 : -0.17) : 0, ox = eksen === 'x' ? 0 : d, oz = eksen === 'x' ? d : 0;
      lG.push(dondur(new THREE.CylinderGeometry(R, R, en, 24)).translate(x + ox, R, z + oz));
      jG.push(dondur(new THREE.CylinderGeometry(R * 0.55, R * 0.55, en + 0.02, 16)).translate(x + ox, R, z + oz));
    }
    const boy = govdeAlti - R + 0.15;
    dG.push(new THREE.CylinderGeometry(0.075, 0.09, boy, 12).translate(x, R + boy / 2, z));
    const kb = Math.min(1.2, boy * 0.7), yan = (eksen === 'x' ? z : x) >= 0 ? 0.45 : -0.45;
    if (kapakli) kG.push(eksen === 'x' ? new THREE.BoxGeometry(1.6, kb, 0.04).translate(x, govdeAlti - kb / 2, z + yan)
                          : new THREE.BoxGeometry(0.04, kb, 1.6).translate(x + yan, govdeAlti - kb / 2, z));
    if (kurdele) rG.push(new THREE.PlaneGeometry(0.07, 0.42).translate(x + 0.12, R + boy * 0.45, z + 0.12));   // "uçuştan önce çıkar"
  }
  G.add(new THREE.Mesh(mergeGeometries(lG), lastik), new THREE.Mesh(mergeGeometries(jG), jant),
        new THREE.Mesh(mergeGeometries(dG), dikme));
  if (kG.length) G.add(new THREE.Mesh(mergeGeometries(kG), kapak));
  if (rG.length) G.add(new THREE.Mesh(mergeGeometries(rG), new THREE.MeshStandardMaterial({ color: 0xd01818, side: THREE.DoubleSide })));
  if (tablaR) {                                                     // döner tabla: uçakla birlikte döner
    const tabla = new THREE.Mesh(new THREE.CylinderGeometry(tablaR, tablaR + 0.3, 0.12, 64),
      new THREE.MeshStandardMaterial({ color: 0x6a6e74, metalness: 0.35, roughness: 0.5 }));
    tabla.position.y = 0.06; G.add(tabla);
    const halka = new THREE.Mesh(new THREE.TorusGeometry(tablaR - 0.4, 0.06, 6, 96), new THREE.MeshBasicMaterial({ color: 0xe3b524 }));
    halka.rotation.x = Math.PI / 2; halka.position.y = 0.125; G.add(halka);
  }
  ic.add(G);
}
export function kaan_teker(kok) {
  inisTakimi(kok, [[-6.6, 0, 0.3, 2], [1.4, -2.1, 0.42, 1], [1.4, 2.1, 0.42, 1]], { eksen: 'x', tablaR: 13 });
  return new THREE.Group();
}

// ---------- ANKA-3: boya, turuncu podlar, kırmızı hava girişi kapağı, iniş takımları ----------
// Model burnu +z yönünde; kök metresinde burun z≈+5,2, firar kenarı z≈-5,2, kanat uçları x≈±6,5.
export function anka_ayrinti(kok) {
  const ic = kok.userData.icerik; if (!ic) return new THREE.Group();
  ic.traverse((o) => {
    if (o.isMesh && o.name.startsWith('govde')) o.material = new THREE.MeshStandardMaterial({ color: 0x3a4552, roughness: 0.55, metalness: 0.15 });
  });
  inisTakimi(kok, [[0, 3.3, 0.22, 1], [-1.9, -0.9, 0.3, 1], [1.9, -0.9, 0.3, 1]], { eksen: 'z', tablaR: 8.5, kurdele: true });
  // turuncu podlar ve kırmızı kapak: alt ve üst yüzey ışınla bulunur
  kok.updateMatrixWorld(true);
  const s = ic.scale.x, ray = new THREE.Raycaster();
  const G = new THREE.Group(); G.userData.carpmaz = true;
  G.scale.setScalar(1 / s); G.position.copy(ic.position).multiplyScalar(-1 / s);
  const turuncu = new THREE.MeshStandardMaterial({ color: 0xf06a1c, roughness: 0.45 });
  for (const x of [-3.7, 3.7]) {
    ray.set(new THREE.Vector3(x, 0.05, -1.6), new THREE.Vector3(0, 1, 0)); ray.far = 10;
    const h = ray.intersectObject(ic, true)[0]; if (!h) continue;
    const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.3, 6, 12), turuncu);
    pod.rotation.x = Math.PI / 2; pod.position.set(x, h.point.y - 0.3, -1.4); G.add(pod);
    const pilon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.6), new THREE.MeshStandardMaterial({ color: 0x3a4552 }));
    pilon.position.set(x, h.point.y - 0.08, -1.4); G.add(pilon);
  }
  ray.set(new THREE.Vector3(0, 10, 2.6), new THREE.Vector3(0, -1, 0)); ray.far = 20;
  const ust = ray.intersectObject(ic, true)[0];
  if (ust) {
    const kapakG = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.55), new THREE.MeshStandardMaterial({ color: 0xd8333a, roughness: 0.5 }));
    kapakG.position.set(0, ust.point.y + 0.03, 2.6); G.add(kapakG);
  }
  ic.add(G);
  return new THREE.Group();
}

// ---------- apron (KAAN, ANKA-3) ----------
function apron(golgeEn, golgeBoy) {
  const G = kaan_cevre_ic();
  const gl = golge(golgeEn, golgeBoy, 0.5); gl.position.y = 0.135; G.add(gl);
  return G;
}
export function kaan_cevre() { return apron(26, 22); }
export function anka_cevre() { return apron(15, 13); }

// ---------- TCG Anadolu: hareketli deniz, rıhtım (üstünde yürünür), babalar ----------
function deniz() {
  return tuval(512, 512, (g, w, h) => {
    const r = rastgele(81); g.fillStyle = '#2f5566'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) {
      const x = r() * w, y = r() * h, l = 6 + r() * 26;
      g.strokeStyle = r() > 0.5 ? 'rgba(160,200,210,0.16)' : 'rgba(20,45,55,0.22)'; g.lineWidth = 1 + r() * 2;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y); g.stroke();
    }
  });
}
export function anadolu_cevre(kok) {
  const G = new THREE.Group(); G.name = 'detay_anadolu';
  const d = deniz(); d.repeat.set(220, 220);
  const su = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ map: d, color: 0xb8c8cc, roughness: 0.25, metalness: 0.1 }));
  su.rotation.x = -Math.PI / 2; su.position.y = 0; su.userData.carpmaz = true; G.add(su);
  // uzakta kıyı tepeleri
  const tepeG = [];
  const r = rastgele(83);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2, R = 1500 + r() * 300, h = 60 + r() * 140;
    tepeG.push(new THREE.ConeGeometry(220 + r() * 180, h, 7).translate(Math.sin(a) * R, h / 2 - 5, Math.cos(a) * R));
  }
  const tepe = new THREE.Mesh(mergeGeometries(tepeG), new THREE.MeshStandardMaterial({ color: 0x7d8a78, roughness: 1, flatShading: true }));
  tepe.userData.carpmaz = true; G.add(tepe);
  // rıhtım: geminin sancak tarafında, üstü deniz seviyesinden 2,5 m yüksek (çarpışmaya katılır: üstünde yürünür)
  const bet = new THREE.MeshStandardMaterial({ map: tekrarli(beton(), 22, 160, 6), roughness: 0.9 });
  const rihtim = kutu(bet, 21.5, 46, -6, 2.5, -40, 120); rihtim.name = 'rihtim'; G.add(rihtim);
  const kenar = kutu(new THREE.MeshStandardMaterial({ color: 0xe0c040, roughness: 0.6 }), 21.5, 21.9, 2.5, 2.62, -40, 120); G.add(kenar);
  const demir = new THREE.MeshStandardMaterial({ color: 0x2a2c2e, metalness: 0.5, roughness: 0.5 });
  const lastik = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
  const bG = [], uG = [];
  for (let z = -30; z <= 110; z += 14) {
    bG.push(new THREE.CylinderGeometry(0.28, 0.34, 0.7, 14).translate(22.6, 2.85, z), new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14).translate(22.6, 3.25, z));
    uG.push(new THREE.CylinderGeometry(0.6, 0.6, 2.2, 16).rotateX(Math.PI / 2).translate(21.0, 1.0, z + 7));   // usturmaça (yatay)
  }
  const baba = new THREE.Mesh(mergeGeometries(bG), demir); baba.userData.carpmaz = true; G.add(baba);
  const ust = new THREE.Mesh(mergeGeometries(uG), lastik); ust.userData.carpmaz = true; G.add(ust);
  // seyir terası: geminin sancak tarafında, ≈55 m uzakta, üstü su seviyesinden 22 m yüksek (üstünde yürünür)
  const cephe = new THREE.MeshStandardMaterial({ color: 0xb9b4a8, roughness: 0.9 });
  const teras = kutu(cephe, 54, 82, -6, 22, 14, 62); teras.name = 'seyir_terasi'; G.add(teras);
  const tUst = new THREE.Mesh(new THREE.PlaneGeometry(28, 48), new THREE.MeshStandardMaterial({ map: tekrarli(parke(), 28, 48, 2.4), roughness: 0.85 }));
  tUst.rotation.x = -Math.PI / 2; tUst.position.set(68, 22.01, 38); tUst.userData.carpmaz = true; G.add(tUst);
  // cephede pencere sıraları
  const pen = tuval(256, 256, (g, w, h) => { g.fillStyle = '#b9b4a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#3d4a55';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(14 + i * 62, 20 + j * 62, 36, 30); });
  const penD = new THREE.Mesh(new THREE.PlaneGeometry(48, 24), new THREE.MeshStandardMaterial({ map: tekrarli(pen, 48, 24, 6), roughness: 0.8 }));
  penD.rotation.y = -Math.PI / 2; penD.position.set(53.98, 9, 38); penD.userData.carpmaz = true; G.add(penD);
  // korkuluk: cam panel ve paslanmaz küpeşte (gemiye bakan kenar ve iki yan)
  const cam = new THREE.MeshStandardMaterial({ color: 0x9fc4d0, transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false });
  const celik = new THREE.MeshStandardMaterial({ color: 0xd0d4d8, metalness: 0.8, roughness: 0.3 });
  const kG = [], cG = [];
  for (const [x1, z1, x2, z2] of [[54.3, 14.3, 54.3, 61.7], [54.3, 14.3, 81.7, 14.3], [54.3, 61.7, 81.7, 61.7]]) {
    const L = Math.hypot(x2 - x1, z2 - z1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, dik = x1 === x2;
    cG.push(new THREE.BoxGeometry(dik ? 0.03 : L, 1.0, dik ? L : 0.03).translate(cx, 22.55, cz));
    kG.push(new THREE.BoxGeometry(dik ? 0.08 : L, 0.06, dik ? L : 0.08).translate(cx, 23.08, cz));
  }
  const camM = new THREE.Mesh(mergeGeometries(cG), cam); camM.userData.carpmaz = true; G.add(camM);
  const kpM = new THREE.Mesh(mergeGeometries(kG), celik); kpM.userData.carpmaz = true; G.add(kpM);
  // teras lambaları
  const lG = [], fG = [];
  for (const z of [20, 32, 44, 56]) {
    lG.push(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 8).translate(56, 23.8, z));
    fG.push(new THREE.SphereGeometry(0.22, 12, 8).translate(56, 25.7, z));
  }
  const lM = new THREE.Mesh(mergeGeometries(lG), new THREE.MeshStandardMaterial({ color: 0x2a2c2e, metalness: 0.5, roughness: 0.5 })); lM.userData.carpmaz = true; G.add(lM);
  const fM = new THREE.Mesh(mergeGeometries(fG), new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xffe9b0, emissiveIntensity: 0.6 })); fM.userData.carpmaz = true; G.add(fM);
  // hafif dalga: deniz dokusu yavaşça kayar
  (kok.userData.guncelle ??= []).push((dt) => { d.offset.x += dt * 0.004; d.offset.y += dt * 0.0025; });
  return G;
}

// ---------- Altay: arazi, palet izleri, tepeler, ağaçlar ----------
function arazi() {
  return tuval(1024, 1024, (g, w, h) => {
    const r = rastgele(91); g.fillStyle = '#6d6a45'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      g.globalAlpha = 0.12; g.fillStyle = ['#7c8a4a', '#5e6a3a', '#8a7a55', '#6e5e40'][(r() * 4) | 0];
      g.beginPath(); g.arc(r() * w, r() * h, 6 + r() * 40, 0, 6.3); g.fill();
    }
    g.globalAlpha = 1;
  });
}
export function altay_cevre() {
  const G = new THREE.Group(); G.name = 'detay_altay'; G.userData.carpmaz = true;
  const yer = new THREE.Mesh(new THREE.CircleGeometry(400, 64), new THREE.MeshStandardMaterial({ map: tekrarli(arazi(), 800, 800, 12), roughness: 1 }));
  yer.rotation.x = -Math.PI / 2; yer.position.y = 0.01; G.add(yer);
  // palet izleri: tankın gelişi (iki koyu şerit)
  const iz = tuval(64, 512, (g, w, h) => { for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(40,32,22,0.55)'; g.fillRect(0, y, w, 5); } });
  iz.wrapS = iz.wrapT = THREE.RepeatWrapping; iz.repeat.set(1, 20);
  const izMat = new THREE.MeshBasicMaterial({ map: iz, transparent: true, depthWrite: false });
  for (const x of [-1.5, 1.5]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 80), izMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, -44); G.add(m); }
  const gl = golge(6, 10.5, 0.55); gl.position.y = 0.03; G.add(gl);
  const r = rastgele(93), tepeG = [];
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2, R = 600 + r() * 200, h = 40 + r() * 90;
    tepeG.push(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(160 + r() * 160, h, 160 + r() * 160).translate(Math.sin(a) * R, 0, Math.cos(a) * R));
  }
  G.add(new THREE.Mesh(mergeGeometries(tepeG), new THREE.MeshStandardMaterial({ color: 0x77805a, roughness: 1, flatShading: true })));
  const nk = [];
  for (let i = 0; i < 140; i++) { const a = r() * 6.28, R = 45 + r() * 160; nk.push([Math.sin(a) * R, Math.cos(a) * R]); }
  G.add(agaclar(nk, 0, 95));
  return G;
}

// ---------- Türksat 6A: uzay, yıldızlar, Dünya, Güneş ----------
function yildizlar() {
  return tuval(2048, 1024, (g, w, h) => {
    const r = rastgele(101); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      const b = r(), a = 0.25 + b * 0.75; g.fillStyle = `rgba(${200 + r() * 55},${200 + r() * 55},255,${a})`;
      const s = b > 0.97 ? 2 : 1; g.fillRect(r() * w, r() * h, s, s);
    }
    const gr = g.createLinearGradient(0, h * 0.35, 0, h * 0.65);                     // Samanyolu şeridi
    gr.addColorStop(0, 'rgba(120,120,160,0)'); gr.addColorStop(0.5, 'rgba(150,140,180,0.10)'); gr.addColorStop(1, 'rgba(120,120,160,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
// basit değer gürültüsü (kıtalar ve bulutlar için)
function gurultuUret(tohum) {
  const r = rastgele(tohum), N = 256, t = new Float32Array(N * N); for (let i = 0; i < t.length; i++) t[i] = r();
  const v = (x, y) => t[((y & (N - 1)) * N) + (x & (N - 1))];
  const tek = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (v(xi, yi) * (1 - sx) + v(xi + 1, yi) * sx) * (1 - sy) + (v(xi, yi + 1) * (1 - sx) + v(xi + 1, yi + 1) * sx) * sy; };
  return (x, y, okt = 5) => { let s = 0, a = 0.5, f = 1; for (let o = 0; o < okt; o++) { s += a * tek(x * f, y * f); a *= 0.5; f *= 2; } return s; };
}
function dunyaDokusu() {
  const W = 1024, H = 512, n = gurultuUret(7);
  return tuval(W, H, (g) => {
    const im = g.createImageData(W, H), d = im.data;
    for (let y = 0; y < H; y++) {
      const enlem = Math.abs(y / H - 0.5) * 2;
      for (let x = 0; x < W; x++) {
        const k = n(x / 64, y / 64), i = (y * W + x) * 4;
        let R, G, B;
        if (enlem > 0.94) { R = G = B = 232; }                                   // kutup buzulları
        else if (k > 0.53) {                                                     // kara
          const kuru = n(x / 40 + 50, y / 40, 3);
          const col = kuru > 0.62 ? [150, 125, 85] : [55 + kuru * 40, 95 + kuru * 30, 45 + kuru * 15];   // çöl ya da yeşil
          R = col[0] - enlem * 10; G = col[1] - enlem * 15; B = col[2];
        } else { const dr = (0.53 - k) * 2; R = 18 - dr * 10; G = 60 - dr * 25; B = 120 - dr * 20; } // okyanus
        d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
  });
}
function bulutDokusu() {
  const W = 1024, H = 512, n = gurultuUret(13);
  const t = tuval(W, H, (g) => {
    const im = g.createImageData(W, H), d = im.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = n(x / 48, y / 32, 5), a = Math.max(0, (k - 0.5) * 3.2), i = (y * W + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.min(255, a * 255);
    }
    g.putImageData(im, 0, 0);
  });
  t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function turksat_uzay(kok) {
  const G = new THREE.Group(); G.name = 'detay_uzay'; G.userData.carpmaz = true;
  const yd = yildizlar(); yd.wrapS = yd.wrapT = THREE.ClampToEdgeWrapping;
  const gokyuzu = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), new THREE.MeshBasicMaterial({ map: yd, side: THREE.BackSide, fog: false, depthWrite: false }));
  gokyuzu.renderOrder = -10; G.add(gokyuzu);
  // Dünya: altta, ufku eğri görünecek kadar yakın (ölçek sahne için küçültülmüş).
  // Gerçek kıta haritası ve bulut dokusu kutuphane/uzay klasöründen yüklenir; Türkiye uydunun önüne gelecek şekilde döndürülür.
  const yukle = (ad, renk) => new THREE.TextureLoader().load(`./kutuphane/uzay/${ad}`, (t) => {
    if (renk) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  });
  const dunyaMat = new THREE.MeshStandardMaterial({ map: yukle('dunya.jpg', true), roughnessMap: yukle('dunya_puruz.jpg'), roughness: 1, metalness: 0 });
  const dunyaM = new THREE.Mesh(new THREE.SphereGeometry(1400, 128, 96), dunyaMat);
  dunyaM.position.set(0, -1750, -900); dunyaM.rotation.set(-0.41, 3.95, 0); G.add(dunyaM);
  const bulut = new THREE.Mesh(new THREE.SphereGeometry(1409, 128, 96), new THREE.MeshStandardMaterial({ color: 0xffffff, alphaMap: yukle('bulut.jpg'), transparent: true, depthWrite: false, roughness: 1 }));
  bulut.position.copy(dunyaM.position); bulut.rotation.copy(dunyaM.rotation); G.add(bulut);
  // Dünya'dan yansıyan mavimsi ışık: uydunun gölgede kalan yüzleri (antenler) kapkara görünmesin
  const yansima = new THREE.DirectionalLight(0x9bb8ff, 0.9); yansima.position.set(0, -1, 0.5); G.add(yansima);
  // atmosfer parıltısı (kenarda mavi hâle)
  const atm = new THREE.Mesh(new THREE.SphereGeometry(1470, 96, 64), new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vec4 p = modelViewMatrix*vec4(position,1.); vP = p.xyz; gl_Position = projectionMatrix*p; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vP; void main(){ float f = pow(1.0 - abs(dot(normalize(-vP), vN)), 3.0); gl_FragColor = vec4(0.35,0.6,1.0,1.0)*f*1.4; }'
  }));
  atm.position.copy(dunyaM.position); G.add(atm);
  // Güneş: parlak disk ve hâle (ışık yönünde)
  const gt = tuval(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,250,1)'); gr.addColorStop(0.12, 'rgba(255,250,230,1)'); gr.addColorStop(0.3, 'rgba(255,220,160,0.35)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  gt.wrapS = gt.wrapT = THREE.ClampToEdgeWrapping;
  const gunesS = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  gunesS.scale.setScalar(520); G.add(gunesS);
  const L = new THREE.Vector3(-0.5, 1, 0.35).normalize(), _c = new THREE.Vector3(), _q = new THREE.Vector3();
  const hareket = uyduHareketi(kok);
  (kok.userData.guncelle ??= []).push((dt, kam) => {
    dunyaM.rotation.y += dt * 0.0012; bulut.rotation.y += dt * 0.0018;
    kam.getWorldPosition(_c); _q.copy(_c).addScaledVector(L, 2600);
    gunesS.position.copy(kok.worldToLocal(_q));
    hareket(dt);
  });
  return G;
}

// Güneş paneli kanadı (Türksat 6A): gövdeye bağlayan kol + 3 panel; hücreli koyu lacivert ön yüz, açık renk arka yüz.
// Ölçüler modelin kendi birimiyle (b: kanat boyu, en: kanat genişliği); x ekseni boyunca uzanır, z panel normali.
let hucreDoku = null;
function panelDokusu() {
  if (hucreDoku) return hucreDoku;
  hucreDoku = tuval(512, 256, (g, w, h) => {
    g.fillStyle = '#0d1a3c'; g.fillRect(0, 0, w, h);
    const sx = 16, sy = 8, cw = w / sx, ch = h / sy;
    for (let i = 0; i < sx; i++) for (let j = 0; j < sy; j++) {
      const t = 18 + ((i * 7 + j * 13) % 5) * 3;
      g.fillStyle = `rgb(${t},${t + 26},${t + 70})`; g.fillRect(i * cw + 1.5, j * ch + 1.5, cw - 3, ch - 3);
      g.fillStyle = 'rgba(170,185,215,0.35)'; g.fillRect(i * cw + cw * 0.25, j * ch + 1.5, 1, ch - 3); g.fillRect(i * cw + cw * 0.75, j * ch + 1.5, 1, ch - 3);
    }
    g.strokeStyle = '#b8c0cc'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  });
  hucreDoku.colorSpace = THREE.SRGBColorSpace; hucreDoku.anisotropy = 4;
  return hucreDoku;
}
function paneliKur(b, en) {
  const K = new THREE.Group(); K.userData.carpmaz = true;
  const kalin = en * 0.025;
  const on = new THREE.MeshStandardMaterial({ map: panelDokusu(), metalness: 0.55, roughness: 0.28, color: 0xffffff });
  const arka = new THREE.MeshStandardMaterial({ color: 0xd9d6cc, metalness: 0.1, roughness: 0.7 });
  const kenar = new THREE.MeshStandardMaterial({ color: 0x8e939b, metalness: 0.6, roughness: 0.4 });
  const mats = [kenar, kenar, kenar, kenar, on, arka];          // +z ön (hücreler), -z arka
  const kol = b * 0.17, bosluk = b * 0.012, pb = (b - kol - bosluk * 2) / 3;
  // kol (yoke): iki ince çubuk, gövdeden ilk panele V biçiminde
  const kolMat = new THREE.MeshStandardMaterial({ color: 0x6a6e75, metalness: 0.7, roughness: 0.35 });
  for (const sY of [-1, 1]) {
    const L = Math.hypot(kol, en * 0.3), cub = new THREE.Mesh(new THREE.CylinderGeometry(en * 0.012, en * 0.012, L, 8), kolMat);
    cub.position.set(kol / 2, sY * en * 0.15, 0); cub.rotation.z = Math.PI / 2 - sY * Math.atan2(en * 0.3, kol); K.add(cub);
  }
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(pb, en, kalin), mats);
    p.position.set(kol + i * (pb + bosluk) + pb / 2, 0, 0); K.add(p);
    if (i) { const m = new THREE.Mesh(new THREE.BoxGeometry(bosluk * 1.2, en * 0.12, kalin * 0.8), kenar); m.position.set(kol + i * (pb + bosluk) - bosluk / 2, 0, 0); K.add(m); }
  }
  return K;
}

// Türksat 6A hareketleri: güneş panelleri ağır ağır Güneş'i izler, uydu hafifçe süzülür,
// arada bir itici puflar (yörünge düzeltmesi), antende yanıp sönen ışık.
function uyduHareketi(kok) {
  const ic = kok.userData.icerik; if (!ic) return () => {};
  const kanatlar = [];
  // model tek parça: |x| > 0,2 olan üçgenler güneş paneli kanatlarıdır; ayrı parçalara bölünür
  let govdeler = []; ic.traverse((o) => { if (o.isMesh) govdeler.push(o); });
  // kanatlar ayrı parça ('kanat') ise yalnız o bölünür: gövdeye yapışık eski kanat parçaları da kalkar
  const kanatParca = govdeler.find((o) => /kanat/.test(o.name) || /kanat/.test(o.parent && o.parent.name));
  const esik = kanatParca ? 0 : 0.2;
  if (kanatParca) govdeler = [kanatParca];
  for (const govde of govdeler) {
    const g = govde.geometry, pos = g.attributes.position, idx = g.index ? g.index.array : null;
    if (!idx) continue;
    const v = new THREE.Vector3(), kal = [], sol = [], sag = [];
    for (let t = 0; t < idx.length; t += 3) {
      let x = 0; for (let k = 0; k < 3; k++) x += v.fromBufferAttribute(pos, idx[t + k]).x / 3;
      (x < -esik ? sol : x > esik ? sag : kal).push(idx[t], idx[t + 1], idx[t + 2]);
    }
    if (!sol.length || !sag.length) continue;
    g.setIndex(kal);
    for (const parca of [sol, sag]) {
      // kanadın uzun ekseni (temel bileşen) ve gövdeye bağlandığı uç
      const ks = [...new Set(parca)], m = new THREE.Vector3();
      for (const i of ks) m.add(v.fromBufferAttribute(pos, i)); m.divideScalar(ks.length);
      const C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (const i of ks) { v.fromBufferAttribute(pos, i).sub(m); const a = [v.x, v.y, v.z]; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) C[r * 3 + c] += a[r] * a[c]; }
      let e = new THREE.Vector3(1, 0, 0);
      for (let n = 0; n < 30; n++) e = new THREE.Vector3(C[0] * e.x + C[1] * e.y + C[2] * e.z, C[3] * e.x + C[4] * e.y + C[5] * e.z, C[6] * e.x + C[7] * e.y + C[8] * e.z).normalize();
      let enYakin = Infinity, mafsal = m.clone();
      for (const i of ks) { v.fromBufferAttribute(pos, i); const d = Math.abs(v.x); if (d < enYakin) { enYakin = d; mafsal = m.clone().addScaledVector(e, v.clone().sub(m).dot(e)); } }
      // modelin buruşuk kanadı yerine temiz güneş paneli: kanadın ikinci ekseni (genişlik) ve kalınlık yönü
      const l1 = (() => { const t = C.slice(); const Ce = [t[0] * e.x + t[1] * e.y + t[2] * e.z, t[3] * e.x + t[4] * e.y + t[5] * e.z, t[6] * e.x + t[7] * e.y + t[8] * e.z]; return Ce[0] * e.x + Ce[1] * e.y + Ce[2] * e.z; })();
      const D = C.map((c, k) => c - l1 * [e.x, e.y, e.z][Math.floor(k / 3)] * [e.x, e.y, e.z][k % 3]);
      let e2 = new THREE.Vector3(0, 1, 0).cross(e).normalize();
      for (let n = 0; n < 30; n++) e2 = new THREE.Vector3(D[0] * e2.x + D[1] * e2.y + D[2] * e2.z, D[3] * e2.x + D[4] * e2.y + D[5] * e2.z, D[6] * e2.x + D[7] * e2.y + D[8] * e2.z).normalize();
      const nrm = new THREE.Vector3().crossVectors(e, e2).normalize();
      const u = [], w = [];
      for (const i of ks) { v.fromBufferAttribute(pos, i).sub(mafsal); u.push(v.dot(e)); w.push(v.clone().sub(m).add(mafsal).dot(e2)); }
      u.sort((a, b) => a - b); w.sort((a, b) => a - b);
      const yuzde = (a, p) => a[Math.floor(p * (a.length - 1))];
      let u0 = yuzde(u, 0.01), u1 = yuzde(u, 0.99); if (Math.abs(u0) > Math.abs(u1)) { e.negate(); [u0, u1] = [-u1, -u0]; }
      const boy = u1, en = yuzde(w, 0.97) - yuzde(w, 0.03);
      const km = paneliKur(boy, en);
      const yon = new THREE.Matrix4().makeBasis(e, e2, nrm).setPosition(mafsal);
      km.userData.yon = yon; km.matrixAutoUpdate = false; govde.parent.add(km);
      kanatlar.push({ km, govde, e, mafsal });
    }
  }
  // süzülme, itici puf ve yanıp sönen ışık: modelin içinde, metre cinsinden
  const s = ic.scale.x, G = new THREE.Group(); G.userData.carpmaz = true;
  G.scale.setScalar(1 / s); ic.add(G);
  const pufT = tuval(64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  pufT.wrapS = pufT.wrapT = THREE.ClampToEdgeWrapping;
  const puflar = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pufT, transparent: true, depthWrite: false, opacity: 0 }));
    sp.visible = false; G.add(sp); puflar.push({ sp, t: 0, v: new THREE.Vector3() });
  }
  const iticiler = [[new THREE.Vector3(2.5, 8.6, 2.6), new THREE.Vector3(0.6, 0.5, 0.6)], [new THREE.Vector3(-2.6, 2.2, -2.8), new THREE.Vector3(-0.6, -0.5, -0.6)]];
  const isik = new THREE.Sprite(new THREE.SpriteMaterial({ map: pufT, color: 0xff3030, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  isik.scale.setScalar(0.6); isik.position.set(-2.6, 9.8, -1.0); G.add(isik);
  const tabanY = ic.position.y, M = new THREE.Matrix4(), T1 = new THREE.Matrix4(), R = new THREE.Matrix4(), T2 = new THREE.Matrix4();
  let zaman = 0, sonraki = 3, sira = 0;
  return (dt) => {
    zaman += dt;
    // güneş panelleri: Güneş'i izler gibi ±25° ağır salınım
    const aci = 0.45 * Math.sin(zaman * 0.12);
    for (const k of kanatlar) {
      T1.makeTranslation(k.mafsal.x, k.mafsal.y, k.mafsal.z); R.makeRotationAxis(k.e, aci); T2.makeTranslation(-k.mafsal.x, -k.mafsal.y, -k.mafsal.z);
      k.km.matrix.copy(k.govde.matrix).multiply(T1).multiply(R).multiply(T2).multiply(k.km.userData.yon);
    }
    // süzülme: hafif yükselip alçalma ve yalpalama
    ic.position.y = tabanY + 0.18 * Math.sin(zaman * 0.5);
    ic.rotation.z = 0.025 * Math.sin(zaman * 0.33); ic.rotation.x = 0.018 * Math.sin(zaman * 0.27);
    // itici puflaması
    if ((sonraki -= dt) <= 0) {
      sonraki = 5 + Math.random() * 4; const [kn, yn] = iticiler[sira++ % 2];
      for (let i = 0; i < 7; i++) {
        const p = puflar.find((q) => q.t <= 0); if (!p) break;
        p.t = 1.4; p.sp.visible = true; p.sp.position.copy(kn);
        p.v.copy(yn).add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.5)).multiplyScalar(1.6 + Math.random());
      }
    }
    for (const p of puflar) {
      if (p.t <= 0) continue;
      p.t -= dt; const y = 1 - p.t / 1.4;
      p.sp.position.addScaledVector(p.v, dt); p.sp.scale.setScalar(0.3 + y * 1.8);
      p.sp.material.opacity = 0.7 * (1 - y);
      if (p.t <= 0) p.sp.visible = false;
    }
    // antende yanıp sönen ışık
    isik.material.opacity = (zaman % 1.6) < 0.18 ? 1 : 0.08;
  };
}

// ---------- TCG Anadolu: kodla kurulan gemi (Tripo modeli yerine temiz geometri) ----------
// Metre; pruva +z, kıç -z, su hattı y=0, omurga -6,8, uçuş güvertesi 19,7. Sancak (ada tarafı) -x.
const ANA = { L: 232, B: 16, OMURGA: -6.8, GUV: 19.7 };
function anaSuGenislik(z) {                       // su hattında yarı genişlik
  if (z > 40) return ANA.B * Math.sqrt(Math.max(0, 1 - ((z - 40) / 76) ** 2));
  if (z < -100) return ANA.B - 1.2 * ((-100 - z) / 16);
  return ANA.B;
}
function anaGuverteGenislik(z) {                  // uçuş güvertesi kenarında yarı genişlik
  if (z > 60) return ANA.B - 10.5 * ((z - 60) / 56) ** 1.6;
  return ANA.B;
}
function anaRampa(z) { return z > 86 ? 3.8 * ((z - 86) / 30) ** 2 : 0; }   // kayakla atlama rampası
function anaOmurga(z) { return z > 92 ? ANA.OMURGA + 7.5 * ((z - 92) / 24) ** 1.4 : ANA.OMURGA; }

function anaGovde() {
  const istasyon = []; for (let z = -116; z <= 116.01; z += 2) istasyon.push(z);
  // kesitte (bir yarı) noktalar: [yükseklik, genişlik oranı biçimi]
  const kesit = (z) => {
    const wl = anaSuGenislik(z), wd = anaGuverteGenislik(z), k = anaOmurga(z), ust = ANA.GUV + anaRampa(z);
    const wu = Math.min(wd, wl + 0.06 * (wd - wl) + 0.6);         // bordada hafif açılma
    const s = (y) => {
      if (y <= k) return 0;
      if (y < -5.3) return wl * 0.92 * Math.sqrt(Math.max(0, (y - k) / Math.max(0.01, -5.3 - k)));
      if (y < 0) return wl * (0.92 + 0.08 * ((y + 5.3) / 5.3));
      if (y < 10) return wl + (wu - wl) * (y / 10);
      return wu + (wd - wu) * ((y - 10) / (ust - 10));
    };
    const yler = [k, Math.max(k, -5.3), -3, -0.05, 0.05, 0.75, 0.85, 5, 10, 15, ust];
    return yler.map((y) => [s(y), Math.max(y, k)]);
  };
  const KIRMIZI = new THREE.Color('#6b2a25'), SIYAH = new THREE.Color('#1e2124'), GRI = new THREE.Color('#9da5ab');
  const pos = [], col = [], idx = [];
  const n = 11;
  istasyon.forEach((z) => {
    const k = kesit(z);
    for (const yan of [1, -1]) for (const [w, y] of k) {
      pos.push(yan * w, y, z);
      const c = y < 0 ? KIRMIZI : y < 0.8 ? SIYAH : GRI; col.push(c.r, c.g, c.b);
    }
  });
  const sat = 2 * n;
  for (let i = 0; i < istasyon.length - 1; i++) for (let yan = 0; yan < 2; yan++) for (let j = 0; j < n - 1; j++) {
    const a = i * sat + yan * n + j, b = a + 1, c = a + sat, d = c + 1;
    if (yan === 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  // kıç aynalığı (havuzluk kapısı) kapat
  const ilk = (yan, j) => yan * n + j;
  for (let j = 0; j < n - 1; j++) idx.push(ilk(0, j), ilk(0, j + 1), ilk(1, j), ilk(1, j), ilk(0, j + 1), ilk(1, j + 1));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide }));
}

function anaGuverteDokusu() {
  const PX = 8, W = 32 * PX, H = 232 * PX;      // metre başına 8 piksel
  const t = tuval(W, H, (g) => {
    const r = rastgele(121);
    g.fillStyle = '#4a4f55'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) { g.globalAlpha = 0.06; g.fillStyle = r() > 0.5 ? '#5a6067' : '#3c4045'; g.fillRect(r() * W, r() * H, 2 + r() * 6, 2 + r() * 6); }
    g.globalAlpha = 1;
    const X = (x) => (x + 16) * PX, Z = (z) => (116 - z) * PX;        // v: pruva üstte
    g.fillStyle = '#e8eae8';
    const xm = 2.5;                                                   // orta çizgi (adadan biraz uzak)
    for (let z = -100; z < 84; z += 12) g.fillRect(X(xm) - 2, Z(z + 6), 4, 6 * PX);
    for (const x of [-7.5, 14.2]) g.fillRect(X(x) - 1.5, Z(84), 3, 184 * PX);              // kenar çizgileri
    for (let z = -84; z <= 66; z += 30) g.fillRect(X(xm - 4), Z(z) - 2, 8 * PX, 4);        // iniş noktası çizgileri
    g.save(); g.strokeStyle = '#e8eae8'; g.lineWidth = 4; g.beginPath();                    // çapraz iniş hattı
    g.moveTo(X(xm - 3), Z(-110)); g.lineTo(X(12), Z(70)); g.stroke(); g.restore();
    g.strokeStyle = '#e0b52a'; g.lineWidth = 3; g.strokeRect(X(-2), Z(-64), 14 * PX, 14 * PX);   // kıç asansörü
    g.fillStyle = '#e2b52a'; g.fillRect(0, 0, W, 1.4 * PX);                                // rampa ucundaki sarı şerit
    g.font = `bold ${7 * PX}px sans-serif`; g.fillStyle = 'rgba(232,234,232,0.85)';
    g.save(); g.translate(X(xm), Z(-100)); g.rotate(Math.PI); g.textAlign = 'center'; g.fillText('400', 0, 0); g.restore();
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8;
  return t;
}
function anaGuverte() {
  const pos = [], uv = [], idx = [];
  const ist = []; for (let z = -116; z <= 116.01; z += 2) ist.push(z);
  ist.forEach((z) => {
    const w = anaGuverteGenislik(z), y = ANA.GUV + anaRampa(z) + 0.02;
    for (const x of [-w, w]) { pos.push(x, y, z); uv.push((x + 16) / 32, (z + 116) / 232); }
  });
  for (let i = 0; i < ist.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: anaGuverteDokusu(), roughness: 0.85 }));
}
function bayrakDokusu() {
  return tuval(300, 200, (g, w, h) => {
    g.fillStyle = '#e30a17'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(w * 0.375, h / 2, h * 0.25, 0, 6.3); g.fill();
    g.fillStyle = '#e30a17'; g.beginPath(); g.arc(w * 0.4, h / 2, h * 0.2, 0, 6.3); g.fill();
    g.fillStyle = '#fff'; g.save(); g.translate(w * 0.555, h / 2); g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? h * 0.05 : h * 0.125; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.closePath(); g.fill(); g.restore();
  });
}
function anaAda() {
  const G = new THREE.Group();
  const gri = new THREE.MeshStandardMaterial({ color: 0xaab1b6, roughness: 0.6, metalness: 0.1 });
  const koyu = new THREE.MeshStandardMaterial({ color: 0x1d242b, roughness: 0.2, metalness: 0.3 });
  const siyah = new THREE.MeshStandardMaterial({ color: 0x23262a, roughness: 0.8 });
  const beyaz = new THREE.MeshStandardMaterial({ color: 0xe9ebec, roughness: 0.5 });
  const Y = ANA.GUV;
  const k = (m, x1, x2, y1, y2, z1, z2) => { const b = kutu(m, x1, x2, y1, y2, z1, z2); G.add(b); return b; };
  k(gri, -16, -8.5, Y, Y + 10, -46, 6);                 // taban
  k(gri, -15.6, -9, Y + 10, Y + 16, -40, 1);            // ikinci kat
  k(gri, -15.2, -9.4, Y + 16, Y + 20, -12, 3);          // köprüüstü
  k(koyu, -15.25, -9.35, Y + 17.3, Y + 19, 3, 3.08);    // köprüüstü camları (ön)
  k(koyu, -9.42, -9.34, Y + 17.3, Y + 19, -11, 2.5);    // köprüüstü camları (iskele yanı)
  k(koyu, -8.56, -8.48, Y + 6, Y + 7.2, -44, 4);        // alt kat pencere şeridi
  // ön direk: konik kule, radar kubbeleri, kafes tepe
  const kule = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.6, 11, 4, 1), gri);
  kule.rotation.y = Math.PI / 4; kule.position.set(-12.3, Y + 25.5, -4); G.add(kule);
  for (const [dx, dy, r] of [[0, 32.2, 1.3], [-1.8, 29.5, 0.8], [1.8, 29.5, 0.8]]) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), beyaz); s.position.set(-12.3 + dx, Y + dy, -4); G.add(s);
  }
  k(gri, -13.3, -11.3, Y + 31, Y + 31.4, -5, -3);
  const anten = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4, 6), siyah); anten.position.set(-12.3, Y + 35.4, -4); G.add(anten);
  // baca ve arka direk
  k(gri, -14.6, -10, Y + 16, Y + 22, -34, -25);
  k(siyah, -14.7, -9.9, Y + 22, Y + 22.6, -34.1, -24.9);
  const dirk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 14, 8), gri); dirk.position.set(-12.3, Y + 23, -40); G.add(dirk);
  const yatay = kutu(gri, -15, -9.6, Y + 26, Y + 26.3, -40.3, -39.7); G.add(yatay);
  const radar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.8, 0.3), siyah); radar.position.set(-12.3, Y + 28.5, -40); G.add(radar);
  const bayrak = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), new THREE.MeshStandardMaterial({ map: bayrakDokusu(), side: THREE.DoubleSide, roughness: 0.8 }));
  bayrak.rotation.y = Math.PI / 2; bayrak.position.set(-12.3, Y + 28.6, -41.6); G.add(bayrak);
  // kat pencere şeritleri (iskele yüzü, ön yüz, sancak yüzü) ve kat çatılarında korkuluk
  for (const [y, x1, x2, z1, z2] of [[Y + 3, -16, -8.5, -46, 6], [Y + 12.6, -15.6, -9, -40, 1]]) {
    k(koyu, x2 - 0.04, x2 + 0.04, y, y + 0.9, z1 + 1.5, z2 - 1.5);
    k(koyu, x1 - 0.04, x1 + 0.04, y, y + 0.9, z1 + 1.5, z2 - 1.5);
    k(koyu, x1 + 1, x2 - 1, y, y + 0.9, z2 - 0.04, z2 + 0.04);
  }
  const korG = [];
  for (const [y, x1, x2, z1, z2] of [[Y + 10, -16, -8.5, -46, 6], [Y + 16, -15.6, -9, -40, 1], [Y + 20, -15.2, -9.4, -12, 3]]) {
    korG.push(new THREE.BoxGeometry(0.05, 0.05, z2 - z1).translate(x2 - 0.1, y + 1, (z1 + z2) / 2));
    korG.push(new THREE.BoxGeometry(x2 - x1, 0.05, 0.05).translate((x1 + x2) / 2, y + 1, z2 - 0.1));
    for (let z = z1 + 1; z < z2; z += 2) korG.push(new THREE.BoxGeometry(0.04, 1, 0.04).translate(x2 - 0.1, y + 0.5, z));
  }
  G.add(new THREE.Mesh(mergeGeometries(korG), gri));
  // ön direk: platformlar ve dört yüzlü düz radar panelleri
  k(gri, -14.1, -10.5, Y + 20, Y + 24, -5.8, -2.2);
  for (const [dx, dz, ry] of [[1.82, 0, Math.PI / 2], [-1.82, 0, Math.PI / 2], [0, 1.82, 0], [0, -1.82, 0]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 0.12), new THREE.MeshStandardMaterial({ color: 0x5b6268, roughness: 0.5 }));
    p.rotation.y = ry; p.position.set(-12.3 + dx, Y + 22.2, -4 + dz); G.add(p);
  }
  for (const yy of [24.2, 28.2]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.18, 4), gri); pl.rotation.y = Math.PI / 4; pl.position.set(-12.3, Y + yy, -4); G.add(pl); }
  for (const [dx, dz] of [[1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) {
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3, 5), siyah); a.position.set(-12.3 + dx, Y + 33, -4 + dz); G.add(a);
  }
  // vinç (adanın önünde, güvertede)
  k(gri, -9.2, -7.6, Y, Y + 4.5, 10, 11.6);
  const kol = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 9), new THREE.MeshStandardMaterial({ color: 0xc9a43a, roughness: 0.6 }));
  kol.position.set(-8.4, Y + 6.2, 14.2); kol.rotation.x = -0.35; G.add(kol);
  return G;
}
function anaAyrintilar() {
  const G = new THREE.Group(); G.userData.carpmaz = true;
  const gri = new THREE.MeshStandardMaterial({ color: 0x9aa2a8, roughness: 0.6 });
  const beyaz = new THREE.MeshStandardMaterial({ color: 0xe9ebec, roughness: 0.4 });
  // güverte kenarında iskele yolları ve korkuluk direkleri
  const yolG = [], direkG = [], tirG = [];
  for (let z = -112; z < 106; z += 3) {
    for (const yan of [1, -1]) {
      if (yan < 0 && z > -48 && z < 8) continue;            // adanın olduğu yer
      const w = anaGuverteGenislik(z) + 0.9, y = ANA.GUV + anaRampa(z) - 1.1;
      yolG.push(new THREE.BoxGeometry(1.4, 0.12, 3).translate(yan * w, y, z + 1.5));
      direkG.push(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 5).translate(yan * (w + 0.65), y + 0.55, z));
      tirG.push(new THREE.BoxGeometry(0.04, 0.04, 3).translate(yan * (w + 0.65), y + 1.08, z + 1.5));
    }
  }
  G.add(new THREE.Mesh(mergeGeometries(yolG), gri), new THREE.Mesh(mergeGeometries([...direkG, ...tirG]), gri));
  // yakın savunma silahı: pruva sancak ve kıç iskele çıkıntılarında beyaz kubbe
  for (const [x, z] of [[-9.8, 100], [15.6, -108]]) {
    const y = ANA.GUV + anaRampa(z) - 2.2;
    G.add(kutu(gri, x - 2, x + 2, y - 0.4, y, z - 2, z + 2));
    const kaide = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 1.6, 16), beyaz); kaide.position.set(x, y + 0.8, z); G.add(kaide);
    const kubbe = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), beyaz); kubbe.position.set(x, y + 1.6, z); G.add(kubbe);
    const namlu = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0x2a2c2e })); namlu.rotation.x = Math.PI / 2 - 0.3; namlu.position.set(x, y + 1.5, z + 1.2); G.add(namlu);
  }
  // bordada filika yuvaları (koyu girinti görüntüsü) ve L-400
  const koyu = new THREE.MeshStandardMaterial({ color: 0x2a2f34, roughness: 0.8 });
  const yaziT = tuval(512, 160, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = 'bold 130px sans-serif'; g.textAlign = 'center';
    g.lineWidth = 10; g.strokeStyle = 'rgba(20,20,20,0.9)'; g.strokeText('L-400', w / 2, 132); g.fillStyle = '#f2f2f0'; g.fillText('L-400', w / 2, 132); });
  yaziT.wrapS = yaziT.wrapT = THREE.ClampToEdgeWrapping;
  const yaziM = new THREE.MeshBasicMaterial({ map: yaziT, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  for (const yan of [1, -1]) {
    for (const z of [-60, -20, 25]) {
      const w = anaSuGenislik(z) + 0.6 * ((14 - 0) / 10) * 0 + (anaGuverteGenislik(z) - anaSuGenislik(z)) * 0.4 + 0.05;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), koyu); p.rotation.y = yan * Math.PI / 2; p.position.set(yan * (w + 0.12), 13, z); G.add(p);
    }
    const z = 84, dz = 2, w1 = anaSuGenislik(z), w2 = anaSuGenislik(z + dz), aci = Math.atan2(w1 - w2, dz);
    const w = (w1 + (anaGuverteGenislik(z) - w1) * 0.25) + 0.15;
    const y = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.1), yaziM);
    y.rotation.y = yan > 0 ? Math.PI / 2 - aci : -Math.PI / 2 + aci; y.position.set(yan * w, 11.5, z); G.add(y);
  }
  return G;
}
export function anadolu_gemi() {
  const G = new THREE.Group(); G.name = 'tcg_anadolu';
  G.add(anaGovde(), anaGuverte(), anaAda());          // bunlar çarpışmaya katılır (güvertede yürünür)
  G.add(anaAyrintilar());
  return G;
}

// ======================= yeni sahneler (Aralık 2026) =======================
// (x,z) noktasında bir nesnenin üst yüzeyi (yukarıdan aşağı ışın) — kök metresinde
function ustBul(nesne, x, z, ust = 500) {
  const r = new THREE.Raycaster(new THREE.Vector3(x, ust, z), new THREE.Vector3(0, -1, 0));
  const h = r.intersectObject(nesne, true)[0]; return h ? h.point.y : 0;
}
function cimen() {
  return tuval(1024, 1024, (g, w, h) => {
    const r = rastgele(131); g.fillStyle = '#5d7a3a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.globalAlpha = 0.1; g.fillStyle = ['#6f8d45', '#4c6a2f', '#7d9450', '#566f35', '#8a8a55'][(r() * 5) | 0];
      g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 28, 0, 6.3); g.fill();
    }
    g.globalAlpha = 1;
  });
}
// Türk bayrağı (oranlar TS 1234 / 2994 sayılı kanuna yakın): G = boy
function turkBayragi() {
  return tuval(768, 512, (g, w, h) => {
    const G = h, cy = h / 2;
    g.fillStyle = '#e30a17'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(G / 2, cy, G / 4, 0, 6.3); g.fill();                 // dış ay
    g.fillStyle = '#e30a17'; g.beginPath(); g.arc(G / 2 + G / 16, cy, G * 0.2, 0, 6.3); g.fill();   // iç daire
    const cx = G * 0.875, R = G / 8, r2 = R * 0.382;                                                  // yıldız: bir ucu göndere bakar
    g.fillStyle = '#fff'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, rr = i % 2 ? r2 : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    g.closePath(); g.fill();
  });
}
// dalgalanan bayrak (direk + kumaş); konum kök metresinde
function bayrak(kok, x, y, z, direkBoy = 6, en = 1.8) {
  const G = new THREE.Group(); G.userData.carpmaz = true;
  const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, direkBoy, 10), new THREE.MeshStandardMaterial({ color: 0xd8dade, metalness: 0.7, roughness: 0.3 }));
  direk.position.set(x, y + direkBoy / 2, z); G.add(direk);
  const geo = new THREE.PlaneGeometry(en, en * 2 / 3, 24, 8); geo.translate(en / 2, 0, 0);
  const kumas = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: turkBayragi(), side: THREE.DoubleSide, roughness: 0.8 }));
  kumas.position.set(x + 0.04, y + direkBoy - en / 3 - 0.1, z); G.add(kumas);
  const p = geo.attributes.position, x0 = p.array.slice();
  let t = 0;
  (kok.userData.guncelle ??= []).push((dt) => {
    t += dt;
    for (let i = 0; i < p.count; i++) { const u = x0[i * 3] / en; p.array[i * 3 + 2] = Math.sin(u * 6 - t * 4) * 0.12 * u; }
    p.needsUpdate = true;
  });
  return G;
}

// Aslanlı Yol aslanları: modelde kaidesiyle 3,7 m; gerçekte kaide dahil en çok ≈2 m.
// Her aslan, taban ortası sabit kalacak şekilde küçültülür (yerinden kaymaz, kaidesi yere oturur).
const ASLAN_BOY = 2.0;
export function aslan_olcek(kok) {
  kok.updateMatrixWorld(true);
  const ters = kok.matrixWorld.clone().invert(), kutu = new THREE.Box3();
  const aslanlar = []; kok.traverse((o) => { if (/^aslan_\d+$/.test(o.name)) aslanlar.push(o); });
  for (const o of aslanlar) {
    kutu.setFromObject(o).applyMatrix4(ters);                      // kök metresinde
    const h = kutu.max.y - kutu.min.y; if (h <= ASLAN_BOY) continue;
    const k = ASLAN_BOY / h, c = new THREE.Vector3((kutu.min.x + kutu.max.x) / 2, kutu.min.y, (kutu.min.z + kutu.max.z) / 2);
    const A = new THREE.Matrix4().makeTranslation(c.x, c.y, c.z)
      .multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
    const Pk = new THREE.Matrix4().multiplyMatrices(ters, o.parent.matrixWorld);      // ebeveyn → kök
    const yeni = Pk.clone().invert().multiply(A).multiply(Pk).multiply(o.matrix);
    yeni.decompose(o.position, o.quaternion, o.scale); o.updateMatrixWorld(true);
  }
  return new THREE.Group();
}

// Aslanlı Yol: modelde taşların arası yarım metre derin ve geniş (gerçekte ≈5 cm çim aralık).
// Taşların hemen altına (≈5 cm) çimli bir zemin konur; aralıklar sığ çim derzlere döner. Üstünde yürünür.
export function aslanli_yol_derz() {
  const G = new THREE.Group(); G.name = 'detay_aslanli_derz';
  const d = cimen(); d.repeat.set(47.3 / 6, 248 / 6);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(47.3, 248), new THREE.MeshStandardMaterial({ map: d, color: 0x9aa078, roughness: 1 }));
  m.rotation.x = -Math.PI / 2; m.position.set(-42.8 + 47.3 / 2, -31.6, -432 + 248 / 2);
  G.add(m);
  return G;
}

// ---------- Haydarpaşa Garı: peronlar, raylar, katener direkleri, rıhtım ve deniz ----------
// Gar modeli (ölçek 600) kökte; raylar x boyunca uzanır, binanın doğusunda (+x) peronlar.
const GAR_HATLAR = [-21.8, -9.9, -3.2, 5.0];          // modeldeki hatların z eksenleri (metre)
function demiryolu(zler, x1, x2, y) {
  const G = new THREE.Group(); G.userData.carpmaz = true;
  const L = x2 - x1, cx = (x1 + x2) / 2;
  const balast = new THREE.MeshStandardMaterial({ color: 0x6d655c, roughness: 1 });
  const celik = new THREE.MeshStandardMaterial({ color: 0x7a7670, metalness: 0.75, roughness: 0.35 });
  const bG = [], rG = [];
  for (const z of zler) {
    bG.push(new THREE.BoxGeometry(L, 0.06, 3.4).translate(cx, y + 0.03, z));
    for (const d of [-0.7175, 0.7175]) rG.push(new THREE.BoxGeometry(L, 0.1, 0.07).translate(cx, y + 0.17, z + d));
  }
  G.add(new THREE.Mesh(mergeGeometries(bG), balast), new THREE.Mesh(mergeGeometries(rG), celik));
  const n = Math.floor(L / 0.65), trav = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.08, 2.6), new THREE.MeshStandardMaterial({ color: 0x8c877d, roughness: 0.9 }), n * zler.length);
  const M = new THREE.Matrix4(); let k = 0;
  for (const z of zler) for (let i = 0; i < n; i++) trav.setMatrixAt(k++, M.makeTranslation(x1 + 0.3 + i * 0.65, y + 0.09, z));
  G.add(trav);
  return G;
}
function katener(zler, x1, x2, y, aralik = 48) {
  const G = new THREE.Group(); G.userData.carpmaz = true;
  const celik = new THREE.MeshStandardMaterial({ color: 0x5d646b, metalness: 0.6, roughness: 0.45 });
  const tel = new THREE.MeshStandardMaterial({ color: 0x3b3b3b, metalness: 0.5, roughness: 0.5 });
  const zMin = Math.min(...zler) - 3.2, zMax = Math.max(...zler) + 3.2, dG = [], tG = [];
  for (let x = x1; x <= x2; x += aralik) {
    for (const z of [zMin, zMax]) dG.push(new THREE.BoxGeometry(0.3, 7.6, 0.3).translate(x, y + 3.8, z));
    dG.push(new THREE.BoxGeometry(0.25, 0.35, zMax - zMin).translate(x, y + 7.4, (zMin + zMax) / 2));
    for (const z of zler) dG.push(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6).translate(x, y + 6.6, z));
  }
  for (const z of zler) {
    tG.push(new THREE.BoxGeometry(x2 - x1, 0.025, 0.025).translate((x1 + x2) / 2, y + 5.6, z));      // kontak teli
    tG.push(new THREE.BoxGeometry(x2 - x1, 0.02, 0.02).translate((x1 + x2) / 2, y + 6.0, z));        // taşıyıcı tel
  }
  G.add(new THREE.Mesh(mergeGeometries(dG), celik), new THREE.Mesh(mergeGeometries(tG), tel));
  return G;
}
function liman(kok, d, { x1, x2, z1, z2, ust = 2.5 }) {     // hareketli deniz + rıhtım bloğu (üstünde yürünür)
  const G = new THREE.Group();
  const su = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ map: d, color: 0xb8c8cc, roughness: 0.25, metalness: 0.1 }));
  su.rotation.x = -Math.PI / 2; su.userData.carpmaz = true; G.add(su);
  const bet = new THREE.MeshStandardMaterial({ map: tekrarli(beton(), x2 - x1, z2 - z1, 6), roughness: 0.9 });
  const rihtim = kutu(bet, x1, x2, -6, ust, z1, z2); rihtim.name = 'rihtim'; G.add(rihtim);
  (kok.userData.guncelle ??= []).push((dt) => { d.offset.x += dt * 0.004; d.offset.y += dt * 0.0025; });
  return G;
}
function uzakSehir(tohum, merkezX, merkezZ, R1, R2, aci1, aci2, adet) {
  const r = rastgele(tohum), bG = [];
  for (let i = 0; i < adet; i++) {
    const a = aci1 + r() * (aci2 - aci1), R = R1 + r() * (R2 - R1), h = 8 + r() * 26, en = 12 + r() * 22;
    bG.push(new THREE.BoxGeometry(en, h, 10 + r() * 14).rotateY(a).translate(merkezX + Math.sin(a) * R, h / 2, merkezZ + Math.cos(a) * R));
  }
  const m = new THREE.Mesh(mergeGeometries(bG), new THREE.MeshStandardMaterial({ color: 0xc9bfae, roughness: 1 }));
  m.userData.carpmaz = true; return m;
}
export function gar_cevre(kok) {
  const G = new THREE.Group(); G.name = 'detay_gar';
  const ic = kok.userData.icerik; kok.updateMatrixWorld(true);
  const peronY = ustBul(ic, 30, -6.6);                           // peron üstü
  const hatY = ustBul(ic, 30, -3.2);                             // ray seviyesi
  // binanın doğusu: peron bloğu ve raylar 230 m uzar (üstünde yürünür)
  const asf = new THREE.MeshStandardMaterial({ map: tekrarli(beton(), 190, 40, 6), roughness: 0.95 });
  G.add(kutu(asf, 44.5, 240, -3, hatY, -30, 13));
  const pMat = new THREE.MeshStandardMaterial({ map: tekrarli(parke(), 190, 3, 2.4), roughness: 0.85 });
  for (const [za, zb] of [[-16.6, -14.4], [-7.6, -5.6], [0.0, 2.2]]) G.add(kutu(pMat, 44.5, 200, hatY, Math.max(peronY, hatY + 0.5), za, zb));
  for (const z of GAR_HATLAR) G.add(demiryolu([z], z === -21.8 ? 10.5 : -1.7, 240, hatY));   // tampondan itibaren
  G.add(katener(GAR_HATLAR, 2, 240, hatY));
  // çevre zemin ve batıda rıhtım + deniz (gar Kadıköy kıyısında, cephesi denize bakar)
  const yer = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: tekrarli(beton(), 900, 900, 8), color: 0xb0aca2, roughness: 1 }));
  yer.rotation.x = -Math.PI / 2; yer.position.set(390, -0.02, 0); yer.userData.carpmaz = true; yer.name = 'zemin'; G.add(yer);
  const d = deniz(); d.repeat.set(220, 220);
  const lm = liman(kok, d, { x1: -62, x2: -55, z1: -450, z2: 450, ust: -0.02 }); lm.children[0].position.y = -1.2; G.add(lm);
  const kiyi = new THREE.Mesh(new THREE.PlaneGeometry(7, 900), new THREE.MeshStandardMaterial({ map: tekrarli(parke(), 7, 900, 2.4), roughness: 0.85 }));
  kiyi.rotation.x = -Math.PI / 2; kiyi.position.set(-58.5, 0.0, 0); kiyi.userData.carpmaz = true; G.add(kiyi);
  const meydan = new THREE.Mesh(new THREE.PlaneGeometry(10, 900), kiyi.material); meydan.rotation.x = -Math.PI / 2; meydan.position.set(-50, 0.0, 0); meydan.userData.carpmaz = true; G.add(meydan);
  G.add(uzakSehir(141, 60, 0, 260, 520, 0.2, 2.9, 140));               // Kadıköy evleri (doğu, güney)
  // karşı kıyı: Tarihi Yarımada silüeti (çok uzakta, batıda)
  const tepe = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(900, 70, 1400).translate(-2600, -1, 200), new THREE.MeshStandardMaterial({ color: 0x8e958a, roughness: 1 }));
  tepe.userData.carpmaz = true; G.add(tepe);
  const nk = [];
  for (let x = 60; x <= 220; x += 9) { nk.push([x, 22 + (x % 7)], [x, -40 - (x % 5)]); }
  G.add(agaclar(nk, 0, 143));
  // Milli Elektrikli Tren: kırmızı şerit, pencere bandı ve ön cam gövdeyle aynı yüzeyde; öne alınır (titreşim/yırtık kalmaz)
  const mt = kok.getObjectByName('millitren');
  if (mt) mt.traverse((o) => {
    if (o.isMesh && (o.name === 'p0' || o.name === 'p1')) {          // ön cam ve pencere bandı: koyu, parlak cam
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      o.material = new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 0.12, metalness: 0.4, side: THREE.DoubleSide });
    }
    const kat = { p1: 3, p0: 5 }[o.name];
    if (o.isMesh && kat) { o.material = o.material.clone(); o.material.polygonOffset = true; o.material.polygonOffsetFactor = -kat; o.material.polygonOffsetUnits = -kat * 2; }
    if (o.isMesh && (o.name === 'p5' || o.name === 'p4')) {      // gövde ve şerit: renk yüksekliğe göre (düz, temiz kırmızı şerit)
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.05 });
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <color_fragment>', `#include <color_fragment>
          float y = vOP.y;
          vec3 c = vec3(0.86, 0.87, 0.88);
          if (y < 0.074) c = vec3(0.10, 0.105, 0.11);
          else if (y > 0.086 && y < 0.112) c = vec3(0.62, 0.03, 0.05);
          else if (y > 0.115 && y < 0.119) c = vec3(0.62, 0.03, 0.05);
          if (vOP.z > 0.6 && y > 0.165 && y < 0.25 && abs(vOP.x) < 0.108) c = vec3(0.03, 0.035, 0.045);   // ön cam
          diffuseColor.rgb = c;`);
      };
      m.customProgramCacheKey = () => 'milli_tren_1';
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();   // modelde normal yok
      o.material = m; o.material.polygonOffset = o.name === 'p4'; o.material.polygonOffsetFactor = -1;
    }
  });
  // tampon (buffer) bloklar ve peron saati
  const kirmizi = new THREE.MeshStandardMaterial({ color: 0xb32020, roughness: 0.6 });
  for (const z of GAR_HATLAR) { const t = kutu(kirmizi, z === -21.8 ? 9.6 : -2.6, z === -21.8 ? 10.4 : -1.8, hatY, hatY + 1.1, z - 1.3, z + 1.3); t.userData.carpmaz = true; G.add(t); }
  return G;
}

// Haraçoğlu Camii: beyaz sıva, ahşap direkler/kapı/saçak, ahşap çerçeveli pencereler.
// Modelde doku koordinatı yok: renk, model birimindeki konum ve yüz yönüne göre gölgelendiricide verilir.
function camiAhsap(ic) {
  let m = null; ic.traverse((o) => { if (o.isMesh && o.name === 'p0') m = o; });
  if (!m) return;
  const mat = m.material.clone();
  mat.color.setRGB(1, 1, 1); mat.roughness = 0.85; mat.metalness = 0;
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vOP;
vec3 ahsapRenk(vec2 uv) {
  float g = sin(uv.x * 2.3 + sin(uv.y * 0.31) * 1.8 + sin(uv.y * 1.9 + uv.x) * 0.35);
  float h = fract(sin(floor(uv.x / 2.6) * 43.7) * 917.3);
  vec3 c = mix(vec3(0.20, 0.095, 0.035), vec3(0.32, 0.165, 0.065), 0.5 + 0.5 * g) * (0.85 + 0.3 * h);
  float derz = smoothstep(0.90, 0.97, fract(uv.x / 2.6));
  return mix(c, vec3(0.08, 0.04, 0.015), derz * 0.85);
}`).replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 p = vOP;
  vec3 n = normalize(cross(dFdx(vOP), dFdy(vOP)));
  vec2 uv = abs(n.x) > 0.5 ? p.zy : (abs(n.y) > 0.7 ? p.xz : p.xy);
  vec3 c = vec3(0.86, 0.85, 0.82);
  bool minare = p.x > 95.0;
  if (!minare && p.y < 8.5) c = vec3(0.50, 0.49, 0.46) * (0.9 + 0.2 * fract(sin(dot(floor(uv / vec2(5.0, 2.5)), vec2(12.9, 78.2))) * 4375.5));
  bool pencere = (n.z > 0.9 && p.z > 29.4 && p.z < 30.6) || (n.x < -0.9 && p.x > 9.6 && p.x < 11.6)
              || (n.x > 0.9 && p.x > 89.4 && p.x < 91.6) || (n.z < -0.9 && p.z > -87.4 && p.z < -84.5);
  if (!minare && pencere && p.y > 9.0) {
    vec2 q = abs(n.x) > 0.5 ? p.zy : p.xy;
    float kayit = max(step(0.8, fract(q.x / 4.2)), step(0.84, fract(q.y / 6.5)));
    c = mix(vec3(0.035, 0.045, 0.055), vec3(0.24, 0.12, 0.05), kayit);
  }
  bool kapi = n.z > 0.5 && p.z > 29.4 && p.z < 34.5 && abs(p.x - 50.5) < 8.5 && p.y > 7.5 && p.y < 46.0;
  bool revak = !minare && p.z > 33.5 && p.y > 8.5 && p.y < 62.0;
  bool sacak = !minare && p.y > 57.5 && p.y < 62.0;
  if (kapi || revak || sacak) c = ahsapRenk(uv);
  if (kapi) { vec2 k = vec2(p.x - 50.5, p.y); float pano = step(0.86, fract(k.y / 9.0)) + step(0.9, fract((k.x + 8.5) / 8.5)); c *= 1.0 - 0.35 * min(pano, 1.0); }
  diffuseColor.rgb *= c;
}`);
  };
  mat.customProgramCacheKey = () => 'cami_ahsap_1';
  m.material = mat;
}

// ---------- Haraçoğlu: çayır, dere ve su değirmeni çarkı, ağaçlar, MİLRES pervanesi döner ----------
export function haracoglu_cevre(kok) {
  const G = new THREE.Group(); G.name = 'detay_haracoglu'; G.userData.carpmaz = true;
  const yer = new THREE.Mesh(new THREE.CircleGeometry(700, 64), new THREE.MeshStandardMaterial({ map: tekrarli(cimen(), 1400, 1400, 14), roughness: 1 }));
  yer.rotation.x = -Math.PI / 2; yer.position.y = 0.005; yer.name = 'zemin'; G.add(yer);
  // toprak yol: avludan değirmene
  const yol = tuval(64, 512, (g, w, h) => { const r = rastgele(151); g.fillStyle = '#9b8a6a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { g.fillStyle = r() > 0.5 ? 'rgba(120,100,70,0.3)' : 'rgba(190,175,140,0.3)'; g.fillRect(r() * w, r() * h, 3, 3); } });
  yol.repeat.set(1, 8);
  const yM = new THREE.Mesh(new THREE.PlaneGeometry(3, 46), new THREE.MeshStandardMaterial({ map: yol, roughness: 1 }));
  yM.rotation.x = -Math.PI / 2; yM.rotation.z = Math.PI / 2; yM.position.set(-30, 0.012, 22); G.add(yM);
  // dere: değirmenin batısından akar (doku akar)
  const suD = deniz(); suD.repeat.set(2, 40);
  const dere = new THREE.Mesh(new THREE.PlaneGeometry(5, 300), new THREE.MeshStandardMaterial({ map: suD, color: 0x9fc0c8, roughness: 0.2, metalness: 0.1 }));
  dere.rotation.x = -Math.PI / 2; dere.position.set(-63, 0.02, 0); G.add(dere);
  const kenarG = []; const r = rastgele(153);
  for (let z = -150; z < 150; z += 1.6) for (const x of [-65.8, -60.2]) kenarG.push(new THREE.DodecahedronGeometry(0.35 + r() * 0.4, 0).translate(x + (r() - 0.5) * 0.6, 0.1, z + r()));
  G.add(new THREE.Mesh(mergeGeometries(kenarG), new THREE.MeshStandardMaterial({ color: 0x8a857a, roughness: 1, flatShading: true })));
  (kok.userData.guncelle ??= []).push((dt) => { suD.offset.y -= dt * 0.12; });
  // değirmen oluğu ve çark (dereden suyu alır)
  const ahsap = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.9 });
  const oluk = kutu(ahsap, -61, -50.5, 3.4, 3.6, 13.6, 14.4); G.add(oluk);
  const cark = new THREE.Group(); cark.position.set(-50.0, 2.2, 14);
  const cG = [new THREE.TorusGeometry(2.0, 0.08, 6, 24), new THREE.TorusGeometry(1.2, 0.06, 6, 20)];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cG.push(new THREE.BoxGeometry(0.85, 0.08, 0.6).translate(1.6, 0, 0).rotateZ(a)); }
  cG.push(new THREE.CylinderGeometry(0.15, 0.15, 0.9, 10).rotateX(Math.PI / 2));
  const carkM = new THREE.Mesh(mergeGeometries(cG.map((g) => g.toNonIndexed())), ahsap); carkM.rotation.y = Math.PI / 2; cark.add(carkM); G.add(cark);
  (kok.userData.guncelle ??= []).push((dt) => { carkM.rotation.x += dt * 0.6; });
  // ağaçlar: çevrede, avluyu kapatmadan
  const nk = [];
  for (let i = 0; i < 220; i++) { const a = r() * 6.28, R = 55 + r() * 260; const x = Math.sin(a) * R, z = Math.cos(a) * R; if (Math.abs(x + 63) > 8) nk.push([x, z]); }
  G.add(agaclar(nk, 0, 155));
  // uzak tepeler (Kastamonu dağları)
  const tepeG = [];
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, R = 650 + r() * 250, h = 80 + r() * 160;
    tepeG.push(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(200 + r() * 200, h, 200 + r() * 200).translate(Math.sin(a) * R, 0, Math.cos(a) * R)); }
  G.add(new THREE.Mesh(mergeGeometries(tepeG), new THREE.MeshStandardMaterial({ color: 0x4f6a3a, roughness: 1, flatShading: true })));
  G.add(bayrak(kok, 14, 0, 18, 8, 2.4));
  if (kok.userData.icerik) camiAhsap(kok.userData.icerik);
  // MİLRES: kanatlar ve göbek döner (model birimlerinde göbek ekseni (0; 1,72; 0,3), +z yönünde)
  const t = kok.getObjectByName('milres');
  if (t) {
    const govde = t.children[0], pivot = new THREE.Group(); pivot.position.set(0, 1.72, 0.3); govde.add(pivot);
    const kanatlar = []; govde.traverse((o) => { if (o.isMesh && ['p3', 'p4', 'p5', 'p6'].includes(o.name)) kanatlar.push(o); });
    for (const k of kanatlar) { k.parent.remove(k); k.position.sub(pivot.position); pivot.add(k); }
    (kok.userData.guncelle ??= []).push((dt) => { pivot.rotation.z -= dt * 1.4; });
  }
  return G;
}

// ---------- Oktan Füzeye: Orhun bozkırı, kaideler, sergi ışıkları ----------
export function orhun_cevre(kok) {
  const G = new THREE.Group(); G.name = 'detay_orhun';
  const yer = new THREE.Mesh(new THREE.CircleGeometry(800, 64), new THREE.MeshStandardMaterial({ map: tekrarli(arazi(), 1600, 1600, 14), color: 0xc4bb94, roughness: 1 }));
  yer.rotation.x = -Math.PI / 2; yer.position.y = 0.005; yer.userData.carpmaz = true; yer.name = 'zemin'; G.add(yer);
  const zemin = new THREE.Mesh(new THREE.PlaneGeometry(34, 18), new THREE.MeshStandardMaterial({ map: tekrarli(parke(), 34, 18, 2.4), color: 0xd8cbb0, roughness: 0.85 }));
  zemin.rotation.x = -Math.PI / 2; zemin.position.set(0, 0.012, 2); zemin.userData.carpmaz = true; G.add(zemin);
  const tas = new THREE.MeshStandardMaterial({ color: 0x8b8478, roughness: 0.85 });
  const koyu = new THREE.MeshStandardMaterial({ color: 0x2b2723, roughness: 0.6, metalness: 0.2 });
  G.add(kutu(tas, -0.7, 0.7, 0, 0.95, -0.5, 0.5));                          // yay kaidesi
  G.add(kutu(koyu, -0.04, 0.04, 0.95, 1.6, -0.06, 0.02));                   // yay tutucu
  G.add(kutu(tas, 5.6, 10.4, 0, 0.55, -1.6, 1.6));                          // SOM kaidesi
  const besik = []; for (const x of [6.9, 9.1]) besik.push(new THREE.BoxGeometry(0.25, 0.5, 0.9).translate(x, 0.8, 0));
  const bM = new THREE.Mesh(mergeGeometries(besik), koyu); bM.userData.carpmaz = true; G.add(bM);
  // uzak dağlar (Orhun vadisi, Moğolistan)
  const r = rastgele(161), tepeG = [];
  for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2, R = 700 + r() * 250, h = 70 + r() * 150;
    tepeG.push(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(260 + r() * 240, h, 260 + r() * 240).translate(Math.sin(a) * R, 0, Math.cos(a) * R)); }
  const tp = new THREE.Mesh(mergeGeometries(tepeG), new THREE.MeshStandardMaterial({ color: 0x8c8a66, roughness: 1, flatShading: true })); tp.userData.carpmaz = true; G.add(tp);
  // keçe çadır (otağ) silüetleri
  const otG = [];
  for (const [x, z] of [[-60, -70], [-48, -82], [70, -90], [-90, 40]]) {
    otG.push(new THREE.CylinderGeometry(4, 4, 2.6, 18).translate(x, 1.3, z), new THREE.ConeGeometry(4.3, 2, 18).translate(x, 3.6, z));
  }
  const ot = new THREE.Mesh(mergeGeometries(otG), new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 1 })); ot.userData.carpmaz = true; G.add(ot);
  G.add(bayrak(kok, 14, 0, -4, 8, 2.4));
  return G;
}

// ---------- KIZILELMA: gri boya, kanopi, motor, yazı, iniş takımları ----------
// Gövdeye oturan yazı: düzlemin köşeleri yandan ışınla gövde yüzeyine yapıştırılır (kök metresinde)
function govdeYazisi(ic, metin, cx, cy, yan, en, boy, renk) {
  const t = tuval(1024, 160, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = renk; g.font = 'bold 120px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(metin, w / 2, h / 2 + 6); });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const geo = new THREE.PlaneGeometry(en, boy, 32, 4), p = geo.attributes.position, ray = new THREE.Raycaster(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), w = p.getY(i), x = cx + u * yan, y = cy + w;
    ray.set(v.set(x, y, yan * 30), new THREE.Vector3(0, 0, -yan));
    const h = ray.intersectObject(ic, true)[0];
    p.setXYZ(i, x, y, h ? h.point.z + yan * 0.012 : 0);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  return m;
}
export function kizilelma_ayrinti(kok) {
  const ic = kok.userData.icerik; if (!ic) return new THREE.Group();
  const gri = new THREE.MeshStandardMaterial({ color: 0x8b9096, roughness: 0.48, metalness: 0.2 });
  const acik = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.5, metalness: 0.2 });
  const kanopi = new THREE.MeshStandardMaterial({ color: 0x3a3424, roughness: 0.08, metalness: 0.95 });
  const motor = new THREE.MeshStandardMaterial({ color: 0x3c3a38, roughness: 0.35, metalness: 0.85 });
  ic.traverse((o) => {
    if (!o.isMesh || o.name.startsWith('bayrak')) return;
    const mad = (o.material.name || '');
    if (mad.startsWith('Glass')) o.material = kanopi;
    else if (o.name.startsWith('MOTOR') || o.name === 'Body133' || o.name === 'Body83') o.material = motor;
    else if (o.name.startsWith('KIZILELMA_GOVDE')) o.material = gri;
    else o.material = acik;
  });
  inisTakimi(kok, [[4.2, 0, 0.3, 1], [-1.2, -0.85, 0.38, 1], [-1.2, 0.85, 0.38, 1]], { eksen: 'x', tablaR: 10, kurdele: true, kapakli: false });
  kok.updateMatrixWorld(true);
  const s = ic.scale.x, G = new THREE.Group(); G.userData.carpmaz = true;
  G.scale.setScalar(1 / s); G.position.copy(ic.position).multiplyScalar(-1 / s);
  const yOrta = ic.position.y - 0.42;
  // kuyruk bayrakları: modeldeki bayrak yüzeyleri kesik/eksik (yıldız yok) — kaldırılır, her dikey
  // kuyruğun iki yüzüne yüzeye oturan tam bayrak konur (ay-yıldız burna doğru, uçak geleneği)
  const eski = []; ic.traverse((o) => { if (o.isMesh && o.name.startsWith('bayrak')) eski.push(o); });
  for (const o of eski) o.parent.remove(o);
  kok.updateMatrixWorld(true);
  const bMat = new THREE.MeshStandardMaterial({ map: turkBayragi(), roughness: 0.55, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  bMat.map.wrapS = bMat.map.wrapT = THREE.ClampToEdgeWrapping;
  const ray = new THREE.Raycaster(), X = new THREE.Vector3(1, 0, 0);
  for (const yan of [1, -1]) {
    const merkez = new THREE.Vector3(-117.4, 14.1, 29.9 * yan).multiplyScalar(s).add(ic.position);   // kök metresi
    const disN = new THREE.Vector3(0, -0.493, 0.870 * yan).normalize();
    const yukari = new THREE.Vector3().crossVectors(disN, X).normalize(); if (yukari.y < 0) yukari.negate();
    merkez.addScaledVector(X, 0.035).addScaledVector(yukari, -0.58);   // kuyruğun içine sığan en büyük 3:2 alanın ortası (modelden ölçüldü)
    for (const yuz of [1, -1]) {                       // 1: dış yüz, -1: iç yüz
      const N = disN.clone().multiplyScalar(yuz), en = 1.1, boy = 0.733;
      const geo = new THREE.PlaneGeometry(en, boy, 24, 16), p = geo.attributes.position, uv = geo.attributes.uv, P = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i), v = p.getY(i);
        P.copy(merkez).addScaledVector(X, u).addScaledVector(yukari, v);
        ray.set(P.clone().addScaledVector(N, 0.6), N.clone().negate()); ray.far = 1.2;
        const h = ray.intersectObject(ic, true)[0];
        if (h) P.copy(h.point).addScaledVector(N, 0.008);
        p.setXYZ(i, P.x, P.y, P.z);
        uv.setXY(i, 0.5 - u / en, 0.5 + v / boy);     // gönder (ay) burna doğru
      }
      geo.computeVertexNormals();
      G.add(new THREE.Mesh(geo, bMat));
    }
  }
  for (const yan of [1, -1]) G.add(govdeYazisi(ic, 'KIZILELMA', -0.8, yOrta, yan, 2.6, 0.38, '#3b3f44'));
  ic.add(G);
  return new THREE.Group();
}
export function kizilelma_cevre() { return apron(18, 14); }

// ---------- MİLDEN: rıhtım, deniz, bayrak ----------
export function milden_cevre(kok) {
  const G = new THREE.Group(); G.name = 'detay_milden';
  const d = deniz(); d.repeat.set(220, 220);
  G.add(liman(kok, d, { x1: 6.6, x2: 40, z1: -70, z2: 70, ust: 2.5 }));
  G.add(kutu(new THREE.MeshStandardMaterial({ color: 0xe0c040, roughness: 0.6 }), 6.6, 7.0, 2.5, 2.62, -70, 70));
  const demir = new THREE.MeshStandardMaterial({ color: 0x2a2c2e, metalness: 0.5, roughness: 0.5 });
  const lastik = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
  const bG = [], uG = [];
  for (let z = -56; z <= 56; z += 14) {
    bG.push(new THREE.CylinderGeometry(0.28, 0.34, 0.7, 14).translate(7.7, 2.85, z), new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14).translate(7.7, 3.25, z));
    uG.push(new THREE.CylinderGeometry(0.6, 0.6, 2.2, 16).rotateX(Math.PI / 2).translate(6.0, 0.8, z + 7));
  }
  const baba = new THREE.Mesh(mergeGeometries(bG), demir); baba.userData.carpmaz = true; G.add(baba);
  const ust = new THREE.Mesh(mergeGeometries(uG), lastik); ust.userData.carpmaz = true; G.add(ust);
  // halatlar: denizaltıdan babalara
  const halat = new THREE.MeshStandardMaterial({ color: 0xb9a878, roughness: 0.9 });
  for (const [z1, z2] of [[22, 28], [-24, -28]]) {
    const a = new THREE.Vector3(2.5, 1.9, z1), b = new THREE.Vector3(7.7, 3.2, z2), L = a.distanceTo(b);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, L, 6), halat); h.position.copy(a).add(b).multiplyScalar(0.5);
    h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); h.userData.carpmaz = true; G.add(h);
  }
  // uzak kıyı tepeleri (Gölcük, İzmit Körfezi)
  const r = rastgele(171), tepeG = [];
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, R = 1500 + r() * 300, h = 60 + r() * 140;
    tepeG.push(new THREE.ConeGeometry(220 + r() * 180, h, 7).translate(Math.sin(a) * R, h / 2 - 5, Math.cos(a) * R)); }
  const tepe = new THREE.Mesh(mergeGeometries(tepeG), new THREE.MeshStandardMaterial({ color: 0x7d8a78, roughness: 1, flatShading: true })); tepe.userData.carpmaz = true; G.add(tepe);
  G.add(uzakSehir(173, 20, 0, 80, 160, 0.6, 2.5, 50));
  const by = bayrak(kok, 0, 1.6, -34, 3.2, 1.5); G.add(by);              // kıç güvertede bayrak
  // gövde: siyah dokuya hafif mat gri ton
  const ic = kok.userData.icerik;
  if (ic) ic.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.setRGB(1.9, 1.95, 2.05); o.material.roughness = 0.6; o.material.metalness = 0.1; } });
  return G;
}

// ---------- TOGG: sergi salonu, döner platform ----------
export function togg_salon(kok) {
  const G = new THREE.Group(); G.name = 'detay_togg';
  const parlak = new THREE.MeshStandardMaterial({ color: 0xcfd0d2, roughness: 0.5, metalness: 0.0 });
  const yer = new THREE.Mesh(new THREE.CircleGeometry(26, 64), parlak); yer.rotation.x = -Math.PI / 2; yer.position.y = 0.03; yer.name = 'zemin'; G.add(yer);
  const duvar = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 9, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2f1ee, roughness: 0.9, side: THREE.BackSide }));
  duvar.position.y = 4.5; G.add(duvar);
  const tavan = new THREE.Mesh(new THREE.CircleGeometry(26, 64), new THREE.MeshStandardMaterial({ color: 0xe9e8e4, roughness: 1 }));
  tavan.rotation.x = Math.PI / 2; tavan.position.y = 9; G.add(tavan);
  const isik = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e6, emissiveIntensity: 1.2 });
  for (const R of [6, 12, 18]) { const h = new THREE.Mesh(new THREE.TorusGeometry(R, 0.12, 6, 96), isik); h.rotation.x = Math.PI / 2; h.position.y = 8.85; G.add(h); }
  const serit = new THREE.Mesh(new THREE.CylinderGeometry(25.9, 25.9, 0.25, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x1e5aa8, emissive: 0x1e5aa8, emissiveIntensity: 0.6, side: THREE.BackSide }));
  serit.position.y = 0.6; G.add(serit);
  // döner platform: arabayla birlikte döner
  const ic = kok.userData.icerik;
  if (ic) {
    const s = ic.scale.x, P = new THREE.Group(); P.scale.setScalar(1 / s); P.position.y = -ic.position.y / s; P.userData.carpmaz = true;
    const tabla = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.75, 0.1, 64), new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.35, metalness: 0.5 }));
    tabla.position.y = 0.05; P.add(tabla);
    const halka = new THREE.Mesh(new THREE.TorusGeometry(3.68, 0.03, 6, 96), isik); halka.rotation.x = Math.PI / 2; halka.position.y = 0.1; P.add(halka);
    ic.add(P);
    ic.traverse((o) => { if (o.isMesh && o.material && !o.material.isMeshBasicMaterial) { o.material = o.material.clone(); o.material.roughness = Math.min(o.material.roughness ?? 0.5, 0.3); } });
  }
  const gl = golge(5.2, 6.5, 0.5); gl.position.y = 0.11; G.add(gl);
  for (const [x, z] of [[-14, -10], [14, -10]]) {                        // tanıtım panoları
    const p = kutu(new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.5 }), x - 2, x + 2, 0, 3, z - 0.1, z + 0.1); G.add(p);
  }
  return G;
}

// ======================= Kız Kulesi, kadırga, TCG Anadolu · Şahi topu ve İstanbul surları (Aralık 2026) =======================
// Uzak şehir silüeti: evler, kubbeler, minareler (tek parça, çarpışmaz)
function sehirSiluet(tohum, x1, x2, z, derin = 120, minareli = true) {   // minareli=false: 1453 öncesi Bizans şehri (kubbeli kiliseler, minare yok)
  const r = rastgele(tohum), ev = [], kubbe = [], minare = [];
  for (let x = x1; x < x2; x += 7 + r() * 10) {
    const h = 8 + r() * 14, zz = z + r() * derin;
    ev.push(new THREE.BoxGeometry(8 + r() * 12, h, 8 + r() * 10).translate(x, h / 2, zz));
  }
  for (let i = 0; i < 9; i++) {                                   // büyük camiler: kubbe + 2-4 minare
    const cx = x1 + (i + 0.5) * (x2 - x1) / 9 + (r() - 0.5) * 60, cz = z + 30 + r() * derin, R = 14 + r() * 12, yuk = 18 + r() * 10;
    kubbe.push(new THREE.CylinderGeometry(R * 1.05, R * 1.1, yuk, 16).translate(cx, yuk / 2, cz),
      new THREE.SphereGeometry(R, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(cx, yuk, cz));
    const n = minareli ? 2 + (r() * 3 | 0) : 0;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 + 0.7, mx = cx + Math.cos(a) * R * 1.6, mz = cz + Math.sin(a) * R * 1.6, mh = yuk + R + 18 + r() * 10;
      minare.push(new THREE.CylinderGeometry(1.4, 1.7, mh, 10).translate(mx, mh / 2, mz), new THREE.ConeGeometry(1.8, 9, 10).translate(mx, mh + 4.5, mz));
    }
  }
  const G = new THREE.Group(); G.userData.carpmaz = true;
  G.add(new THREE.Mesh(mergeGeometries(ev), new THREE.MeshStandardMaterial({ color: 0xd8cdb8, roughness: 1 })));
  G.add(new THREE.Mesh(mergeGeometries(kubbe), new THREE.MeshStandardMaterial({ color: 0x9aa2a8, roughness: 0.8 })));
  if (minare.length) G.add(new THREE.Mesh(mergeGeometries(minare), new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.9 })));
  return G;
}
function denizYuzeyi(kok, renk = 0xb8c8cc) {
  const d = deniz(); d.repeat.set(300, 300);
  const su = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ map: d, color: renk, roughness: 0.22, metalness: 0.12 }));
  su.rotation.x = -Math.PI / 2; su.userData.carpmaz = true;
  (kok.userData.guncelle ??= []).push((dt) => { d.offset.x += dt * 0.0035; d.offset.y += dt * 0.002; });
  return su;
}
// bir gemiyi dalgada salla: yalpa (roll), baş-kıç vurma (pitch), dalgayla inip kalkma; gemi boyuna göre yavaşlar
function dalgadaSalla(kok, ad, { yalpa = 0.035, vurma = 0.015, kalkma = 0.25, hiz = 1, ilerle = 0 } = {}) {
  const g = kok.getObjectByName(ad); if (!g) return;
  const p0 = g.position.clone(), r0 = g.rotation.clone(); let t = Math.random() * 10;
  (kok.userData.guncelle ??= []).push((dt) => {
    t += dt * hiz;
    g.rotation.x = r0.x + Math.sin(t * 0.9) * vurma;
    g.rotation.z = r0.z + Math.sin(t * 0.63 + 1) * yalpa;
    g.position.y = p0.y + Math.sin(t * 0.8 + 0.5) * kalkma;
    if (ilerle) { g.position.x = p0.x + Math.sin(t * 0.02) * ilerle; }
  });
}
// Kız Kulesi çatıları: modelde kiremit (kırmızı) parça ile bina gövdesi iç içe; sivri, yırtık kenarlar görünüyor.
// Gövdenin eğimli çatı yüzeyleri de aynı kiremit rengine boyanır.
function kuleCatisi(ic) {
  let govde = null, kiremit = null;
  ic.traverse((o) => { if (o.isMesh && o.name === 'p2') govde = o; if (o.isMesh && o.name === 'p0') kiremit = o; });
  const KIR = new THREE.Color(0.46, 0.09, 0.13);
  if (!govde) return;
  const m = govde.material.clone();
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;\nuniform vec3 kirRenk;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 n = normalize(cross(dFdx(vOP), dFdy(vOP)));
      float ny = abs(n.y);
      // çatı: eğimli yüzey, saçak ile mahya arası yükseklik (kule gövdesi bu aralığın üstünde)
      if (ny > 0.3 && ny < 0.97 && vOP.y > 0.1 && vOP.y < 0.236) {
        float sira = smoothstep(0.35, 0.5, fract(dot(vOP.xz, vec2(0.0, 1.0)) * 140.0));
        diffuseColor.rgb = kirRenk * (0.88 + 0.18 * sira);
      }`);
    sh.uniforms.kirRenk = { value: KIR };
  };
  m.customProgramCacheKey = () => 'kule_catisi_1';
  govde.material = m;
}
// Bayraktar TB2 (kodla): boy ≈6,5 m, kanat açıklığı ≈12 m; açık gri gövde, arkada itici pervane,
// ince kuyruk kirişi ve ters V kuyruk; kuyrukta bayrak. Burun +z yönünde, tekerlekler y=0'da.
export function tb2Ucagi() {
  const W = new THREE.Group();
  const gri = new THREE.MeshStandardMaterial({ color: 0xa9aeb3, roughness: 0.55, metalness: 0.15 });
  const koyu = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.6 });
  // gövde: öne doğru sivrilen yuvarlak pod
  const prof = [[0, -1.9], [0.26, -1.75], [0.36, -1.2], [0.4, -0.2], [0.38, 0.8], [0.3, 1.5], [0.16, 1.95], [0, 2.05]].map(([r, y]) => new THREE.Vector2(r, y));
  const govde = new THREE.Mesh(new THREE.LatheGeometry(prof, 18), gri); govde.rotation.x = Math.PI / 2; govde.position.set(0, 1.0, 1.3); W.add(govde);
  // kanat: düz, ince uzun, uçlara doğru daralan
  const kanatSekli = new THREE.Shape(); kanatSekli.moveTo(0, 0.5); kanatSekli.lineTo(6, 0.32); kanatSekli.lineTo(6, -0.22); kanatSekli.lineTo(0, -0.42); kanatSekli.lineTo(-6, -0.22); kanatSekli.lineTo(-6, 0.32); kanatSekli.closePath();
  const kanat = new THREE.Mesh(new THREE.ExtrudeGeometry(kanatSekli, { depth: 0.09, bevelEnabled: false }), gri);
  kanat.rotation.x = -Math.PI / 2; kanat.position.set(0, 1.32, 1.1); W.add(kanat);
  // kuyruk kirişi ve ters V kuyruk
  const kiris = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 10).rotateX(Math.PI / 2), gri); kiris.position.set(0, 1.05, -1.95); W.add(kiris);
  // ters V kuyruk; her yüzgecin üstünde ve altında bayrak
  const bayrakMat = new THREE.MeshBasicMaterial({ map: turkBayragi(), polygonOffset: true, polygonOffsetFactor: -2 });
  for (const s of [-1, 1]) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 0.6), gri);
    k.position.set(s * 0.52, 0.82, -3.55); k.rotation.z = s * -0.62; W.add(k);
    for (const yuz of [1, -1]) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), bayrakMat);
      b.position.set(s * 0.12, yuz * 0.03, -0.02); b.rotation.x = -yuz * Math.PI / 2; k.add(b);
    }
  }
  // itici pervane (gövde arkasında)
  const pervane = new THREE.Group(); pervane.position.set(0, 1.0, -0.62);
  pervane.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.11, 0.03), koyu));
  pervane.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), koyu)); W.add(pervane); W.userData.pervane = pervane;
  // altında kamera topu ve iniş takımları
  const kamera = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshStandardMaterial({ color: 0x55595e, roughness: 0.4 })); kamera.position.set(0, 0.62, 1.7); W.add(kamera);
  const teker = new THREE.CylinderGeometry(0.16, 0.16, 0.1, 12).rotateZ(Math.PI / 2), ayak = new THREE.CylinderGeometry(0.03, 0.03, 0.75, 6);
  for (const [x, z] of [[0, 2.6], [-0.75, 0.6], [0.75, 0.6]]) {
    const t = new THREE.Mesh(teker, koyu); t.position.set(x, 0.16, z); W.add(t);
    const a = new THREE.Mesh(ayak, gri); a.position.set(x * 0.7, 0.5, z); a.rotation.z = x * 0.35; W.add(a);
  }
  return W;
}
export function kizkulesi_cevre(kok) {
  const G = new THREE.Group(); G.name = 'detay_kizkulesi';
  G.add(denizYuzeyi(kok));
  if (kok.userData.icerik) kuleCatisi(kok.userData.icerik);
  // adacığın taş rıhtımı (bahçe): modelin dar taraçasını her yönde genişletir; üstünde yürünür
  const rihtimTas = new THREE.MeshStandardMaterial({ map: tekrarli(parke(), 30, 26, 2.4), color: 0xd8cdb4, roughness: 0.9 });
  const rh = kutu(rihtimTas, -15, 15, -3, 0.45, -12, 13); rh.name = 'rihtim'; G.add(rh);
  // korkuluk: rıhtımın kenarında demir parmaklık
  const demir = new THREE.MeshStandardMaterial({ color: 0x2c2f33, metalness: 0.6, roughness: 0.45 }), kG2 = [];
  const kenar = (x1, z1, x2, z2) => { const L = Math.hypot(x2 - x1, z2 - z1), n = Math.ceil(L / 1.2);
    for (let i = 0; i <= n; i++) kG2.push(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 6).translate(x1 + (x2 - x1) * i / n, 0.95, z1 + (z2 - z1) * i / n));
    for (const h of [1.0, 1.42]) kG2.push(new THREE.BoxGeometry(Math.abs(x2 - x1) || 0.05, 0.05, Math.abs(z2 - z1) || 0.05).translate((x1 + x2) / 2, h, (z1 + z2) / 2)); };
  kenar(-14.8, 12.8, 14.8, 12.8); kenar(-14.8, -11.8, 14.8, -11.8); kenar(-14.8, -11.8, -14.8, 12.8); kenar(14.8, -11.8, 14.8, 12.8);
  const kor = new THREE.Mesh(mergeGeometries(kG2), demir); G.add(kor);
  // bahçe: birkaç saksı ağaç ve bank
  const bank = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 0.8 });
  for (const x of [-10, 6, 11]) { G.add(kutu(bank, x - 1, x + 1, 0.45, 0.9, 11.4, 11.9)); }
  // adacığın kayalık eteği (model tabanının altında, sudan çıkan taşlar)
  const r = rastgele(211), kG = [];
  for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, R = 10 + r() * 4;
    kG.push(new THREE.DodecahedronGeometry(0.8 + r() * 1.4, 0).translate(Math.cos(a) * R * 1.1, -0.4 + r() * 0.6, Math.sin(a) * R * 0.95)); }
  const kaya = new THREE.Mesh(mergeGeometries(kG), new THREE.MeshStandardMaterial({ color: 0x7a7468, roughness: 1, flatShading: true }));
  kaya.userData.carpmaz = true; G.add(kaya);
  // iki yaka: Üsküdar (yakın, doğu) ve Tarihi Yarımada (karşı, batı) silüetleri
  const s1 = sehirSiluet(221, -900, 900, 0, 160); s1.rotation.y = Math.PI / 2; s1.position.set(260, 0, 0); G.add(s1);    // Üsküdar, ≈200 m
  const s2 = sehirSiluet(223, -1200, 1200, 0, 200); s2.rotation.y = -Math.PI / 2; s2.position.set(-1900, 0, 0); G.add(s2);
  const kiyi = new THREE.Mesh(new THREE.BoxGeometry(60, 4, 2400), new THREE.MeshStandardMaterial({ color: 0x8f8a7c, roughness: 1 }));
  kiyi.position.set(230, 1, 0); kiyi.userData.carpmaz = true; G.add(kiyi);
  dalgadaSalla(kok, 'kadirga', { yalpa: 0.04, vurma: 0.012, kalkma: 0.3, hiz: 1.0 });
  // TCG Anadolu'nun güvertesinde Bayraktar TB2'ler (kodla çizilir): ikisi park hâlinde, biri ara ara kalkıp tur atar ve iner.
  // Gemi yerel ekseni: baş +z, uçuş güvertesi y≈30 m, pist x≈+9 m (ada solda); ölçüler metre.
  const gemi = kok.getObjectByName('anadolu');
  if (gemi) {
    const S = gemi.scale.x, G2 = new THREE.Group(); G2.scale.setScalar(1 / S); G2.userData.carpmaz = true; gemi.add(G2);
    const pervaneler = [];
    const ucak = () => { const w = tb2Ucagi(); w.traverse((o) => (o.userData.carpmaz = true)); G2.add(w); pervaneler.push(w.userData.pervane); return w; };
    (kok.userData.guncelle ??= []).push((dt) => { for (const p of pervaneler) p.rotation.z += dt * 40; });
    const GUV = 30.1, PX = 9.4;
    for (const [x, z, a] of [[-1, -55, 0.6], [-1, -30, 0.6]]) { const p = ucak(); p.position.set(x, GUV, z); p.rotation.y = a; }
    const u = ucak();
    const egri = new THREE.CatmullRomCurve3([
      new THREE.Vector3(PX, 35, 108), new THREE.Vector3(PX, 70, 420), new THREE.Vector3(180, 110, 700), new THREE.Vector3(430, 120, 360),   // tur Kız Kulesi tarafından döner
      new THREE.Vector3(470, 115, -150), new THREE.Vector3(260, 95, -680), new THREE.Vector3(PX + 20, 70, -820), new THREE.Vector3(PX, 60, -700)]);
    const DONGU = 92, hedef = new THREE.Vector3(), yon = new THREE.Vector3();
    const _m = new THREE.Matrix4(), _Y = new THREE.Vector3(0, 1, 0);
    const yerles = (p, ileri) => {                                 // gemi ekseninde konum + burun yönü (lookAt dünya ekseni ister, burada yerel)
      u.position.copy(p); hedef.copy(p).add(ileri);
      _m.lookAt(hedef, p, _Y); u.quaternion.setFromRotationMatrix(_m);
    };
    let tt = 20;                                                   // ilk kalkış sahne açıldıktan birkaç saniye sonra
    (kok.userData.guncelle ??= []).push((dt) => {
      tt = (tt + dt) % DONGU; const t = tt;
      if (t < 4) { yerles(new THREE.Vector3(PX, GUV, -85), new THREE.Vector3(0, 0, 1)); }
      else if (t < 11) {                                           // kalkış koşusu: kayak rampasından havalanır
        const k = t - 4, z = -85 + 0.5 * 7.9 * k * k, y = z > 82 ? GUV + (z - 82) / 26 * 4.7 : GUV;
        yerles(new THREE.Vector3(PX, y, z), new THREE.Vector3(0, z > 82 ? 0.18 : 0, 1));
      } else if (t < 46) {                                         // tur: geminin çevresinde geniş bir daire
        const k = (t - 11) / 35; egri.getPointAt(k, hedef); egri.getTangentAt(k, yon);
        yerles(hedef.clone(), yon); u.rotateZ(-Math.sign(yon.x || 1) * 0.25 * Math.sin(k * Math.PI));
      } else if (t < 58) {                                         // yaklaşma: kıçtan süzülerek güverteye
        const k = (t - 46) / 12, z = -700 + 620 * k, y = 60 + (GUV - 60) * k;
        yerles(new THREE.Vector3(PX, y, z), new THREE.Vector3(0, -0.05, 1));
      } else if (t < 64) {                                         // pistte yavaşlar
        const k = (t - 58) / 6, z = -80 + 100 * (1 - (1 - k) * (1 - k));
        yerles(new THREE.Vector3(PX, GUV, z), new THREE.Vector3(0, 0, 1));
      } else if (t < 70) { yerles(new THREE.Vector3(PX, GUV, 20), new THREE.Vector3(0, 0, 1)); }
      else if (t < 88) {                                           // geri taksi: döner, kalkış noktasına gider
        const k = (t - 70) / 18, d = Math.min(1, k * 6), z = 20 - 105 * Math.max(0, (k - 0.15) / 0.85);
        yerles(new THREE.Vector3(PX, GUV, z), new THREE.Vector3(Math.sin(d * Math.PI), 0, Math.cos(d * Math.PI)));
      } else { const d = (t - 88) / 4; yerles(new THREE.Vector3(PX, GUV, -85), new THREE.Vector3(Math.sin(Math.PI * (1 - d)), 0, Math.cos(Math.PI * (1 - d)))); }
    });
  }
  dalgadaSalla(kok, 'kadirga2', { yalpa: 0.045, vurma: 0.014, kalkma: 0.35, hiz: 1.15 });
  dalgadaSalla(kok, 'anadolu', { yalpa: 0.008, vurma: 0.003, kalkma: 0.25, hiz: 0.6, ilerle: 40 });
  // martılar: birkaç küçük kuş daire çizer
  const martiG = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.6, 0, 0, 0, 0.12, 0.15, 0.6, 0, 0, 0, 0.12, 0.15, 0, 0.12, -0.25, 0, 0.12, 0.15], 3));
  martiG.computeVertexNormals();
  const marti = new THREE.MeshBasicMaterial({ color: 0xf4f4f0, side: THREE.DoubleSide });
  const kuslar = []; for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(martiG, marti); m.scale.setScalar(1.3); m.userData.carpmaz = true; G.add(m); kuslar.push({ m, R: 20 + r() * 40, h: 18 + r() * 20, f: r() * 6, w: 0.15 + r() * 0.12 }); }
  let t = 0;
  (kok.userData.guncelle ??= []).push((dt) => {
    t += dt;
    for (const k of kuslar) { const a = t * k.w + k.f; k.m.position.set(Math.cos(a) * k.R, k.h + Math.sin(t * 0.7 + k.f) * 2, Math.sin(a) * k.R + 20); k.m.rotation.y = -a; k.m.scale.y = 1.3 * (0.6 + 0.4 * Math.abs(Math.sin(t * 6 + k.f))); }
  });
  return G;
}

// ---------- Şahi topu: Topkapı önünde, Theodosius surlarına atış ----------
// Surlar +x yönünde ≈125 m ötede: hendek (20 m), dış set, dış sur (8,5 m, kuleler 13 m), iç sur (12 m, kuleler 20 m).
const SUR = { hendek: 95, disSur: 126, icSur: 146 };
function surDokusu() {
  return tuval(512, 512, (g, w, h) => {
    const r = rastgele(241); g.fillStyle = '#b9ad94'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 24; x < w; x += 48) {       // kesme taş
      const t = 160 + r() * 40 | 0; g.fillStyle = `rgb(${t},${t - 10},${t - 30})`; g.fillRect(x + 1, y + 1, 46, 30);
    }
    for (const y of [128, 384]) { for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#8b4a32' : '#a35a3c'; g.fillRect(0, y + k * 9, w, 8); } }   // tuğla hatıllar
    g.globalAlpha = 0.18; for (let i = 0; i < 300; i++) { g.fillStyle = r() > 0.5 ? '#5d5444' : '#e8dfcb'; g.fillRect(r() * w, r() * h, 2 + r() * 8, 2 + r() * 8); }
  });
}
let sesBaglam = null;
function ses() {
  if (!sesBaglam) { try { sesBaglam = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (sesBaglam.state === 'suspended') sesBaglam.resume().catch(() => {});
  return sesBaglam;
}
if (typeof window !== 'undefined') { const ac = () => ses(); window.addEventListener('pointerdown', ac, { once: true }); window.addEventListener('keydown', ac, { once: true }); }
function gumbur(siddet = 1, gecikme = 0, boguk = 400) {          // top sesi: süzülmüş gürültü patlaması
  const c = ses(); if (!c || c.state !== 'running') return;
  const n = c.sampleRate * 2.2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
  const s = c.createBufferSource(); s.buffer = b;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = boguk;
  const v = c.createGain(); v.gain.value = 0.9 * siddet;
  s.connect(f).connect(v).connect(c.destination); s.start(c.currentTime + gecikme);
}
export function sahi_sur(kok) {
  const G = new THREE.Group(); G.name = 'detay_sahi';
  const r = rastgele(251);
  // zemin: toprak ve çayır
  const yer = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ map: tekrarli(arazi(), 1600, 1600, 14), color: 0xb8b08a, roughness: 1 }));
  yer.rotation.x = -Math.PI / 2; yer.position.y = 0.005; yer.name = 'zemin'; yer.userData.carpmaz = true; G.add(yer);
  const tas = new THREE.MeshStandardMaterial({ map: surDokusu(), roughness: 0.95 });
  const surG = new THREE.Group(); surG.name = 'surlar'; surG.userData.carpmaz = true; G.add(surG);
  const L = 700, z1 = -L / 2;
  const dokulu = (x1, x2, y1, y2, za, zb) => { const m = kutu(tas.clone(), x1, x2, y1, y2, za, zb); m.material.map = tekrarli(tas.map, zb - za, y2 - y1, 9); return m; };
  // hendek: koyu çukur görüntüsü (düz zemin üstünde koyu şerit + iç duvar) ve önündeki alçak duvar
  const hendek = new THREE.Mesh(new THREE.PlaneGeometry(20, L), new THREE.MeshStandardMaterial({ color: 0x3f4a3a, roughness: 1 }));
  hendek.rotation.x = -Math.PI / 2; hendek.position.set(SUR.hendek + 10, 0.02, 0); surG.add(hendek);
  surG.add(dokulu(SUR.hendek + 20, SUR.hendek + 21.5, 0, 1.6, z1, -z1));
  // dış sur ve kuleleri
  surG.add(dokulu(SUR.disSur, SUR.disSur + 2.2, 0, 8.5, z1, -z1));
  const mazgal = []; for (let z = z1; z < -z1; z += 2.4) { mazgal.push(new THREE.BoxGeometry(2.2, 1.1, 1.2).translate(SUR.disSur + 1.1, 9.05, z)); mazgal.push(new THREE.BoxGeometry(5, 1.4, 1.6).translate(SUR.icSur + 2.5, 12.7, z)); }
  const mzMat = tas.clone(); mzMat.map = tekrarli(tas.map, 2, 2, 9); surG.add(new THREE.Mesh(mergeGeometries(mazgal), mzMat));
  const hedefler = [];
  for (let z = z1 + 35; z < -z1; z += 70) {
    const k = dokulu(SUR.disSur - 3, SUR.disSur + 2.2, 0, 13, z - 2.5, z + 2.5); surG.add(k); hedefler.push(new THREE.Vector3(SUR.disSur - 3, 7, z));
  }
  // iç sur ve büyük kuleleri (dış surun kulelerinin arasına denk gelir)
  surG.add(dokulu(SUR.icSur, SUR.icSur + 5, 0, 12, z1, -z1));
  for (let z = z1; z <= -z1; z += 70) {
    surG.add(dokulu(SUR.icSur - 5, SUR.icSur + 5, 0, 20, z - 5, z + 5));
    const mz = []; for (const [dx, dz] of [[-5, -5], [-5, 0], [-5, 5], [0, -5], [5, -5], [0, 5], [5, 5]]) mz.push(new THREE.BoxGeometry(1.6, 1.4, 1.6).translate(SUR.icSur + dx, 20.7, z + dz));
    surG.add(new THREE.Mesh(mergeGeometries(mz), mzMat));
  }
  for (let z = z1 + 35; z < -z1; z += 70) hedefler.push(new THREE.Vector3(SUR.disSur, 6, z + 12), new THREE.Vector3(SUR.disSur, 5, z - 14));
  // surların ardında şehir: kubbeler ve evler (uzakta)
  const sh = sehirSiluet(257, -700, 700, 0, 500, false); sh.rotation.y = Math.PI / 2; sh.position.set(SUR.icSur + 45, 0, 0); G.add(sh);   // 1453: minare yok
  // Osmanlı ordugâhı: çadırlar ve sancaklar (topun arkasında ve yanlarında)
  const cadirG = [], cadirG2 = [];
  for (let i = 0; i < 90; i++) {
    const x = -40 - r() * 260, z = (r() - 0.5) * 600; if (Math.abs(z) < 25 && x > -70) continue;
    const R = 2.5 + r() * 3, h = 3 + r() * 2;
    (r() > 0.3 ? cadirG : cadirG2).push(new THREE.CylinderGeometry(R, R, h * 0.5, 12).translate(x, h * 0.25, z), new THREE.ConeGeometry(R * 1.08, h * 0.6, 12).translate(x, h * 0.8, z));
  }
  const c1 = new THREE.Mesh(mergeGeometries(cadirG), new THREE.MeshStandardMaterial({ color: 0xece4d2, roughness: 1 })); c1.userData.carpmaz = true; G.add(c1);
  const c2 = new THREE.Mesh(mergeGeometries(cadirG2), new THREE.MeshStandardMaterial({ color: 0xa8322a, roughness: 1 })); c2.userData.carpmaz = true; G.add(c2);
  // otağ (sultan çadırı) ve sancaklar
  const otag = new THREE.Group(); otag.position.set(-110, 0, -30); otag.userData.carpmaz = true;
  otag.add(new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 5, 24).translate(0, 2.5, 0), new THREE.MeshStandardMaterial({ color: 0xb3262a, roughness: 0.9 })));
  otag.add(new THREE.Mesh(new THREE.ConeGeometry(9.6, 6, 24).translate(0, 8, 0), new THREE.MeshStandardMaterial({ color: 0xd9b25a, roughness: 0.8 }))); G.add(otag);
  // top mevzii: ahşap kalas platform ve önünde koruyucu siper (mantelet)
  const ahsap = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 0.9 });
  const plat = kutu(ahsap, -4, 5, 0, 0.25, -3, 3); G.add(plat);
  const siper = [];                                                     // alçak siper; ortası namlu için açık
  for (const [za, zb] of [[-4.5, -1.2], [1.2, 4.5]]) { for (let z = za; z <= zb; z += 0.35) siper.push(new THREE.BoxGeometry(0.3, 1.35, 0.3).translate(9, 0.67, z));
    siper.push(new THREE.BoxGeometry(0.4, 0.25, zb - za).translate(9, 1.2, (za + zb) / 2)); }
  const sp = new THREE.Mesh(mergeGeometries(siper), ahsap); sp.userData.carpmaz = true; G.add(sp);
  const gulleG = new THREE.SphereGeometry(0.42, 16, 12), gulleMat = new THREE.MeshStandardMaterial({ color: 0x9a9284, roughness: 1, flatShading: true });
  const yigin = []; for (const [x, z, y] of [[-3, 4.5, 0.42], [-2.1, 4.5, 0.42], [-2.55, 4.5, 1.15], [-3, 5.4, 0.42], [-2.1, 5.4, 0.42]]) yigin.push(gulleG.clone().translate(x, y, z));
  const yg = new THREE.Mesh(mergeGeometries(yigin), gulleMat); yg.userData.carpmaz = true; G.add(yg);

  // ---- atış döngüsü ----
  const ic = kok.userData.icerik, top = ic;
  const agiz = new THREE.Vector3(2.8, 1.6, 0);                       // namlu ağzı (kök metresi)
  const duman = [], dumanDoku = tuval(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(235,230,220,1)'); gr.addColorStop(1, 'rgba(235,230,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const tozDoku = tuval(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(190,170,135,1)'); gr.addColorStop(1, 'rgba(190,170,135,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const parcacik = (doku, adet) => { const l = []; for (let i = 0; i < adet; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: doku, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; G.add(s); l.push({ s, v: new THREE.Vector3(), yas: 99, omur: 1 }); } return l; };
  const dumanlar = parcacik(dumanDoku, 26), tozlar = parcacik(tozDoku, 30);
  const flas = new THREE.PointLight(0xffb35a, 0, 40, 2); flas.position.copy(agiz).add(new THREE.Vector3(1.5, 0, 0)); G.add(flas);
  const atesKonisi = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.2, 12, 1, true).rotateZ(-Math.PI / 2).translate(1.6, 0, 0), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0, depthWrite: false }));
  atesKonisi.position.copy(agiz); G.add(atesKonisi);
  const gulle = new THREE.Mesh(gulleG, gulleMat); gulle.visible = false; gulle.userData.carpmaz = true; G.add(gulle);
  const enkaz = [], enkazG = new THREE.DodecahedronGeometry(0.35, 0);
  for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(enkazG, tas); m.visible = false; m.userData.carpmaz = true; G.add(m); enkaz.push({ m, v: new THREE.Vector3(), w: new THREE.Vector3(), yas: 99 }); }
  // isabet izleri (kararmış oyuk) ve dibe yığılan taşlar birikir
  const izDoku = tuval(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62); gr.addColorStop(0, 'rgba(30,25,18,0.95)'); gr.addColorStop(0.55, 'rgba(70,58,40,0.7)'); gr.addColorStop(1, 'rgba(70,58,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  const izMat = new THREE.MeshBasicMaterial({ map: izDoku, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const izler = [], yiginTas = [];
  const sal = (l, p, v, omur, boy) => { const x = l.find((q) => q.yas >= q.omur) || l[0]; x.s.position.copy(p); x.v.copy(v); x.yas = 0; x.omur = omur; x.boy = boy; x.s.visible = true; };
  let t = 0, sonraki = 3.5, ucus = null, geriTepme = 0;
  const topX0 = top ? top.position.x : 0;
  (kok.userData.guncelle ??= []).push((dt) => {
    t += dt;
    if (t > sonraki && !ucus) {
      sonraki = t + 11;
      const h = hedefler[(r() * hedefler.length) | 0].clone(); h.z = (r() - 0.5) * 50 + 0; h.y = 3.5 + r() * 4;
      h.x = Math.abs(h.z % 70) < 3 ? SUR.disSur - 3 : SUR.disSur;
      const T = 2.6, g = 9.81, v = new THREE.Vector3((h.x - agiz.x) / T, (h.y - agiz.y + 0.5 * g * T * T) / T, (h.z - agiz.z) / T);
      ucus = { p: agiz.clone(), v, h, T, gecen: 0 }; gulle.position.copy(agiz); gulle.visible = true;
      flas.intensity = 60; atesKonisi.material.opacity = 1; geriTepme = 1;
      for (let i = 0; i < 18; i++) sal(dumanlar, agiz.clone().add(new THREE.Vector3(1 + r(), r() * 0.5, (r() - 0.5))), new THREE.Vector3(2 + r() * 5, 0.6 + r() * 1.4, (r() - 0.5) * 3), 4 + r() * 3, 2 + r() * 2);
      gumbur(1, 0, 380);
    }
    // ışık, alev ve geri tepme
    flas.intensity *= Math.exp(-dt * 14); atesKonisi.material.opacity *= Math.exp(-dt * 16);
    if (top) { geriTepme = Math.max(0, geriTepme - dt * 0.6); top.position.x = topX0 - Math.sin(Math.min(1, geriTepme) * Math.PI) * 0.6 * (geriTepme > 0.5 ? 1 : geriTepme * 2); }
    if (ucus) {
      ucus.gecen += dt; const k = ucus.gecen;
      gulle.position.set(agiz.x + ucus.v.x * k, agiz.y + ucus.v.y * k - 0.5 * 9.81 * k * k, agiz.z + ucus.v.z * k); gulle.rotation.x += dt * 8;
      if (k >= ucus.T) {
        const p = ucus.h; gulle.visible = false; ucus = null;
        for (let i = 0; i < 22; i++) sal(tozlar, p.clone().add(new THREE.Vector3(-1 - r() * 2, (r() - 0.5) * 2, (r() - 0.5) * 3)), new THREE.Vector3(-1 - r() * 5, r() * 3, (r() - 0.5) * 6), 3.5 + r() * 3, 5 + r() * 5);
        for (const e of enkaz) { e.m.position.copy(p).add(new THREE.Vector3(-0.8, 0, 0)); e.v.set(-2 - r() * 7, 1 + r() * 6, (r() - 0.5) * 8); e.w.set(r() * 6, r() * 6, r() * 6); e.yas = 0; e.m.visible = true; e.m.scale.setScalar(0.6 + r() * 1.4); }
        const iz = new THREE.Mesh(new THREE.PlaneGeometry(2.6 + r(), 2.6 + r()), izMat); iz.rotation.y = -Math.PI / 2; iz.position.set(p.x - 0.03, p.y, p.z); iz.rotation.x = r() * 3; iz.userData.carpmaz = true;
        G.add(iz); izler.push(iz); if (izler.length > 14) G.remove(izler.shift());
        const yt = new THREE.Mesh(enkazG, tas); yt.scale.set(1.5 + r(), 1 + r(), 1.5 + r()); yt.position.set(p.x - 1.5 - r() * 3, 0.3, p.z + (r() - 0.5) * 4); yt.rotation.set(r() * 3, r() * 3, r() * 3); yt.userData.carpmaz = true;
        G.add(yt); yiginTas.push(yt); if (yiginTas.length > 40) G.remove(yiginTas.shift());
        const uzak = p.distanceTo(new THREE.Vector3(0, 1.6, 0));
        gumbur(0.45, uzak / 340, 220);       // ses, mesafe kadar geç gelir
      }
    }
    for (const l of [dumanlar, tozlar]) for (const q of l) {
      if (q.yas >= q.omur) { q.s.visible = false; continue; }
      q.yas += dt; const a = q.yas / q.omur;
      q.s.position.addScaledVector(q.v, dt); q.v.multiplyScalar(Math.exp(-dt * 0.9)); q.v.y += dt * 0.25;
      q.s.scale.setScalar(q.boy * (0.6 + a * 2.2)); q.s.material.opacity = (1 - a) * 0.75 * Math.min(1, q.yas * 6);
    }
    for (const e of enkaz) {
      if (e.yas > 4) { e.m.visible = false; continue; }
      e.yas += dt; e.v.y -= 9.81 * dt; e.m.position.addScaledVector(e.v, dt);
      if (e.m.position.y < 0.2) { e.m.position.y = 0.2; e.v.multiplyScalar(0.3); e.v.y = Math.abs(e.v.y) * 0.3; }
      e.m.rotation.x += e.w.x * dt; e.m.rotation.y += e.w.y * dt;
    }
  });
  G.add(bayrak(kok, -6, 0, -8, 7, 2.2));
  return G;
}

// sahneler.js'teki "detaylar" listesinde adıyla çağrılır
export const DETAYLAR = { seref_holu, anitkabir_cevre, galata_cevre, kaan_cevre, kaan_teker,
  anka_cevre, anka_ayrinti, anadolu_cevre, anadolu_gemi, altay_cevre, turksat_uzay,
  aslanli_yol_derz, aslan_olcek, gar_cevre, haracoglu_cevre, orhun_cevre, kizilelma_ayrinti, kizilelma_cevre, milden_cevre, togg_salon,
  kizkulesi_cevre, sahi_sur };
