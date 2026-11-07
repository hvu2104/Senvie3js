// Sen Quest · Giải mã làn da: third-person run through a dream world, solo or Duo (2 phones, room code).
// Phones play in landscape with PUBG-style controls (left thumb stick, right-side look, jump/skill/enter buttons);
// desktop uses WASD/arrows + mouse drag + Space/Shift/E.
// Duo roles: the girl carries the moon lantern (reveals hidden night clouds), the boy boosts his partner's jump.
// Solo players get both skills, and bé Sen holds the second pressure plate for them.
import * as THREE from "three";
import { buildWorld, START, PORTALS, ALTAR, PLATES, CHECKPOINTS, STICKERS, TIPS, SIDE_SPOTS, PAL } from "./scene.js";
import { makeHero, makeSen } from "./player.js";
import { ZONES, POINTS, SIDES } from "./questions.js";
import { oilRush, swipe, runner, worryBox, routineMix } from "./games.js";
import { api, ONLINE, savedCode, saveCode, normCode, fmtCode } from "./backend.js";
import { createLink } from "./net.js";

const $ = (id) => document.getElementById(id);
const fmtTime = (ms) => { if (ms == null) return "–"; const s = Math.floor(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
const TOUCH = matchMedia("(pointer: coarse)").matches;
const DEBUG = new URLSearchParams(location.search).has("debug");
const vibrate = (ms) => { try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms); } catch {} };
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// ---------- panels ----------
const PANELS = ["pLoading", "pHome", "pRules", "pRegister", "pIntro", "pDuo", "pGame", "pResult", "pBoard"];
let backTo = null; // panel to return to from Rules/Board; null = back to playing
const show = (id) => PANELS.forEach((p) => ($(p).hidden = p !== id));
const hidePanels = () => PANELS.forEach((p) => ($(p).hidden = true));
const panelOpen = () => PANELS.some((p) => !$(p).hidden);
document.querySelectorAll("[data-back]").forEach((b) => (b.onclick = () => (backTo ? show(backTo) : hidePanels())));

// ---------- state ----------
const S = { player: null, playing: false, run: null, busy: false, gender: "girl", duo: false, host: false };
const newRun = () => ({ start: 0, zone: 0, scores: [0, 0, 0], stickers: 0, done: false, myDone: new Set(), mateDone: new Set(), bridge2: false, side: {} });
const runScore = () => S.run.scores.reduce((a, b) => a + b, 0) + S.run.stickers * POINTS.action + Object.values(S.run.side).reduce((a, b) => a + b, 0);
const hasLantern = () => !S.duo || S.gender === "girl";
const hasLift = () => !S.duo || S.gender === "boy";

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: DEBUG }); // debug: keeps frames for headless screenshots
renderer.setPixelRatio(Math.min(devicePixelRatio, TOUCH ? 1.5 : 2)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
$("world").appendChild(renderer.domElement);
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 400);
const fit = () => { cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 75 : 60; cam.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); };
fit(); addEventListener("resize", fit);

// ---------- sound: tiny synth, no files ----------
let actx = null;
function tone(f, ms = 90, type = "triangle", vol = 0.06, slide = 0) {
  try {
    actx ??= new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + ms / 1000);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + ms / 1000);
  } catch {}
}
const sfx = {
  jump: () => tone(420, 140, "sine", 0.07, 1.8),
  boost: () => { tone(330, 260, "sine", 0.08, 3); setTimeout(() => tone(990, 120), 120); },
  land: () => tone(160, 90, "sine", 0.06, 0.6),
  pick: () => { tone(988, 70); setTimeout(() => tone(1318, 110), 60); },
  stamp: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 220, "triangle", 0.07), i * 110)),
  fall: () => tone(600, 500, "sine", 0.06, 0.25),
  click: () => tone(700, 60, "square", 0.04),
};

// ---------- particles ----------
const dot = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const parts = Array.from({ length: 90 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); return { s, v: new THREE.Vector3(), life: 0, max: 1, size: 1 }; });
function burst(p, n, color, speed, size, life, up = 0) {
  for (let i = 0; i < n; i++) {
    const q = parts.find((x) => x.life <= 0); if (!q) return;
    const a = Math.random() * 6.283, s = speed * (0.4 + Math.random() * 0.6);
    q.s.position.copy(p); q.v.set(Math.cos(a) * s, up + Math.random() * speed * 0.6, Math.sin(a) * s);
    q.life = q.max = life * (0.7 + Math.random() * 0.6); q.size = size; q.s.material.color.set(color); q.s.visible = true;
  }
}
function stepParts(dt) {
  for (const q of parts) {
    if (q.life <= 0) continue;
    q.life -= dt; q.v.y -= 2 * dt; q.s.position.addScaledVector(q.v, dt);
    const k = q.life / q.max; q.s.material.opacity = k; q.s.scale.setScalar(q.size * (0.5 + 0.5 * k));
    if (q.life <= 0) q.s.visible = false;
  }
}
// soft round shadow under a hero, so you can judge where a jump will land
const blobTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#2B2340aa"); r.addColorStop(1, "#2B234000"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const makeBlob = () => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; scene.add(m); return m; };

// ---------- world ----------
let world, hero, sen, ASSETS, blob;
const stickers = [];
function stickerTex(label, i) {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  const col = [PAL.COTTON, PAL.LAV, PAL.MIST, "#CDEFE6", "#FFF1D6", "#F9D3BE"][i % 6];
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
  g.fillStyle = col; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = PAL.INK; g.stroke();
  g.fillStyle = PAL.GOLD_DEEP; g.font = "64px Arial"; g.textAlign = "center"; g.fillText("✦", 128, 110);
  g.fillStyle = PAL.INK; let fs = 44; g.font = `${fs}px Float, Arial`; while (g.measureText(label).width > 190) g.font = `${--fs}px Float, Arial`; g.fillText(label, 128, 175);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildStickers() {
  STICKERS.forEach(([label, x, y, z], i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: stickerTex(label, i), transparent: true })); s.scale.setScalar(0.75);
    s.position.set(x, y + 0.9, z); scene.add(s); stickers.push({ s, base: y + 0.9, taken: false, ph: i });
  });
}
const takeSticker = (i) => { const k = stickers[i]; if (!k || k.taken) return false; k.taken = true; k.s.visible = false; return true; };
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 30, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#fff6ec", transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
scene.add(beam);

// ---------- player physics ----------
const SPEED = 5.6, JUMP = 8.0, BOOST = 1.55, G = 21, STEP = 0.45, RAD = 0.32;
const pos = new THREE.Vector3(), vel = new THREE.Vector3();
let grounded = false, airJumps = 1, coyote = 0, jumpBuf = 0, jumpHeld = false, skillHeld = false, heroYaw = 0, cp = 0, airTime = 0;
let camYaw = 0, camPitch = 0.38, lookIdle = 9;
const ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0);
function groundAt(x, fromY, z) {
  ray.set(new THREE.Vector3(x, fromY, z), DOWN); ray.far = 40;
  const hit = ray.intersectObjects(world.walk.filter((m) => !m.userData.off && m.parent?.visible !== false), false)[0];
  return hit ? hit.point.y : null;
}
function pushOut(x, z) {
  for (const [cx, cz, r] of world.colliders) {
    const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), min = r + RAD;
    if (d < min && d > 1e-4) { x = cx + (dx / d) * min; z = cz + (dz / d) * min; }
  }
  return [x, z];
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- input ----------
const keys = new Set();
const stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 };
const isSkillKey = (k) => k === "shift" || k === "f" || k === "q";
addEventListener("keydown", (e) => {
  if (!S.playing || panelOpen()) return;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
  const k = e.key.toLowerCase();
  if (k === " " && !keys.has(" ")) { jumpBuf = 0.15; jumpHeld = true; }
  if (isSkillKey(k)) skillHeld = true;
  if ((k === "e" || k === "enter") && !e.repeat) interact();
  keys.add(k);
});
addEventListener("keyup", (e) => { const k = e.key.toLowerCase(); keys.delete(k); if (k === " ") jumpHeld = false; if (isSkillKey(k)) skillHeld = false; });
document.addEventListener("visibilitychange", () => { if (document.hidden) releaseInput(); });

const cv = renderer.domElement;
let drag = null;
cv.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener("pointermove", (e) => { if (!drag) return; look(e.clientX - drag.x, e.clientY - drag.y, 0.005); drag = { x: e.clientX, y: e.clientY }; });
cv.addEventListener("pointerup", () => (drag = null));
function look(dx, dy, k) { camYaw -= dx * k; camPitch = Math.max(-0.1, Math.min(1.1, camPitch + dy * k)); lookIdle = 0; }

// touch: left part = floating stick, right part = look
const touchEl = $("touch"), stickEl = $("stick"), knob = stickEl.firstElementChild, looks = new Map();
touchEl.addEventListener("pointerdown", (e) => {
  try { touchEl.setPointerCapture(e.pointerId); } catch {}
  if (e.clientX < innerWidth * 0.45 && stick.id == null) {
    Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
    stickEl.style.display = "block"; stickEl.style.left = `${e.clientX}px`; stickEl.style.top = `${e.clientY}px`; knob.style.transform = "";
  } else looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
touchEl.addEventListener("pointermove", (e) => {
  if (e.pointerId === stick.id) {
    let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const d = Math.hypot(dx, dy), max = 60;
    if (d > max) { dx *= max / d; dy *= max / d; }
    const m = Math.hypot(dx, dy) / max, k = m < 0.12 ? 0 : (m - 0.12) / (0.88 * m); // small dead zone so a resting thumb doesn't drift
    stick.x = (dx / max) * k; stick.y = (dy / max) * k; knob.style.transform = `translate(${dx}px, ${dy}px)`;
  } else if (looks.has(e.pointerId)) {
    const l = looks.get(e.pointerId); look(e.clientX - l.x, e.clientY - l.y, 0.0075); looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
});
const touchEnd = (e) => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; stickEl.style.display = "none"; } looks.delete(e.pointerId); };
touchEl.addEventListener("pointerup", touchEnd); touchEl.addEventListener("pointercancel", touchEnd);
const holdBtn = (el, down, up) => {
  el.addEventListener("pointerdown", (e) => { e.preventDefault(); el.classList.add("down"); down(); });
  const u = () => { el.classList.remove("down"); up(); };
  el.addEventListener("pointerup", u); el.addEventListener("pointercancel", u); el.addEventListener("pointerleave", u);
};
holdBtn($("tJump"), () => { jumpBuf = 0.15; jumpHeld = true; }, () => (jumpHeld = false));
holdBtn($("tSkill"), () => (skillHeld = true), () => (skillHeld = false));
$("tAct").addEventListener("pointerdown", (e) => { e.preventDefault(); interact(); });
$("act").onclick = () => interact();
function releaseInput() { keys.clear(); jumpHeld = skillHeld = false; stick.id = null; stick.x = stick.y = 0; stickEl.style.display = "none"; looks.clear(); }

// ---------- duo ----------
let link = null;
const mate = { hero: null, blob: null, target: new THREE.Vector3(), cur: new THREE.Vector3(), yaw: 0, sp: 0, g: true, vy: 0, lantern: false, lift: false, nick: "", seen: false };
function setupMate(gender, nick) {
  if (mate.hero) scene.remove(mate.hero.root);
  mate.hero = makeHero(gender); mate.hero.nameTag(nick || "Bạn"); scene.add(mate.hero.root);
  mate.blob ??= makeBlob(); mate.nick = nick; mate.seen = false; mate.hero.root.visible = false; mate.blob.visible = false;
}
function onNet(m) {
  if (m.t === "s") { mate.target.set(m.x, m.y, m.z); mate.yaw = m.yw; mate.sp = m.sp; mate.g = m.g; mate.vy = m.vy; mate.lantern = m.l; mate.lift = m.f;
    if (!mate.seen && mate.hero) { mate.cur.copy(mate.target); mate.seen = true; mate.hero.root.visible = true; mate.blob.visible = true; } }
  else if (m.t === "hello") onHello(m);
  else if (m.t === "start") { if (!S.host) enterRun(true); }
  else if (m.t === "stk") takeSticker(m.i);
  else if (m.t === "done") { S.run?.mateDone.add(m.z); if (S.host) tryAdvance(m.z); refresh(); }
  else if (m.t === "zone") { if (!S.host) advance(m.z); }
  else if (m.t === "fin") toast(`${mate.nick || "Bạn"} đã mở trang cuối!`, "Bạn cũng tới hộp quà SenvieClub để nộp điểm nhé.");
}
function onLinkClose() {
  if (!S.duo) return;
  S.duo = false; link = null; if (mate.hero) { scene.remove(mate.hero.root); mate.hero = null; } if (mate.blob) mate.blob.visible = false;
  setSkillButton(); if (S.playing) { toast("Bạn đồng hành đã rời phòng", "Bạn chơi tiếp một mình, có đủ cả hai kỹ năng."); if (S.run) for (let z = S.run.zone; z < 3; z++) if (S.run.myDone.has(z)) advance(z); }
  else { $("duoStatus").textContent = "Mất kết nối. Tạo phòng mới hoặc thử lại."; $("bDuoStart").hidden = true; }
}
let netT = 0;
function sendState(dt) {
  netT -= dt; if (netT > 0 || !link) return; netT = 1 / 15;
  link.send({ t: "s", x: +pos.x.toFixed(2), y: +pos.y.toFixed(2), z: +pos.z.toFixed(2), yw: +heroYaw.toFixed(2), sp: +Math.hypot(vel.x, vel.z).toFixed(1), g: grounded, vy: +vel.y.toFixed(1), l: lanternOn(), f: liftOn() });
}
function stepMate(dt) {
  if (!mate.hero || !mate.seen) return;
  mate.cur.lerp(mate.target, Math.min(1, dt * 12));
  mate.hero.root.position.copy(mate.cur); mate.hero.root.rotation.y += wrap(mate.yaw - mate.hero.root.rotation.y) * Math.min(1, dt * 12);
  mate.hero.setLantern(mate.lantern); mate.hero.setLift(mate.lift); mate.hero.update(dt, mate.sp, mate.g, mate.vy);
  placeBlob(mate.blob, mate.cur);
}

// ---------- skills ----------
const lanternOn = () => skillHeld && hasLantern();
const liftOn = () => skillHeld && hasLift();
const nearMate = (r) => mate.hero && mate.seen && Math.hypot(pos.x - mate.cur.x, pos.z - mate.cur.z) < r && Math.abs(pos.y - mate.cur.y) < 0.7;
const canBoost = () => (S.duo ? mate.lift && nearMate(1.6) : liftOn());
function setSkillButton() {
  const b = $("tSkill"); b.textContent = S.duo ? (S.gender === "girl" ? "ĐÈN" : "NÂNG") : "KỸ NĂNG";
  $("skillChip").textContent = S.duo ? (S.gender === "girl" ? "Kỹ năng: Đèn trăng" : "Kỹ năng: Nâng bạn") : "Kỹ năng: Đèn trăng + Nhảy cao";
}

// ---------- per-frame movement ----------
const TIP_SEEN = new Set();
function step(dt) {
  const k = (n) => keys.has(n);
  let fwd = (k("w") || k("arrowup") ? 1 : 0) - (k("s") || k("arrowdown") ? 1 : 0) - stick.y;
  let side = (k("d") || k("arrowright") ? 1 : 0) - (k("a") || k("arrowleft") ? 1 : 0) + stick.x;
  const len = Math.hypot(fwd, side); if (len > 1) { fwd /= len; side /= len; }
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
  const wx = fx * fwd + rx * side, wz = fz * fwd + rz * side, wl = Math.min(1, Math.hypot(wx, wz));
  // holding the boost stance in Duo roots you in place so your partner can use you as a springboard
  const speed = S.duo && liftOn() ? 0.6 : SPEED;

  const accel = grounded ? (wl > 0.05 ? 40 : 50) : 24;
  vel.x += (wx * speed - vel.x) * Math.min(1, accel * dt / SPEED * 1.6);
  vel.z += (wz * speed - vel.z) * Math.min(1, accel * dt / SPEED * 1.6);
  if (wl > 0.1) heroYaw += wrap(Math.atan2(-wx, -wz) - heroYaw) * Math.min(1, dt * 14);
  lookIdle += dt; if (wl > 0.2 && lookIdle > 0.6 && fwd > -0.3) camYaw += wrap(heroYaw - camYaw) * Math.min(1, dt * 2.2 * wl);

  // jump: buffered press + coyote time + shorter hop when released early; boost from a lifting partner (or own skill solo)
  jumpBuf -= dt; coyote = grounded ? 0.15 : coyote - dt;
  if (jumpBuf > 0 && coyote > 0) {
    const boosted = canBoost();
    vel.y = JUMP * (boosted ? BOOST : 1); grounded = false; coyote = 0; jumpBuf = 0;
    if (boosted) { sfx.boost(); vibrate(25); burst(pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 22, PAL.GOLD, 3, 0.4, 0.7, 2); }
    else { sfx.jump(); burst(pos.clone().add(new THREE.Vector3(0, 0.05, 0)), 6, "#fff6ec", 1.6, 0.35, 0.4); }
  } else if (jumpBuf > 0 && airJumps > 0 && !grounded) {
    // one extra hop in mid-air makes misjudged cloud jumps recoverable
    airJumps--; jumpBuf = 0; vel.y = Math.max(vel.y, JUMP * 0.85); sfx.jump(); burst(pos.clone(), 10, PAL.GOLD, 1.8, 0.3, 0.45);
  }
  vel.y -= G * (vel.y < 0 ? 1.45 : jumpHeld ? 1 : 2.3) * dt;
  vel.y = Math.max(vel.y, -26);

  // probe from high enough to see the Lucid pedestal top, so it acts as a wall
  const tryMove = (nx, nz) => { const g = groundAt(nx, pos.y + 3.5, nz); return g == null || g <= pos.y + STEP; };
  let nx = pos.x + vel.x * dt, nz = pos.z + vel.z * dt;
  if (!tryMove(nx, nz)) { if (tryMove(nx, pos.z)) nz = pos.z; else if (tryMove(pos.x, nz)) nx = pos.x; else { nx = pos.x; nz = pos.z; } }
  [nx, nz] = pushOut(nx, nz); pos.x = nx; pos.z = nz;

  const g = groundAt(pos.x, pos.y + STEP + 0.05, pos.z), ny = pos.y + vel.y * dt;
  if (g != null && vel.y <= 0 && ny <= g + 0.001) {
    if (!grounded && airTime > 0.12) { hero.land(Math.min(0.35, -vel.y * 0.025)); sfx.land(); burst(new THREE.Vector3(pos.x, g + 0.05, pos.z), 10, "#fff6ec", 2.2, 0.4, 0.45); if (vel.y < -9) vibrate(12); }
    pos.y = g; vel.y = 0; grounded = true; airTime = 0; airJumps = 1;
  } else if (grounded && g != null && pos.y - g < 0.35 && vel.y <= 0) { pos.y = g; vel.y = 0; }
  else { pos.y = ny; grounded = false; airTime += dt; }

  CHECKPOINTS.forEach((c, i) => { if (i > cp && grounded && Math.hypot(pos.x - c.x, pos.z - (c.z - 2)) < 5 && Math.abs(pos.y - c.y) < 1.2) { cp = i; if (i === 4) progT = 1; } });
  if (pos.y < -14) respawn();
  for (const t of TIPS) if (!TIP_SEEN.has(t.id) && Math.hypot(pos.x - t.x, pos.z - t.z) < t.r && (t.id !== "lantern" || S.run.zone >= 1) && (t.id !== "plates" || S.run.zone >= 3)) { TIP_SEEN.add(t.id); hint(t.text, 7); }

  stickers.forEach((s, i) => {
    if (s.taken || s.s.position.distanceTo(new THREE.Vector3(pos.x, pos.y + 0.8, pos.z)) > 1.15) return;
    takeSticker(i); link?.send({ t: "stk", i }); S.run.stickers++; sfx.pick(); vibrate(8);
    burst(s.s.position, 16, PAL.GOLD, 3, 0.3, 0.6, 1.5); refresh();
  });
  hero.setLantern(lanternOn()); hero.setLift(liftOn());
  hero.root.position.copy(pos); hero.root.rotation.y = heroYaw;
  hero.update(dt, Math.hypot(vel.x, vel.z), grounded, vel.y);
  placeBlob(blob, pos);
  if (grounded && Math.hypot(vel.x, vel.z) > 3 && Math.random() < dt * 8) burst(new THREE.Vector3(pos.x, pos.y + 0.03, pos.z), 1, "#fff6ec", 0.6, 0.25, 0.35);
}
function placeBlob(b, p) {
  const g = groundAt(p.x, p.y + 0.3, p.z);
  b.visible = g != null; if (g == null) return;
  const h = Math.max(0, p.y - g); b.position.set(p.x, g + 0.03, p.z); b.scale.setScalar(Math.max(0.45, 1 - h * 0.12)); b.material.opacity = Math.max(0.25, 1 - h * 0.15);
}

// shared obstacles: hidden clouds lit by lanterns, the two pressure plates
function stepShared(dt) {
  const lights = []; if (lanternOn()) lights.push(pos); if (S.duo && mate.lantern && mate.seen) lights.push(mate.cur);
  world.lightGhosts(lights, dt);
  const on = (P, p) => p && Math.hypot(p.x - P.x, p.z - P.z) < P.r && Math.abs(p.y - P.y) < 0.6;
  const press = PLATES.map((P) => on(P, pos) || (S.duo && mate.seen && on(P, mate.cur)));
  // solo: bé Sen flies over to hold the other plate
  senPlate = null;
  if (!S.duo) { const i = press.findIndex(Boolean); if (i >= 0) { senPlate = PLATES[1 - i]; if (sen.sprite.position.distanceTo(new THREE.Vector3(senPlate.x, senPlate.y + 0.7, senPlate.z)) < 0.8) press[1 - i] = true; } }
  world.setPlates(press);
  if (press[0] && press[1] && S.run.zone >= 3 && !S.run.bridge2) {
    S.run.bridge2 = true; world.showBridge(2); sfx.stamp(); vibrate([20, 30, 20]);
    toast("ĐƯỜNG SANG CHECK-OUT ĐÃ MỞ!", "Tới hộp quà SenvieClub để mở trang cuối Dream Log.");
  } else if (press[0] && press[1] && S.run.zone < 3 && !TIP_SEEN.has("platesEarly")) { TIP_SEEN.add("platesEarly"); hint("Hoàn thành cổng Daydream trước rồi quay lại đây.", 4); }
}
let senPlate = null;

let fading = false;
function respawn() {
  if (fading) return; fading = true; sfx.fall(); releaseInput();
  $("fade").style.opacity = 1; toast("Giật mình tỉnh giấc!", "Quay lại đầu đảo, điểm vẫn giữ nguyên.");
  setTimeout(() => { const c = CHECKPOINTS[cp]; pos.set(c.x, c.y, c.z); vel.set(0, 0, 0); camYaw = heroYaw = 0; $("fade").style.opacity = 0; fading = false; }, 380);
}

// ---------- camera ----------
const camTarget = new THREE.Vector3();
let CAM_DIST = null; // debug close-up
function updateCamera(dt, instant = false) {
  const t = new THREE.Vector3(pos.x, pos.y + 1.35, pos.z), dist = CAM_DIST ?? (cam.aspect < 1 ? 6.6 : 5.6);
  camTarget.lerp(t, instant ? 1 : 1 - Math.exp(-14 * dt));
  const want = camTarget.clone().add(new THREE.Vector3(Math.sin(camYaw) * Math.cos(camPitch), Math.sin(camPitch), Math.cos(camYaw) * Math.cos(camPitch)).multiplyScalar(dist));
  cam.position.lerp(want, instant ? 1 : 1 - Math.exp(-12 * dt));
  cam.lookAt(camTarget);
  world.key.position.set(pos.x + 14, pos.y + 26, pos.z + 10); world.key.target.position.copy(pos);
}

// ---------- goals, portals, stamps ----------
const target = () => (S.run.zone < 3 ? PORTALS[S.run.zone] : ALTAR);
const nearTarget = () => { const t = target(); return Math.hypot(pos.x - t.x, pos.z - t.z) < t.r + 0.3 && Math.abs(pos.y - t.y) < 1.5; };
const waiting = () => S.run.zone < 3 && S.run.myDone.has(S.run.zone);
const nearSide = () => SIDE_SPOTS.find((p) => !(p.id in S.run.side) && Math.hypot(pos.x - p.x, pos.z - p.z) < p.r && Math.abs(pos.y - p.y) < 1.2);
let lastNear = null;
function updateGoalUI() {
  const t = target(), side = nearSide(), main = nearTarget() && !waiting(), near = main ? "main" : side ? side.id : "", z = ZONES[S.run.zone];
  if (near !== lastNear) {
    lastNear = near;
    const label = main ? (S.run.zone < 3 ? `Vào ${z.name.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase())} · ${z.game}` : "Mở trang cuối Dream Log")
      : side ? `Chơi thêm: ${SIDES.find((x) => x.id === side.id).game} (cộng điểm)` : "";
    $("act").hidden = TOUCH || !near; $("act").textContent = `E · ${label}`;
    $("tAct").hidden = !TOUCH || !near; $("tAct").textContent = main ? (S.run.zone < 3 ? "VÀO" : "MỞ") : "CHƠI";
    if (near) vibrate(6);
  }
  const dx = t.x - pos.x, dz = t.z - pos.z, rel = wrap(Math.atan2(-dx, -dz) - camYaw);
  $("arrow").style.transform = `rotate(${-rel}rad)`;
  $("goal").textContent = waiting() ? `Đợi ${mate.nick || "bạn"} xong ${z.name}…` : `${S.run.zone < 3 ? z.name : "Check-out"} · ${Math.max(0, Math.hypot(dx, dz) - t.r).toFixed(0)}m`;
  beam.position.set(t.x, t.y + 15, t.z);
}
const hintText = () => TOUCH ? "Ngón trái kéo để đi · vuốt bên phải xoay camera · NHẢY / giữ KỸ NĂNG ở góc phải" : "WASD để đi · kéo chuột xoay camera · Space nhảy · giữ Shift dùng kỹ năng · E vào cổng";
let hintT = 0;
function hint(text, secs = 4) { $("hint").textContent = text; $("hint").hidden = false; hintT = secs; }
let toastT = null;
function toast(big, small) {
  const el = $("toast"); el.innerHTML = `${esc(big)}${small ? `<small>${esc(small)}</small>` : ""}`; el.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("show"), 2600);
}

let progT = 0, prog = 0;
async function interact() {
  if (S.busy || !S.playing || panelOpen()) return;
  const side = !(nearTarget() && !waiting()) && nearSide();
  if (side) {
    S.busy = true; releaseInput(); show("pGame");
    S.run.side[side.id] = await (side.id === "worry" ? worryBox : routineMix)($("gRoot"));
    hidePanels(); S.busy = false; lastNear = null; refresh(); sfx.pick(); return;
  }
  if (!nearTarget() || waiting()) return;
  if (S.run.zone >= 3) return finish();
  S.busy = true; releaseInput(); show("pGame");
  const zi = S.run.zone, root = $("gRoot");
  const score = await [() => oilRush(root, ASSETS.mascot), () => swipe(root), () => runner(root, ASSETS.mascot)][zi]();
  S.run.scores[zi] = score; S.run.myDone.add(zi);
  hidePanels(); S.busy = false; lastNear = null; refresh();
  if (!S.duo) return advance(zi);
  link.send({ t: "done", z: zi });
  if (S.host) tryAdvance(zi);
  if (!S.run.mateDone.has(zi)) toast("Xong rồi!", `Đợi ${mate.nick || "bạn"} hoàn thành ${ZONES[zi].name} để nhận dấu chung.`);
}
// host decides when both players have finished a zone
function tryAdvance(z) { if (S.run.zone === z && S.run.myDone.has(z) && S.run.mateDone.has(z)) { link?.send({ t: "zone", z }); advance(z); } }
function advance(zi) {
  if (S.run.zone !== zi) return;
  S.run.zone = zi + 1; lastNear = null;
  hero.setStickers(S.run.zone); progT = [0, 1 / 3, 2 / 3, 0.85][S.run.zone];
  sfx.stamp(); vibrate([20, 40, 20]); burst(new THREE.Vector3(pos.x, pos.y + 1.4, pos.z), 40, PAL.GOLD, 4, 0.35, 1, 2);
  const next = ["Cầu mây ẩn tới LUCID DREAM đã hiện, bật Đèn trăng để thấy đường!", "Cầu mây tới DAYDREAM đã hiện ra!", "Đứng lên 2 tấm nút để mở đường sang Check-out."][zi];
  toast(`${ZONES[zi].icon} ${ZONES[zi].key.toUpperCase()}`, next);
  if (zi < 2) world.showBridge(zi);
  refresh();
}

function refresh() {
  $("score").textContent = `${runScore()} điểm`;
  $("stk").textContent = `${S.run.stickers} sticker`;
  $("stamps").innerHTML = ZONES.map((z, i) => `<div class="stamp ${i < S.run.zone ? "on" : ""}" title="${z.key}" style="${i < S.run.zone ? `color:${z.color}` : ""}">${z.icon}</div>`).join("");
  $("mateChip").hidden = !S.duo; if (S.duo) $("mateChip").textContent = `👥 ${mate.nick || "Bạn"}${S.run.zone < 3 && S.run.mateDone.has(S.run.zone) ? " · đã xong cổng" : ""}`;
}

async function finish() {
  const r = S.run, timeMs = performance.now() - r.start; r.done = true; S.busy = true; releaseInput();
  link?.send({ t: "fin" });
  try {
    const me = await api.submit({ code: S.player.code, score: runScore(), timeMs });
    $("rTitle").textContent = me.improved ? "KỶ LỤC MỚI CỦA BẠN!" : "TỈNH GIẤC RỒI!";
    $("rScore").textContent = runScore(); $("rTime").textContent = fmtTime(timeMs); $("rRank").textContent = me.rank ? `#${me.rank}` : "–";
    $("rSplit").textContent = [...ZONES.map((z, i) => `${z.game}: ${r.scores[i]}`), ...SIDES.filter((x) => x.id in r.side).map((x) => `${x.game}: ${r.side[x.id]}`), `Sticker: ${r.stickers}`].join(" · ") + (S.duo ? ` · Chơi cùng ${mate.nick}` : "");
    $("rTotal").innerHTML = `Điểm xếp hạng: <b>${me.total}</b> = ${me.best_points} (lượt tốt nhất) + ${me.referrals} bạn × ${POINTS.referral}`;
    $("rCode").textContent = fmtCode(S.player.code); $("shareMsg").textContent = ""; $("shareLink").hidden = true;
    S.playing = false; setControls(false); show("pResult");
  } catch (err) {
    r.done = false; hint(`Chưa nộp được điểm: ${err.message}. Kiểm tra mạng rồi thử lại.`, 6);
  } finally { S.busy = false; }
}

function setControls(on) {
  $("hud").hidden = !on; $("touch").hidden = !on || !TOUCH; $("tJump").hidden = $("tSkill").hidden = !on || !TOUCH;
  if (!on) { $("act").hidden = $("tAct").hidden = $("hint").hidden = true; }
  $("rotate").classList.toggle("need", on && TOUCH);
}

// ---------- run start (solo or duo) ----------
async function enterRun(duo) {
  if (TOUCH) { try { await document.documentElement.requestFullscreen?.(); await screen.orientation?.lock?.("landscape"); } catch {} }
  S.duo = duo; hidePanels(); S.run = newRun(); TIP_SEEN.clear();
  stickers.forEach((s) => { s.taken = false; s.s.visible = true; });
  if (hero) scene.remove(hero.root);
  hero = makeHero(S.gender); scene.add(hero.root); hero.setStickers(0);
  const off = duo ? (S.host ? -0.8 : 0.8) : 0;
  pos.set(START.x + off, START.y, START.z); vel.set(0, 0, 0); heroYaw = camYaw = START.yaw; camPitch = 0.38; cp = 0; grounded = false;
  prog = progT = 0; world.setProgress(0); world.hideBridges(); world.setPlates([false, false]);
  sen.place(new THREE.Vector3(pos.x + 0.8, pos.y + 2, pos.z));
  updateCamera(0, true); setSkillButton();
  setControls(true); refresh(); lastNear = null; S.playing = true; S.run.start = performance.now();
  hint(hintText(), 7);
}
$("bEnter").onclick = () => enterRun(false);

// ---------- duo lobby ----------
function onHello(m) {
  if (S.host) { setupMate(m.gender, m.nick); $("duoStatus").innerHTML = `<b>${esc(m.nick)}</b> đã vào phòng, chơi vai ${m.gender === "girl" ? "bạn nữ (Đèn trăng)" : "bạn nam (Nâng)"}.`; $("bDuoStart").hidden = false; }
  else { S.gender = m.gender === "girl" ? "boy" : "girl"; setupMate(m.gender, m.nick); link.send({ t: "hello", nick: S.player.nickname, gender: S.gender });
    $("duoStatus").innerHTML = `Đã vào phòng của <b>${esc(m.nick)}</b>. Bạn là ${S.gender === "girl" ? "bạn nữ (Đèn trăng)" : "bạn nam (Nâng)"}. Chờ chủ phòng bấm Bắt đầu…`; }
}
$("bDuo").onclick = () => { show("pDuo"); $("duoHost").hidden = $("duoJoin").hidden = true; $("duoPick").hidden = false; $("duoStatus").textContent = ""; $("bDuoStart").hidden = true; };
$("bDuoBack").onclick = () => { link?.close(); link = null; S.duo = false; show("pIntro"); };
$("bHostRoom").onclick = async () => {
  $("duoPick").hidden = true; $("duoHost").hidden = false; $("roomCode").textContent = "…"; $("duoStatus").textContent = "Đang tạo phòng…";
  link?.close(); link = createLink(); link.onMessage(onNet); link.onClose(onLinkClose); S.host = true;
  try {
    const code = await link.host(() => { link.send({ t: "hello", nick: S.player.nickname, gender: S.gender }); $("duoStatus").textContent = "Có người vào, đang chào hỏi…"; });
    $("roomCode").textContent = code; $("duoStatus").textContent = "Gửi mã này cho bạn. Đang chờ bạn vào phòng…";
  } catch (err) { $("duoStatus").textContent = `${err.message}.`; }
};
$("bJoinRoom").onclick = () => { $("duoPick").hidden = true; $("duoJoin").hidden = false; $("iRoom").focus(); };
$("duoJoin").onsubmit = async (e) => {
  e.preventDefault(); const code = $("iRoom").value.replace(/\D/g, "");
  if (code.length !== 4) return ($("duoStatus").textContent = "Mã phòng gồm 4 chữ số.");
  $("duoStatus").textContent = "Đang kết nối…"; link?.close(); link = createLink(); link.onMessage(onNet); link.onClose(onLinkClose); S.host = false;
  try { await link.join(code); $("duoStatus").textContent = "Đã kết nối, đang chào hỏi…"; } catch (err) { $("duoStatus").textContent = `${err.message}.`; }
};
$("bDuoStart").onclick = () => { if (!link?.open) return; link.send({ t: "start" }); enterRun(true); };

// ---------- accounts ----------
const refParam = normCode(new URLSearchParams(location.search).get("ref"));
function startPlay() {
  $("introCode").textContent = fmtCode(S.player.code);
  $("ctlHelp").innerHTML = TOUCH ? "<b>Xoay ngang điện thoại.</b> Ngón trái kéo để đi, vuốt nửa phải xoay camera. Góc phải: NHẢY, giữ KỸ NĂNG, VÀO cổng."
    : "<b>W A S D</b> để đi, kéo chuột xoay camera, <b>Space</b> nhảy, giữ <b>Shift</b> dùng kỹ năng, <b>E</b> vào cổng.";
  show("pIntro");
}
$("gender").onclick = (e) => { const b = e.target.closest("[data-g]"); if (!b) return; S.gender = b.dataset.g; $("gender").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); };
$("bAgain").onclick = () => startPlay();
$("bPlay").onclick = () => {
  if (S.player) return startPlay();
  show("pRegister"); $("fRegister").hidden = false; $("fLogin").hidden = true; $("iRef").value = refParam ? fmtCode(refParam) : ""; $("iNick").focus();
};
$("bHaveCode").onclick = () => { $("fRegister").hidden = true; $("fLogin").hidden = false; $("iCode").focus(); };
$("bNewCode").onclick = () => { $("fLogin").hidden = true; $("fRegister").hidden = false; };
$("fRegister").onsubmit = async (e) => {
  e.preventDefault();
  const nickname = $("iNick").value.trim().replace(/\s+/g, " "), school = $("iSchool").value.trim();
  if (nickname.length < 2) return ($("regErr").textContent = "Biệt danh cần ít nhất 2 ký tự.");
  $("regErr").textContent = ""; $("bRegister").disabled = true;
  try {
    const p = await api.register({ nickname, school, ref: $("iRef").value });
    S.player = { code: normCode(p.code), nickname: p.nickname }; saveCode(S.player.code); greet(); startPlay();
  } catch (err) { $("regErr").textContent = `Chưa tạo được mã: ${err.message}`; }
  finally { $("bRegister").disabled = false; }
};
$("fLogin").onsubmit = async (e) => {
  e.preventDefault();
  try {
    const p = await api.player($("iCode").value);
    if (!p) return ($("logErr").textContent = "Không tìm thấy mã này. Kiểm tra lại các ký tự sau SEN-.");
    S.player = { code: normCode(p.code), nickname: p.nickname }; saveCode(S.player.code); greet(); startPlay();
  } catch (err) { $("logErr").textContent = `Chưa kiểm tra được mã: ${err.message}`; }
};
function greet() {
  $("welcome").hidden = !S.player; if (S.player) $("welcome").textContent = `Xin chào ${S.player.nickname} · Mã ${fmtCode(S.player.code)}`;
  $("refBanner").hidden = !refParam || !!S.player;
  if (refParam) $("refBanner").textContent = `Bạn được ${fmtCode(refParam)} mời chơi. Đăng ký với mã này để người mời được +${POINTS.referral} điểm khi bạn chơi xong.`;
}

// ---------- share ----------
$("bShare").onclick = async () => {
  const url = `${location.origin}${location.pathname}?ref=${S.player.code}`;
  const text = `Mình được ${runScore()} điểm ở Sen Quest · Giải mã làn da! Vào chơi (rủ thêm bạn chơi Duo) và nhập mã ${fmtCode(S.player.code)} khi đăng ký nhé:`;
  try { if (navigator.share) { await navigator.share({ title: "Sen Quest", text, url }); $("shareMsg").textContent = "Đã mở bảng chia sẻ."; return; } }
  catch (err) { if (err.name === "AbortError") return; }
  $("shareLink").value = `${text} ${url}`; $("shareLink").hidden = false;
  try { await navigator.clipboard.writeText(`${text} ${url}`); $("shareMsg").textContent = "Đã sao chép link mời. Dán vào Zalo, Messenger hoặc story nhé!"; }
  catch { $("shareLink").select(); $("shareMsg").textContent = "Sao chép đoạn ở trên để gửi cho bạn bè."; }
};

// ---------- leaderboard ----------
async function openBoard(from) {
  backTo = from; show("pBoard"); releaseInput();
  $("bNote").textContent = ONLINE ? "Xếp theo tổng điểm, bằng điểm thì ai nhanh hơn xếp trên." : "Chế độ thử: điểm chỉ lưu trên máy này, có sẵn vài người chơi mẫu.";
  $("bRows").innerHTML = `<tr><td colspan="4">Đang tải…</td></tr>`; $("bMe").textContent = "";
  try {
    const b = await api.board(S.player?.code);
    $("bRows").innerHTML = b.top.map((r) => `<tr class="${b.me && r.rank === b.me.rank ? "me" : ""}"><td>${r.rank}</td><td>${esc(r.nickname)}${r.school ? `<br><span class="muted">${esc(r.school)}</span>` : ""}</td><td class="n">${r.total}</td><td class="n">${fmtTime(r.best_time_ms)}</td></tr>`).join("") || `<tr><td colspan="4">Chưa có ai chơi. Bạn là người đầu tiên!</td></tr>`;
    if (b.me) $("bMe").innerHTML = `Bạn đang hạng <b>#${b.me.rank}</b>/${b.players} với <b>${b.me.total}</b> điểm (${b.me.referrals} bạn đã mời).`;
  } catch (err) { $("bRows").innerHTML = `<tr><td colspan="4">Chưa tải được bảng xếp hạng: ${esc(err.message)}</td></tr>`; }
}
$("bBoard").onclick = () => openBoard("pHome");
$("rBoard").onclick = () => openBoard("pResult");
$("hudBoard").onclick = () => openBoard(null);
$("bRules").onclick = () => { backTo = "pHome"; show("pRules"); };

// ---------- boot ----------
(async () => {
  await Promise.all([new FontFace("Later", "url(assets/later.ttf)").load(), new FontFace("Float", "url(assets/float.ttf)").load()].map((p) => p.then((f) => document.fonts.add(f)).catch(() => {})));
  const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
  const [mascot, logo] = await Promise.all([img("assets/mascot.png"), img("assets/logo_sen.png")]);
  ASSETS = { mascot, logo };
  world = buildWorld(scene, ASSETS); buildStickers(); blob = makeBlob();
  sen = makeSen(mascot); scene.add(sen.sprite);
  const code = savedCode();
  if (code) { try { const p = await api.player(code); if (p) S.player = { code: normCode(p.code), nickname: p.nickname }; } catch {} }
  greet();
  $("modeNote").textContent = ONLINE ? "" : "Đang chạy chế độ thử (chưa nối máy chủ): điểm chỉ lưu trên máy này.";
  show("pHome");
  if (DEBUG) window.__sq = { S, pos, vel, keys, world, stick, mate, get cp() { return cp; }, interact, advance, setYaw: (y) => (camYaw = heroYaw = y), skill: (on) => (skillHeld = on) };
  // ?debug=1&auto=girl&at=x,y,z,yaw&zone=n jumps straight into a solo run for screenshots
  const qs = new URLSearchParams(location.search);
  if (DEBUG && qs.get("auto")) {
    S.player ??= { code: "SENTEST0", nickname: "Test" }; S.gender = qs.get("auto"); await enterRun(false);
    const n = +qs.get("zone") || 0; for (let i = 0; i < n; i++) { S.run.myDone.add(i); advance(i); } prog = progT;
    const at = qs.get("at")?.split(",").map(Number); if (at) { pos.set(at[0], at[1], at[2]); camYaw = heroYaw = at[3] || 0; updateCamera(0, true); }
    if (qs.has("face")) { CAM_DIST = 2.2; camYaw = heroYaw + Math.PI; camPitch = 0.1; updateCamera(0, true); }
    $("hint").hidden = true; $("toast").classList.remove("show");
  }

  let last = performance.now(), t = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt;
    world.update(t, dt); world.growBridges(dt); stepParts(dt);
    for (const s of stickers) if (!s.taken) { s.s.position.y = s.base + Math.sin(t * 2.2 + s.ph) * 0.12; s.s.material.rotation = Math.sin(t * 1.5 + s.ph) * 0.2; }
    prog += (progT - prog) * Math.min(1, dt * 0.9); world.setProgress(prog);
    beam.material.opacity = 0.1 + 0.05 * Math.sin(t * 2);
    if (S.playing && hero) {
      if (!panelOpen() && !fading) { step(dt); updateGoalUI(); }
      stepShared(dt); stepMate(dt); if (S.duo) sendState(dt);
      updateCamera(dt);
      const right = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
      const senAt = senPlate ? new THREE.Vector3(senPlate.x, senPlate.y + 0.7, senPlate.z) : new THREE.Vector3(pos.x, pos.y + 1.9, pos.z).addScaledVector(right, 0.75);
      sen.update(dt, senAt, t);
      if (!S.run.done) $("timer").textContent = fmtTime(now - S.run.start);
      if (hintT > 0 && (hintT -= dt) <= 0) $("hint").hidden = true;
    } else {
      const a = t * 0.08; cam.position.set(Math.sin(a) * 11, 5.5, 4 + Math.cos(a) * 11); cam.lookAt(0, 0.5, -6);
    }
    renderer.render(scene, cam);
  });
})();
