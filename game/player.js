// The teen hero (girl or boy) as a chibi vinyl doll, in the spirit of the campaign's "3D stylized cartoon" option:
// big head with a painted face (Blythe-like eyes, blush), toon shading with 3 tones, and a dark ink outline.
// Pimple patches on the face turn into gold star stickers as stamps are earned: "từ che đi đến khoe ra".
import * as THREE from "three";
import { PAL } from "./scene.js";

const INK = "#2B2340", SKIN = "#FBE0D0", HAIR = "#4a2c22";
const RAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]), 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: RAMP, ...o });
const OUTLINE = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

function starShape(r) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  return new THREE.ShapeGeometry(s);
}

// Face painted on the head sphere's texture. Sphere UVs put the front (-z) at u = 0.75; v runs top to bottom.
function faceTex(gender, closed) {
  const W = 1024, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  g.fillStyle = SKIN; g.fillRect(0, 0, W, H);
  const cx = W * 0.75, ey = H * 0.57, dx = 56;
  // blush
  [-1, 1].forEach((s) => { const r = g.createRadialGradient(cx + s * 78, ey + 46, 2, cx + s * 78, ey + 46, 34); r.addColorStop(0, "#f39ab0cc"); r.addColorStop(1, "#f39ab000"); g.fillStyle = r; g.fillRect(cx + s * 78 - 40, ey + 6, 80, 80); });
  [-1, 1].forEach((s) => {
    const x = cx + s * dx;
    if (closed) { g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.arc(x, ey - 6, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); return; }
    g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, ey, 31, 38, 0, 0, 7); g.fill();
    const iris = g.createRadialGradient(x, ey + 4, 3, x, ey + 4, 26); iris.addColorStop(0, "#8a5444"); iris.addColorStop(0.65, "#3a2028"); iris.addColorStop(1, "#1d1018");
    g.fillStyle = iris; g.beginPath(); g.ellipse(x, ey + 3, 27, 34, 0, 0, 7); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x - 9, ey - 11, 11, 13, -0.4, 0, 7); g.fill(); g.beginPath(); g.arc(x + 11, ey + 15, 5, 0, 7); g.fill();
    // upper lid line + lashes
    g.strokeStyle = INK; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.ellipse(x, ey + 2, 33, 38, 0, 1.12 * Math.PI, 1.88 * Math.PI); g.stroke();
    if (gender !== "boy") { g.lineWidth = 4; for (const a of [1.05, 1.15, 1.85, 1.95].map((k) => k * Math.PI)) { const px = x + Math.cos(a) * 30, py = ey + 2 + Math.sin(a) * 34; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * 11 * (s > 0 ? 1 : 1), py + Math.sin(a) * 9); g.stroke(); } }
    // brow
    g.lineWidth = 6; g.strokeStyle = "#5a3428"; g.beginPath(); g.arc(x, ey - 22, 30, 1.32 * Math.PI, 1.68 * Math.PI); g.stroke();
  });
  // nose + smile
  g.fillStyle = "#e8a99a"; g.beginPath(); g.ellipse(cx, ey + 40, 5, 3, 0, 0, 7); g.fill();
  g.strokeStyle = "#a8445a"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.arc(cx, ey + 50, 13, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function makeHero(gender) {
  const boy = gender === "boy";
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const part = (geo, m, x, y, z, parent = body, outline = 0.035) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o);
    if (outline) { const ol = new THREE.Mesh(geo, OUTLINE); ol.scale.setScalar(1 + outline); o.add(ol); }
    return o;
  };
  const top = boy ? PAL.SKY : PAL.HOT, bottom = boy ? PAL.INDIGO : PAL.HOT, accent = boy ? PAL.MINT : PAL.CREAM;

  // legs with little shoes, hanging from hip pivots so they swing
  const leg = (x) => {
    const p = new THREE.Group(); p.position.set(x, 0.36, 0); body.add(p);
    part(new THREE.CapsuleGeometry(0.065, 0.16, 4, 10), toon(SKIN), 0, -0.14, 0, p, 0.06);
    const shoe = part(new THREE.SphereGeometry(0.09, 16, 10), toon(boy ? "#ffffff" : PAL.CREAM), 0, -0.3, -0.03, p, 0.08); shoe.scale.set(1, 0.7, 1.35);
    return p;
  };
  const legL = leg(-0.09), legR = leg(0.09);
  // torso: tee + shorts for the boy, a flared dress with a collar for the girl
  if (boy) {
    part(new THREE.CapsuleGeometry(0.17, 0.16, 6, 16), toon(top), 0, 0.6, 0);
    part(new THREE.CylinderGeometry(0.17, 0.19, 0.16, 20), toon(bottom), 0, 0.42, 0);
  } else {
    part(new THREE.CapsuleGeometry(0.15, 0.12, 6, 16), toon(top), 0, 0.62, 0);
    const skirt = part(new THREE.CylinderGeometry(0.16, 0.3, 0.3, 24), toon(bottom), 0, 0.43, 0); skirt.scale.z = 0.9;
    part(new THREE.TorusGeometry(0.11, 0.035, 8, 20), toon(accent), 0, 0.76, 0, body, 0).rotation.x = Math.PI / 2;
  }
  const arm = (x, s) => {
    const p = new THREE.Group(); p.position.set(x, 0.74, 0); body.add(p);
    part(new THREE.CapsuleGeometry(0.05, 0.16, 4, 10), toon(boy ? SKIN : top), 0, -0.11, 0, p, 0.07).rotation.z = s * 0.1;
    part(new THREE.SphereGeometry(0.055, 12, 8), toon(SKIN), s * 0.015, -0.24, 0, p, 0.07);
    return p;
  };
  const armL = arm(-0.21, -1), armR = arm(0.21, 1);

  // big doll head with a painted face; front = -z
  const head = new THREE.Group(); head.position.y = 1.08; body.add(head);
  const faceOpen = faceTex(gender, false), faceShut = faceTex(gender, true);
  const skull = part(new THREE.SphereGeometry(0.36, 48, 32), toon("#ffffff", { map: faceOpen }), 0, 0, 0, head, 0.03);
  const hairM = toon(HAIR);
  // hair: a back cap, a thick fringe across the forehead, and side volume
  const cap = part(new THREE.SphereGeometry(0.385, 40, 20, 0, 6.283, 0, 1.75), hairM, 0, 0.02, 0.03, head, 0.025); cap.rotation.x = 0.55;
  for (let k = -2; k <= 2; k++) { const f = part(new THREE.SphereGeometry(0.12, 16, 10), hairM, k * 0.09, 0.2 - Math.abs(k) * 0.02, -0.27, head, 0.04); f.scale.set(1, 0.75, 0.6); }
  if (boy) for (let k = -2; k <= 2; k++) { const s = part(new THREE.ConeGeometry(0.07, 0.16, 8), hairM, k * 0.08, 0.38, -0.05 + Math.abs(k) * 0.03, head, 0.06); s.rotation.x = -0.5; s.rotation.z = -k * 0.25; }
  else {
    [-1, 1].forEach((s) => {
      part(new THREE.SphereGeometry(0.17, 18, 12), hairM, s * 0.3, -0.08, 0.06, head, 0.03).scale.set(0.8, 1.15, 0.9);
      const tail = part(new THREE.SphereGeometry(0.12, 16, 10), hairM, s * 0.42, -0.26, 0.12, head, 0.04); tail.scale.set(0.8, 1.2, 0.8);
      part(new THREE.TorusGeometry(0.06, 0.025, 8, 16), toon(PAL.ACCENT), s * 0.4, -0.14, 0.1, head, 0);
    });
    // little lotus clip like bé Sen's
    const clip = new THREE.Group(); clip.position.set(0.22, 0.3, -0.18); head.add(clip);
    for (let k = 0; k < 5; k++) { const p = part(new THREE.SphereGeometry(0.045, 10, 8), toon(k % 2 ? PAL.COTTON : PAL.HOT), Math.cos(k * 1.26) * 0.04, 0.02, Math.sin(k * 1.26) * 0.04, clip, 0); p.scale.set(0.7, 1.3, 0.5); p.rotation.z = Math.cos(k * 1.26) * 0.6; }
  }

  // three pimple patches sitting on the face -> gold star stickers
  const onFace = (theta, phi) => { // theta from top, phi around (0 = straight ahead)
    const r = 0.362, v = new THREE.Vector3(Math.sin(theta) * Math.sin(phi), Math.cos(theta), -Math.sin(theta) * Math.cos(phi)).multiplyScalar(r);
    const g = new THREE.Group(); g.position.copy(v); g.lookAt(v.clone().multiplyScalar(2)); head.add(g); return g;
  };
  const patches = [[1.83, -0.62], [1.86, 0.6], [1.25, 0.32]].map(([t, p]) => {
    const g = onFace(t, p);
    const patch = new THREE.Mesh(new THREE.CircleGeometry(0.04, 16), toon("#fff6ec")); g.add(patch);
    patch.add(new THREE.Mesh(new THREE.RingGeometry(0.036, 0.046, 20), new THREE.MeshBasicMaterial({ color: "#d9a896" }))); // rim so the patch reads on light skin
    const star = new THREE.Mesh(starShape(0.055), new THREE.MeshBasicMaterial({ color: PAL.GOLD_DEEP })); star.position.z = 0.002; star.visible = false; g.add(star);
    return { patch, star };
  });

  // skills: a moon lantern held up (lantern) and arms raised to boost a partner (lift)
  const lantern = new THREE.Group(); lantern.position.set(0.3, 1.2, -0.12); lantern.visible = false; body.add(lantern);
  lantern.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 10), new THREE.MeshBasicMaterial({ color: PAL.GOLD })));
  const lampLight = new THREE.PointLight("#ffe7b0", 0, 7); lantern.add(lampLight);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 40), new THREE.MeshBasicMaterial({ color: PAL.GOLD, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.visible = false; root.add(ring);

  root.traverse((o) => { if (o.isMesh) o.receiveShadow = false; });
  let phase = 0, idle = 0, squash = 0, blink = 2, lantOn = false, liftOn = false;
  return {
    root,
    setStickers(n) { patches.forEach((p, i) => { p.patch.visible = i >= n; p.star.visible = i < n; }); },
    land(strength) { squash = Math.min(0.35, strength); },
    setLantern(on) { lantOn = on; lantern.visible = on; },
    setLift(on) { liftOn = on; ring.visible = on; },
    nameTag(text) {
      const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d");
      g.fillStyle = "#2B2340cc"; g.beginPath(); g.roundRect(4, 8, 248, 48, 8); g.fill(); g.fillStyle = "#FFF6EC"; g.font = "28px Float, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text.slice(0, 16), 128, 33);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); sp.scale.set(1.2, 0.3, 1); sp.position.y = 1.75; sp.renderOrder = 5; root.add(sp);
    },
    update(dt, speed, grounded, vy) {
      phase += dt * (4 + speed * 2.2); idle += dt;
      const run = Math.min(1, speed / 4), swing = grounded ? Math.sin(phase) * run * 0.95 : -0.55;
      legL.rotation.x = swing; legR.rotation.x = -swing;
      armL.rotation.set(-swing * 0.9, 0, grounded ? -0.12 : -0.9); armR.rotation.set(swing * 0.9, 0, grounded ? 0.12 : 0.9);
      if (liftOn) { armL.rotation.set(Math.PI, 0, -0.25); armR.rotation.set(Math.PI, 0, 0.25); ring.material.opacity = 0.5 + 0.3 * Math.sin(phase * 2); }
      if (lantOn) { armR.rotation.set(Math.PI * 0.85, 0, 0.1); lampLight.intensity = 6 + Math.sin(phase * 3) * 0.6; } else lampLight.intensity = 0;
      // bounce while running, gentle breathing and head tilt while idle
      body.position.y = grounded ? Math.abs(Math.sin(phase)) * 0.06 * run + Math.sin(idle * 2.2) * 0.008 * (1 - run) : 0;
      head.rotation.set(grounded ? Math.sin(phase * 2) * 0.04 * run : -0.12, 0, Math.sin(idle * 1.3) * 0.05 * (1 - run));
      squash = Math.max(0, squash - dt * 2.5);
      const st = grounded ? -squash : Math.max(-0.1, Math.min(0.12, vy * 0.02));
      body.scale.set(1 - st * 0.6, 1 + st, 1 - st * 0.6);
      blink -= dt; if (blink < 0) blink = 2 + Math.random() * 3;
      const want = blink < 0.12 ? faceShut : faceOpen; if (skull.material.map !== want) { skull.material.map = want; skull.material.needsUpdate = true; }
    },
  };
}

export function makeSen(img) {
  const t = new THREE.CanvasTexture(img); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); s.scale.set(0.55, 0.55 * (img.height / img.width), 1);
  const glow = new THREE.PointLight("#ffd6e5", 2.5, 3); s.add(glow);
  const pos = new THREE.Vector3(), vel = new THREE.Vector3();
  return {
    sprite: s,
    place(p) { pos.copy(p); s.position.copy(p); },
    // spring towards a spot over the hero's shoulder
    update(dt, target, t) {
      const f = target.clone().sub(pos).multiplyScalar(18).sub(vel.clone().multiplyScalar(7));
      vel.addScaledVector(f, dt); pos.addScaledVector(vel, dt);
      s.position.set(pos.x, pos.y + Math.sin(t * 2.4) * 0.08, pos.z);
    },
  };
}
