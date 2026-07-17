/* =========================================================
   World Football 3D — World Cup mode
   32-team tournament: 8 groups of 4 (seeded pots), then a
   R16 → QF → SF → Final knockout bracket. The user plays
   their own country's matches; every other fixture is
   simulated from team ratings. State persists per profile.
   ========================================================= */

'use strict';

const WorldCup = (() => {
  let cachedPid = null, state = null;

  function pid(){ const p = window.Auth && Auth.current(); return p ? p.sub : 'anon'; }
  function key(){ return 'wf3d_wc_' + pid(); }
  function load(){
    if (state && cachedPid === pid()) return state;
    cachedPid = pid();
    try { state = JSON.parse(localStorage.getItem(key())); } catch (e) { state = null; }
    return state;
  }
  function save(){ try { localStorage.setItem(key(), JSON.stringify(state)); } catch (e) {} }
  function clear(){ state = null; try { localStorage.removeItem(key()); } catch (e) {} }
  function active(){ const s = load(); return !!(s && s.stage !== 'done'); }

  const C = (id) => COUNTRIES[id];
  const label = (id) => `${C(id).flag} ${C(id).name}`;
  const FIXTURES = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  const STAGE_NAMES = { group: 'GROUP STAGE', r16: 'ROUND OF 16', qf: 'QUARTER-FINALS', sf: 'SEMI-FINALS', final: 'THE FINAL', done: 'TOURNAMENT OVER' };
  const ROUND_ORDER = ['r16', 'qf', 'sf', 'final'];

  /* ---- simulation ---- */
  function pois(lambda){
    const L = Math.exp(-lambda);
    let k = 0, p = 1;
    do { k++; p *= Math.random(); } while (p > L);
    return k - 1;
  }
  function simScore(ra, rb){
    const d = (ra - rb) * 0.055;
    return [pois(Math.max(0.15, 1.35 + d)), pois(Math.max(0.15, 1.35 - d))];
  }
  function simPens(ra, rb){ return Math.random() < 0.5 + (ra - rb) * 0.008; } // true = a wins

  /* ---- create ---- */
  function create(userId){
    // 32-team field: the user + the 31 highest-rated other nations,
    // drawn into groups from 4 seeded pots of 8.
    const others = COUNTRIES.filter(c => c.id !== userId).slice(0, 31).map(c => c.id);
    const field = [userId, ...others];
    field.sort((a, b) => C(b).rating - C(a).rating);
    const pots = [field.slice(0, 8), field.slice(8, 16), field.slice(16, 24), field.slice(24, 32)];
    for (const pot of pots) pot.sort(() => Math.random() - 0.5);
    const groups = [];
    for (let g = 0; g < 8; g++) groups.push({ teams: [pots[0][g], pots[1][g], pots[2][g], pots[3][g]], results: [] });
    state = { user: userId, stage: 'group', md: 0, groups, bracket: { r16: [], qf: [], sf: [], final: [] }, champion: null, userAlive: true, rewarded: false };
    save();
  }

  /* ---- group helpers ---- */
  function userGroupIdx(){ return state.groups.findIndex(g => g.teams.includes(state.user)); }
  function table(group){
    const rows = group.teams.map(id => ({ id, pts: 0, gd: 0, gf: 0 }));
    for (const [a, b, ga, gb] of group.results){
      const ra = rows.find(r => r.id === a), rb = rows.find(r => r.id === b);
      ra.gf += ga; rb.gf += gb; ra.gd += ga - gb; rb.gd += gb - ga;
      if (ga > gb) ra.pts += 3; else if (gb > ga) rb.pts += 3; else { ra.pts++; rb.pts++; }
    }
    return rows.sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || C(y.id).rating - C(x.id).rating);
  }

  function userNextFixture(){
    if (!state || !state.userAlive) return null;
    if (state.stage === 'group'){
      const g = state.groups[userGroupIdx()];
      for (const [i, j] of FIXTURES[state.md]){
        const a = g.teams[i], b = g.teams[j];
        if (a === state.user || b === state.user) return { opp: a === state.user ? b : a, knockout: false };
      }
      return null;
    }
    if (state.stage === 'done') return null;
    const tie = state.bracket[state.stage].find(t => (t.a === state.user || t.b === state.user) && t.winner == null);
    return tie ? { opp: tie.a === state.user ? tie.b : tie.a, knockout: true } : null;
  }

  /* ---- advancing rounds ---- */
  function simulateGroupMatchday(md, skipUser){
    for (const g of state.groups){
      for (const [i, j] of FIXTURES[md]){
        const a = g.teams[i], b = g.teams[j];
        if (skipUser && (a === state.user || b === state.user)) continue;
        const [ga, gb] = simScore(C(a).rating, C(b).rating);
        g.results.push([a, b, ga, gb]);
      }
    }
  }
  function buildR16(){
    const q = state.groups.map(g => table(g).slice(0, 2).map(r => r.id)); // [ [1st,2nd] x8 ]
    const pair = (w, ru) => ({ a: q[w][0], b: q[ru][1], ga: null, gb: null, winner: null, pens: null });
    state.bracket.r16 = [pair(0, 1), pair(2, 3), pair(4, 5), pair(6, 7), pair(1, 0), pair(3, 2), pair(5, 4), pair(7, 6)];
    state.stage = 'r16';
    state.userAlive = q.some(pairq => pairq.includes(state.user));
  }
  function simulateTie(t){
    let [ga, gb] = simScore(C(t.a).rating, C(t.b).rating);
    t.ga = ga; t.gb = gb;
    if (ga === gb){ t.pens = simPens(C(t.a).rating, C(t.b).rating) ? 'a' : 'b'; }
    t.winner = (ga > gb || t.pens === 'a') ? t.a : t.b;
  }
  function advanceRound(){
    const cur = state.stage;
    const winners = state.bracket[cur].map(t => t.winner);
    const idx = ROUND_ORDER.indexOf(cur);
    if (cur === 'final'){
      state.champion = winners[0];
      state.stage = 'done';
      if (state.champion === state.user && !state.rewarded){
        state.rewarded = true;
        Economy.event('wc_win');
        Economy.addCoins(750);
        Economy.addGems(75);
      }
      return;
    }
    const next = ROUND_ORDER[idx + 1];
    const ties = [];
    for (let i = 0; i < winners.length; i += 2)
      ties.push({ a: winners[i], b: winners[i + 1], ga: null, gb: null, winner: null, pens: null });
    state.bracket[next] = ties;
    state.stage = next;
    state.userAlive = state.userAlive && winners.includes(state.user);
  }
  function simulateCurrentRound(skipUser){
    for (const t of state.bracket[state.stage])
      if (t.winner == null && !(skipUser && (t.a === state.user || t.b === state.user)))
        simulateTie(t);
  }

  /* ---- result from a real (played) user match ---- */
  function reportUserMatch(gf, ga, wonPens){
    load();
    if (state.stage === 'group'){
      const g = state.groups[userGroupIdx()];
      for (const [i, j] of FIXTURES[state.md]){
        const a = g.teams[i], b = g.teams[j];
        if (a === state.user) g.results.push([a, b, gf, ga]);
        else if (b === state.user) g.results.push([a, b, ga, gf]);
      }
      simulateGroupMatchday(state.md, true);
      state.md++;
      if (state.md === 3) buildR16();
    } else {
      const tie = state.bracket[state.stage].find(t => t.a === state.user || t.b === state.user);
      const iAmA = tie.a === state.user;
      tie.ga = iAmA ? gf : ga; tie.gb = iAmA ? ga : gf;
      if (gf === ga) tie.pens = (wonPens ? (iAmA ? 'a' : 'b') : (iAmA ? 'b' : 'a'));
      const iWon = gf > ga || (gf === ga && wonPens);
      tie.winner = iWon ? state.user : (iAmA ? tie.b : tie.a);
      simulateCurrentRound(true);
      advanceRound();
    }
    save();
  }

  /* ---- knockout sim to the end (when the user is out) ---- */
  function simulateToEnd(){
    load();
    let guard = 0;
    while (state.stage !== 'done' && ++guard < 10){
      if (state.stage === 'group'){
        while (state.md < 3){ simulateGroupMatchday(state.md, false); state.md++; }
        buildR16();
      } else {
        simulateCurrentRound(false);
        advanceRound();
      }
    }
    save();
  }

  /* ---- UI ---- */
  function render(){
    load();
    const stageEl = document.getElementById('wcStage');
    const nextEl = document.getElementById('wcNext');
    const actions = document.getElementById('wcActions');
    const body = document.getElementById('wcBody');
    actions.replaceChildren(); body.replaceChildren();
    if (!state){ stageEl.textContent = ''; return; }

    stageEl.textContent = STAGE_NAMES[state.stage] + (state.stage === 'group' ? ` — MATCHDAY ${Math.min(3, state.md + 1)}/3` : '');

    const fixture = userNextFixture();
    if (state.stage === 'done'){
      nextEl.textContent = '';
      const champ = document.createElement('div');
      champ.className = 'wc-champ';
      champ.innerHTML = state.champion === state.user
        ? `🏆🏆🏆<br>${label(state.champion)}<br>ARE WORLD CHAMPIONS!<br><span style="font-size:15px;color:#ffd75e">+750 🪙 &nbsp; +75 💎</span>`
        : `🏆 ${label(state.champion)} win the World Cup.`;
      body.appendChild(champ);
      addAction(actions, 'NEW WORLD CUP', () => { clear(); window.enterMode('wc'); });
      renderBracket(body);
      return;
    }

    if (fixture){
      nextEl.innerHTML = `Your next match: <b>${label(state.user)}</b> vs <b>${label(fixture.opp)}</b>` +
        (fixture.knockout ? ' — knockout: a draw goes to penalties!' : '');
      addAction(actions, '⚽ PLAY MATCH', () => window.startWCMatch(C(state.user), C(fixture.opp), fixture.knockout));
    } else if (!state.userAlive){
      nextEl.innerHTML = `<span style="color:#ff5470;font-weight:800">${label(state.user)} are out of the tournament.</span>`;
      addAction(actions, 'SIMULATE TO FINAL ▶', () => { simulateToEnd(); render(); });
      addAction(actions, 'ABANDON', () => { clear(); showScreen('hub'); }, true);
    }

    if (state.stage === 'group') renderGroups(body);
    else renderBracket(body);
  }

  function addAction(root, lbl, fn, ghost){
    const b = document.createElement('button');
    b.className = ghost ? 'ghost-btn' : 'p-btn';
    b.style.marginBottom = '0';
    b.textContent = lbl;
    b.onclick = fn;
    root.appendChild(b);
  }

  function renderGroups(body){
    const wrap = document.createElement('div');
    wrap.className = 'wc-groups';
    state.groups.forEach((g, gi) => {
      const el = document.createElement('div');
      el.className = 'wc-group' + (g.teams.includes(state.user) ? ' user' : '');
      const rows = table(g).map((r, pos) =>
        `<div class="wc-row ${r.id === state.user ? 'me' : ''} ${state.md >= 3 && pos < 2 ? 'qual' : ''}">
          <span>${C(r.id).flag}</span><span class="wcr-name">${C(r.id).name}</span>
          <span class="wcr-pts">${r.pts} pts</span><span style="width:38px;text-align:right;color:#6f93b5">${r.gd > 0 ? '+' : ''}${r.gd}</span>
        </div>`).join('');
      el.innerHTML = `<h4>GROUP ${String.fromCharCode(65 + gi)}</h4>${rows}`;
      wrap.appendChild(el);
    });
    body.appendChild(wrap);
  }

  function renderBracket(body){
    for (const round of ROUND_ORDER){
      const ties = state.bracket[round];
      if (!ties || !ties.length) continue;
      const lbl = document.createElement('div');
      lbl.className = 'sect-label'; lbl.style.textAlign = 'center';
      lbl.textContent = STAGE_NAMES[round];
      body.appendChild(lbl);
      const wrap = document.createElement('div');
      wrap.className = 'wc-bracket'; wrap.style.marginTop = '8px';
      for (const t of ties){
        const el = document.createElement('div');
        el.className = 'wc-tie' + ((t.a === state.user || t.b === state.user) ? ' me' : '');
        const score = t.ga == null ? 'vs' : `${t.ga} - ${t.gb}` + (t.pens ? ` <small>(${t.pens === 'a' ? 'p' : ''}${t.pens === 'b' ? '·p' : ''})</small>` : '');
        const wA = t.winner === t.a ? ' style="color:#59f08c;font-weight:800"' : '';
        const wB = t.winner === t.b ? ' style="color:#59f08c;font-weight:800"' : '';
        el.innerHTML = `<span class="t1"${wA}>${label(t.a)}</span><span class="sc">${score}</span><span class="t2"${wB}>${label(t.b)}</span>`;
        wrap.appendChild(el);
      }
      body.appendChild(wrap);
    }
  }

  return { active, create, render, userNextFixture, reportUserMatch, simulateToEnd, clear };
})();
window.WorldCup = WorldCup;
