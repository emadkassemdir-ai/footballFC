/* =========================================================
   World Football 3D — sign-in & player profiles
   "Login with Google" via Google Identity Services (GIS),
   plus a guest mode. Client-side only: the Google ID token
   is decoded in the browser to get name/avatar; there is no
   server, so it is used purely as a game profile identity.
   Career stats are stored in localStorage per account.
   ========================================================= */

'use strict';

const Auth = (() => {
  const LS_PROFILE = 'wf3d_profile';
  const LS_STATS = 'wf3d_stats_';
  let profile = null;

  /* ---- storage ---- */
  function loadProfile(){
    try { profile = JSON.parse(localStorage.getItem(LS_PROFILE)); } catch (e) { profile = null; }
    return profile;
  }
  function saveProfile(p){
    profile = p;
    try { localStorage.setItem(LS_PROFILE, JSON.stringify(p)); } catch (e) { /* private mode */ }
  }
  function signOut(){
    profile = null;
    try { localStorage.removeItem(LS_PROFILE); } catch (e) {}
    if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect();
  }
  function current(){ return profile; }

  function emptyStats(){ return { played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }; }
  function getStats(){
    const id = profile ? profile.sub : 'anon';
    try { return JSON.parse(localStorage.getItem(LS_STATS + id)) || emptyStats(); }
    catch (e) { return emptyStats(); }
  }
  function recordResult(goalsFor, goalsAgainst){
    const s = getStats();
    s.played++; s.gf += goalsFor; s.ga += goalsAgainst;
    if (goalsFor > goalsAgainst) s.w++; else if (goalsFor < goalsAgainst) s.l++; else s.d++;
    const id = profile ? profile.sub : 'anon';
    try { localStorage.setItem(LS_STATS + id, JSON.stringify(s)); } catch (e) {}
    return s;
  }

  /* ---- Google ID token → profile ---- */
  function decodeJwtPayload(token){
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(part);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  /* ---- Google Identity Services ---- */
  function initGoogle(onSignIn, statusEl, slotEl){
    const cid = window.GOOGLE_CLIENT_ID;
    if (!cid){
      statusEl.textContent = 'Google Sign-In is not configured yet — see README.md (one-line setup). You can still play as a guest.';
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true; s.defer = true;
    s.onload = () => {
      try {
        google.accounts.id.initialize({
          client_id: cid,
          callback: (resp) => {
            const c = decodeJwtPayload(resp.credential);
            saveProfile({
              sub: 'g_' + c.sub,
              name: c.name || c.email || 'Player',
              email: c.email || '',
              picture: c.picture || '',
              google: true,
            });
            onSignIn(profile);
          },
        });
        google.accounts.id.renderButton(slotEl, { theme: 'filled_blue', size: 'large', shape: 'pill', text: 'signin_with', width: 260 });
        statusEl.textContent = '';
      } catch (e) {
        statusEl.textContent = 'Google Sign-In failed to start — you can still play as a guest.';
      }
    };
    s.onerror = () => {
      statusEl.textContent = 'Could not reach Google Sign-In (offline?). You can still play as a guest.';
    };
    document.head.appendChild(s);
  }

  return { loadProfile, saveProfile, signOut, current, getStats, recordResult, initGoogle };
})();

/* ---- login screen & profile chip wiring ---- */
(() => {
  const loginScreen = document.getElementById('login');
  const menuScreen = document.getElementById('menu');
  const statusEl = document.getElementById('loginStatus');
  const slotEl = document.getElementById('gbtnSlot');
  const chip = document.getElementById('profileChip');

  function initialOf(name){ return (name || '?').trim().charAt(0).toUpperCase(); }

  function chipHTML(p, s){
    const avatar = p.picture
      ? `<img class="pc-img" src="${p.picture}" alt="" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=&quot;pc-fallback&quot;>${initialOf(p.name)}</span>'">`
      : `<span class="pc-fallback">${initialOf(p.name)}</span>`;
    return `${avatar}<span class="pc-info"><span class="pc-name">${p.name}</span>` +
      `<span class="pc-record">P${s.played} W${s.w} D${s.d} L${s.l} • GF ${s.gf}</span></span>` +
      `<button class="pc-out" id="signOutBtn" title="Sign out">⎋</button>`;
  }

  window.updateProfileChip = function(){
    const p = Auth.current();
    if (!p){ chip.classList.add('hidden'); return; }
    chip.classList.remove('hidden');
    chip.innerHTML = chipHTML(p, Auth.getStats());
    document.getElementById('signOutBtn').onclick = () => {
      Auth.signOut();
      menuScreen.classList.add('hidden');
      const matchup = document.getElementById('matchup'), end = document.getElementById('endScreen');
      matchup.classList.add('hidden'); end.classList.add('hidden');
      chip.classList.add('hidden');
      loginScreen.classList.remove('hidden');
    };
  };

  function enterGame(){
    loginScreen.classList.add('hidden');
    menuScreen.classList.remove('hidden');
    window.updateProfileChip();
  }

  document.getElementById('guestBtn').onclick = () => {
    Auth.saveProfile({ sub: 'guest', name: 'Guest', picture: '', google: false });
    enterGame();
  };

  if (Auth.loadProfile()){
    enterGame();
  } else {
    loginScreen.classList.remove('hidden');
    menuScreen.classList.add('hidden');
  }
  Auth.initGoogle(enterGame, statusEl, slotEl);
})();
