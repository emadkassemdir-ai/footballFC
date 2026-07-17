/* =========================================================
   World Football 3D — match engine
   Three.js arcade football: menus, 11v11 match, AI, physics.
   ========================================================= */

'use strict';

/* ================= constants ================= */
const HALF_L = 52.5, HALF_W = 34;          // pitch half-length (x) / half-width (z)
const GOAL_HW = 5.2, GOAL_H = 3.0;         // goal half-width & height
const BALL_R = 0.36;
const GRAV = -28;

/* ================= tiny audio ================= */
const AudioFX = (() => {
  let ctx = null;
  function ensure(){ if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ } } if (ctx && ctx.state === 'suspended') ctx.resume(); return ctx; }
  function env(node, t0, a, d, peak){ const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); node.connect(g); g.connect(ctx.destination); return g; }
  function kick(power){ if (!ensure()) return; const t = ctx.currentTime; const buf = ctx.createBuffer(1, 2205, 44100); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const src = ctx.createBufferSource(); src.buffer = buf; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300 + power * 14; src.connect(f); env(f, t, 0.002, 0.09, Math.min(0.5, 0.12 + power / 90)); src.start(t); }
  function whistle(long){ if (!ensure()) return; const t = ctx.currentTime; const n = long ? 3 : 1; for (let i = 0; i < n; i++){ const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 2350; const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 38; const g2 = ctx.createGain(); g2.gain.value = 900; o2.connect(g2); g2.connect(o.frequency); const t0 = t + i * 0.28; env(o, t0, 0.01, long && i === n - 1 ? 0.7 : 0.16, 0.12); o.start(t0); o.stop(t0 + 1.1); o2.start(t0); o2.stop(t0 + 1.1); } }
  function cheer(){ if (!ensure()) return; const t = ctx.currentTime; const len = 44100 * 2; const buf = ctx.createBuffer(1, len, 44100); const d = buf.getChannelData(0); for (let i = 0; i < len; i++){ const p = i / len; d[i] = (Math.random() * 2 - 1) * Math.sin(p * Math.PI) * (0.6 + 0.4 * Math.sin(p * 40)); } const src = ctx.createBufferSource(); src.buffer = buf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1000; f.Q.value = 0.5; src.connect(f); env(f, t, 0.08, 1.9, 0.3); src.start(t); }
  /* looping stadium crowd ambience */
  let crowdSrc = null, crowdG = null;
  function crowd(){
    if (!ensure() || crowdSrc) return;
    const len = 44100 * 2, buf = ctx.createBuffer(1, len, 44100);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++){ last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = last * 8; }
    crowdSrc = ctx.createBufferSource(); crowdSrc.buffer = buf; crowdSrc.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.4;
    crowdG = ctx.createGain(); crowdG.gain.value = 0.05;
    crowdSrc.connect(f); f.connect(crowdG); crowdG.connect(ctx.destination);
    crowdSrc.start();
  }
  function crowdSwell(){
    if (!crowdG) return;
    const t = ctx.currentTime;
    crowdG.gain.cancelScheduledValues(t);
    crowdG.gain.setValueAtTime(crowdG.gain.value, t);
    crowdG.gain.linearRampToValueAtTime(0.25, t + 0.3);
    crowdG.gain.linearRampToValueAtTime(0.05, t + 2.8);
  }
  function crowdStop(){ if (crowdSrc){ try { crowdSrc.stop(); } catch (e) {} crowdSrc = null; crowdG = null; } }
  return { ensure, kick, whistle, cheer, crowd, crowdSwell, crowdStop };
})();

/* ================= UI: nation select ================= */
const $ = (id) => document.getElementById(id);
const ui = {
  menu: $('menu'), matchup: $('matchup'), endScreen: $('endScreen'), hud: $('hud'),
  grid: $('countryGrid'), search: $('search'), filters: $('confedFilters'), pickLabel: $('pickLabel'),
  panelHome: $('panelHome'), panelAway: $('panelAway'),
  sbNameH: $('sbNameH'), sbNameA: $('sbNameA'), sbKitH: $('sbKitH'), sbKitA: $('sbKitA'),
  sbScore: $('sbScore'), clock: $('clock'), banner: $('banner'),
  bannerMain: $('bannerMain'), bannerSub: $('bannerSub'), hint: $('hint'),
  endResult: $('endResult'), endScore: $('endScore'), endStats: $('endStats'),
};

let pickStage = 0;                 // 0 = pick user team, 1 = pick opponent
let selHome = null, selAway = null;
let confedFilter = 'ALL';
let matchLen = 300;
let AppMode = 'quick';             // 'quick' | 'wc' | 'pens'
let pendingCtx = { mode: 'quick' };
let matchContext = { mode: 'quick' };

window.enterMode = function(mode){
  AppMode = mode;
  pickStage = 0; selHome = null; selAway = null;
  ui.pickLabel.textContent =
    mode === 'wc' ? '🏆 SELECT YOUR HOME NATION FOR THE WORLD CUP' :
    mode === 'pens' ? '🥅 PENALTIES — SELECT YOUR NATION' :
    mode === 'dreamOpp' ? '🃏 DREAM SQUAD — SELECT YOUR OPPONENT' : 'SELECT YOUR NATION';
  ui.search.value = '';
  renderGrid();
  showScreen('menu');
};

window.startWCMatch = function(homeC, awayC, knockout){
  selHome = homeC; selAway = awayC;
  showMatchup({ mode: 'wc', knockout });
};

function ratingClass(r){ return r >= 84 ? 'r-elite' : r >= 74 ? 'r-good' : r >= 64 ? 'r-mid' : 'r-low'; }
function hex(c){ return '#' + c.toString(16).padStart(6, '0'); }

function renderGrid(){
  const q = ui.search.value.trim().toLowerCase();
  const frag = document.createDocumentFragment();
  for (const c of COUNTRIES){
    if (confedFilter !== 'ALL' && c.confed !== confedFilter) continue;
    if (q && !c.name.toLowerCase().includes(q)) continue;
    if (pickStage === 1 && selHome && c.id === selHome.id) continue;
    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = `<div class="flag">${c.flag}</div><div class="cname">${c.name}</div>` +
      `<div class="crating ${ratingClass(c.rating)}">★ ${c.rating}</div><div class="cconf">${c.confed}</div>`;
    el.onclick = () => pickCountry(c);
    frag.appendChild(el);
  }
  ui.grid.replaceChildren(frag);
}

function pickCountry(c){
  AudioFX.ensure();
  if (AppMode === 'wc'){
    WorldCup.create(c.id);
    WorldCup.render();
    showScreen('wcScreen');
    return;
  }
  if (AppMode === 'dreamOpp'){
    selHome = DreamSquad.teamObject();
    selAway = c;
    showMatchup({ mode: 'dream' });
    return;
  }
  if (pickStage === 0){
    selHome = c; pickStage = 1;
    ui.pickLabel.textContent = `YOU: ${c.flag} ${c.name} — NOW SELECT YOUR OPPONENT`;
    ui.search.value = ''; renderGrid(); ui.grid.scrollTop = 0;
  } else {
    selAway = c;
    if (AppMode === 'pens') startMatch(selHome, selAway, { mode: 'pens' });
    else showMatchup({ mode: 'quick' });
  }
}

function squadHTML(country){
  const squad = country.customSquad || generateSquad(country);
  const rows = squad.filter(p => p.starter).map(p =>
    `<div class="srow"><span class="pos">${p.role}</span><span class="pn">${p.number}. ${p.name}</span>` +
    `<span class="po ${ratingClass(p.ovr)}">${p.ovr}</span></div>`).join('');
  return `<div class="team-head"><span class="flag">${country.flag}</span>` +
    `<span><div class="tname">${country.name}</div>` +
    `<div class="tovr ${ratingClass(country.rating)}">OVERALL ★ ${country.rating} • ${country.confed}</div></span></div>` +
    `<div class="squad">${rows}</div>`;
}

function showMatchup(ctx){
  pendingCtx = ctx || { mode: 'quick' };
  Economy.renderBoostRow();
  showScreen('matchup');
  ui.panelHome.innerHTML = squadHTML(selHome);
  ui.panelAway.innerHTML = squadHTML(selAway);
}

/* menu wiring */
for (const cf of CONFEDS){
  const b = document.createElement('button');
  b.textContent = cf; if (cf === 'ALL') b.classList.add('active');
  b.onclick = () => { confedFilter = cf; for (const x of ui.filters.children) x.classList.toggle('active', x === b); renderGrid(); };
  ui.filters.appendChild(b);
}
ui.search.addEventListener('input', renderGrid);
$('backBtn').onclick = () => {
  if (pendingCtx.mode === 'wc'){ WorldCup.render(); showScreen('wcScreen'); }
  else showScreen('menu');
};
for (const b of document.querySelectorAll('#matchup .opt-row button[data-len]')){
  b.onclick = () => { matchLen = +b.dataset.len; for (const x of document.querySelectorAll('#matchup .opt-row button[data-len]')) x.classList.toggle('active', x === b); };
}
$('kickoffBtn').onclick = () => startMatch(selHome, selAway, pendingCtx);
$('rematchBtn').onclick = () => { /* handler set dynamically in endMatch */ };
$('endHubBtn').onclick = () => showScreen('hub');
renderGrid();

/* ================= three.js scene ================= */
let renderer, scene, camera, world = null;

function makeRenderer(){
  renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (camera){ camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); }
  });
}

function pitchTexture(){
  const c = document.createElement('canvas'); c.width = 1050; c.height = 680;
  const g = c.getContext('2d');
  // striped grass
  for (let i = 0; i < 10; i++){ g.fillStyle = i % 2 ? '#2c8a3e' : '#268036'; g.fillRect(i * 105, 0, 105, 680); }
  g.strokeStyle = '#e8f5e9'; g.lineWidth = 4; g.globalAlpha = 0.9;
  const L = 25, R = 1025, T = 15, B = 665, MX = 525, MY = 340; // 10px = 1 unit, margins
  g.strokeRect(L, T, R - L, B - T);
  g.beginPath(); g.moveTo(MX, T); g.lineTo(MX, B); g.stroke();
  g.beginPath(); g.arc(MX, MY, 91.5, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(MX, MY, 6, 0, Math.PI * 2); g.fillStyle = '#e8f5e9'; g.fill();
  for (const side of [0, 1]){
    const gx = side ? R : L, dir = side ? -1 : 1;
    g.strokeRect(side ? gx - 165 : gx, MY - 201, 165, 402);          // penalty box 16.5 x 40.2
    g.strokeRect(side ? gx - 55 : gx, MY - 91, 55, 182);             // six-yard box
    g.beginPath(); g.arc(gx + dir * 110, MY, 6, 0, Math.PI * 2); g.fill();  // penalty spot
    g.beginPath(); g.arc(gx + dir * 110, MY, 91.5, side ? Math.PI * 0.63 : -Math.PI * 0.37, side ? Math.PI * 1.37 : Math.PI * 0.37); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}

function crowdTexture(){
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#3a4a60'; g.fillRect(0, 0, 512, 256);
  const cols = ['#c9d4e0','#e0b48a','#8898ab','#d98c8c','#88b3d9','#e0d98a','#95d9a5','#6b7a8d'];
  for (let y = 8; y < 256; y += 11){
    for (let x = 4; x < 512; x += 7){
      g.fillStyle = cols[(Math.random() * cols.length) | 0];
      g.beginPath(); g.arc(x + Math.random() * 3, y + Math.random() * 3, 2.4, 0, Math.PI * 2); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function adBoardTexture(){
  const c = document.createElement('canvas'); c.width = 1024; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#0d2338'; g.fillRect(0, 0, 1024, 64);
  g.font = 'bold 34px sans-serif'; g.fillStyle = '#59f08c'; g.textBaseline = 'middle';
  const msg = '  WORLD FOOTBALL 3D  ★  211 NATIONS  ★  ';
  g.fillText(msg + msg, 10, 34);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
}

function ballTexture(){
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#1a1a1a';
  for (let i = 0; i < 14; i++){
    const x = (i % 7) * 38 + (i > 6 ? 19 : 0), y = i > 6 ? 88 : 28;
    g.beginPath();
    for (let k = 0; k < 5; k++){ const a = -Math.PI / 2 + k * Math.PI * 2 / 5; const px = x + Math.cos(a) * 13, py = y + Math.sin(a) * 13; k ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.closePath(); g.fill();
  }
  return new THREE.CanvasTexture(c);
}

function buildGoal(dir){
  const goal = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.4 });
  const postG = new THREE.CylinderGeometry(0.09, 0.09, GOAL_H, 8);
  for (const s of [-1, 1]){
    const p = new THREE.Mesh(postG, mat);
    p.position.set(0, GOAL_H / 2, s * GOAL_HW); p.castShadow = true; goal.add(p);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, GOAL_HW * 2 + 0.18, 8), mat);
  bar.rotation.x = Math.PI / 2; bar.position.set(0, GOAL_H, 0); bar.castShadow = true; goal.add(bar);
  // net: simple translucent panels
  const netMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, side: THREE.DoubleSide });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_HW * 2, GOAL_H), netMat);
  back.rotation.y = Math.PI / 2; back.position.set(dir * 1.8, GOAL_H / 2, 0); goal.add(back);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(1.8, GOAL_HW * 2), netMat);
  top.rotation.set(Math.PI / 2, 0, Math.PI / 2); top.position.set(dir * 0.9, GOAL_H - 0.02, 0); goal.add(top);
  for (const s of [-1, 1]){
    const sideN = new THREE.Mesh(new THREE.PlaneGeometry(1.8, GOAL_H), netMat);
    sideN.position.set(dir * 0.9, GOAL_H / 2, s * GOAL_HW); goal.add(sideN);
  }
  goal.position.x = dir * HALF_L;
  return goal;
}

const SKIN_TONES = [0xf2c99a, 0xd9a066, 0xb07a45, 0x8a5a2e, 0x6b422a, 0xf7d7b0];
const HAIR_COLORS = [0x181210, 0x2a1a10, 0x090909, 0x5a3a1a, 0x7a5024, 0xd9b380];
const BOOT_COLORS = [0x111111, 0x111111, 0xe8e8e8, 0xff4444, 0x3bb2f6, 0xffd700];

/* shirt-number textures, cached per number+ink colour */
const numberTexCache = {};
function numberTexture(num, dark){
  const k = num + (dark ? 'd' : 'l');
  if (numberTexCache[k]) return numberTexCache[k];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.font = '900 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = dark ? '#111111' : '#ffffff';
  g.fillText(num, 32, 34);
  const t = new THREE.CanvasTexture(c);
  numberTexCache[k] = t;
  return t;
}
function isLightColor(hexc){
  const r = (hexc >> 16) & 255, g2 = (hexc >> 8) & 255, b = hexc & 255;
  return 0.299 * r + 0.587 * g2 + 0.114 * b > 150;
}

function buildPlayerMesh(kit1, kit2, skin, isGK, rng, number){
  const shirtC = isGK ? (((kit1 & 0xffff00) === 0xffff00 || kit1 === 0xfecc02) ? 0x14b8a6 : 0xf0c020) : kit1;
  const shortC = isGK ? 0x222222 : kit2;
  const g = new THREE.Group();
  const shirtM = new THREE.MeshStandardMaterial({ color: shirtC, roughness: 0.75 });
  const shortM = new THREE.MeshStandardMaterial({ color: shortC, roughness: 0.75 });
  const skinM = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.7 });

  // varied builds: height & bulk
  const height = 0.93 + rng() * 0.16;
  const bulk = 0.92 + rng() * 0.18;

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.55, 4, 10), shirtM);
  torso.position.y = 1.22; torso.castShadow = true; g.add(torso);
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.3, 10), shortM);
  hips.position.y = 0.82; hips.castShadow = true; g.add(hips);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), skinM);
  head.position.y = 1.86; head.castShadow = true; g.add(head);

  // hairstyles: 0 bald · 1 short crop · 2 afro/full · 3 mohawk-ish
  const style = Math.floor(rng() * 4);
  const hairC = HAIR_COLORS[Math.floor(rng() * HAIR_COLORS.length)];
  if (style > 0){
    const hairM = new THREE.MeshStandardMaterial({ color: hairC, roughness: 0.95 });
    let hair;
    if (style === 1){
      hair = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), hairM);
      hair.position.y = 1.9;
    } else if (style === 2){
      hair = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), hairM);
      hair.scale.y = 0.82; hair.position.y = 1.98;
    } else {
      hair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.1), hairM);
      hair.position.y = 2.1;
    }
    g.add(hair);
  }

  // shirt number on the back
  const numPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.5),
    new THREE.MeshBasicMaterial({ map: numberTexture(number, isLightColor(shirtC)), transparent: true }));
  numPlane.position.set(0, 1.32, -0.38);
  numPlane.rotation.y = Math.PI;
  g.add(numPlane);

  const limbs = { legs: [], arms: [] };
  const legG = new THREE.CylinderGeometry(0.11, 0.09, 0.72, 8); legG.translate(0, -0.36, 0);
  const sockM = new THREE.MeshStandardMaterial({ color: shortC, roughness: 0.85 });
  const bootM = new THREE.MeshStandardMaterial({ color: BOOT_COLORS[Math.floor(rng() * BOOT_COLORS.length)], roughness: 0.5 });
  for (const s of [-1, 1]){
    const leg = new THREE.Mesh(legG, skinM);
    leg.position.set(0, 0.72, s * 0.15); leg.castShadow = true;
    // sock + boot ride along as children of the swinging leg
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.105, 0.3, 8), sockM);
    sock.position.y = -0.5; leg.add(sock);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.3), bootM);
    boot.position.set(0, -0.7, 0.05); leg.add(boot);
    g.add(leg); limbs.legs.push(leg);
  }
  const armG = new THREE.CylinderGeometry(0.09, 0.07, 0.6, 8); armG.translate(0, -0.3, 0);
  for (const s of [-1, 1]){
    const arm = new THREE.Mesh(armG, shirtM);
    arm.position.set(0, 1.55, s * 0.42); arm.castShadow = true;
    g.add(arm); limbs.arms.push(arm);
  }
  g.scale.set(bulk, height, bulk);
  return { group: g, limbs };
}

/* ================= match state ================= */
const FORM_OFFSETS = [
  [-48, 0], [-33, -21], [-37, -7.5], [-37, 7.5], [-33, 21],
  [-18, -13], [-22, 0.5], [-10, 11], [-1, -23], [-3, 0], [-1, 23],
];

const Input = {
  keys: {}, joy: { x: 0, z: 0, active: false },
  passHit: false, shootHit: false, lobHit: false, knockHit: false,
  dir(){
    let x = 0, z = 0;
    if (this.keys.KeyW || this.keys.ArrowUp) z -= 1;
    if (this.keys.KeyS || this.keys.ArrowDown) z += 1;
    if (this.keys.KeyA || this.keys.ArrowLeft) x -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) x += 1;
    if (this.joy.active){ x = this.joy.x; z = this.joy.z; }
    const len = Math.hypot(x, z);
    return len > 0.01 ? { x: x / len, z: z / len, mag: Math.min(1, len) } : null;
  },
  sprint(){ return !!(this.keys.ShiftLeft || this.keys.ShiftRight) || this.joy.active; },
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') e.preventDefault();
  Input.keys[e.code] = true;
  if (!world || world.state === 'MENU') return;
  if (e.code === 'KeyZ' || e.code === 'KeyK') Input.passHit = true;
  if (e.code === 'Space' || e.code === 'KeyX') Input.shootHit = true;
  if (e.code === 'KeyC') Input.lobHit = true;
  if (e.code === 'KeyE') Input.knockHit = true;
  if (e.code === 'KeyP') togglePause();
});
window.addEventListener('keyup', (e) => { Input.keys[e.code] = false; });

/* touch */
if (window.matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0)
  document.body.classList.add('touch');
(() => {
  const zone = $('joyZone'), base = $('joyBase'), knob = $('joyKnob');
  let touchId = null, cx = 0, cy = 0;
  zone.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0]; touchId = t.identifier; cx = t.clientX; cy = t.clientY;
    base.style.display = knob.style.display = 'block';
    base.style.left = (cx - 55) + 'px'; base.style.top = (cy - 55) + 'px';
    knob.style.left = (cx - 24) + 'px'; knob.style.top = (cy - 24) + 'px';
    Input.joy.active = true; e.preventDefault();
  }, { passive: false });
  zone.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches){
      if (t.identifier !== touchId) continue;
      let dx = t.clientX - cx, dy = t.clientY - cy;
      const len = Math.hypot(dx, dy), max = 52;
      if (len > max){ dx *= max / len; dy *= max / len; }
      knob.style.left = (cx + dx - 24) + 'px'; knob.style.top = (cy + dy - 24) + 'px';
      Input.joy.x = dx / max; Input.joy.z = dy / max;
    }
    e.preventDefault();
  }, { passive: false });
  const end = (e) => {
    for (const t of e.changedTouches){
      if (t.identifier !== touchId) continue;
      touchId = null; Input.joy.active = false; Input.joy.x = Input.joy.z = 0;
      base.style.display = knob.style.display = 'none';
    }
  };
  zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
  $('btnPass').addEventListener('touchstart', (e) => { Input.passHit = true; e.preventDefault(); }, { passive: false });
  $('btnShoot').addEventListener('touchstart', (e) => { Input.shootHit = true; e.preventDefault(); }, { passive: false });
})();

function togglePause(){
  if (!world || (world.state !== 'PLAY' && world.state !== 'PAUSED')) return;
  world.state = world.state === 'PAUSED' ? 'PLAY' : 'PAUSED';
  ui.hint.textContent = world.state === 'PAUSED' ? '⏸ PAUSED — press P to resume' :
    'MOVE: WASD • PASS: Z • LOB: C • SHOOT: Space • KNOCK-ON: E • SPRINT: Shift • PAUSE: P';
  ui.hint.style.opacity = 1;
  if (world.state === 'PLAY') scheduleHintFade();
}

let hintTimer = null;
function scheduleHintFade(){ clearTimeout(hintTimer); hintTimer = setTimeout(() => { ui.hint.style.opacity = 0; }, 6000); }

/* ---- player entity ---- */
class Player {
  constructor(team, idx, data){
    this.team = team; this.idx = idx; this.data = data;
    this.isGK = data.role === 'GK';
    const rng = mulberry32(hashStr(team.country.name + data.name));
    const skin = SKIN_TONES[(rng() * SKIN_TONES.length) | 0];
    const built = buildPlayerMesh(team.country.kit1, team.country.kit2, skin, this.isGK, rng, data.number);
    this.mesh = built.group; this.limbs = built.limbs;
    this.pos = this.mesh.position;
    this.vel = new THREE.Vector3();
    this.facing = 0;
    this.maxSpeed = 6.4 + (data.pace / 99) * 3.4;
    this.skill = data.skill;
    this.stealCooldown = 0;
    this.decideCooldown = 0;
    this.stG = 0; this.stT = 0; this.stS = 0; this.stP = 0;   // match stats
    this.burst = 0; this.matchRating = 0;
    this.animT = Math.random() * 10;
    scene.add(this.mesh);
  }
  homeTarget(){
    const d = this.team.attackDir;
    const [bx, bz] = FORM_OFFSETS[this.idx];
    return { x: d > 0 ? bx : -bx, z: d > 0 ? bz : -bz };
  }
  moveToward(tx, tz, speed, dt){
    const dx = tx - this.pos.x, dz = tz - this.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.08){ this.vel.set(0, 0, 0); return; }
    const s = Math.min(speed, dist / dt);
    this.vel.set(dx / dist * s, 0, dz / dist * s);
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    this.facing = Math.atan2(dx, dz);
  }
  clampToPitch(){
    this.pos.x = Math.max(-HALF_L - 1.5, Math.min(HALF_L + 1.5, this.pos.x));
    this.pos.z = Math.max(-HALF_W - 1.5, Math.min(HALF_W + 1.5, this.pos.z));
  }
  animate(dt){
    const speed = Math.hypot(this.vel.x, this.vel.z);
    this.mesh.rotation.y = this.facing;
    if (speed > 0.4){
      this.animT += dt * (4 + speed * 1.6);
      const sw = Math.sin(this.animT) * Math.min(0.75, speed * 0.09);
      this.limbs.legs[0].rotation.x = sw; this.limbs.legs[1].rotation.x = -sw;
      this.limbs.arms[0].rotation.x = -sw * 0.8; this.limbs.arms[1].rotation.x = sw * 0.8;
      this.mesh.position.y = Math.abs(Math.sin(this.animT)) * 0.05;
    } else {
      for (const l of this.limbs.legs) l.rotation.x *= 0.8;
      for (const a of this.limbs.arms) a.rotation.x *= 0.8;
      this.mesh.position.y *= 0.8;
    }
  }
}

/* ---- world construction ---- */
function buildWorld(homeC, awayC){
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d2033);
  scene.fog = new THREE.Fog(0x0d2033, 150, 330);

  camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 500);
  camera.position.set(0, 34, 50);

  scene.add(new THREE.HemisphereLight(0xbdd7f0, 0x1e4a2a, 0.95));
  const sun = new THREE.DirectionalLight(0xfff2dd, 1.35);
  sun.position.set(-45, 80, 35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 60, bottom: -60, near: 10, far: 200 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun);

  // ground + pitch
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x17321f, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.04; ground.receiveShadow = true; scene.add(ground);
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(HALF_L * 2 + 4, HALF_W * 2 + 3),
    new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 0.95 }));
  pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; scene.add(pitch);

  scene.add(buildGoal(1)); scene.add(buildGoal(-1));

  // ad boards
  const adTex = adBoardTexture(); adTex.repeat.set(4, 1);
  for (const s of [-1, 1]){
    const b = new THREE.Mesh(new THREE.BoxGeometry(HALF_L * 2 + 6, 1, 0.2), new THREE.MeshBasicMaterial({ map: adTex }));
    b.position.set(0, 0.5, s * (HALF_W + 2.6)); scene.add(b);
  }
  // stands
  const crowdBase = crowdTexture();
  const mkStand = (w, x, z, ry, tiltX) => {
    const tex = crowdBase.clone(); tex.needsUpdate = true; tex.repeat.set(Math.round(w / 24), 2);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(w, 22),
      new THREE.MeshBasicMaterial({ map: tex, color: 0x6b7482, side: THREE.DoubleSide }));
    st.position.set(x, 9.5, z);
    st.rotation.order = 'YXZ'; st.rotation.y = ry; st.rotation.x = tiltX;
    scene.add(st); return st;
  };
  mkStand(150, 0, HALF_W + 21, Math.PI, 0.42);   // near side
  mkStand(150, 0, -HALF_W - 21, 0, 0.42);        // far side
  mkStand(100, HALF_L + 24, 0, -Math.PI / 2, 0.42);
  mkStand(100, -HALF_L - 24, 0, Math.PI / 2, 0.42);

  // ball (golden if the cosmetic is owned)
  const golden = Economy.inventory().goldenBall;
  const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 20, 16),
    new THREE.MeshStandardMaterial({
      map: golden ? null : ballTexture(),
      color: golden ? 0xffd700 : 0xffffff,
      metalness: golden ? 0.85 : 0, roughness: golden ? 0.25 : 0.5 }));
  ballMesh.castShadow = true;
  scene.add(ballMesh);

  // penalty aim reticle (hidden outside shootouts)
  const reticle = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xff3355 }));
  reticle.rotation.y = Math.PI / 2;
  reticle.visible = false;
  scene.add(reticle);

  // controlled-player ring
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 24),
    new THREE.MeshBasicMaterial({ color: 0x59f08c, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; scene.add(ring);

  const w = {
    state: 'KICKOFF', stateT: 0,
    time: 0, matchLen,
    ball: { pos: ballMesh.position, vel: new THREE.Vector3(), mesh: ballMesh, owner: null, lastTouchTeam: 0, noPickup: null, noPickupUntil: 0 },
    ring, reticle,
    teams: [], controlled: null,
    stats: [{ shots: 0, poss: 0 }, { shots: 0, poss: 0 }],
    goalScorer: null, kickoffTeam: 1,
    camPos: new THREE.Vector3(0, 34, 50), camLook: new THREE.Vector3(0, 0, 0),
    confetti: [], pens: null, boosts: {},
    replayBuf: [], replayAcc: 0, replaySnap: null, replayIdx: 0,
  };

  for (let ti = 0; ti < 2; ti++){
    const country = ti === 0 ? homeC : awayC;
    const squad = (country.customSquad || generateSquad(country)).filter(p => p.starter);
    const team = {
      index: ti, country, squad, attackDir: ti === 0 ? 1 : -1,
      isUser: ti === 0, score: 0, players: [],
      aiMult: 0.82 + ((country.rating - 48) / 51) * 0.26,
    };
    for (let i = 0; i < 11; i++) team.players.push(new Player(team, i, squad[i]));
    w.teams.push(team);
  }
  return w;
}

/* ---- kickoff / restarts ---- */
function setupKickoff(w, kickTeamIdx){
  const b = w.ball;
  b.pos.set(0, BALL_R, 0); b.vel.set(0, 0, 0); b.owner = null; b.noPickup = null;
  for (const team of w.teams){
    for (const p of team.players){
      const t = p.homeTarget();
      const shrink = 0.94;
      p.pos.set(t.x * shrink, 0, t.z * shrink);
      p.vel.set(0, 0, 0);
      p.facing = team.attackDir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }
  const kt = w.teams[kickTeamIdx];
  const striker = kt.players[9];
  striker.pos.set(-kt.attackDir * 1.4, 0, 0);
  giveBall(w, striker);
  w.controlled = null;
  w.state = 'KICKOFF'; w.stateT = 0.8;
}

function giveBall(w, player){
  w.ball.owner = player;
  w.ball.lastTouchTeam = player.team.index;
}

function kickBall(w, player, dirX, dirZ, power, lift){
  const b = w.ball;
  const len = Math.hypot(dirX, dirZ) || 1;
  b.vel.set(dirX / len * power, lift, dirZ / len * power);
  b.owner = null;
  b.lastTouchTeam = player.team.index;
  b.noPickup = player; b.noPickupUntil = w.time + 0.45;
  AudioFX.kick(power);
}

/* ---- helpers ---- */
function dist2D(a, b){ return Math.hypot(a.x - b.x, a.z - b.z); }
function nearestPlayer(players, point, excludeGK){
  let best = null, bd = 1e9;
  for (const p of players){
    if (excludeGK && p.isGK) continue;
    const d = dist2D(p.pos, point);
    if (d < bd){ bd = d; best = p; }
  }
  return { player: best, dist: bd };
}

/* ---- confetti ---- */
const CONFETTI_COLORS = [[1, .84, .2], [.35, .94, .55], [.23, .7, .96], [1, .33, .44], [1, 1, 1], [1, .55, .15]];
function spawnConfetti(w, x, y, z, count){
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  const vels = [];
  for (let i = 0; i < count; i++){
    pos[i * 3] = x + (Math.random() - 0.5) * 6;
    pos[i * 3 + 1] = y + Math.random() * 3;
    pos[i * 3 + 2] = z + (Math.random() - 0.5) * 6;
    const c = CONFETTI_COLORS[(Math.random() * CONFETTI_COLORS.length) | 0];
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    vels.push([(Math.random() - 0.5) * 7, 5 + Math.random() * 8, (Math.random() - 0.5) * 7]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 0.4, vertexColors: true, transparent: true, opacity: 1 });
  const points = new THREE.Points(geo, mat);
  scene.add(points);
  w.confetti.push({ points, vels, life: 2.6, maxLife: 2.6 });
}
function updateConfetti(w, dt){
  for (let i = w.confetti.length - 1; i >= 0; i--){
    const c = w.confetti[i];
    c.life -= dt;
    const arr = c.points.geometry.attributes.position.array;
    for (let j = 0; j < c.vels.length; j++){
      c.vels[j][1] -= 11 * dt;
      arr[j * 3] += c.vels[j][0] * dt;
      arr[j * 3 + 1] += c.vels[j][1] * dt;
      arr[j * 3 + 2] += c.vels[j][2] * dt;
    }
    c.points.geometry.attributes.position.needsUpdate = true;
    c.points.material.opacity = Math.max(0, c.life / c.maxLife);
    if (c.life <= 0){
      scene.remove(c.points);
      c.points.geometry.dispose();
      c.points.material.dispose();
      w.confetti.splice(i, 1);
    }
  }
}

/* ---- per-frame match update ---- */
function updateMatch(w, dt){
  const b = w.ball;

  if (w.state === 'PENS'){ updatePens(w, dt); return; }

  if (w.state === 'KICKOFF'){
    w.stateT -= dt;
    if (w.stateT <= 0){
      w.state = 'PLAY';
      if (!w.teams[b.owner ? b.owner.team.index : 0].isUser && b.owner){
        // AI kickoff: pass backwards immediately
        const o = b.owner;
        kickBall(w, o, -o.team.attackDir, 0.25, 14, 1);
      }
      AudioFX.whistle(false);
    }
    return; // frozen until whistle
  }
  if (w.state === 'GOAL'){
    w.stateT -= dt;
    // celebrating: scorer runs, others idle
    if (w.goalScorer) w.goalScorer.moveToward(w.goalScorer.pos.x, w.goalScorer.pos.z > 0 ? HALF_W + 4 : -HALF_W - 4, 7, dt);
    if (w.stateT <= 0){
      ui.banner.classList.remove('show');
      if (w.replaySnap && w.replaySnap.length > 25){
        w.state = 'REPLAY';
        w.replayIdx = 0;
        b.owner = null;
        $('replayTag').classList.remove('hidden');
        $('ticker').classList.remove('show');
      } else setupKickoff(w, w.kickoffTeam);
    }
    return;
  }
  if (w.state === 'REPLAY'){
    const snap = w.replaySnap;
    w.replayIdx += dt * 11;                 // ~0.55x speed of the 20 Hz recording
    const skip = Input.shootHit || Input.passHit;
    Input.shootHit = Input.passHit = false;
    const fi = Math.floor(w.replayIdx);
    if (skip || fi >= snap.length){
      $('replayTag').classList.add('hidden');
      w.replaySnap = null;
      setupKickoff(w, w.kickoffTeam);
      return;
    }
    const f = snap[fi];
    b.pos.set(f.b[0], f.b[1], f.b[2]);
    const ps = allPlayers(w);
    for (let k = 0; k < ps.length; k++){
      const p = ps[k];
      const px = f.p[k * 3], pz = f.p[k * 3 + 1];
      p.vel.set((px - p.pos.x) / 0.09, 0, (pz - p.pos.z) / 0.09);
      p.pos.x = px; p.pos.z = pz; p.facing = f.p[k * 3 + 2];
      p.animate(dt);
    }
    return;
  }
  if (w.state !== 'PLAY') return;

  /* clock */
  w.time += dt;
  const minute = Math.min(90, Math.floor(w.time / w.matchLen * 90));
  ui.clock.textContent = minute + "'";
  if (w.time >= w.matchLen){
    if (matchContext.knockout && w.teams[0].score === w.teams[1].score){
      showToast('DRAW — PENALTIES DECIDE IT!');
      startShootout(w, (winnerIdx, scores) => endMatch(w, { winnerIdx, scores }));
    } else endMatch(w);
    return;
  }
  if (b.owner) w.stats[b.owner.team.index].poss += dt;

  /* choose controlled player for user team */
  const user = w.teams[0];
  if (b.owner && b.owner.team === user){
    w.controlled = b.owner;
  } else {
    const ballNearOwnGoal = dist2D(b.pos, { x: -user.attackDir * HALF_L, z: 0 }) < 16;
    const near = nearestPlayer(user.players, b.pos, !ballNearOwnGoal);
    if (!w.controlled || w.controlled === b.owner || (near.player !== w.controlled && near.dist < dist2D(w.controlled.pos, b.pos) - 2.5))
      w.controlled = near.player;
  }

  /* consume action buttons */
  const passHit = Input.passHit, shootHit = Input.shootHit;
  const lobHit = Input.lobHit, knockHit = Input.knockHit;
  Input.passHit = Input.shootHit = Input.lobHit = Input.knockHit = false;

  /* update every player */
  for (const team of w.teams){
    const opp = w.teams[1 - team.index];
    for (const p of team.players){
      p.stealCooldown = Math.max(0, p.stealCooldown - dt);
      p.decideCooldown = Math.max(0, p.decideCooldown - dt);

      if (p === w.controlled && team.isUser){
        updateUserPlayer(w, p, dt, passHit, shootHit, lobHit, knockHit);
      } else if (p.isGK){
        updateGoalkeeper(w, p, dt);
      } else {
        updateAIPlayer(w, p, opp, dt);
      }
      p.clampToPitch();
      p.animate(dt);
    }
  }

  /* tackling / picking up the ball */
  resolveBallContests(w, dt);

  /* ball physics */
  updateBallPhysics(w, dt);

  /* out of bounds / goals */
  checkBoundaries(w);

  /* record frames for the instant replay */
  w.replayAcc += dt;
  if (w.replayAcc >= 0.05){
    w.replayAcc = 0;
    const ps = allPlayers(w);
    const arr = new Array(ps.length * 3);
    for (let k = 0; k < ps.length; k++){
      arr[k * 3] = ps[k].pos.x; arr[k * 3 + 1] = ps[k].pos.z; arr[k * 3 + 2] = ps[k].facing;
    }
    w.replayBuf.push({ b: [b.pos.x, b.pos.y, b.pos.z], p: arr });
    if (w.replayBuf.length > 130) w.replayBuf.shift();
  }
}

/* ---- user control ---- */
function updateUserPlayer(w, p, dt, passHit, shootHit, lobHit, knockHit){
  const b = w.ball;
  const dir = Input.dir();
  const sprint = Input.sprint();
  const speed = p.maxSpeed * (sprint ? 1.18 : 0.92) * (b.owner === p ? 0.94 : 1)
    * (w.time < p.burst ? 1.28 : 1);

  if (dir){
    p.vel.set(dir.x * speed * dir.mag, 0, dir.z * speed * dir.mag);
    p.pos.x += p.vel.x * dt; p.pos.z += p.vel.z * dt;
    p.facing = Math.atan2(dir.x, dir.z);
  } else {
    p.vel.multiplyScalar(0.8);
  }

  if (b.owner === p){
    if (shootHit){
      const gz = dir ? dir.z * GOAL_HW * 0.9 : (Math.random() * 2 - 1) * GOAL_HW * 0.4;
      const spread = (Math.random() * 2 - 1) * (1.3 - p.skill / 99) * (w.boosts.precision ? 0.35 : 1);
      kickBall(w, p, p.team.attackDir * HALF_L - p.pos.x, gz + spread * 4 - p.pos.z, 27 + p.skill * 0.1, 4.5 + Math.random() * 3);
      w.stats[p.team.index].shots++;
      p.stS++;
      showTicker('shot');
      return;
    }
    if (passHit){
      const mate = choosePassTarget(w, p, dir);
      if (mate){
        const d = dist2D(p.pos, mate.pos);
        const lead = 0.25 * d / 18;
        const tx = mate.pos.x + mate.vel.x * lead + p.team.attackDir * 1.5;
        const tz = mate.pos.z + mate.vel.z * lead;
        p.stP++;
        kickBall(w, p, tx - p.pos.x, tz - p.pos.z, Math.min(30, 13 + d * 0.6), d > 24 ? 4 : 1.2);
      }
      return;
    }
    if (lobHit){
      // lofted through-ball / cross to the most advanced teammate
      let best = null, bx = -1e9;
      for (const mate of p.team.players){
        if (mate === p || mate.isGK) continue;
        const adv = mate.pos.x * p.team.attackDir;
        if (adv > bx){ bx = adv; best = mate; }
      }
      if (best){
        const d = dist2D(p.pos, best.pos);
        p.stP++;
        kickBall(w, p, best.pos.x - p.pos.x + p.team.attackDir * 3, best.pos.z - p.pos.z,
          Math.min(32, 15 + d * 0.55), 8.5);
      }
      return;
    }
    if (knockHit){
      // knock-on: push the ball ahead and burst after it
      const fx = Math.sin(p.facing), fz = Math.cos(p.facing);
      kickBall(w, p, fx, fz, 15, 0.8);
      p.burst = w.time + 1.2;
      return;
    }
  } else {
    // defending: action buttons lunge for the ball
    if ((passHit || shootHit) && dist2D(p.pos, b.pos) < 3.4 && p.stealCooldown <= 0){
      p.stealCooldown = 0.9;
      p.lunging = w.time + 0.25;
    }
  }
}

function choosePassTarget(w, p, dir){
  const aim = dir || { x: Math.sin(p.facing), z: Math.cos(p.facing) };
  let best = null, bs = -1e9;
  for (const mate of p.team.players){
    if (mate === p) continue;
    const dx = mate.pos.x - p.pos.x, dz = mate.pos.z - p.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 2 || d > 48) continue;
    const dot = (dx * aim.x + dz * aim.z) / d;
    const advance = (mate.pos.x - p.pos.x) * p.team.attackDir;
    const score = dot * 30 - d * 0.35 + advance * 0.25 - (mate.isGK ? 25 : 0);
    if (score > bs){ bs = score; best = mate; }
  }
  return best;
}

/* ---- AI ---- */
function updateAIPlayer(w, p, opp, dt){
  const b = w.ball;
  const team = p.team;
  const aiSpeed = p.maxSpeed * team.aiMult;

  if (b.owner === p){
    aiCarrier(w, p, opp, dt, aiSpeed);
    return;
  }

  const teamHasBall = b.owner && b.owner.team === team;
  const ballFuture = { x: b.pos.x + b.vel.x * 0.35, z: b.pos.z + b.vel.z * 0.35 };

  // who chases? two nearest field players when ball is loose or opponent has it
  if (!teamHasBall){
    const sorted = team.players.filter(x => !x.isGK).sort((a, c) => dist2D(a.pos, b.pos) - dist2D(c.pos, b.pos));
    const rank = sorted.indexOf(p);
    if (rank === 0){
      const tgt = b.owner ? b.owner.pos : ballFuture;
      p.moveToward(tgt.x, tgt.z, aiSpeed * 1.05, dt);
      return;
    }
    if (rank === 1){
      // cover: position between ball and own goal
      const gx = -team.attackDir * HALF_L;
      p.moveToward((b.pos.x + gx) / 2, b.pos.z * 0.6, aiSpeed, dt);
      return;
    }
  } else {
    // support run: nearest two teammates push toward space ahead of carrier
    const sorted = team.players.filter(x => !x.isGK && x !== b.owner).sort((a, c) => dist2D(a.pos, b.pos) - dist2D(c.pos, b.pos));
    const rank = sorted.indexOf(p);
    if (rank >= 0 && rank < 2){
      const side = rank === 0 ? 1 : -1;
      p.moveToward(b.pos.x + team.attackDir * 10, b.pos.z + side * 9, aiSpeed, dt);
      return;
    }
  }

  // formation positioning with ball influence
  const home = p.homeTarget();
  const possBias = teamHasBall ? team.attackDir * 11 : (b.owner ? -team.attackDir * 6 : 0);
  const tx = Math.max(-HALF_L + 2, Math.min(HALF_L - 2, home.x + b.pos.x * 0.38 + possBias));
  const tz = Math.max(-HALF_W + 1.5, Math.min(HALF_W - 1.5, home.z * 0.9 + b.pos.z * 0.28));
  p.moveToward(tx, tz, aiSpeed * 0.85, dt);
}

function aiCarrier(w, p, opp, dt, aiSpeed){
  const b = w.ball;
  const team = p.team;
  const goalX = team.attackDir * HALF_L;
  const distGoal = Math.hypot(goalX - p.pos.x, p.pos.z);
  const near = nearestPlayer(opp.players, p.pos, true);

  if (p.decideCooldown <= 0){
    p.decideCooldown = 0.35;
    // shoot?
    if (distGoal < 20 + (p.skill - 60) * 0.1 && Math.abs(p.pos.z) < 18 && Math.random() < 0.55){
      const spread = (Math.random() * 2 - 1) * (1.5 - p.skill / 99) * 5;
      kickBall(w, p, goalX - p.pos.x, spread - p.pos.z * 0.35, 27 + p.skill * 0.09, 4 + Math.random() * 3);
      w.stats[team.index].shots++;
      p.stS++;
      showTicker('shot');
      return;
    }
    // pressured? pass
    if (near.dist < 3.2 && Math.random() < 0.75){
      const mate = choosePassTarget(w, p, { x: team.attackDir, z: 0 });
      if (mate){
        const d = dist2D(p.pos, mate.pos);
        p.stP++;
        kickBall(w, p, mate.pos.x - p.pos.x + team.attackDir * 2, mate.pos.z - p.pos.z, Math.min(30, 13 + d * 0.6), d > 24 ? 4 : 1.2);
        return;
      }
    }
  }

  // dribble toward goal, veering away from the nearest defender
  let dx = goalX - p.pos.x, dz = -p.pos.z * 0.25;
  if (near.dist < 5 && near.player){
    const ax = p.pos.x - near.player.pos.x, az = p.pos.z - near.player.pos.z;
    const al = Math.hypot(ax, az) || 1;
    dz += (az / al) * 9; dx += (ax / al) * 3;
  }
  const l = Math.hypot(dx, dz) || 1;
  p.moveToward(p.pos.x + dx / l * 3, p.pos.z + dz / l * 3, aiSpeed * 0.92, dt);
}

function updateGoalkeeper(w, p, dt){
  const b = w.ball;
  const team = p.team;
  const gx = -team.attackDir * (HALF_L - 1.6);
  const ballComing = (b.vel.x * -team.attackDir) > 4 && Math.abs(b.pos.x - gx) < 26;
  const ballClose = dist2D(p.pos, b.pos) < 14 && Math.abs(b.pos.x - gx) < 17;

  if (b.owner === p){
    // distribute after a short hold
    p.holdT = (p.holdT || 0) + dt;
    if (p.holdT > 1.1){
      p.holdT = 0;
      const mate = choosePassTarget(w, p, { x: team.attackDir, z: (Math.random() - 0.5) * 2 });
      if (mate) kickBall(w, p, mate.pos.x - p.pos.x, mate.pos.z - p.pos.z, 26, 5);
      else kickBall(w, p, team.attackDir, (Math.random() - 0.5), 30, 6);
    }
    return;
  }
  p.holdT = 0;

  if ((ballComing || ballClose) && !b.owner){
    // charge the ball inside the box
    const speed = p.maxSpeed * 1.12;
    p.moveToward(b.pos.x + b.vel.x * 0.18, b.pos.z + b.vel.z * 0.18, speed, dt);
    // keep keeper near his box
    p.pos.x = team.attackDir > 0 ? Math.min(p.pos.x, gx + 15) : Math.max(p.pos.x, gx - 15);
  } else {
    const tz = Math.max(-GOAL_HW - 0.5, Math.min(GOAL_HW + 0.5, b.pos.z * 0.5));
    p.moveToward(gx, tz, p.maxSpeed * 0.85, dt);
  }
}

/* ---- contests: pickups & tackles ---- */
function resolveBallContests(w, dt){
  const b = w.ball;
  if (b.owner){
    const owner = b.owner;
    const opp = w.teams[1 - owner.team.index];
    for (const d of opp.players){
      const dd = dist2D(d.pos, owner.pos);
      const lunge = d.lunging && d.lunging > w.time;
      if (dd < (lunge ? 2.1 : 1.25) && d.stealCooldown <= 0){
        d.stealCooldown = lunge ? 0.4 : 0.8;
        const chance = 0.30 + (d.skill - owner.skill) / 220 + (lunge ? 0.3 : 0);
        if (Math.random() < chance){
          // ball pops loose toward the defender's side
          d.stT++;
          if (Math.random() < 0.4) showTicker('tackle');
          b.owner = null;
          b.lastTouchTeam = d.team.index;
          const ang = Math.random() * Math.PI * 2;
          b.vel.set(Math.cos(ang) * 6 + d.vel.x * 0.4, 2.2, Math.sin(ang) * 6 + d.vel.z * 0.4);
          b.noPickup = owner; b.noPickupUntil = w.time + 0.5;
        }
      }
    }
  } else {
    // free ball: pick up when slow & low
    const speed = b.vel.length();
    if (b.pos.y < 1.5){
      for (const team of w.teams){
        for (const p of team.players){
          if (p === b.noPickup && w.time < b.noPickupUntil) continue;
          const catchRange = p.isGK ? 1.7 : 1.05;
          if (dist2D(p.pos, b.pos) < catchRange && (speed < 16 || p.isGK)){
            if (p.isGK && speed > 13) showTicker('save');
            giveBall(w, p);
            return;
          }
        }
      }
    }
  }
}

/* ---- ball physics ---- */
function updateBallPhysics(w, dt){
  const b = w.ball;
  if (b.owner){
    const o = b.owner;
    const fx = Math.sin(o.facing), fz = Math.cos(o.facing);
    b.pos.set(o.pos.x + fx * 0.85, BALL_R, o.pos.z + fz * 0.85);
    b.vel.set(o.vel.x, 0, o.vel.z);
  } else {
    b.vel.y += GRAV * dt;
    b.pos.x += b.vel.x * dt; b.pos.y += b.vel.y * dt; b.pos.z += b.vel.z * dt;
    if (b.pos.y < BALL_R){
      b.pos.y = BALL_R;
      if (b.vel.y < -1) b.vel.y = -b.vel.y * 0.52; else b.vel.y = 0;
      // rolling friction
      b.vel.x *= Math.max(0, 1 - 1.1 * dt);
      b.vel.z *= Math.max(0, 1 - 1.1 * dt);
    } else {
      b.vel.x *= Math.max(0, 1 - 0.12 * dt);
      b.vel.z *= Math.max(0, 1 - 0.12 * dt);
    }
    // goal frame: bounce off posts/crossbar roughly (keep it simple — net planes stop the ball via goal detection)
  }
  // spin for looks
  b.mesh.rotation.x += b.vel.z * dt * 2;
  b.mesh.rotation.z -= b.vel.x * dt * 2;
}

/* ---- goals & out of play ---- */
function checkBoundaries(w){
  const b = w.ball;
  if (b.owner) { // carried out? shouldn't happen (players clamped) — nudge back
    return;
  }
  // goal?
  if (Math.abs(b.pos.x) > HALF_L + BALL_R){
    const scoringTeam = b.pos.x > 0 ? 0 : 1; // team 0 attacks +x
    if (Math.abs(b.pos.z) < GOAL_HW && b.pos.y < GOAL_H){
      scoreGoal(w, scoringTeam);
      return;
    }
    // corner or goal kick
    const defTeam = b.pos.x > 0 ? 1 : 0;   // team defending this end
    if (b.lastTouchTeam === defTeam){
      // corner for the attacking side
      const cz = b.pos.z > 0 ? HALF_W - 1 : -HALF_W + 1;
      b.pos.set(Math.sign(b.pos.x) * (HALF_L - 1), BALL_R, cz);
      b.vel.set(0, 0, 0);
      const atk = w.teams[1 - defTeam];
      const taker = nearestPlayer(atk.players, b.pos, true).player;
      if (taker) taker.pos.set(b.pos.x, 0, cz + (cz > 0 ? 1.5 : -1.5));
      b.noPickup = null;
      showToast(atk.country.code3 + ' CORNER');
    } else {
      // goal kick
      const gk = w.teams[defTeam].players[0];
      gk.pos.set(-w.teams[defTeam].attackDir * (HALF_L - 5), 0, 0);
      b.vel.set(0, 0, 0);
      giveBall(w, gk);
      b.pos.set(gk.pos.x, BALL_R, gk.pos.z);
      showToast(w.teams[defTeam].country.code3 + ' GOAL KICK');
    }
    return;
  }
  // throw-in
  if (Math.abs(b.pos.z) > HALF_W + BALL_R){
    const side = Math.sign(b.pos.z);
    const throwTeam = w.teams[1 - b.lastTouchTeam];
    b.pos.set(Math.max(-HALF_L + 2, Math.min(HALF_L - 2, b.pos.x)), BALL_R, side * (HALF_W - 0.5));
    b.vel.set(0, 0, 0);
    const thrower = nearestPlayer(throwTeam.players, b.pos, true).player;
    if (thrower){
      thrower.pos.set(b.pos.x, 0, side * (HALF_W + 0.6));
      giveBall(w, thrower);
    }
    showToast(throwTeam.country.code3 + ' THROW-IN');
  }
}

/* ---- broadcast: commentary ticker & lower third ---- */
const COMM = {
  shot: ['What a strike attempt!', 'He lets fly from distance!', 'Goes for glory here!', 'Unleashes one — can it dip?!'],
  goal: ['GET IN! An absolute rocket!', 'The net bulges — scenes!', 'Clinical. Simply clinical.', 'The stadium erupts!', 'They\'ll be replaying that one for years!'],
  save: ['Brilliant hands from the keeper!', 'What a stop that is!', 'Denied! Superb goalkeeping!'],
  tackle: ['Crunching challenge wins it back!', 'Beautifully timed tackle!', 'Dispossessed — clean as you like!'],
};
let tickerCd = 0, tickerTimer = null;
function showTicker(kind){
  const now = Date.now();
  if (now < tickerCd) return;
  tickerCd = now + 4500;
  const lines = COMM[kind];
  const el = $('ticker');
  el.textContent = '🎙️ ' + lines[(Math.random() * lines.length) | 0];
  el.classList.add('show');
  clearTimeout(tickerTimer);
  tickerTimer = setTimeout(() => el.classList.remove('show'), 3600);
}
let ltTimer = null;
function showLowerThird(html){
  const el = $('lowerThird');
  el.innerHTML = html;
  el.classList.add('show');
  clearTimeout(ltTimer);
  ltTimer = setTimeout(() => el.classList.remove('show'), 4800);
}
function allPlayers(w){ return w.teams[0].players.concat(w.teams[1].players); }

let toastTimer = null;
function showToast(msg){
  ui.hint.textContent = msg;
  ui.hint.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { ui.hint.style.opacity = 0; }, 1800);
}

function scoreGoal(w, scoringTeamIdx){
  const team = w.teams[scoringTeamIdx];
  team.score++;
  updateScoreboard(w);
  const scorer = w.ball.lastTouchTeam === scoringTeamIdx
    ? nearestPlayer(team.players, w.ball.pos, false).player : null;
  w.goalScorer = scorer;
  if (scorer) scorer.stG++;
  const minute = Math.min(90, Math.floor(w.time / w.matchLen * 90));
  showLowerThird(`⚽ ${minute}' GOAL — <b>${scorer ? scorer.data.name : 'Own goal'}</b> ` +
    `<span style="color:#ffd75e">${team.country.code3}</span> &nbsp; ${w.teams[0].score}-${w.teams[1].score}`);
  showTicker('goal');
  AudioFX.crowdSwell();
  w.replaySnap = w.replayBuf.slice(-110);
  w.replayBuf = [];
  ui.bannerMain.textContent = w.ball.lastTouchTeam !== scoringTeamIdx ? 'OWN GOAL!' : 'GOAL!';
  ui.bannerSub.textContent = (scorer ? scorer.data.name + ' — ' : '') + team.country.flag + ' ' + team.country.name;
  ui.banner.classList.add('show');
  AudioFX.whistle(false); AudioFX.cheer();
  spawnConfetti(w, Math.sign(w.ball.pos.x) * (HALF_L - 4), 2,
    Math.max(-20, Math.min(20, w.ball.pos.z)), Economy.inventory().fireworks ? 420 : 160);
  w.kickoffTeam = 1 - scoringTeamIdx;
  w.state = 'GOAL'; w.stateT = 2.6;
  w.ball.vel.set(0, 0, 0); w.ball.owner = null;
}

function updateScoreboard(w){
  ui.sbScore.textContent = w.teams[0].score + ' - ' + w.teams[1].score;
}

/* ================= penalty shootout ================= */
const SPOT_X = HALF_L - 11;
const PENS_TAKERS = [9, 7, 10, 8, 6, 5, 2, 3, 1, 4]; // squad indices, cycled

function startShootout(w, after){
  w.pens = {
    after, scores: [0, 0], kicks: [[], []],
    shooterTeam: 0, phase: 'ready', t: 1.4,
    target: null, gkDive: 0, outcome: null, flyT: 0, from: new THREE.Vector3(),
    endPoint: new THREE.Vector3(), diveChoice: 0, winner: null, finished: false,
  };
  w.state = 'PENS';
  ui.hud.classList.remove('hidden');
  $('pensBoard').classList.remove('hidden');
  ui.clock.textContent = 'PENS';
  // park both squads around the centre circle
  for (const team of w.teams)
    for (const p of team.players){
      p.pos.set(-4 - p.idx * 1.6, 0, team.index === 0 ? -7 : 7);
      p.vel.set(0, 0, 0);
      p.facing = Math.PI / 2;
    }
  updatePensBoard(w);
  setupPensKick(w);
  AudioFX.whistle(false);
}

function pensShooter(w){
  const st = w.pens.shooterTeam;
  const idx = PENS_TAKERS[w.pens.kicks[st].length % PENS_TAKERS.length];
  return w.teams[st].players[idx];
}

function setupPensKick(w){
  const P = w.pens;
  const shooter = pensShooter(w);
  const keeper = w.teams[1 - P.shooterTeam].players[0];
  shooter.pos.set(SPOT_X - 3.2, 0, 1.4);
  shooter.facing = Math.atan2(1, 0.4);
  keeper.pos.set(HALF_L - 0.9, 0, 0);
  keeper.facing = Math.atan2(-1, 0);
  const b = w.ball;
  b.owner = null; b.vel.set(0, 0, 0);
  b.pos.set(SPOT_X, BALL_R, 0);
  P.phase = 'ready'; P.t = 1.3; P.diveChoice = 0;
  Input.shootHit = Input.passHit = false;
  showToast(shooter.data.name + ' steps up…');
}

function pensDecideWinner(P){
  const [s0, s1] = P.scores;
  const k0 = P.kicks[0].length, k1 = P.kicks[1].length;
  const rem0 = Math.max(0, 5 - k0), rem1 = Math.max(0, 5 - k1);
  if (s0 > s1 + rem1) return 0;
  if (s1 > s0 + rem0) return 1;
  if (k0 >= 5 && k1 >= 5 && k0 === k1 && s0 !== s1) return s0 > s1 ? 0 : 1;
  return null;
}

function updatePensBoard(w){
  const P = w.pens;
  const ticks = (arr) => {
    const len = Math.max(5, arr.length);
    let out = '';
    for (let i = 0; i < len; i++) out += i < arr.length ? (arr[i] ? '●' : '✕') : '○';
    return out;
  };
  $('pensBoard').innerHTML =
    `${w.teams[0].country.code3} <span style="color:#59f08c">${ticks(P.kicks[0])}</span> ` +
    `<span style="color:#ffd75e">${P.scores[0]} : ${P.scores[1]}</span> ` +
    `<span style="color:#ff5470">${ticks(P.kicks[1])}</span> ${w.teams[1].country.code3}`;
}

function pensBeginFly(w){
  const P = w.pens;
  const skill = pensShooter(w).skill;
  // outcome decided up-front, then animated
  if (Math.abs(P.target.z) > GOAL_HW - 0.05 || P.target.y > GOAL_H - 0.05){
    P.outcome = 'miss';
  } else if (Math.abs(P.gkDive - P.target.z) < 1.8 && P.target.y < 2.3 && Math.random() < 0.74){
    P.outcome = 'save';
  } else {
    P.outcome = 'goal';
  }
  P.from.copy(w.ball.pos);
  P.endPoint.set(
    P.outcome === 'save' ? HALF_L - 1.6 : HALF_L + 0.5,
    Math.max(0.2, P.target.y),
    P.outcome === 'miss' ? P.target.z * 1.25 : P.target.z);
  P.flyT = 0;
  P.phase = 'fly';
  w.reticle.visible = false;
  AudioFX.kick(30 + skill * 0.05);
}

function updatePens(w, dt){
  const P = w.pens;
  const shooter = pensShooter(w);
  const keeper = w.teams[1 - P.shooterTeam].players[0];
  const userShooting = P.shooterTeam === 0;
  for (const team of w.teams) for (const p of team.players) p.animate(dt);

  if (P.phase === 'ready'){
    P.t -= dt;
    if (P.t <= 0){
      if (userShooting){
        P.phase = 'aim'; P.t = 0;
        showToast('AIM with the moving ring — SHOOT to strike!');
      } else {
        P.phase = 'dive'; P.t = 1.5;
        // AI picks its shot now
        const corner = Math.random() < 0.72;
        P.target = {
          z: corner ? (Math.random() < 0.5 ? -1 : 1) * (1.8 + Math.random() * (GOAL_HW - 2.4)) : (Math.random() - 0.5) * 2,
          y: 0.4 + Math.random() * (GOAL_H - 1.1),
        };
        if (Math.random() < 0.08) P.target.z *= 1.6; // occasional blaze wide
        showToast('DIVE — press ◀ ▲ ▶ !');
      }
    }
    return;
  }

  if (P.phase === 'aim'){
    P.t += dt;
    const r = w.reticle;
    r.visible = true;
    r.position.set(HALF_L - 0.35,
      0.8 + (0.5 + 0.5 * Math.sin(P.t * 1.83)) * (GOAL_H - 1.3),
      Math.sin(P.t * 2.35) * (GOAL_HW - 0.8));
    if (Input.shootHit || Input.passHit){
      Input.shootHit = Input.passHit = false;
      const err = (1 - shooter.skill / 130);
      P.target = {
        z: r.position.z + (Math.random() - 0.5) * 2 * err,
        y: r.position.y + (Math.random() - 0.5) * 1.2 * err,
      };
      // keeper guesses: 40% reads the shot, otherwise random third
      const thirds = [-3.3, 0, 3.3];
      P.gkDive = Math.random() < 0.4
        ? thirds.reduce((a, b) => Math.abs(b - P.target.z) < Math.abs(a - P.target.z) ? b : a)
        : thirds[(Math.random() * 3) | 0];
      pensBeginFly(w);
    }
    return;
  }

  if (P.phase === 'dive'){
    P.t -= dt;
    if (Input.keys.ArrowLeft || Input.keys.KeyA) P.diveChoice = -1;
    else if (Input.keys.ArrowRight || Input.keys.KeyD) P.diveChoice = 1;
    else if (Input.keys.ArrowUp || Input.keys.KeyW) P.diveChoice = 0;
    if (Input.joy.active) P.diveChoice = Input.joy.x < -0.3 ? -1 : Input.joy.x > 0.3 ? 1 : 0;
    if (P.t <= 0){
      P.gkDive = P.diveChoice * 3.3;
      pensBeginFly(w);
    }
    return;
  }

  if (P.phase === 'fly'){
    P.flyT = Math.min(1, P.flyT + dt * 2.3);
    w.ball.pos.lerpVectors(P.from, P.endPoint, P.flyT);
    w.ball.pos.y += Math.sin(Math.PI * P.flyT) * 0.6;
    keeper.pos.z += (P.gkDive - keeper.pos.z) * Math.min(1, dt * 7);
    keeper.mesh.rotation.z = -Math.sign(P.gkDive || 0.001) * Math.min(0.9, Math.abs(keeper.pos.z) * 0.25) * (P.flyT);
    if (P.flyT >= 1){
      const st = P.shooterTeam;
      const scored = P.outcome === 'goal';
      P.kicks[st].push(scored);
      if (scored){
        P.scores[st]++;
        AudioFX.cheer();
        spawnConfetti(w, HALF_L - 3, 2, P.target.z, Economy.inventory().fireworks ? 260 : 100);
        showToast('GOAL!');
      } else {
        AudioFX.whistle(false);
        showToast(P.outcome === 'save' ? 'SAVED BY THE KEEPER!' : 'MISSED!');
      }
      updatePensBoard(w);
      P.phase = 'result'; P.t = 1.4;
    }
    return;
  }

  if (P.phase === 'result'){
    P.t -= dt;
    keeper.mesh.rotation.z *= 0.9;
    if (P.t <= 0){
      const winner = pensDecideWinner(P);
      if (winner !== null){
        P.winner = winner;
        P.phase = 'end'; P.t = 2.4;
        const wc = w.teams[winner].country;
        ui.bannerMain.textContent = winner === 0 ? 'YOU WIN!' : 'SHOOTOUT LOST';
        ui.bannerSub.textContent = `${wc.flag} ${wc.name} win ${P.scores[winner]}–${P.scores[1 - winner]} on penalties`;
        ui.banner.classList.add('show');
        AudioFX.whistle(true);
        if (winner === 0) spawnConfetti(w, SPOT_X, 3, 0, Economy.inventory().fireworks ? 500 : 220);
      } else {
        P.shooterTeam = 1 - P.shooterTeam;
        setupPensKick(w);
      }
    }
    return;
  }

  if (P.phase === 'end'){
    P.t -= dt;
    if (P.t <= 0 && !P.finished){
      P.finished = true;
      ui.banner.classList.remove('show');
      P.after(P.winner, P.scores.slice());
    }
  }
}

function endMatch(w, pens){
  w.state = 'END';
  AudioFX.whistle(true);
  ui.banner.classList.remove('show');
  const [h, a] = w.teams;
  const mode = matchContext.mode;
  const iWon = pens ? pens.winnerIdx === 0 : h.score > a.score;
  const iDrew = !pens && h.score === a.score;

  $('endTitle').textContent = mode === 'pens' ? 'Shootout Over' : mode === 'wc' ? '🏆 World Cup' : 'Full Time';
  ui.endResult.textContent = iWon ? 'YOU WIN! 🏆' : iDrew ? 'DRAW' : 'DEFEAT';
  ui.endScore.innerHTML = mode === 'pens'
    ? `${h.country.flag} ${pens.scores[0]} &nbsp;—&nbsp; ${pens.scores[1]} ${a.country.flag}`
    : `${h.country.flag} ${h.score} &nbsp;—&nbsp; ${a.score} ${a.country.flag}` +
      (pens ? `<div style="font-size:16px;color:#9fc2e0">${pens.scores[0]}–${pens.scores[1]} on penalties</div>` : '');

  /* rewards & quest progress */
  let coins;
  Economy.event('match');
  if (mode === 'pens'){
    coins = iWon ? 60 : 15;
    if (iWon) Economy.event('pens_win');
  } else {
    coins = 25 + h.score * 10 + (iWon ? 75 : iDrew ? 25 : 0);
    Economy.event('goal', h.score);
    if (h.score >= 3) Economy.event('hattrick');
    if (iWon) Economy.event('win');
    if (pens && iWon) Economy.event('pens_win');
  }
  Economy.addCoins(coins);
  $('endRewards').textContent = `MATCH REWARD: +${coins} 🪙`;

  /* stats + career + match ratings */
  if (mode === 'pens'){
    ui.endStats.innerHTML = `${h.country.name} vs ${a.country.name} — penalty shootout`;
  } else {
    const totPoss = w.stats[0].poss + w.stats[1].poss || 1;
    const career = Auth.recordResult(h.score, a.score);
    const p = Auth.current();
    let motm = null;
    for (const team of w.teams){
      const won = team.score > w.teams[1 - team.index].score;
      const lost = team.score < w.teams[1 - team.index].score;
      for (const pl of team.players){
        pl.matchRating = Math.max(4, Math.min(10,
          6.1 + pl.stG * 1.4 + pl.stT * 0.35 + pl.stP * 0.05 + pl.stS * 0.15 + (won ? 0.4 : lost ? -0.4 : 0)));
        if (!motm || pl.matchRating > motm.matchRating) motm = pl;
      }
    }
    const top3 = [...w.teams[0].players].sort((x, y) => y.matchRating - x.matchRating).slice(0, 3);
    ui.endStats.innerHTML =
      `${h.country.name} vs ${a.country.name}<br>` +
      `Possession: ${Math.round(w.stats[0].poss / totPoss * 100)}% — ${Math.round(w.stats[1].poss / totPoss * 100)}%<br>` +
      `Shots: ${w.stats[0].shots} — ${w.stats[1].shots}<br>` +
      `⭐ Man of the Match: <b>${motm.data.name}</b> (${motm.team.country.code3}) ${motm.matchRating.toFixed(1)}<br>` +
      `Your top players: ${top3.map(x => `${x.data.name} ${x.matchRating.toFixed(1)}`).join(' • ')}<br>` +
      `<span style="color:#ffd75e">${p ? p.name : 'Player'} career: ` +
      `P${career.played} W${career.w} D${career.d} L${career.l} • Goals ${career.gf}-${career.ga}</span>`;
  }
  if (window.updateProfileChip) window.updateProfileChip();

  /* routing */
  const rematch = $('rematchBtn');
  if (mode === 'wc'){
    WorldCup.reportUserMatch(h.score, a.score, pens ? pens.winnerIdx === 0 : null);
    rematch.textContent = 'CONTINUE ▶';
    rematch.onclick = () => { WorldCup.render(); showScreen('wcScreen'); };
  } else {
    rematch.textContent = 'REMATCH';
    rematch.onclick = () => startMatch(h.country, a.country, matchContext);
  }
  ui.hud.classList.add('hidden');
  $('pensBoard').classList.add('hidden');
  AudioFX.crowdStop();
  showScreen('endScreen');
}

/* ---- camera & minimap ---- */
function updateCamera(w, dt){
  if (w.state === 'REPLAY'){
    const rb = w.ball.pos;
    w.camPos.lerp(new THREE.Vector3(rb.x * 0.9, 3.4, rb.z + 13), Math.min(1, dt * 4));
    w.camLook.lerp(new THREE.Vector3(rb.x, 1, rb.z), Math.min(1, dt * 6));
    camera.position.copy(w.camPos);
    camera.lookAt(w.camLook);
    return;
  }
  if (w.state === 'PENS'){
    w.camPos.lerp(new THREE.Vector3(SPOT_X - 13, 5.2, 2.5), Math.min(1, dt * 2.6));
    w.camLook.lerp(new THREE.Vector3(HALF_L, 1.4, 0), Math.min(1, dt * 3.4));
    camera.position.copy(w.camPos);
    camera.lookAt(w.camLook);
    return;
  }
  const b = w.ball.pos;
  const tx = Math.max(-36, Math.min(36, b.x * 0.78));
  const tz = b.z * 0.42 + 42;
  w.camPos.lerp(new THREE.Vector3(tx, 31, tz), Math.min(1, dt * 3.2));
  w.camLook.lerp(new THREE.Vector3(b.x * 0.85, 0.5, b.z * 0.55 - 4), Math.min(1, dt * 4));
  camera.position.copy(w.camPos);
  camera.lookAt(w.camLook);
}

const mm = $('minimap').getContext('2d');
function drawMinimap(w){
  const W = 336, H = 224;
  mm.clearRect(0, 0, W, H);
  mm.fillStyle = '#0f3d1d'; mm.fillRect(8, 20, W - 16, H - 40);
  mm.strokeStyle = '#ffffff66'; mm.strokeRect(8, 20, W - 16, H - 40);
  mm.beginPath(); mm.moveTo(W / 2, 20); mm.lineTo(W / 2, H - 20); mm.stroke();
  const px = (x) => 8 + (x + HALF_L) / (HALF_L * 2) * (W - 16);
  const pz = (z) => 20 + (z + HALF_W) / (HALF_W * 2) * (H - 40);
  for (const team of w.teams){
    mm.fillStyle = team.index === 0 ? '#59f08c' : '#ff5470';
    for (const p of team.players){
      mm.beginPath(); mm.arc(px(p.pos.x), pz(p.pos.z), p === w.controlled ? 6 : 4, 0, Math.PI * 2); mm.fill();
      if (p === w.controlled){ mm.strokeStyle = '#fff'; mm.stroke(); }
    }
  }
  mm.fillStyle = '#ffe14d';
  mm.beginPath(); mm.arc(px(w.ball.pos.x), pz(w.ball.pos.z), 4, 0, Math.PI * 2); mm.fill();
}

/* ---- match lifecycle ---- */
function startMatch(homeC, awayC, ctx){
  AudioFX.ensure();
  matchContext = ctx || { mode: 'quick' };
  if (!renderer) makeRenderer();
  if (world){ // dispose previous scene
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material){ (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
  }
  world = buildWorld(homeC, awayC);
  world.matchLen = matchLen;

  /* apply purchased match boosts (selected on the matchup screen) */
  const boosts = Economy.consumeSelectedBoosts();
  world.boosts = boosts;
  const userTeam = world.teams[0];
  if (boosts.teamTalk){
    userTeam.aiMult += 0.04;
    for (const p of userTeam.players) p.skill = Math.min(99, p.skill + 3);
  }
  if (boosts.rocketBoots) for (const p of userTeam.players) p.maxSpeed *= 1.12;

  showScreen(null);
  ui.hud.classList.remove('hidden');
  ui.sbNameH.textContent = homeC.code3; ui.sbNameA.textContent = awayC.code3;
  ui.sbKitH.style.background = hex(homeC.kit1); ui.sbKitA.style.background = hex(awayC.kit1);
  updateScoreboard(world);
  ui.hint.style.opacity = 1;
  if (!document.body.classList.contains('touch')) scheduleHintFade();
  else ui.hint.textContent = 'DRAG LEFT SIDE TO MOVE • TAP PASS / SHOOT';

  AudioFX.crowd();
  if (matchContext.mode === 'pens'){
    startShootout(world, (winnerIdx, scores) => endMatch(world, { winnerIdx, scores }));
  } else {
    setupKickoff(world, 0);
    AudioFX.whistle(false);
  }
}

/* ---- main loop ---- */
let lastT = performance.now();
function loop(now){
  requestAnimationFrame(loop);
  const dt = Math.min(0.033, (now - lastT) / 1000);
  lastT = now;
  if (!world || !renderer) return;
  if (world.state !== 'PAUSED' && world.state !== 'MENU'){
    updateMatch(world, dt);
    updateConfetti(world, dt);
    // controlled ring follows
    if (world.controlled){
      world.ring.visible = true;
      world.ring.position.set(world.controlled.pos.x, 0.06, world.controlled.pos.z);
    } else world.ring.visible = false;
    updateCamera(world, dt);
    drawMinimap(world);
  }
  if (world.state !== 'END') renderer.render(scene, camera);
}
requestAnimationFrame(loop);
