/* =========================================================
   World Football 3D — Dream Squad
   Ultimate-Team-style card collection: buy packs with coins
   or gems, pull bronze/silver/gold/Icon player cards, and an
   auto-built best XI you can take into real matches.
   All cards are procedurally generated players — no real
   player likenesses. Collection persists per profile.
   ========================================================= */

'use strict';

const DreamSquad = (() => {
  const ROLE_SLOTS = ['GK', 'RB', 'CB', 'CB', 'LB', 'CM', 'CM', 'CAM', 'RW', 'ST', 'LW'];
  const PACKS = [
    { id: 'bronze', name: 'Bronze Pack', emoji: '🥉', coins: 400,  band: [52, 70], iconChance: 0 },
    { id: 'silver', name: 'Silver Pack', emoji: '🥈', coins: 1200, band: [64, 81], iconChance: 0.02 },
    { id: 'gold',   name: 'Gold Pack',   emoji: '🥇', gems: 25,    band: [74, 89], iconChance: 0.07 },
  ];

  let cachedPid = null, state = null;
  function pid(){ const p = window.Auth && Auth.current(); return p ? p.sub : 'anon'; }
  function key(){ return 'wf3d_dream_' + pid(); }
  function load(){
    if (state && cachedPid === pid()) return state;
    cachedPid = pid();
    try { state = JSON.parse(localStorage.getItem(key())) || null; } catch (e) { state = null; }
    if (!state) state = { cards: [], nextId: 1, opened: 0 };
    return state;
  }
  function save(){ try { localStorage.setItem(key(), JSON.stringify(state)); } catch (e) {} }

  function rarityOf(ovr, isIcon){ return isIcon ? 'icon' : ovr >= 80 ? 'gold' : ovr >= 68 ? 'silver' : 'bronze'; }
  function clampR(v){ return Math.max(40, Math.min(99, Math.round(v))); }

  function makeCard(band, iconChance, forceRole){
    const s = load();
    const isIcon = Math.random() < iconChance;
    // countries near the target band produce most cards; icons come from anywhere
    let country;
    for (let tries = 0; tries < 12; tries++){
      country = COUNTRIES[(Math.random() * COUNTRIES.length) | 0];
      if (isIcon || Math.abs(country.rating - (band[0] + band[1]) / 2) < 14) break;
    }
    const squad = generateSquad(country);
    const pool = forceRole ? squad.filter(p => p.role === forceRole) : squad;
    const src = pool[(Math.random() * pool.length) | 0] || squad[0];
    const ovr = isIcon
      ? clampR(88 + Math.random() * 8)
      : clampR(band[0] + Math.random() * (band[1] - band[0]));
    const card = {
      id: s.nextId++,
      cid: country.id,
      name: src.name,
      role: forceRole || src.role,
      ovr,
      pace: clampR(ovr + (Math.random() * 10 - 5)),
      skill: clampR(ovr + (Math.random() * 10 - 5)),
      rarity: rarityOf(ovr, isIcon),
    };
    s.cards.push(card);
    return card;
  }

  function grantStarters(){
    const s = load();
    if (s.cards.length) return false;
    for (const role of ROLE_SLOTS) makeCard([56, 64], 0, role);
    save();
    return true;
  }

  function openPack(pack){
    const paid = pack.gems ? Economy.trySpendGems(pack.gems) : Economy.trySpendCoins(pack.coins);
    if (!paid) return null;
    const s = load();
    const cards = [makeCard(pack.band, pack.iconChance), makeCard(pack.band, pack.iconChance), makeCard(pack.band, pack.iconChance)];
    if (pack.id === 'gold' && !cards.some(c => c.ovr >= 80)){
      // gold packs guarantee at least one 80+ card
      s.cards.pop();
      cards[2] = makeCard([80, 89], pack.iconChance);
    }
    s.opened++;
    save();
    return cards;
  }

  /* ---- best XI ---- */
  function bestXI(){
    const s = load();
    const used = new Set();
    const xi = [];
    for (const role of ROLE_SLOTS){
      let best = null;
      for (const c of s.cards)
        if (!used.has(c.id) && c.role === role && (!best || c.ovr > best.ovr)) best = c;
      xi.push({ role, card: best, oop: false });
      if (best) used.add(best.id);
    }
    // fill empty slots with the best remaining cards, played out of position
    for (const slot of xi){
      if (slot.card) continue;
      let best = null;
      for (const c of s.cards) if (!used.has(c.id) && (!best || c.ovr > best.ovr)) best = c;
      if (best){ slot.card = best; slot.oop = true; used.add(best.id); }
    }
    return xi;
  }
  function teamOVR(){
    const xi = bestXI().filter(s => s.card);
    if (!xi.length) return 0;
    return Math.round(xi.reduce((n, s) => n + s.card.ovr - (s.oop ? 4 : 0), 0) / xi.length);
  }

  function teamObject(){
    const xi = bestXI();
    const customSquad = xi.map((slot, i) => {
      const c = slot.card;
      return c ? {
        name: c.name, role: slot.role, number: i + 1,
        ovr: Math.max(40, c.ovr - (slot.oop ? 4 : 0)),
        pace: c.pace, skill: Math.max(40, c.skill - (slot.oop ? 4 : 0)),
        starter: true,
      } : { name: 'Youth Player', role: slot.role, number: i + 1, ovr: 50, pace: 50, skill: 50, starter: true };
    });
    return {
      id: -1, name: 'Dream Squad', flag: '🃏', code3: 'DSQ',
      rating: teamOVR() || 50, kit1: 0x7b2ff7, kit2: 0x14082e,
      pool: 'anglo', confed: 'DREAM', customSquad,
    };
  }

  /* ---- UI ---- */
  function cardHTML(c, opts){
    const flag = COUNTRIES[c.cid] ? COUNTRIES[c.cid].flag : '⚽';
    return `<div class="pcard ${c.rarity}">
      ${opts && opts.xi ? '<div class="xi-badge">XI</div>' : ''}
      ${opts && opts.oop ? '<div class="oop-badge">OOP</div>' : ''}
      <div class="pc-ovr">${c.ovr}</div><div class="pc-role">${c.role}</div>
      <div class="pc-flag2">${flag}</div><div class="pc-nm">${c.name}</div>
    </div>`;
  }

  function render(){
    const s = load();
    const header = document.getElementById('dsHeader');
    header.innerHTML = `<div class="ds-ovr">SQUAD OVR ★ ${teamOVR()}</div>
      <div class="ds-sub">${s.cards.length} cards collected • ${s.opened} packs opened</div>`;

    const packsRow = document.getElementById('dsPacks');
    packsRow.replaceChildren();
    const play = document.createElement('button');
    play.className = 'p-btn'; play.style.marginBottom = '0';
    play.textContent = '⚽ PLAY MATCH';
    play.onclick = () => window.enterMode('dreamOpp');
    packsRow.appendChild(play);
    for (const p of PACKS){
      const b = document.createElement('button');
      b.textContent = `${p.emoji} ${p.name} — ${p.gems ? p.gems + ' 💎' : p.coins + ' 🪙'}`;
      b.onclick = () => {
        const cards = openPack(p);
        if (cards) showPackReveal(p, cards);
        else Modal.open('Not enough ' + (p.gems ? 'gems' : 'coins'),
          'Earn more from matches and quests — or hit the store.', [{ label: 'OK' }]);
      };
      packsRow.appendChild(b);
    }

    const grid = document.getElementById('dsGrid');
    const xi = bestXI();
    const xiIds = new Map(xi.filter(sl => sl.card).map(sl => [sl.card.id, sl.oop]));
    const sorted = [...s.cards].sort((a, b) =>
      (xiIds.has(b.id) ? 1 : 0) - (xiIds.has(a.id) ? 1 : 0) || b.ovr - a.ovr);
    grid.innerHTML = sorted.map(c => cardHTML(c, { xi: xiIds.has(c.id), oop: xiIds.get(c.id) })).join('');
  }

  function showPackReveal(pack, cards){
    document.getElementById('packTitle').textContent = pack.emoji + ' ' + pack.name.toUpperCase() + ' OPENED!';
    document.getElementById('packCards').innerHTML = cards.map(c => cardHTML(c)).join('');
    document.getElementById('packOverlay').classList.remove('hidden');
    if (cards.some(c => c.rarity === 'icon')) AudioFX.cheer();
    else AudioFX.whistle(false);
  }

  function open(){
    if (grantStarters())
      setTimeout(() => Modal.open('Welcome to Dream Squad!',
        'Here\'s a starter squad of 11 bronze cards.<br>Open packs to pull better players — and hunt the <b>Icons</b> ★', [{ label: 'LET\'S GO' }]), 300);
    render();
    showScreen('dreamScreen');
  }

  return { open, render, teamObject, bestXI, teamOVR, PACKS };
})();
window.DreamSquad = DreamSquad;

document.getElementById('packCloseBtn').onclick = () => {
  document.getElementById('packOverlay').classList.add('hidden');
  DreamSquad.render();
  Economy.refreshBar();
};
