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

// sahneler.js'teki "detaylar" listesinde adıyla çağrılır
export const DETAYLAR = { seref_holu };
