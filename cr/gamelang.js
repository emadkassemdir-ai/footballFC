/* =========================================================
   GameLang (.gm) — the coding language that understands games
   ---------------------------------------------------------
   A declarative game language + 3D engine (Three.js).
   You don't define anything: the engine ships with a huge
   built-in vocabulary of game concepts. `playerspeed = 12`
   just works. `game: racing` generates an entire playable
   3D racing game. Entities × properties × synonyms × indexes
   means effectively unlimited variable names resolve.

   Runs inside the CodeRunner preview via GameLang.run(source).
   ========================================================= */

'use strict';

const GameLang = (() => {

  /* ================= vocabulary ================= */
  // entity aliases — any of these words can start a variable name
  const ENTITIES = {
    player:   ['player', 'hero', 'character', 'avatar', 'me', 'guy', 'dude', 'noob', 'you', 'p1'],
    car:      ['car', 'kart', 'vehicle', 'racer', 'auto', 'motorbike'],
    enemy:    ['enemy', 'enemies', 'monster', 'zombie', 'baddie', 'villain', 'ghost', 'creeper', 'skeleton', 'slime', 'mob', 'alien', 'demon'],
    boss:     ['boss', 'megaboss', 'finalboss', 'king', 'overlord', 'titan'],
    ai:       ['ai', 'bot', 'opponent', 'rival', 'cpu', 'computer', 'foe'],
    coin:     ['coin', 'gem', 'star', 'pickup', 'collectible', 'orb', 'diamond', 'ring', 'loot', 'treasure', 'crystal', 'apple'],
    ball:     ['ball', 'football', 'soccerball'],
    bullet:   ['bullet', 'projectile', 'laser', 'shot', 'missile', 'arrow', 'fireball', 'rocket'],
    platform: ['platform', 'block', 'stage', 'brick', 'obstacle', 'tile', 'ledge'],
    ground:   ['ground', 'floor', 'terrain', 'grass', 'arena', 'map', 'world', 'pitch', 'field'],
    sky:      ['sky', 'background', 'heaven', 'air', 'atmosphere', 'horizon'],
    sun:      ['sun', 'light', 'lighting', 'lamp', 'daylight'],
    fog:      ['fog', 'mist', 'haze', 'smog'],
    camera:   ['camera', 'cam', 'view', 'viewpoint', 'lens'],
    track:    ['track', 'road', 'circuit', 'course', 'lane', 'highway'],
    goal:     ['goal', 'net', 'finish', 'flag', 'checkpoint', 'endzone'],
    wall:     ['wall', 'fence', 'border', 'barrier', 'boundary'],
    lava:     ['lava', 'water', 'void', 'killzone', 'acid', 'poison', 'quicksand'],
    // ---- items & equipment (naming one equips it and boosts the player) ----
    glove:    ['glove', 'gloves', 'gauntlet', 'fist', 'knuckle'],
    sword:    ['sword', 'blade', 'katana', 'saber', 'dagger'],
    axe:      ['axe', 'battleaxe'],
    hammer:   ['hammer', 'mallet', 'mace'],
    bow:      ['bow', 'crossbow', 'slingshot'],
    gun:      ['gun', 'blaster', 'rifle', 'pistol', 'cannon', 'shotgun'],
    staff:    ['staff', 'wand', 'scepter'],
    shield:   ['shield', 'buckler'],
    armor:    ['armor', 'armour', 'vest', 'chestplate', 'plate'],
    helmet:   ['helmet', 'helm', 'cap', 'mask'],
    boots:    ['boots', 'shoes', 'sneakers', 'cleats'],
    jetpack:  ['jetpack', 'booster', 'thruster', 'jet'],
    wings:    ['wings', 'wing', 'glider', 'parachute'],
    cape:     ['cape', 'cloak'],
    potion:   ['potion', 'heal', 'elixir', 'medkit', 'flask'],
    // ---- world objects ----
    tree:     ['tree', 'trees', 'forest', 'palm'],
    rock:     ['rock', 'rocks', 'stone', 'boulder'],
    house:    ['house', 'building', 'tower', 'castle', 'hut', 'shop'],
    npc:      ['npc', 'villager', 'friendly', 'citizen', 'shopkeeper'],
    pet:      ['pet', 'companion', 'dog', 'cat', 'dragon', 'sidekick'],
    portal:   ['portal', 'teleporter', 'warp'],
    spike:    ['spike', 'spikes', 'thorn', 'saw'],
    trap:     ['trap', 'landmine', 'mine'],
    powerup:  ['powerup', 'buff', 'boost', 'bonus'],
    cloud:    ['cloud', 'clouds'],
    // ---- meta ----
    game:     ['game', 'match', 'round', 'gamemode'],
    hud:      ['hud', 'ui', 'scoreboard', 'display', 'interface'],
    music:    ['music', 'sound', 'audio', 'sfx', 'soundtrack'],
  };
  // property aliases — any of these can end a variable name
  const PROPS = {
    speed:    ['speed', 'velocity', 'pace', 'quickness', 'fastness', 'movespeed', 'runspeed'],
    color:    ['color', 'colour', 'tint', 'paint', 'skin', 'style', 'shade'],
    size:     ['size', 'scale', 'width', 'radius', 'bigness', 'diameter'],
    count:    ['count', 'amount', 'number', 'total', 'quantity'],
    jump:     ['jump', 'jumpheight', 'jumppower', 'jumpforce', 'hop', 'bounce', 'bounciness', 'leap'],
    height:   ['height', 'tall', 'altitude', 'elevation'],
    gravity:  ['gravity', 'grav', 'weight', 'pull', 'mass'],
    health:   ['health', 'hp', 'lives', 'hearts', 'life'],
    damage:   ['damage', 'power', 'strength', 'attack', 'dmg', 'hitpower', 'force'],
    defense:  ['defense', 'defence', 'protection', 'resistance', 'toughness', 'armorrating'],
    range:    ['range', 'distance', 'reach', 'firerate', 'rate'],
    turning:  ['turning', 'steering', 'handling', 'grip', 'turnspeed'],
    spin:     ['spin', 'rotation', 'rotate', 'spinspeed'],
    glow:     ['glow', 'shine', 'brightness', 'shiny', 'metal', 'metallic', 'emissive'],
    density:  ['density', 'thickness', 'intensity', 'opacity'],
    zoom:     ['zoom', 'fov'],
    shape:    ['shape', 'form', 'geometry', 'body'],
    laps:     ['laps', 'rounds'],
    smart:    ['smart', 'smartness', 'iq', 'difficulty', 'skill'],
    friction: ['friction', 'slipperiness', 'ice', 'drift', 'slip'],
    gap:      ['gap', 'spacing', 'distancebetween'],
    moving:   ['moving', 'movement', 'animated', 'moves'],
    name:     ['name', 'label', 'title', 'text'],
    cooldown: ['cooldown', 'delay', 'recharge', 'reload'],
    mana:     ['mana', 'energy', 'magic', 'stamina', 'fuel'],
    luck:     ['luck', 'chance', 'luckiness'],
    knockback:['knockback', 'pushback', 'recoil'],
    ammo:     ['ammo', 'ammunition', 'bullets', 'magazine'],
    accuracy: ['accuracy', 'precision', 'aim'],
    xp:       ['xp', 'exp', 'experience', 'points'],
  };
  // whole-key settings (resolved before entity×prop matching)
  const SPECIALS = {
    game: 'game', type: 'game', gamemode: 'game', mode: 'game', genre: 'game',
    title: 'title', gamename: 'title', name: 'title',
    gravity: 'gravity', worldgravity: 'gravity',
    multiplayer: 'multiplayer', online: 'multiplayer', coop: 'multiplayer', twoplayer: 'multiplayer',
    players: 'multiplayer',
    night: 'night', nightmode: 'night', dark: 'night', darkmode: 'night', daytime: 'day', day: 'day',
    timelimit: 'timelimit', timer: 'timelimit', time: 'timelimit',
    wincondition: 'win', winscore: 'win', scoretowin: 'win', win: 'win', goalstowin: 'win',
    difficulty: 'difficulty', hardmode: 'difficulty',
    arenasize: 'arenasize', mapsize: 'arenasize', worldsize: 'arenasize',
    laps: 'laps', shadows: 'shadows', confetti: 'confetti', debug: 'debug',
  };

  const COLOR_NAMES = {
    red: 0xff4444, blue: 0x3b82f6, green: 0x22c55e, yellow: 0xfacc15, orange: 0xf97316,
    purple: 0x8b5cf6, pink: 0xec4899, cyan: 0x22d3ee, teal: 0x14b8a6, lime: 0x84cc16,
    white: 0xf5f5f5, black: 0x16181d, gray: 0x8b98a9, grey: 0x8b98a9, brown: 0x92603d,
    gold: 0xffd700, silver: 0xc0c0c0, magenta: 0xff00ff, navy: 0x1e3a8a, maroon: 0x7f1d1d,
    lava: 0xff3300, ice: 0xbfe8ff, grass: 0x2e8b3d, sand: 0xe0c080, sunset: 0xff7e5f,
    crimson: 0xdc143c, indigo: 0x4b0082, turquoise: 0x40e0d0, coral: 0xff7f50, mint: 0x98ff98,
    olive: 0x808000, aqua: 0x00ffff, violet: 0x8a2be2, tan: 0xd2b48c, beige: 0xf5f5dc,
    charcoal: 0x36454f, emerald: 0x50c878, ruby: 0xe0115f, sapphire: 0x0f52ba, amber: 0xffbf00,
    salmon: 0xfa8072, lavender: 0xe6e6fa, forest: 0x228b22, snow: 0xfffafa, chocolate: 0x7b3f00,
    rainbow: 'rainbow', random: 'random',
  };

  /* ---- items / equipment: naming one equips it & boosts the player ---- */
  const ITEM_CANON = ['glove', 'sword', 'axe', 'hammer', 'bow', 'gun', 'staff', 'shield',
    'armor', 'helmet', 'boots', 'jetpack', 'wings', 'cape', 'potion'];
  const ITEM_DEFAULTS = {
    glove: { damage: 3 }, sword: { damage: 5 }, axe: { damage: 6 }, hammer: { damage: 8 },
    bow: { damage: 4, range: 2 }, gun: { damage: 6, range: 3 }, staff: { damage: 5, range: 2 },
    shield: { health: 2 }, armor: { health: 4 }, helmet: { health: 1 }, boots: { speed: 4 },
    jetpack: { jump: 6 }, wings: { jump: 4 }, cape: { speed: 2 }, potion: { health: 3 },
  };
  const WEAPON_ITEMS = new Set(['glove', 'sword', 'axe', 'hammer', 'bow', 'gun', 'staff']);
  function equip(cfg) {
    const s = { damage: 0, health: 0, speed: 0, jump: 0, range: 0, items: [], weaponColor: null };
    for (const it of ITEM_CANON) {
      const e = cfg.ent[it];
      if (!e) continue;
      const d = ITEM_DEFAULTS[it] || {};
      const num = (v, dflt) => (typeof v === 'number' ? v : (dflt || 0));
      s.damage += num(e.damage, d.damage);
      s.health += num(e.defense !== undefined ? e.defense : e.health, d.health);
      s.speed += num(e.speed, d.speed);
      s.jump += num(e.jump, d.jump);
      s.range += num(e.range, d.range);
      s.items.push(it);
      if (WEAPON_ITEMS.has(it)) {
        const c = asColor(e.color, null);
        if (c != null) s.weaponColor = c;
        else if (s.weaponColor == null) s.weaponColor = 0xdddddd;
      }
    }
    return s;
  }

  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

  function parseValue(raw) {
    const v = String(raw).trim().replace(/^["']|["']$/g, '');
    const lower = v.toLowerCase();
    if (/^(on|true|yes|enabled?|enable)$/.test(lower)) return true;
    if (/^(off|false|no|disabled?|disable|none)$/.test(lower)) return false;
    if (/^-?\d+(\.\d+)?$/.test(lower)) return parseFloat(lower);
    if (/^#?[0-9a-f]{6}$/.test(lower)) return parseInt(lower.replace('#', ''), 16);
    if (/^0x[0-9a-f]{6}$/.test(lower)) return parseInt(lower, 16);
    // color words, possibly with a modifier ("dark red", "neon blue")
    const words = lower.split(/\s+/);
    const base = COLOR_NAMES[words[words.length - 1]];
    if (base !== undefined) {
      if (typeof base !== 'number') return base;               // rainbow / random
      if (words.includes('dark')) return darken(base, 0.5);
      if (words.includes('light') || words.includes('pale')) return lighten(base, 0.5);
      if (words.includes('neon') || words.includes('bright')) return lighten(base, 0.25);
      return base;
    }
    return v; // plain string (titles, shapes, game types…)
  }
  function darken(c, f) {
    const r = ((c >> 16) & 255) * f, g = ((c >> 8) & 255) * f, b = (c & 255) * f;
    return (r << 16) | (g << 8) | b;
  }
  function lighten(c, f) {
    const L = (x) => Math.min(255, Math.round(x + (255 - x) * f));
    return (L((c >> 16) & 255) << 16) | (L((c >> 8) & 255) << 8) | L(c & 255);
  }
  function randColor() { return Math.floor(Math.random() * 0xffffff); }
  function asColor(v, fallback) {
    if (v === 'random') return randColor();
    if (typeof v === 'number' && v >= 0 && v <= 0xffffff && Number.isInteger(v) && v > 50) return v;
    if (typeof v === 'string' && COLOR_NAMES[v] !== undefined) return COLOR_NAMES[v];
    return fallback;
  }

  /* resolve a normalized key into {entity, index, prop} */
  function resolveKey(key) {
    if (SPECIALS[key]) return { special: SPECIALS[key] };
    for (const [entity, aliases] of Object.entries(ENTITIES)) {
      for (const alias of aliases) {
        if (!key.startsWith(alias)) continue;
        let rest = key.slice(alias.length);
        const idxMatch = rest.match(/^(\d+)/);
        const index = idxMatch ? parseInt(idxMatch[1], 10) : null;
        if (idxMatch) rest = rest.slice(idxMatch[1].length);
        // "coins = 12", "platforms = 20", "bots = 4" — bare or plural = count
        if (!rest || rest === 's' || rest === 'es') return { entity, index, prop: 'count' };
        for (const [prop, paliases] of Object.entries(PROPS)) {
          if (paliases.includes(rest) || (rest.endsWith('s') && paliases.includes(rest.slice(0, -1))))
            return { entity, index, prop };
        }
      }
    }
    // bare property applies to the player ("speed = 20", "jump = 15")
    for (const [prop, paliases] of Object.entries(PROPS)) {
      if (paliases.includes(key)) return { entity: 'player', index: null, prop };
    }
    return null;
  }

  /* ================= parser ================= */
  function parse(src) {
    const cfg = { game: null, title: null, ent: {}, special: {}, understood: 0, ignored: [] };
    const entSet = (entity, index, prop, value) => {
      cfg.ent[entity] = cfg.ent[entity] || { _byIndex: {} };
      if (index != null) {
        cfg.ent[entity]._byIndex[index] = cfg.ent[entity]._byIndex[index] || {};
        cfg.ent[entity]._byIndex[index][prop] = value;
      } else cfg.ent[entity][prop] = value;
    };
    for (const rawLine of src.split('\n')) {
      const line = rawLine.replace(/(#|\/\/).*$/, '').trim();
      if (!line) continue;
      // "spawn 12 enemies" / "add 30 coins"
      const spawn = line.match(/^(spawn|add|create|make)\s+(\d+)\s+(\w+)/i);
      if (spawn) {
        const r = resolveKey(norm(spawn[3]));
        if (r && r.entity) { entSet(r.entity, null, 'count', parseInt(spawn[2], 10)); cfg.understood++; continue; }
      }
      const m = line.match(/^([^=:]+)[=:](.+)$/);
      if (!m) { cfg.ignored.push(line); continue; }
      const key = norm(m[1]);
      const value = parseValue(m[2]);
      const r = resolveKey(key);
      if (!r) { cfg.ignored.push(line); continue; }
      cfg.understood++;
      if (r.special) {
        if (r.special === 'game') cfg.game = norm(String(value));
        else if (r.special === 'title') cfg.title = String(m[2]).trim().replace(/^["']|["']$/g, '');
        else if (r.special === 'day') cfg.special.night = !value;
        else cfg.special[r.special] = value;
      } else entSet(r.entity, r.index, r.prop, value);
    }
    return cfg;
  }

  const E = (cfg, entity, prop, dflt) => {
    const e = cfg.ent[entity];
    if (e && e[prop] !== undefined) return e[prop];
    return dflt;
  };
  const Ei = (cfg, entity, index, prop, dflt) => {
    const e = cfg.ent[entity];
    if (e && e._byIndex[index] && e._byIndex[index][prop] !== undefined) return e._byIndex[index][prop];
    return E(cfg, entity, prop, dflt);
  };

  /* ================= engine core ================= */
  let scene, camera, renderer, W;

  function hud(html) { document.getElementById('gmHud').innerHTML = html; }
  function banner(text, sub) {
    const b = document.getElementById('gmBanner');
    b.innerHTML = text + (sub ? `<div style="font-size:16px;margin-top:8px;color:#fff">${sub}</div>` : '');
    b.style.display = 'block';
  }

  function makeWorld(cfg) {
    const night = !!cfg.special.night;
    const arena = cfg.special.arenasize || 60;
    scene = new THREE.Scene();
    const skyColor = asColor(E(cfg, 'sky', 'color', null), night ? 0x0a1024 : 0x87ceeb);
    scene.background = new THREE.Color(skyColor);
    const fogD = E(cfg, 'fog', 'density', night ? 0.012 : 0.006);
    if (fogD) scene.fog = new THREE.FogExp2(skyColor, fogD);

    camera = new THREE.PerspectiveCamera(cfg.ent.camera && cfg.ent.camera.zoom ? cfg.ent.camera.zoom : 60,
      innerWidth / innerHeight, 0.1, 1000);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(innerWidth, innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    if (cfg.special.shadows !== false) renderer.shadowMap.enabled = true;
    document.getElementById('gmMount').appendChild(renderer.domElement);
    addEventListener('resize', () => {
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight);
    });

    scene.add(new THREE.HemisphereLight(night ? 0x334466 : 0xcfe8ff, 0x30402a, night ? 0.5 : 0.9));
    const sun = new THREE.DirectionalLight(asColor(E(cfg, 'sun', 'color', null), night ? 0x8899ff : 0xfff2dd),
      E(cfg, 'sun', 'glow', night ? 0.5 : 1.15));
    sun.position.set(40, 70, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -arena, right: arena, top: arena, bottom: -arena, far: 300 });
    sun.shadow.camera.updateProjectionMatrix();
    scene.add(sun);

    const groundColor = asColor(E(cfg, 'ground', 'color', null), 0x2e8b3d);
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(arena, arena, 1, 48),
      new THREE.MeshStandardMaterial({ color: groundColor, roughness: 0.95 }));
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    scene.add(ground);

    return { arena, night, ground };
  }

  /* blocky avatar (obby/collector/shooter/soccer) — heldColor draws a weapon in hand */
  function makeAvatar(color, heldColor) {
    const g = new THREE.Group();
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.5), mat(color));
    torso.position.y = 1.25; torso.castShadow = true; g.add(torso);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), mat(0xffd894));
    head.position.y = 2.15; head.castShadow = true; g.add(head);
    const legM = mat(darken(typeof color === 'number' ? color : 0x3b82f6, 0.65));
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.8, 0.42), legM);
      leg.position.set(s * 0.24, 0.4, 0); leg.castShadow = true; g.add(leg);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.95, 0.4), mat(color));
      arm.position.set(s * 0.63, 1.3, 0); arm.castShadow = true; g.add(arm);
    }
    if (heldColor != null) {
      const weap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.85, 0.2),
        new THREE.MeshStandardMaterial({ color: heldColor, metalness: 0.4, roughness: 0.4 }));
      weap.position.set(0.63, 1.15, 0.55); weap.rotation.x = -0.5; weap.castShadow = true; g.add(weap);
    }
    return g;
  }

  function makeCar(color) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 3),
      new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.3 }));
    body.position.y = 0.55; body.castShadow = true; g.add(body);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.45, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.3 }));
    top.position.set(0, 1, -0.1); top.castShadow = true; g.add(top);
    const wg = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 12);
    for (const [x, z] of [[-0.85, 1], [0.85, 1], [-0.85, -1], [0.85, -1]]) {
      const w2 = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x111111 }));
      w2.rotation.z = Math.PI / 2; w2.position.set(x, 0.35, z); g.add(w2);
    }
    return g;
  }

  const keys = {};
  addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space') e.preventDefault(); });
  addEventListener('keyup', e => { keys[e.code] = false; });

  function followCam(target, dt, height, back, look) {
    const h = height || 7, b = back || 11;
    const tx = target.position.x - Math.sin(target.rotation.y) * b;
    const tz = target.position.z - Math.cos(target.rotation.y) * b;
    camera.position.lerp(new THREE.Vector3(tx, target.position.y + h, tz), Math.min(1, dt * 4));
    camera.lookAt(target.position.x, target.position.y + (look || 1.5), target.position.z);
  }

  /* ================= game modes ================= */

  function modeCollector(cfg, world) {
    const eq = equip(cfg);
    const speed = E(cfg, 'player', 'speed', 10) + eq.speed;
    const jump = E(cfg, 'player', 'jump', 9) + eq.jump;
    const gravity = cfg.special.gravity !== undefined ? cfg.special.gravity : 24;
    const twoP = !!cfg.special.multiplayer;

    const mkP = (color) => { const m = makeAvatar(color, eq.weaponColor); scene.add(m); return { mesh: m, vy: 0 }; };
    const players = [mkP(asColor(E(cfg, 'player', 'color', null), 0x3b82f6))];
    players[0].mesh.position.set(twoP ? -3 : 0, 0, 0);
    if (twoP) {
      players.push(mkP(asColor(Ei(cfg, 'player', 2, 'color', 0xef2244), 0xef2244)));
      players[1].mesh.position.set(3, 0, 0);
      console.log('multiplayer ON: P1 = WASD + Space, P2 = arrow keys + Enter (same keyboard). True online play needs a game server.');
    }
    if (eq.items.length) console.log('equipped: ' + eq.items.join(', ') +
      ' (+' + eq.speed + ' speed, +' + eq.jump + ' jump, +' + eq.health + ' hp)');

    const coinCount = E(cfg, 'coin', 'count', 10);
    const coinColor = E(cfg, 'coin', 'color', 0xffd700);
    const coins = [];
    for (let i = 0; i < coinCount; i++) {
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.2, 10, 20),
        new THREE.MeshStandardMaterial({ color: asColor(Ei(cfg, 'coin', i + 1, 'color', coinColor), 0xffd700), metalness: 0.7, roughness: 0.3 }));
      const a = Math.random() * Math.PI * 2, r = 5 + Math.random() * (world.arena - 10);
      c.position.set(Math.cos(a) * r, 1.2, Math.sin(a) * r);
      c.castShadow = true;
      scene.add(c); coins.push(c);
    }

    const enemyCount = E(cfg, 'enemy', 'count', 3);
    const eSpeed = E(cfg, 'enemy', 'speed', 4.5) * (cfg.special.difficulty === 'hard' || cfg.special.difficulty === true ? 1.5 : 1);
    const enemies = [];
    for (let i = 0; i < enemyCount; i++) {
      const size = Ei(cfg, 'enemy', i + 1, 'size', 1);
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.9 * size, 14, 12),
        new THREE.MeshStandardMaterial({ color: asColor(Ei(cfg, 'enemy', i + 1, 'color', 0xef2244), 0xef2244), roughness: 0.5 }));
      const a = Math.random() * Math.PI * 2;
      e.position.set(Math.cos(a) * world.arena * 0.7, 0.9 * size, Math.sin(a) * world.arena * 0.7);
      e.castShadow = true;
      e.userData.speed = Ei(cfg, 'enemy', i + 1, 'speed', eSpeed);
      scene.add(e); enemies.push(e);
    }

    let score = 0, hp = E(cfg, 'player', 'health', 3) + eq.health, done = false, hurtCd = 0, t = 0;
    console.log('collector: grab all ' + coinCount + ' coins, dodge ' + enemyCount + ' enemies!');

    const movePlayer = (pl, dt2, km) => {
      let dx = 0, dz = 0;
      if (km.up) dz -= 1; if (km.down) dz += 1; if (km.left) dx -= 1; if (km.right) dx += 1;
      const len = Math.hypot(dx, dz) || 1;
      pl.mesh.position.x += dx / len * speed * dt2;
      pl.mesh.position.z += dz / len * speed * dt2;
      if (dx || dz) pl.mesh.rotation.y = Math.atan2(dx, dz);
      if (km.jump && pl.mesh.position.y <= 0.01) pl.vy = jump;
      pl.vy -= gravity * dt2;
      pl.mesh.position.y = Math.max(0, pl.mesh.position.y + pl.vy * dt2);
      const r = Math.hypot(pl.mesh.position.x, pl.mesh.position.z);
      if (r > world.arena - 1) { pl.mesh.position.x *= (world.arena - 1) / r; pl.mesh.position.z *= (world.arena - 1) / r; }
    };

    return (dt) => {
      if (done) return;
      t += dt; hurtCd -= dt;
      const k1 = twoP
        ? { up: keys.KeyW, down: keys.KeyS, left: keys.KeyA, right: keys.KeyD, jump: keys.Space }
        : { up: keys.KeyW || keys.ArrowUp, down: keys.KeyS || keys.ArrowDown, left: keys.KeyA || keys.ArrowLeft, right: keys.KeyD || keys.ArrowRight, jump: keys.Space };
      movePlayer(players[0], dt, k1);
      if (twoP) movePlayer(players[1], dt, { up: keys.ArrowUp, down: keys.ArrowDown, left: keys.ArrowLeft, right: keys.ArrowRight, jump: keys.Enter || keys.ShiftRight });
      for (const c of coins) {
        if (!c.visible) continue;
        c.rotation.y += dt * 3;
        c.position.y = 1.2 + Math.sin(t * 3 + c.position.x) * 0.2;
        for (const pl of players) {
          if (pl.mesh.position.distanceTo(c.position) < 1.4) {
            c.visible = false; score++;
            console.log('coin collected! ' + score + '/' + coinCount);
            if (score >= coinCount) { done = true; banner('🏆 ' + (twoP ? 'TEAM WINS!' : 'YOU WIN!'), 'All ' + coinCount + ' coins collected'); }
            break;
          }
        }
      }
      for (const e of enemies) {
        let near = players[0], nd = 1e9;
        for (const pl of players) { const d = pl.mesh.position.distanceTo(e.position); if (d < nd) { nd = d; near = pl; } }
        const dir = new THREE.Vector3().subVectors(near.mesh.position, e.position); dir.y = 0;
        const dist = dir.length();
        if (dist > 0.1) e.position.addScaledVector(dir.normalize(), Math.min(e.userData.speed * dt, dist));
        if (dist < 1.3 && hurtCd <= 0 && near.mesh.position.y < 1.5) {
          hp--; hurtCd = 1.2;
          console.warn('ouch! hp = ' + hp);
          if (hp <= 0) { done = true; banner('💀 GAME OVER', 'Score: ' + score + '/' + coinCount); }
        }
      }
      hud('⭐ ' + score + '/' + coinCount + ' &nbsp; ❤️ ' + Math.max(0, hp) + (twoP ? ' &nbsp; 👥 2P' : ''));
      if (twoP) {
        const mid = new THREE.Vector3().addVectors(players[0].mesh.position, players[1].mesh.position).multiplyScalar(0.5);
        camera.position.lerp(new THREE.Vector3(mid.x, 20, mid.z + 18), Math.min(1, dt * 4));
        camera.lookAt(mid.x, 0, mid.z);
      } else followCam(players[0].mesh, dt, 8, 12);
    };
  }

  function modeRacing(cfg, world) {
    const trackR = E(cfg, 'track', 'size', world.arena * 0.62);
    const trackW = 9;
    const laps = cfg.special.laps || E(cfg, 'game', 'laps', 3);
    const road = new THREE.Mesh(new THREE.RingGeometry(trackR - trackW / 2, trackR + trackW / 2, 64),
      new THREE.MeshStandardMaterial({ color: asColor(E(cfg, 'track', 'color', null), 0x3a3f4a), roughness: 1, side: THREE.DoubleSide }));
    road.rotation.x = -Math.PI / 2; road.position.y = 0.02; road.receiveShadow = true; scene.add(road);
    const startLine = new THREE.Mesh(new THREE.PlaneGeometry(trackW, 1.4),
      new THREE.MeshBasicMaterial({ color: 0xffffff }));
    startLine.rotation.x = -Math.PI / 2; startLine.position.set(trackR, 0.04, 0); scene.add(startLine);

    const makeRacer = (color, angle) => {
      const car = makeCar(color);
      car.position.set(Math.cos(angle) * trackR, 0, Math.sin(angle) * trackR);
      car.rotation.y = -angle - Math.PI / 2 + Math.PI;
      scene.add(car);
      return { mesh: car, v: 0, angle, lastA: angle, lap: 0, prog: 0 };
    };
    const speed = E(cfg, 'player', 'speed', E(cfg, 'car', 'speed', 26)) + equip(cfg).speed;
    const turn = E(cfg, 'car', 'turning', E(cfg, 'player', 'turning', 2.2));
    const p1 = makeRacer(asColor(E(cfg, 'player', 'color', E(cfg, 'car', 'color', null)), 0x3b82f6), -0.08);
    const twoP = !!cfg.special.multiplayer;
    const p2 = twoP ? makeRacer(0xef2244, -0.16) : null;
    if (twoP) console.log('multiplayer ON: P1 = WASD, P2 = arrow keys. (True online play needs a game server — GameLang gives you same-keyboard multiplayer.)');

    const aiCount = E(cfg, 'ai', 'count', 3);
    const aiSpeed = E(cfg, 'ai', 'speed', speed * 0.82);
    const ais = [];
    for (let i = 0; i < aiCount; i++) {
      const r2 = makeRacer(asColor(Ei(cfg, 'ai', i + 1, 'color', 'random'), randColor()), -0.24 - i * 0.08);
      r2.aiSpeed = Ei(cfg, 'ai', i + 1, 'speed', aiSpeed) * (0.92 + Math.random() * 0.16);
      r2.radius = trackR + (Math.random() * 5 - 2.5);
      ais.push(r2);
    }

    let time = 0, done = false;
    console.log('racing: ' + laps + ' laps! WASD to drive.');

    const drive = (r2, dt, up, down, left, right) => {
      const acc = (keys[up] ? 1 : 0) - (keys[down] ? 0.7 : 0);
      r2.v += acc * 18 * dt;
      r2.v *= (1 - 0.7 * dt);
      r2.v = Math.max(-speed * 0.4, Math.min(speed, r2.v));
      const steer = ((keys[left] ? 1 : 0) - (keys[right] ? 1 : 0)) * turn * dt * Math.min(1, Math.abs(r2.v) / 6);
      r2.mesh.rotation.y += steer * Math.sign(r2.v || 1);
      r2.mesh.position.x += Math.sin(r2.mesh.rotation.y) * r2.v * dt;
      r2.mesh.position.z += Math.cos(r2.mesh.rotation.y) * r2.v * dt;
      // off-road drag
      const rr = Math.hypot(r2.mesh.position.x, r2.mesh.position.z);
      if (Math.abs(rr - trackR) > trackW / 2) r2.v *= (1 - 1.6 * dt);
      trackLap(r2);
    };
    const trackLap = (r2) => {
      const a = Math.atan2(r2.mesh.position.z, r2.mesh.position.x);
      if (r2.lastA < -3 && a > 3) { /* wrapped backwards */ }
      if (r2.lastA > 0.2 && r2.lastA < 3 && a >= -3 && a < -0.2) { /* noop */ }
      // count a lap when crossing angle 0 going clockwise (z: + → −)
      if (r2.lastA < 0 && a >= 0 && r2.mesh.position.x > 0) {
        r2.lap++;
        if (r2 === p1) console.log('lap ' + r2.lap + '/' + laps + ' — ' + time.toFixed(1) + 's');
        if (r2.lap >= laps && !done) {
          done = true;
          banner(r2 === p1 ? '🏁 P1 WINS!' : (r2 === p2 ? '🏁 P2 WINS!' : '🏁 ' + (ais.includes(r2) ? 'AI WINS!' : 'RACE OVER')),
            time.toFixed(1) + 's');
        }
      }
      r2.lastA = a;
    };

    return (dt) => {
      if (done) return;
      time += dt;
      drive(p1, dt, 'KeyW', 'KeyS', 'KeyA', 'KeyD');
      if (p2) drive(p2, dt, 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
      for (const aiR of ais) {
        aiR.angle -= (aiR.aiSpeed / aiR.radius) * dt;
        aiR.mesh.position.set(Math.cos(aiR.angle) * aiR.radius, 0, Math.sin(aiR.angle) * aiR.radius);
        aiR.mesh.rotation.y = -aiR.angle - Math.PI / 2 + Math.PI;
        trackLap(aiR);
      }
      hud('🏁 Lap ' + Math.min(laps, p1.lap + 1) + '/' + laps +
        (p2 ? ' &nbsp; P2: ' + Math.min(laps, p2.lap + 1) + '/' + laps : '') +
        ' &nbsp; ⏱ ' + time.toFixed(1) + 's');
      followCam(p1.mesh, dt, 6, 10);
    };
  }

  function modeObby(cfg, world) {
    world.ground.visible = false; // floating course over the void
    const lavaColor = asColor(E(cfg, 'lava', 'color', null), 0xff3300);
    const lava = new THREE.Mesh(new THREE.PlaneGeometry(600, 600),
      new THREE.MeshStandardMaterial({ color: lavaColor, roughness: 0.6 }));
    lava.rotation.x = -Math.PI / 2; lava.position.y = -12; scene.add(lava);

    const count = E(cfg, 'platform', 'count', 16);
    const gap = E(cfg, 'platform', 'gap', 5.2);
    const moving = E(cfg, 'platform', 'moving', true);
    const platforms = [];
    let px = 0, pz = 0;
    for (let i = 0; i < count; i++) {
      const w2 = 3 + Math.random() * 2;
      const plat = new THREE.Mesh(new THREE.BoxGeometry(w2, 0.6, w2),
        new THREE.MeshStandardMaterial({ color: asColor(Ei(cfg, 'platform', i + 1, 'color', 'random'), randColor()), roughness: 0.8 }));
      plat.position.set(px, Math.sin(i * 0.9) * 1.2, pz);
      plat.castShadow = plat.receiveShadow = true;
      plat.userData = { moving: moving && i > 2 && i % 3 === 0, phase: i, baseX: px };
      scene.add(plat); platforms.push(plat);
      const ang = (Math.random() - 0.5) * 1.1;
      px += Math.cos(ang) * gap; pz += Math.sin(ang) * gap;
    }
    const finish = new THREE.Mesh(new THREE.BoxGeometry(5, 0.6, 5),
      new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.6, roughness: 0.3 }));
    finish.position.set(px, 0, pz); finish.receiveShadow = true;
    scene.add(finish); platforms.push(finish);

    const eq = equip(cfg);
    const player = makeAvatar(asColor(E(cfg, 'player', 'color', null), 0xef4444), eq.weaponColor);
    player.position.set(0, 1, 0);
    scene.add(player);
    const speed = E(cfg, 'player', 'speed', 8) + eq.speed;
    const jump = E(cfg, 'player', 'jump', 10) + eq.jump;
    const gravity = cfg.special.gravity !== undefined ? cfg.special.gravity : 26;
    if (eq.items.length) console.log('equipped: ' + eq.items.join(', ') + ' — jetpack/wings/boots help a lot here!');
    let vy = 0, grounded = false, checkpoint = new THREE.Vector3(0, 1, 0), deaths = 0, done = false, t = 0;
    console.log('obby: ' + count + ' platforms to the gold one. Space to jump. Don\'t touch the ' +
      (lavaColor === 0xff3300 ? 'lava' : 'floor') + '!');

    return (dt) => {
      if (done) return;
      t += dt;
      for (const plat of platforms) {
        if (plat.userData && plat.userData.moving)
          plat.position.x = plat.userData.baseX + Math.sin(t * 1.4 + plat.userData.phase) * 2.4;
      }
      let dx = 0, dz = 0;
      if (keys.KeyW || keys.ArrowUp) dz += 1;
      if (keys.KeyS || keys.ArrowDown) dz -= 1;
      if (keys.KeyA || keys.ArrowLeft) dx += 1;
      if (keys.KeyD || keys.ArrowRight) dx -= 1;
      // move in camera-relative course direction (course goes +x-ish)
      const len = Math.hypot(dx, dz) || 1;
      player.position.x += dz / len * speed * dt;
      player.position.z += -dx / len * speed * dt;
      if (dx || dz) player.rotation.y = Math.atan2(dz, -dx);
      if (keys.Space && grounded) { vy = jump; grounded = false; }
      vy -= gravity * dt;
      player.position.y += vy * dt;
      grounded = false;
      for (const plat of platforms) {
        const hw = plat.geometry.parameters.width / 2 + 0.3;
        if (Math.abs(player.position.x - plat.position.x) < hw &&
            Math.abs(player.position.z - plat.position.z) < hw) {
          const top = plat.position.y + 0.3;
          if (player.position.y <= top + 0.05 && player.position.y > top - 1 && vy <= 0) {
            player.position.y = top; vy = 0; grounded = true;
            if (plat === finish && !done) { done = true; banner('🏆 OBBY COMPLETE!', deaths + ' falls'); }
            else if (platforms.indexOf(plat) % 4 === 0) checkpoint.copy(player.position);
          }
        }
      }
      if (player.position.y < -10) {
        deaths++;
        console.warn('fell! respawning at checkpoint (fall #' + deaths + ')');
        player.position.copy(checkpoint).y += 1; vy = 0;
      }
      hud('🧗 platform ' + Math.max(0, platforms.findIndex(p =>
        Math.abs(player.position.x - p.position.x) < 3 && Math.abs(player.position.z - p.position.z) < 3) + 1) +
        '/' + (count + 1) + ' &nbsp; 💀 ' + deaths);
      followCam(player, dt, 6, 10);
    };
  }

  function modeShooter(cfg, world) {
    const eq = equip(cfg);
    const player = makeAvatar(asColor(E(cfg, 'player', 'color', null), 0x22c55e), eq.weaponColor || 0xffe14d);
    scene.add(player);
    const speed = E(cfg, 'player', 'speed', 11) + eq.speed;
    let hp = E(cfg, 'player', 'health', 5) + eq.health;
    const bSpeed = E(cfg, 'bullet', 'speed', 30);
    const eSpeed = E(cfg, 'enemy', 'speed', 3.5);
    const hard = cfg.special.difficulty === 'hard' || cfg.special.difficulty === true;
    const enemyHP = E(cfg, 'enemy', 'health', 1 + (hard ? 1 : 0));
    const dmg = 1 + eq.damage + E(cfg, 'bullet', 'damage', E(cfg, 'player', 'damage', 0));
    const fireRate = E(cfg, 'bullet', 'range', 4) + eq.range;
    const winAt = cfg.special.win || 20;
    const enemies = [], bullets = [];
    let score = 0, done = false, shootCd = 0, spawnCd = 0;
    console.log('shooter: SPACE to shoot, WASD to move. Defeat ' + winAt + ' enemies! (your damage: ' + dmg + ', enemy hp: ' + enemyHP + ')');
    if (eq.items.length) console.log('equipped: ' + eq.items.join(', ') + ' — weapons add damage, guns/bows add fire rate.');

    const spawnEnemy = () => {
      const e = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0),
        new THREE.MeshStandardMaterial({ color: asColor(E(cfg, 'enemy', 'color', null), 0xef2244), roughness: 0.4 }));
      const a = Math.random() * Math.PI * 2;
      e.position.set(Math.cos(a) * world.arena * 0.9, 1, Math.sin(a) * world.arena * 0.9);
      e.castShadow = true; e.userData.hp = enemyHP;
      scene.add(e); enemies.push(e);
    };

    return (dt) => {
      if (done) return;
      shootCd -= dt; spawnCd -= dt;
      if (spawnCd <= 0) { spawnEnemy(); spawnCd = Math.max(0.4, 1.6 - score * 0.04); }
      let dx = 0, dz = 0;
      if (keys.KeyW || keys.ArrowUp) dz -= 1;
      if (keys.KeyS || keys.ArrowDown) dz += 1;
      if (keys.KeyA || keys.ArrowLeft) dx -= 1;
      if (keys.KeyD || keys.ArrowRight) dx += 1;
      const len = Math.hypot(dx, dz) || 1;
      player.position.x += dx / len * speed * dt;
      player.position.z += dz / len * speed * dt;
      if (dx || dz) player.rotation.y = Math.atan2(dx, dz);
      if (keys.Space && shootCd <= 0) {
        shootCd = 1 / Math.max(1, fireRate);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8),
          new THREE.MeshBasicMaterial({ color: asColor(E(cfg, 'bullet', 'color', null), 0xffe14d) }));
        b.position.copy(player.position).y = 1.4;
        b.userData.v = new THREE.Vector3(Math.sin(player.rotation.y), 0, Math.cos(player.rotation.y)).multiplyScalar(bSpeed);
        scene.add(b); bullets.push(b);
      }
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.position.addScaledVector(b.userData.v, dt);
        if (b.position.length() > world.arena * 1.4) { scene.remove(b); bullets.splice(i, 1); continue; }
        for (let j = enemies.length - 1; j >= 0; j--) {
          if (b.position.distanceTo(enemies[j].position) < 1.3) {
            scene.remove(b); bullets.splice(i, 1);
            enemies[j].userData.hp -= dmg;
            if (enemies[j].userData.hp <= 0) {
              scene.remove(enemies[j]); enemies.splice(j, 1); score++;
              console.log('enemy down! ' + score + '/' + winAt);
              if (score >= winAt) { done = true; banner('🏆 VICTORY!', score + ' enemies defeated'); }
            } else enemies[j].material.emissive = new THREE.Color(0x662222);
            break;
          }
        }
      }
      for (const e of enemies) {
        e.rotation.y += dt * 2;
        const d = new THREE.Vector3().subVectors(player.position, e.position); d.y = 0;
        e.position.addScaledVector(d.normalize(), eSpeed * dt);
        if (d.length() < 1.2) {
          hp--; e.position.addScaledVector(d.normalize(), -8);
          console.warn('hit! hp = ' + hp);
          if (hp <= 0 && !done) { done = true; banner('💀 GAME OVER', 'Score: ' + score); }
        }
      }
      hud('🎯 ' + score + '/' + winAt + ' &nbsp; ❤️ ' + Math.max(0, hp));
      followCam(player, dt, 9, 13);
    };
  }

  function modeSoccer(cfg, world) {
    const half = world.arena * 0.75;
    const eq = equip(cfg);
    const twoP = !!cfg.special.multiplayer;
    const player = makeAvatar(asColor(E(cfg, 'player', 'color', null), 0x3b82f6));
    player.position.set(-6, 0, 0); scene.add(player);
    const ai = makeAvatar(asColor(twoP ? Ei(cfg, 'player', 2, 'color', 0xef2244) : E(cfg, 'ai', 'color', null), 0xef2244));
    ai.position.set(6, 0, 0); scene.add(ai);
    if (twoP) console.log('multiplayer ON: P1 (blue) = WASD, P2 (red) = arrow keys. Same keyboard 1v1! True online needs a game server.');
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12),
      new THREE.MeshStandardMaterial({ color: asColor(E(cfg, 'ball', 'color', null), 0xffffff), roughness: 0.4 }));
    ball.position.y = 0.6; ball.castShadow = true; scene.add(ball);
    const ballV = new THREE.Vector3();
    const mkGoal = (x) => {
      const gp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3, 8),
        new THREE.MeshStandardMaterial({ color: 0xf5f5f5, transparent: true, opacity: 0.55 }));
      gp.position.set(x, 1.5, 0); scene.add(gp);
    };
    mkGoal(-half); mkGoal(half);
    const speed = E(cfg, 'player', 'speed', 11) + eq.speed;
    const aiSpd = E(cfg, 'ai', 'speed', 8.5);
    const kick = E(cfg, 'ball', 'speed', 18);
    const winAt = cfg.special.win || 3;
    let sp = 0, sa = 0, done = false;
    console.log('soccer: first to ' + winAt + '! Run into the ball to kick it toward the far goal.');

    const reset = () => { ball.position.set(0, 0.6, 0); ballV.set(0, 0, 0); player.position.set(-6, 0, 0); ai.position.set(6, 0, 0); };

    return (dt) => {
      if (done) return;
      const rd = twoP
        ? { up: keys.KeyW, down: keys.KeyS, left: keys.KeyA, right: keys.KeyD }
        : { up: keys.KeyW || keys.ArrowUp, down: keys.KeyS || keys.ArrowDown, left: keys.KeyA || keys.ArrowLeft, right: keys.KeyD || keys.ArrowRight };
      let dx = 0, dz = 0;
      if (rd.up) dz -= 1; if (rd.down) dz += 1; if (rd.left) dx -= 1; if (rd.right) dx += 1;
      const len = Math.hypot(dx, dz) || 1;
      player.position.x += dx / len * speed * dt;
      player.position.z += dz / len * speed * dt;
      if (dx || dz) player.rotation.y = Math.atan2(dx, dz);
      if (twoP) {
        // P2 controls the red team with arrow keys
        let ex = 0, ez = 0;
        if (keys.ArrowUp) ez -= 1; if (keys.ArrowDown) ez += 1; if (keys.ArrowLeft) ex -= 1; if (keys.ArrowRight) ex += 1;
        const el = Math.hypot(ex, ez) || 1;
        ai.position.x += ex / el * speed * dt;
        ai.position.z += ez / el * speed * dt;
        if (ex || ez) ai.rotation.y = Math.atan2(ex, ez);
      } else {
        // AI chases ball
        const ad = new THREE.Vector3().subVectors(ball.position, ai.position); ad.y = 0;
        ai.position.addScaledVector(ad.normalize(), aiSpd * dt);
        ai.rotation.y = Math.atan2(ad.x, ad.z);
      }
      for (const [who, dir] of [[player, 1], [ai, -1]]) {
        const d = new THREE.Vector3().subVectors(ball.position, who.position); d.y = 0;
        if (d.length() < 1.3) {
          const to = new THREE.Vector3(dir * half - ball.position.x, 0, -ball.position.z * 0.4).normalize();
          ballV.copy(to.multiplyScalar(kick)); ballV.y = 4;
        }
      }
      ballV.y -= 22 * dt;
      ball.position.addScaledVector(ballV, dt);
      if (ball.position.y < 0.6) { ball.position.y = 0.6; ballV.y = Math.abs(ballV.y) * 0.5; }
      ballV.x *= (1 - 0.5 * dt); ballV.z *= (1 - 0.5 * dt);
      ball.rotation.x += ballV.z * dt; ball.rotation.z -= ballV.x * dt;
      if (Math.abs(ball.position.z) > half * 0.8) ballV.z = -ballV.z;
      if (ball.position.x > half && Math.abs(ball.position.z) < 4) {
        sp++; console.log('GOAL! you ' + sp + ' - ' + sa + ' ai'); reset();
        if (sp >= winAt) { done = true; banner('🏆 YOU WIN ' + sp + '–' + sa + '!'); }
      } else if (ball.position.x < -half && Math.abs(ball.position.z) < 4) {
        sa++; console.log('AI scores… you ' + sp + ' - ' + sa + ' ai'); reset();
        if (sa >= winAt) { done = true; banner('💀 AI WINS ' + sa + '–' + sp); }
      }
      hud('⚽ YOU ' + sp + ' — ' + sa + ' AI &nbsp; (first to ' + winAt + ')');
      followCam(player, dt, 10, 14);
    };
  }

  const MODES = {
    collector: modeCollector, collect: modeCollector, coins: modeCollector, adventure: modeCollector,
    racing: modeRacing, race: modeRacing, kart: modeRacing, driving: modeRacing, cargame: modeRacing,
    obby: modeObby, roblox: modeObby, obstacle: modeObby, parkour: modeObby, platformer: modeObby,
    shooter: modeShooter, shooting: modeShooter, survival: modeShooter, zombies: modeShooter,
    soccer: modeSoccer, football: modeSoccer, futbol: modeSoccer,
  };

  /* ================= entry point ================= */
  function run(src) {
    const cfg = parse(src);
    const modeName = cfg.game && MODES[cfg.game] ? cfg.game : (cfg.game ? null : 'collector');
    if (cfg.game && !MODES[cfg.game]) {
      console.warn('unknown game type "' + cfg.game + '" — using collector. Known: racing, obby (roblox-style), shooter, soccer, collector, platformer');
    }
    const world = makeWorld(cfg);
    const update = (MODES[modeName] || modeCollector)(cfg, world);

    document.getElementById('gmTitle').textContent =
      cfg.title || ('GameLang · ' + (modeName || 'collector'));
    console.log('GameLang understood ' + cfg.understood + ' setting(s)' +
      (cfg.ignored.length ? ' — ignored ' + cfg.ignored.length + ' line(s): ' + cfg.ignored.slice(0, 3).join(' | ') : ''));
    if (cfg.special.multiplayer && modeName !== 'racing')
      console.log('multiplayer: same-keyboard co-op is available in racing mode; true online play needs a game server.');

    let last = performance.now();
    (function loop(now) {
      requestAnimationFrame(loop);
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      update(dt);
      renderer.render(scene, camera);
    })(last);
  }

  return { run, parse };
})();
