/* =========================================================
   World Football 3D — economy, quests, store & navigation
   Coins (soft currency) + Gems (premium currency), career &
   daily quests, and a store with gem packs, rewarded ads,
   boosts and cosmetics.

   MONETIZATION NOTE: purchases and rewarded ads run in DEMO
   mode — no real money moves. To monetize for real, plug a
   payment provider into Economy.startPurchase() (e.g. Stripe
   Payment Links / your app store's billing SDK) and an ad
   network into Economy.startRewardedAd() (e.g. AdMob/AdSense
   rewarded ads), then grant the gems in their success
   callbacks exactly where the demo grant happens today.
   ========================================================= */

'use strict';

/* ================= screen navigation ================= */
const ALL_SCREENS = ['login', 'hub', 'menu', 'matchup', 'wcScreen', 'questsScreen', 'storeScreen', 'endScreen', 'dreamScreen'];
const CURBAR_ON = ['hub', 'questsScreen', 'storeScreen', 'wcScreen', 'matchup', 'dreamScreen'];

function showScreen(id){
  for (const s of ALL_SCREENS){
    const el = document.getElementById(s);
    if (el) el.classList.toggle('hidden', s !== id);
  }
  document.getElementById('curBar').classList.toggle('hidden', !CURBAR_ON.includes(id));
  if (CURBAR_ON.includes(id)) Economy.refreshBar();
  if (id === 'hub'){
    if (window.updateProfileChip) window.updateProfileChip();
    Economy.refreshQuestBadge();
  }
}

/* ================= modal ================= */
const Modal = (() => {
  const root = document.getElementById('modal');
  const title = document.getElementById('modalTitle');
  const body = document.getElementById('modalBody');
  const actions = document.getElementById('modalActions');
  function open(t, bodyHTML, acts){
    title.textContent = t;
    body.innerHTML = bodyHTML;
    actions.replaceChildren();
    for (const a of acts){
      const b = document.createElement('button');
      b.className = a.ghost ? 'ghost-btn' : 'p-btn' + (a.gem ? ' gem' : '');
      b.style.marginBottom = '0';
      b.textContent = a.label;
      b.onclick = () => { if (a.fn) a.fn(); if (a.closes !== false) close(); };
      actions.appendChild(b);
    }
    root.classList.remove('hidden');
  }
  function setBody(html){ body.innerHTML = html; }
  function setActions(acts){ actions.replaceChildren(); for (const a of acts){ const b = document.createElement('button'); b.className = a.ghost ? 'ghost-btn' : 'p-btn' + (a.gem ? ' gem' : ''); b.style.marginBottom = '0'; b.textContent = a.label; b.onclick = () => { if (a.fn) a.fn(); if (a.closes !== false) close(); }; actions.appendChild(b); } }
  function close(){ root.classList.add('hidden'); }
  return { open, close, setBody, setActions };
})();

/* ================= economy core ================= */
const Economy = (() => {
  const START_COINS = 200, START_GEMS = 10;
  let cachedPid = null, state = null;

  const QUEST_DEFS = [
    { id: 'd_play',  daily: true, emoji: '🗓️', name: 'Daily: Play a match',   desc: 'Finish any match today.',          event: 'match',    target: 1,  rc: 50,   rg: 0 },
    { id: 'd_goals', daily: true, emoji: '🎯', name: 'Daily: Score 2 goals',  desc: 'Score twice across today\'s games.', event: 'goal',   target: 2,  rc: 30,   rg: 2 },
    { id: 'd_win',   daily: true, emoji: '🔥', name: 'Daily: Win a match',    desc: 'Take all three points today.',     event: 'win',      target: 1,  rc: 75,   rg: 3 },
    { id: 'c_firstwin', emoji: '🥇', name: 'First Victory',   desc: 'Win your first match.',                 event: 'win',      target: 1,  rc: 100,  rg: 5 },
    { id: 'c_hattrick', emoji: '🎩', name: 'Hat-trick Hero',  desc: 'Score 3+ goals in a single match.',     event: 'hattrick', target: 1,  rc: 150,  rg: 10 },
    { id: 'c_play5',    emoji: '⚽', name: 'Getting Started', desc: 'Play 5 matches.',                       event: 'match',    target: 5,  rc: 200,  rg: 0 },
    { id: 'c_goals25',  emoji: '💥', name: 'Sharpshooter',    desc: 'Score 25 career goals.',                event: 'goal',     target: 25, rc: 300,  rg: 10 },
    { id: 'c_win10',    emoji: '🏅', name: 'Serial Winner',   desc: 'Win 10 matches.',                       event: 'win',      target: 10, rc: 500,  rg: 20 },
    { id: 'c_pens',     emoji: '🥅', name: 'Spot-kick King',  desc: 'Win a penalty shootout.',               event: 'pens_win', target: 1,  rc: 150,  rg: 10 },
    { id: 'c_wc',       emoji: '🏆', name: 'WORLD CHAMPION',  desc: 'Win the World Cup.',                    event: 'wc_win',   target: 1,  rc: 1000, rg: 100 },
  ];

  const GEM_PACKS = [
    { id: 'p1', gems: 100,  price: '$0.99',  emoji: '💎' },
    { id: 'p2', gems: 550,  price: '$4.99',  emoji: '💎💎' },
    { id: 'p3', gems: 1200, price: '$9.99',  emoji: '💰' },
    { id: 'p4', gems: 3000, price: '$19.99', emoji: '🤑' },
  ];

  const BOOSTS = [
    { id: 'teamTalk',    emoji: '📣', name: 'Team Talk',    desc: '+3 OVR for your whole team, next match.',  coins: 300 },
    { id: 'rocketBoots', emoji: '🚀', name: 'Rocket Boots', desc: '+12% speed for your team, next match.',    coins: 250 },
    { id: 'precision',   emoji: '🎯', name: 'Precision',    desc: 'Tighter shooting accuracy, next match.',   coins: 250 },
  ];
  const COSMETICS = [
    { id: 'goldenBall', emoji: '🥇', name: 'Golden Ball',   desc: 'Play every match with a 24-karat ball.',   gems: 40 },
    { id: 'fireworks',  emoji: '🎆', name: 'Mega Fireworks', desc: 'Double confetti and bigger goal parties.', gems: 30 },
  ];

  function today(){ return new Date().toISOString().slice(0, 10); }
  function pid(){ const p = window.Auth && Auth.current(); return p ? p.sub : 'anon'; }
  function key(){ return 'wf3d_eco_' + pid(); }

  function fresh(){
    return { coins: START_COINS, gems: START_GEMS,
      inv: { teamTalk: 0, rocketBoots: 0, precision: 0, goldenBall: false, fireworks: false },
      quests: {} };
  }
  function get(){
    if (state && cachedPid === pid()) return state;
    cachedPid = pid();
    try { state = JSON.parse(localStorage.getItem(key())) || fresh(); }
    catch (e) { state = fresh(); }
    for (const k of Object.keys(fresh().inv)) if (!(k in state.inv)) state.inv[k] = fresh().inv[k];
    return state;
  }
  function save(){ try { localStorage.setItem(key(), JSON.stringify(state)); } catch (e) {} }

  function qs(id){
    const s = get();
    if (!s.quests[id]) s.quests[id] = { n: 0, claimed: false, date: today() };
    const def = QUEST_DEFS.find(d => d.id === id);
    if (def && def.daily && s.quests[id].date !== today()){
      s.quests[id] = { n: 0, claimed: false, date: today() };
    }
    return s.quests[id];
  }

  /* ---- wallet ---- */
  function addCoins(n){ get().coins += n; save(); refreshBar(); }
  function addGems(n){ get().gems += n; save(); refreshBar(); }
  function trySpendCoins(n){ const s = get(); if (s.coins < n) return false; s.coins -= n; save(); refreshBar(); return true; }
  function trySpendGems(n){ const s = get(); if (s.gems < n) return false; s.gems -= n; save(); refreshBar(); return true; }

  function refreshBar(){
    document.getElementById('coinAmt').textContent = get().coins.toLocaleString();
    document.getElementById('gemAmt').textContent = get().gems.toLocaleString();
  }
  function refreshQuestBadge(){
    const any = QUEST_DEFS.some(d => { const q = qs(d.id); return q.n >= d.target && !q.claimed; });
    document.getElementById('questBadge').classList.toggle('hidden', !any);
  }

  /* ---- quest events (called from the match engine) ---- */
  function event(name, amount){
    const s = get();
    let changed = false;
    for (const d of QUEST_DEFS){
      if (d.event !== name) continue;
      const q = qs(d.id);
      if (q.claimed || q.n >= d.target) continue;
      q.n = Math.min(d.target, q.n + (amount || 1));
      changed = true;
    }
    if (changed) save();
  }

  /* ---- quests screen ---- */
  function renderQuests(){
    const list = document.getElementById('questList');
    list.replaceChildren();
    const daily = QUEST_DEFS.filter(d => d.daily), career = QUEST_DEFS.filter(d => !d.daily);
    const addSection = (label) => { const el = document.createElement('div'); el.className = 'sect-label'; el.textContent = label; list.appendChild(el); };
    const addQuest = (d) => {
      const q = qs(d.id);
      const done = q.n >= d.target;
      const item = document.createElement('div');
      item.className = 'p-item';
      const reward = `${d.rc ? '🪙 ' + d.rc : ''}${d.rc && d.rg ? ' + ' : ''}${d.rg ? '💎 ' + d.rg : ''}`;
      item.innerHTML = `<div class="pi-emoji">${d.emoji}</div>
        <div class="pi-body"><div class="pi-name">${d.name}</div>
        <div class="pi-desc">${d.desc} • Reward: ${reward}</div>
        <div class="pi-bar"><div class="pi-fill" style="width:${Math.min(100, q.n / d.target * 100)}%"></div></div></div>`;
      const btn = document.createElement('button');
      btn.className = 'p-btn' + (q.claimed ? ' done' : '');
      btn.textContent = q.claimed ? 'DONE ✓' : done ? 'CLAIM' : `${q.n}/${d.target}`;
      btn.disabled = q.claimed || !done;
      if (done && !q.claimed) btn.onclick = () => {
        q.claimed = true; save();
        addCoins(d.rc); addGems(d.rg);
        renderQuests(); refreshQuestBadge();
      };
      item.appendChild(btn);
      list.appendChild(item);
    };
    addSection('DAILY — resets every day');
    daily.forEach(addQuest);
    addSection('CAREER');
    career.forEach(addQuest);
  }

  /* ---- store ---- */
  function startPurchase(pack){
    // DEMO purchase flow. PRODUCTION: replace the confirm action with your
    // payment provider's checkout (Stripe, app-store billing, …) and call
    // addGems(pack.gems) in its verified success callback instead.
    Modal.open('Buy ' + pack.gems + ' Gems', `
      <div style="font-size:34px;">${pack.emoji}</div>
      ${pack.gems} 💎 for <b>${pack.price}</b><br>
      <span class="demo-tag">DEMO — no real payment is taken</span>`,
      [
        { label: 'CONFIRM ' + pack.price, gem: true, closes: false, fn: () => {
            addGems(pack.gems);
            Modal.setBody(`<div style="font-size:34px;">✅</div>${pack.gems} 💎 added to your wallet!`);
            Modal.setActions([{ label: 'NICE', fn: () => renderStore() }]);
          } },
        { label: 'Cancel', ghost: true },
      ]);
  }

  let adBusy = false;
  function startRewardedAd(){
    // DEMO rewarded ad. PRODUCTION: trigger your ad network's rewarded ad
    // here and call addGems(10) in its "ad completed" callback.
    if (adBusy) return;
    adBusy = true;
    let t = 5;
    Modal.open('Advertisement', `
      <div style="font-size:34px;">📺</div>
      <i>Imagine a very persuasive ad here…</i>
      <div id="adTimer">${t}</div>
      <span class="demo-tag">DEMO — simulated rewarded ad</span>`, []);
    const iv = setInterval(() => {
      t--;
      const el = document.getElementById('adTimer');
      if (el) el.textContent = t;
      if (t <= 0){
        clearInterval(iv);
        adBusy = false;
        Modal.setBody(`<div style="font-size:34px;">🎁</div>Thanks for watching!`);
        Modal.setActions([{ label: 'CLAIM +10 💎', gem: true, fn: () => { addGems(10); renderStore(); } }]);
      }
    }, 1000);
  }

  function renderStore(){
    const list = document.getElementById('storeList');
    const s = get();
    list.replaceChildren();
    const addSection = (label) => { const el = document.createElement('div'); el.className = 'sect-label'; el.textContent = label; list.appendChild(el); };
    const addItem = (emoji, name, desc, btnLabel, opts) => {
      const item = document.createElement('div');
      item.className = 'p-item';
      item.innerHTML = `<div class="pi-emoji">${emoji}</div>
        <div class="pi-body"><div class="pi-name">${name}</div><div class="pi-desc">${desc}</div></div>`;
      const btn = document.createElement('button');
      btn.className = 'p-btn' + (opts && opts.gem ? ' gem' : '') + (opts && opts.done ? ' done' : '');
      btn.textContent = btnLabel;
      if (opts && opts.disabled) btn.disabled = true;
      if (opts && opts.fn) btn.onclick = opts.fn;
      item.appendChild(btn);
      list.appendChild(item);
    };

    addSection('FREE GEMS');
    addItem('📺', 'Watch an ad', 'A 5-second (pretend) ad. Instant +10 💎.', '+10 💎', { gem: true, fn: startRewardedAd });

    addSection('GEM PACKS — in-app purchase (demo)');
    for (const p of GEM_PACKS)
      addItem(p.emoji, p.gems + ' Gems', 'Instant delivery to your wallet.', p.price, { gem: true, fn: () => startPurchase(p) });

    addSection('EXCHANGE');
    addItem('🔁', 'Gems → Coins', 'Convert 5 💎 into 500 🪙.', '5 💎', { gem: true, fn: () => {
      if (trySpendGems(5)){ addCoins(500); renderStore(); }
      else Modal.open('Not enough gems', 'You need 5 💎 for this exchange.', [{ label: 'OK' }]);
    } });

    addSection('MATCH BOOSTS — one match each');
    for (const b of BOOSTS)
      addItem(b.emoji, `${b.name} (owned: ${s.inv[b.id]})`, b.desc, '🪙 ' + b.coins, { fn: () => {
        if (trySpendCoins(b.coins)){ s.inv[b.id]++; save(); renderStore(); }
        else Modal.open('Not enough coins', 'Play matches and finish quests to earn more 🪙.', [{ label: 'OK' }]);
      } });

    addSection('GOLDEN GEAR — permanent');
    for (const c of COSMETICS){
      const owned = s.inv[c.id];
      addItem(c.emoji, c.name, c.desc, owned ? 'OWNED ✓' : '💎 ' + c.gems, {
        gem: !owned, done: owned, disabled: owned,
        fn: owned ? null : () => {
          if (trySpendGems(c.gems)){ s.inv[c.id] = true; save(); renderStore(); }
          else Modal.open('Not enough gems', 'Grab gems from quests, ads or the store.', [{ label: 'OK' }]);
        } });
    }
  }

  /* ---- match boosts (used by game.js) ---- */
  let selectedBoosts = {};
  function renderBoostRow(){
    const row = document.getElementById('boostRow');
    row.replaceChildren();
    selectedBoosts = {};
    const s = get();
    const owned = BOOSTS.filter(b => s.inv[b.id] > 0);
    if (!owned.length) return;
    const lbl = document.createElement('span'); lbl.className = 'lbl'; lbl.textContent = 'BOOSTS';
    row.appendChild(lbl);
    for (const b of owned){
      const btn = document.createElement('button');
      btn.textContent = `${b.emoji} ${b.name} ×${s.inv[b.id]}`;
      btn.onclick = () => { selectedBoosts[b.id] = !selectedBoosts[b.id]; btn.classList.toggle('active', selectedBoosts[b.id]); };
      row.appendChild(btn);
    }
    const note = document.createElement('div'); note.className = 'opt-note';
    note.textContent = 'Selected boosts are consumed at kick off.';
    row.appendChild(note);
  }
  function consumeSelectedBoosts(){
    const s = get(), applied = {};
    for (const id of Object.keys(selectedBoosts)){
      if (selectedBoosts[id] && s.inv[id] > 0){ s.inv[id]--; applied[id] = true; }
    }
    selectedBoosts = {};
    save();
    return applied;
  }
  function inventory(){ return get().inv; }

  return { get, addCoins, addGems, trySpendCoins, trySpendGems, refreshBar, refreshQuestBadge,
           event, renderQuests, renderStore, renderBoostRow, consumeSelectedBoosts, inventory,
           startRewardedAd };
})();

window.Economy = Economy;

/* ================= hub & panel wiring ================= */
(() => {
  document.getElementById('tileQuick').onclick = () => window.enterMode('quick');
  document.getElementById('tilePens').onclick = () => window.enterMode('pens');
  document.getElementById('tileWC').onclick = () => {
    if (window.WorldCup && WorldCup.active()){ WorldCup.render(); showScreen('wcScreen'); }
    else window.enterMode('wc');
  };
  document.getElementById('tileDream').onclick = () => window.DreamSquad.open();
  document.getElementById('tileQuests').onclick = () => { Economy.renderQuests(); showScreen('questsScreen'); };
  document.getElementById('tileStore').onclick = () => { Economy.renderStore(); showScreen('storeScreen'); };
  document.getElementById('gemPlus').onclick = () => { Economy.renderStore(); showScreen('storeScreen'); };
  for (const b of document.querySelectorAll('.back-x')) b.onclick = () => showScreen(b.dataset.back);
})();
