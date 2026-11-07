// Dream world for Sen Quest, following the campaign's 4 phases:
// Dream Log (start) -> Night Dream (indigo, grey clouds over the moon) -> Lucid (berry, dusty-pink clouds, moon peeking)
// -> Daydream (hot pink + gold, falling light) -> Check-out (phase 4: sky blue, white clouds, SenvieClub gift box).
// Co-op beats: the Night->Lucid bridge is made of hidden clouds only solid in lantern light; the Lucid portal sits on a
// pedestal you can only reach with a boosted jump; the Daydream->Check-out bridge needs both pressure plates held.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const PAL = { INK: "#2B2340", CREAM: "#FFF6EC", INDIGO: "#34407A", DREAM: "#6B5CA5", BERRY: "#A8326E", PLUM: "#8E5BB5", HOT: "#E4407B", ACCENT: "#E0457B",
  GOLD: "#ffedb7", GOLD_DEEP: "#E0B44C", SKY: "#4A90D9", CORAL: "#F2726B", COTTON: "#FFD6E5", LAV: "#D9CFF0", LILAC: "#E3D7F5", MIST: "#B9C6E6", MINT: "#4FBFA8", COBALT: "#3557C9" };
export const START = { x: 1.3, y: 0.3, z: 1.5, yaw: 0 };

const ISLANDS = [
  { x: 0, y: 0, z: -12, r: 5.5, top: ["#4b5aa8", "#7f8ee0", "#dfe6ff"], side: PAL.INDIGO },
  { x: 13, y: 1.5, z: -23, r: 5, top: ["#c2559a", "#e690c4", "#ffe3f3"], side: PAL.BERRY },
  { x: 2, y: 3.2, z: -35, r: 6, top: ["#f7b6c9", "#ffd6e5", "#E0B44C"], side: PAL.HOT },
  { x: 13, y: 4.6, z: -46, r: 4.8, top: ["#8dbbef", "#e3eeff", "#ffffff"], side: PAL.SKY },
];
const PED = { x: 14.5, z: -25.5, r: 2, h: 3.3 }; // taller than a double jump can reach, so the boost is needed // Lucid pedestal: reachable only with a boosted jump
export const PORTALS = [{ x: 0, y: 0, z: -15 }, { x: PED.x, y: ISLANDS[1].y + PED.h, z: PED.z }, { x: -0.5, y: 3.2, z: -34.5 }].map((p) => ({ ...p, r: 1.4 }));
export const ALTAR = { x: 13.5, y: ISLANDS[3].y, z: -47.5, r: 1.7 };
export const PLATES = [{ x: 5.2, y: 3.2, z: -37.4 }, { x: 6.8, y: 3.2, z: -34.4 }].map((p) => ({ ...p, r: 0.75 }));
// where you reappear after falling off: the last island you reached
export const CHECKPOINTS = [{ x: 1.3, y: 0.3, z: 1.5 }, ...ISLANDS.map((i) => ({ x: i.x, y: i.y + 0.3, z: i.z + 2 }))];
// optional side stations (bonus mini-games): the worry box on Night Dream, the routine table on Daydream
export const SIDE_SPOTS = [{ id: "worry", x: -1.8, y: 0, z: -8.2, r: 1.7 }, { id: "routine", x: -3.2, y: 3.2, z: -33.2, r: 1.7 }];
// spots that trigger a one-time tip
export const TIPS = [
  { x: 4.2, z: -15.5, r: 3, id: "lantern", text: "Mây sang Lucid đang ẩn trong đêm. Giữ kỹ năng ĐÈN TRĂNG để mây hiện ra và đứng được." },
  { x: 13, z: -22, r: 3.5, id: "boost", text: "Cổng Lucid ở trên bệ cao. Giữ kỹ năng NÂNG rồi nhảy để bật thật cao." },
  { x: 5.5, z: -36, r: 3, id: "plates", text: "Hai tấm nút mở đường sang Check-out: cần đứng lên cả hai cùng lúc." },
];

function tex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });
const DOT = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, "#fff"); r.addColorStop(0.35, "#fffd"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const glow = (color, size, o = {}) => new THREE.PointsMaterial({ color, size, map: DOT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o });
// island top: base colour with soft rings and scattered specks so the ground doesn't read as flat plastic
const groundTex = (base, ring, speck) => tex(512, 512, (g, w) => {
  g.fillStyle = base; g.fillRect(0, 0, w, w);
  for (let r = 60; r < 256; r += 44) { g.strokeStyle = ring; g.globalAlpha = 0.35; g.lineWidth = 10; g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); }
  g.globalAlpha = 1; for (let k = 0; k < 260; k++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * 250; g.fillStyle = speck; g.globalAlpha = 0.25 + Math.random() * 0.5; g.beginPath(); g.arc(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 1.5 + Math.random() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1; const rim = g.createRadialGradient(256, 256, 200, 256, 256, 256); rim.addColorStop(0, "#fff0"); rim.addColorStop(1, "#ffffff55"); g.fillStyle = rim; g.fillRect(0, 0, w, w);
});
const signTex = (text, bg, fg = PAL.INK) => tex(512, 160, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = PAL.INK; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = fg; g.font = "52px Later, Arial Black"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 4); });

export function buildWorld(scene, A) {
  const walk = [], colliders = [], anim = [], bridges = [[], [], []], cloudMats = [], ghosts = [];
  const add = (mesh, { walkable = false, shadow = true } = {}) => { mesh.castShadow = shadow; mesh.receiveShadow = true; scene.add(mesh); if (walkable) walk.push(mesh); return mesh; };
  const cloudMat = (base) => { const m = mat(base, { roughness: 1 }); m.userData.base = base; cloudMats.push(m); return m; };

  // ---------- sky: gradient dome + stars + moon/sun, all driven by progress 0 (night) .. 1 (day)
  const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(140, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "uniform vec3 top; uniform vec3 bot; varying vec3 p; void main(){ float t = smoothstep(-0.25, 0.65, p.y); gl_FragColor = vec4(mix(bot, top, t), 1.); }",
  })));
  const starGeo = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 900; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = 120; const s = Math.sqrt(1 - u * u); if (u > -0.1) sp.push(r * s * Math.cos(a), r * Math.abs(u), r * s * Math.sin(a)); }
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, glow("#ffffff", 1.6)); scene.add(stars);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 32, 16), new THREE.MeshBasicMaterial({ color: "#fff4d6", transparent: true }));
  moon.position.set(-40, 38, -70); scene.add(moon);
  // phase 1: grey clouds drawn over the moon, they part as the night lifts
  const moonClouds = [[-36, 37, -64, 4], [-44, 40, -64, 3.4], [-40, 34, -63, 3]].map(([x, y, z, s]) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 2), cloudMat("#ffffff")); m.position.set(x, y, z); m.userData.home = m.position.clone(); scene.add(m); return m; });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 16), new THREE.MeshBasicMaterial({ color: "#ffe2a8", transparent: true }));
  sun.position.set(30, 18, -110); scene.add(sun);

  const hemi = new THREE.HemisphereLight("#ffffff", "#6b5ca5", 1); scene.add(hemi);
  const key = new THREE.DirectionalLight("#ffffff", 2); key.position.set(14, 26, 10); key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 80 }); key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004;
  scene.add(key); scene.add(key.target);
  scene.fog = new THREE.Fog("#34407A", 30, 120);

  const lerpC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
  const keys = (arr, p) => { const s = Math.min(p, 0.999) * (arr.length - 1), i = Math.floor(s); return lerpC(arr[i], arr[i + 1], s - i); };
  // p: 0 night (phase 1) .. 1/3 lucid dusk (phase 2) .. 2/3 sunrise (phase 3) .. 1 blue day (phase 4)
  function setProgress(p) {
    skyU.top.value.copy(keys(["#0d1233", "#4a2a72", "#8a7fe0", "#4A90D9"], p)); skyU.bot.value.copy(keys(["#34407A", "#A8326E", "#FFC7A8", "#E3EEFF"], p));
    scene.fog.color.copy(keys(["#2a3570", "#8a4a8e", "#ffd2c2", "#dbe9ff"], p));
    hemi.color.copy(keys(["#9fb0ff", "#f0c2ff", "#fff0e0", "#ffffff"], p)); hemi.groundColor.copy(keys(["#2b2350", "#6b3a6e", "#f2b8c8", "#e3d7f5"], p)); hemi.intensity = 0.9 + p * 0.8;
    key.color.copy(keys(["#aab8ff", "#ffc6e6", "#ffd6a8", "#fff6ea"], p)); key.intensity = 1.1 + p * 1.6;
    const cloud = keys(["#7d84ad", "#e2b2c8", "#fff1ea", "#ffffff"], p);
    for (const m of cloudMats) m.color.copy(cloud);
    stars.material.opacity = 1 - Math.min(1, p * 1.6); moon.material.opacity = 1 - Math.min(1, Math.max(0, p - 0.2) * 2);
    moonClouds.forEach((c, i) => c.position.copy(c.userData.home).add(new THREE.Vector3((i - 1) * p * 30, -p * 8, 0)));
    sun.material.opacity = Math.max(0, (p - 0.4) / 0.6); sun.position.y = -6 + p * 34;
  }

  // ---------- the open Dream Log you start on (cover: clouds and moon)
  const page = (side) => tex(1024, 1400, (g, w, h) => {
    g.fillStyle = "#fff8ef"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#d9cff0"; g.lineWidth = 4; for (let y = 260; y < h - 80; y += 90) { g.beginPath(); g.moveTo(80, y); g.lineTo(w - 80, y); g.stroke(); }
    g.fillStyle = PAL.INDIGO; g.textAlign = "center";
    if (side) { g.font = "120px Later, Arial Black"; g.fillText("DREAM", w / 2, 190); g.fillStyle = PAL.ACCENT; g.fillText("LOG", w / 2, h - 120);
      g.fillStyle = "#e3d7f5"; [[300, 620, 120], [440, 600, 150], [600, 640, 110]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
      g.fillStyle = "#ffedb7"; g.beginPath(); g.arc(720, 470, 90, 0, 7); g.fill(); g.fillStyle = "#fff8ef"; g.beginPath(); g.arc(760, 440, 80, 0, 7); g.fill(); }
    else { g.font = "64px Float, Arial"; g.fillText("Đêm qua da bạn mơ gì?", w / 2, 170); g.drawImage(A.mascot, w / 2 - 170, h / 2 - 260, 340, 470); }
  });
  [[-2.15, 0.06, page(false)], [2.15, -0.06, page(true)]].forEach(([x, rz, t]) => {
    const m = add(new THREE.Mesh(new RoundedBoxGeometry(4.2, 0.36, 5.6, 3, 0.12), [mat("#f4e9d8"), mat("#f4e9d8"), mat("#fff8ef", { map: t }), mat("#f4e9d8"), mat("#f4e9d8"), mat("#f4e9d8")]), { walkable: true });
    m.position.set(x, -0.18, 0); m.rotation.z = rz;
  });
  add(new THREE.Mesh(new RoundedBoxGeometry(8.9, 0.3, 6, 3, 0.1), mat(PAL.INDIGO)), {}).position.set(0, -0.45, 0);
  // spine fills the gap between the pages so you can't drop through the middle
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 5.6, 16), mat("#f4e9d8")), { walkable: true }).rotation.x = Math.PI / 2;
  // bookmark shaped like bé Sen's lotus ribbon
  const ribbon = add(new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.02, 3.4), mat(PAL.ACCENT))); ribbon.position.set(0.9, 0.02, 2.6); ribbon.rotation.y = 0.3;

  // ---------- islands
  const puff = (x, y, z, s, base = "#ffffff") => { const m = add(new THREE.Mesh(new THREE.IcosahedronGeometry(s, 2), cloudMat(base)), { shadow: false }); m.position.set(x, y, z); return m; };
  ISLANDS.forEach((I) => {
    add(new THREE.Mesh(new THREE.CylinderGeometry(I.r, I.r * 0.9, 0.7, 48), [mat(I.top[0]), mat("#ffffff", { map: groundTex(...I.top) }), mat(I.top[0])]), { walkable: true }).position.set(I.x, I.y - 0.35, I.z);
    add(new THREE.Mesh(new THREE.CylinderGeometry(I.r * 0.9, I.r * 0.35, 2.4, 48), mat(I.side))).position.set(I.x, I.y - 1.9, I.z);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283, rr = I.r * (0.7 + Math.random() * 0.25); puff(I.x + Math.cos(a) * rr, I.y - 1.2 - Math.random() * 1.2, I.z + Math.sin(a) * rr, 1 + Math.random() * 0.8); }
  });

  // ---------- stepping clouds; bridges[i] appear when zone i is done (bridge 2 also needs both plates)
  const cloudStep = (x, y, z, ghost = false) => {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const topM = ghost ? mat("#fff6d6", { roughness: 1, transparent: true, opacity: 0.15, emissive: "#ffedb7", emissiveIntensity: 0 }) : cloudMat("#ffffff");
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.2, 0.42, 32), topM); top.position.y = -0.21; top.castShadow = !ghost; top.receiveShadow = true; g.add(top); walk.push(top);
    for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), ghost ? topM : cloudMat("#efeaff")); p.position.set(Math.cos(k * 1.26) * 0.85, -0.45, Math.sin(k * 1.26) * 0.85); g.add(p); }
    if (ghost) ghosts.push({ g, top, m: topM });
    scene.add(g); anim.push((t) => (g.position.y = y + Math.sin(t * 1.3 + x) * 0.05)); return g;
  };
  const edge = (I, J) => { const d = new THREE.Vector2(J.x - I.x, J.z - I.z).normalize(); return { x: I.x + d.x * I.r, y: I.y, z: I.z + d.y * I.r }; };
  const span = (a, b, list, ghost) => {
    const gap = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(gap / 3.0) - 1);
    for (let k = 1; k <= n; k++) { const t = k / (n + 1); list?.push(cloudStep(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + 0.15, a.z + (b.z - a.z) * t, ghost)); }
  };
  span({ x: 0, y: 0, z: -2.8 }, edge(ISLANDS[0], { x: 0, z: 0 }));
  span(edge(ISLANDS[0], ISLANDS[1]), edge(ISLANDS[1], ISLANDS[0]), bridges[0], true);
  span(edge(ISLANDS[1], ISLANDS[2]), edge(ISLANDS[2], ISLANDS[1]), bridges[1]);
  span(edge(ISLANDS[2], ISLANDS[3]), edge(ISLANDS[3], ISLANDS[2]), bridges[2]);
  for (const b of bridges) for (const c of b) { c.visible = false; c.children[0].userData.off = true; }

  // ---------- Lucid pedestal under the portal
  {
    const I = ISLANDS[1], h = PED.h;
    add(new THREE.Mesh(new THREE.CylinderGeometry(PED.r, PED.r, h, 40), [mat(PAL.PLUM), mat(PAL.LAV), mat(PAL.PLUM)]), { walkable: true }).position.set(PED.x, I.y + h / 2, PED.z);
    for (let k = 0; k < 6; k++) { const a = k * 1.05; const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), mat(PAL.GOLD, { emissive: PAL.GOLD, emissiveIntensity: 0.8 })); s.position.set(PED.x + Math.cos(a) * (PED.r + 0.05), I.y + h * 0.6, PED.z + Math.sin(a) * (PED.r + 0.05)); scene.add(s); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.56), new THREE.MeshStandardMaterial({ map: signTex("BỆ SỰ THẬT", PAL.LAV) })); sign.position.set(PED.x - 1.2, I.y + 1, PED.z + PED.r - 0.05); sign.rotation.y = -0.6; scene.add(sign);
  }

  // ---------- pressure plates on Daydream
  const plates = PLATES.map((P) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(P.r, P.r + 0.08, 0.1, 32), mat(PAL.CREAM)); base.position.set(P.x, P.y + 0.05, P.z); base.receiveShadow = true; scene.add(base);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(P.r - 0.12, P.r - 0.12, 0.08, 32), mat(PAL.GOLD_DEEP, { emissive: PAL.GOLD, emissiveIntensity: 0.1 })); pad.position.set(P.x, P.y + 0.12, P.z); scene.add(pad);
    return { ...P, pad };
  });

  // ---------- portals: a glowing ring you walk into
  const portals = PORTALS.map((P, i) => {
    const col = [PAL.MIST, PAL.LAV, PAL.GOLD][i], g = new THREE.Group(); g.position.set(P.x, P.y, P.z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.14, 16, 64), mat(col, { emissive: col, emissiveIntensity: 1.2 })); ring.position.y = 1.5; g.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); disc.position.y = 1.5; g.add(disc);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.12, 48), mat(PAL.CREAM)); base.position.y = 0.06; base.receiveShadow = true; g.add(base);
    const light = new THREE.PointLight(col, 6, 7); light.position.y = 1.5; g.add(light);
    scene.add(g);
    anim.push((t) => { ring.rotation.z = t * 0.6; disc.material.opacity = 0.25 + 0.15 * Math.sin(t * 3); });
    return { group: g, ring, disc, light };
  });

  // ---------- Check-out: SenvieClub gift box where you open the last page and submit
  {
    const g = new THREE.Group(); g.position.set(ALTAR.x, ALTAR.y, ALTAR.z);
    const box = new THREE.Mesh(new RoundedBoxGeometry(1.3, 1.1, 1.3, 3, 0.12), mat(PAL.SKY)); box.position.y = 0.55; box.castShadow = box.receiveShadow = true; g.add(box);
    const lid = new THREE.Mesh(new RoundedBoxGeometry(1.45, 0.22, 1.45, 3, 0.08), mat(PAL.CREAM)); lid.position.y = 1.2; g.add(lid);
    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.36, 1.34), mat(PAL.ACCENT)); rib1.position.y = 0.66; g.add(rib1);
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(1.34, 1.36, 0.2), mat(PAL.ACCENT)); rib2.position.y = 0.66; g.add(rib2);
    const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.16, 0.06, 48, 8), mat(PAL.ACCENT)); bow.position.y = 1.45; g.add(bow);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.68), new THREE.MeshStandardMaterial({ map: signTex("SENVIECLUB", PAL.CREAM, PAL.ACCENT) })); sign.position.set(0, 2.2, 0); g.add(sign);
    scene.add(g); colliders.push([ALTAR.x, ALTAR.z, 0.9]);
    anim.push((t) => { bow.rotation.y = t; sign.lookAt(sign.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, 1))); });
  }

  // ---------- zone dressing
  // Night Dream: pillows, lanterns, grey glitter, the worry box
  [[-3, -10], [2.8, -9], [-2.5, -14.5], [3.5, -13.5]].forEach(([x, z], k) => {
    const m = add(new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.5, 0.9, 4, 0.22), mat([PAL.LAV, PAL.MIST, PAL.COTTON, PAL.DREAM][k]))); m.position.set(x, 0.25, z); m.rotation.y = k; colliders.push([x, z, 0.7]);
  });
  [[-4.2, -12], [4.4, -11.5]].forEach(([x, z]) => {
    const pole = add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2), mat(PAL.INK))); pole.position.set(x, 1.1, z);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 12), new THREE.MeshBasicMaterial({ color: "#ffe9a8" })); lamp.position.set(x, 2.3, z); scene.add(lamp);
    const l = new THREE.PointLight("#ffd98a", 5, 6); l.position.set(x, 2.3, z); scene.add(l); colliders.push([x, z, 0.3]);
  });
  { const box = add(new THREE.Mesh(new RoundedBoxGeometry(1, 0.8, 0.8, 3, 0.1), [mat(PAL.DREAM), mat(PAL.DREAM), mat(PAL.DREAM), mat(PAL.DREAM), mat("#ffffff", { map: signTex("HỘP LẮNG LO", PAL.LAV) }), mat(PAL.DREAM)])); box.position.set(-1.8, 0.4, -8.2); box.rotation.y = 0.4; colliders.push([-1.8, -8.2, 0.6]); }
  const rain = (cx, cz, cy, n, col, up, size = 0.22) => {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), spd = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = cx + (Math.random() - 0.5) * 12; pos[i * 3 + 1] = cy + Math.random() * 8; pos[i * 3 + 2] = cz + (Math.random() - 0.5) * 12; spd[i] = 0.6 + Math.random() * 1.6; }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(geo, glow(col, size)));
    anim.push((t, dt) => { for (let i = 0; i < n; i++) { let y = pos[i * 3 + 1] + (up ? 1 : -1) * spd[i] * dt; if (y < cy) y += 8; if (y > cy + 8) y -= 8; pos[i * 3 + 1] = y; pos[i * 3] += Math.sin(t * 2 + i) * dt * (up ? 0.1 : 0.6); } geo.attributes.position.needsUpdate = true; });
  };
  rain(0, -12, 0, 420, "#aab4d8", false);

  // Lucid: floating myth cards orbiting, crystals
  const myths = ["Nặn mụn?", "Kem đánh răng?", "Rửa 5 lần/ngày?", "Da dầu bỏ dưỡng?", "Đắp chanh?", "Kem trộn?", "Ăn cay = mụn?", "Trend TikTok?"];
  myths.forEach((t, k) => {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, map: tex(280, 180, (g, w, h) => { g.fillStyle = k % 2 ? PAL.COTTON : PAL.LAV; g.fillRect(0, 0, w, h); g.strokeStyle = PAL.INK; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = PAL.INK; g.font = "30px Float, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, w / 2, h / 2); }) }));
    c.castShadow = true; scene.add(c);
    const a0 = (k / myths.length) * 6.283, I = ISLANDS[1];
    anim.push((tt) => { const a = a0 + tt * 0.15; c.position.set(I.x + Math.cos(a) * 7, I.y + 3.4 + Math.sin(tt + k) * 0.4, I.z + Math.sin(a) * 7); c.lookAt(I.x, I.y + 3.4, I.z); });
  });
  [[10.5, -21], [15.5, -20.8], [10.5, -25.5]].forEach(([x, z], k) => {
    const m = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.6 + k * 0.15), mat(PAL.PLUM, { emissive: PAL.PLUM, emissiveIntensity: 0.35, roughness: 0.3 }))); m.position.set(x, 1.5 + 0.7, z); colliders.push([x, z, 0.6]);
    anim.push((t) => (m.rotation.y = t * 0.5 + k));
  });

  // Daydream: lotus flowers, rainbow arch, falling light
  const lotus = (x, z, s) => {
    const g = new THREE.Group(); g.position.set(x, ISLANDS[2].y, z); g.scale.setScalar(s);
    for (let k = 0; k < 8; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 8, 0, 6.283, 0, 1.6), mat(k % 2 ? PAL.HOT : PAL.COTTON)); p.scale.set(0.6, 1.4, 0.35); p.position.set(Math.cos(k * 0.785) * 0.28, 0.35, Math.sin(k * 0.785) * 0.28); p.rotation.set(Math.sin(k * 0.785) * 0.5, 0, -Math.cos(k * 0.785) * 0.5); p.castShadow = true; g.add(p); }
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), mat(PAL.GOLD_DEEP)); c.position.y = 0.4; g.add(c); scene.add(g); colliders.push([x, z, 0.55 * s]);
  };
  [[-2, -32], [3.5, -30.6], [-1, -38.8], [-3.6, -35.5]].forEach(([x, z], k) => lotus(x, z, 1 + (k % 2) * 0.4));
  const arch = add(new THREE.Mesh(new THREE.TorusGeometry(5, 0.35, 12, 64, Math.PI), mat(PAL.CORAL, { emissive: PAL.CORAL, emissiveIntensity: 0.2 }))); arch.position.set(2, ISLANDS[2].y, -40.5);
  add(new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.3, 12, 64, Math.PI), mat(PAL.GOLD_DEEP))).position.copy(arch.position);
  add(new THREE.Mesh(new THREE.TorusGeometry(3.65, 0.3, 12, 64, Math.PI), mat(PAL.SKY))).position.copy(arch.position);
  rain(2, -35, 3.2, 300, PAL.GOLD, false, 0.12);
  // routine workshop table
  {
    const [x, y, z] = [-3.2, 3.2, -33.2];
    const top = add(new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.12, 0.9, 3, 0.05), mat(PAL.CREAM))); top.position.set(x, y + 0.8, z);
    [[-0.55, -0.32], [0.55, -0.32], [-0.55, 0.32], [0.55, 0.32]].forEach(([dx, dz]) => add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8), mat(PAL.ACCENT))).position.set(x + dx, y + 0.4, z + dz));
    [[-0.4, PAL.COTTON], [0, PAL.SKY], [0.4, PAL.MINT]].forEach(([dx, c]) => add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.3, 16), mat(c))).position.set(x + dx, y + 1.0, z));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshStandardMaterial({ map: signTex("BÀN ROUTINE", PAL.COTTON), side: THREE.DoubleSide })); sign.position.set(x, y + 1.55, z); scene.add(sign);
    anim.push(() => sign.lookAt(sign.position.x, sign.position.y, sign.position.z + 10));
    colliders.push([x, z, 0.8]);
  }

  // Check-out: white clouds around, a few lilac/cream balloons
  [[10.5, -44], [16, -45], [15, -48.5]].forEach(([x, z], k) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 14), mat([PAL.LILAC, PAL.CREAM, PAL.MINT][k], { roughness: 0.4 })); b.scale.y = 1.2; scene.add(b);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.4), mat(PAL.INK)); scene.add(string);
    anim.push((t) => { const y = ISLANDS[3].y + 2.2 + Math.sin(t * 1.4 + k) * 0.15; b.position.set(x, y, z); string.position.set(x, y - 1.15, z); });
  });

  // far decorative clouds
  for (let k = 0; k < 26; k++) { const a = Math.random() * 6.283, d = 30 + Math.random() * 40; puff(Math.cos(a) * d, -6 + Math.random() * 14, -22 + Math.sin(a) * d, 2 + Math.random() * 3); }

  setProgress(0);
  return {
    walk, colliders, portals, bridges, plates, setProgress, key,
    update: (t, dt) => { for (const f of anim) f(t, dt); },
    showBridge(i) { bridges[i].forEach((c, k) => { c.visible = true; c.children[0].userData.off = false; c.scale.setScalar(0.01); c.userData.grow = -k * 0.18; }); },
    hideBridges() { for (const b of bridges) for (const c of b) { c.visible = false; c.children[0].userData.off = true; } },
    growBridges(dt) { for (const b of bridges) for (const c of b) if (c.visible && c.scale.x < 1) { c.userData.grow += dt * 2.2; const s = Math.max(0.01, Math.min(1, c.userData.grow)); c.scale.setScalar(s < 1 ? 1 - (1 - s) ** 3 : 1); } },
    // hidden night clouds: solid and glowing only within reach of a lit lantern
    lightGhosts(lights, dt) {
      for (const gh of ghosts) {
        if (!gh.g.visible) continue;
        const p = gh.g.position, lit = lights.some((l) => Math.hypot(l.x - p.x, l.z - p.z) < 6.5 && Math.abs(l.y - p.y) < 4);
        gh.m.opacity += ((lit ? 0.95 : 0.15) - gh.m.opacity) * Math.min(1, dt * 8); gh.m.emissiveIntensity = lit ? 0.6 : 0;
        gh.top.userData.off = !lit;
      }
    },
    setPlates(on) { plates.forEach((p, i) => { p.pad.position.y = p.y + (on[i] ? 0.06 : 0.12); p.pad.material.emissiveIntensity = on[i] ? 1 : 0.1; }); },
  };
}

// Sticker pickups (skin-type stickers from the Dream Log set). Positions sit along the route.
export const STICKERS = [
  ["Dầu", 2, -0.2, 1.4], ["Khô", -2.5, 0, -1],
  ["Mụn", -3.2, 0, -12], ["Nhạy cảm", 3.2, 0, -12.5], ["Thiếu ngủ", 0, 0, -9], ["Cháy nắng", 1.8, 0, -15.8],
  ["Dầu", 12, 1.5, -20], ["Khô", 16.8, 1.5, -22.5], ["Mụn", 13.4, 4.8, -24.4], ["Nhạy cảm", 9.5, 1.5, -23],
  ["Thiếu ngủ", 0, 3.2, -31], ["Cháy nắng", 7.2, 3.2, -36], ["Dầu", 2, 3.2, -39.8], ["Khô", -3, 3.2, -37.5],
  ["Mụn", 11.5, 4.6, -46.5], ["Nhạy cảm", 15.5, 4.6, -46],
];
