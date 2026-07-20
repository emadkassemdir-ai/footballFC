/* =========================================================
   CodeRunner — publish, share links & the Online Projects
   gallery. Published projects are stored in localStorage and
   shareable via a #p= link that carries the whole project.
   ========================================================= */

'use strict';

function loadPublished() {
  try { return JSON.parse(localStorage.getItem('cr_published')) || []; } catch (e) { return []; }
}
function savePublished(list) {
  try { localStorage.setItem('cr_published', JSON.stringify(list)); } catch (e) {}
}

/* ---------- share links: project → URL hash ---------- */
function encodeProject(p) {
  const payload = JSON.stringify({ n: p.name, f: p.files });
  return btoa(unescape(encodeURIComponent(payload)));
}
function decodeProject(b64) {
  const payload = decodeURIComponent(escape(atob(b64)));
  const d = JSON.parse(payload);
  if (!d || !Array.isArray(d.f)) throw new Error('bad payload');
  return { name: String(d.n || 'Shared Project'), files: d.f.map(f => ({ name: String(f.name), content: String(f.content) })) };
}
function shareLink(p) {
  return location.origin + location.pathname + '#p=' + encodeProject(p);
}

/* ---------- publish ---------- */
$('publishBtn').onclick = () => {
  saveEditorToFile();
  const link = shareLink(CR.project);
  const tooBig = link.length > 60000;
  const pub = loadPublished();
  const existing = pub.findIndex(x => x.id === CR.project.id);
  const entry = {
    id: CR.project.id, name: CR.project.name, emoji: '🚀',
    author: 'You', files: JSON.parse(JSON.stringify(CR.project.files)),
    published: Date.now(),
  };
  if (existing >= 0) pub[existing] = entry; else pub.push(entry);
  savePublished(pub);

  $('publishBody').innerHTML = `
    <b>"${CR.project.name}"</b> is published! It now appears in 🌐 <b>Online Projects</b>,
    where anyone on this browser can test it.<br>
    <div class="share-link">
      <input id="shareLinkInput" readonly value="${tooBig ? '' : link.replace(/"/g, '&quot;')}">
      <button id="copyLinkBtn">Copy</button>
    </div>
    <div class="ov-note">
      ${tooBig
        ? '<b>Project too large for a share-link</b> (links carry the whole project and this one passes the URL size limit). Use 📦 Export → Web App ZIP and host it instead.'
        : 'This link carries your whole project inside it — anyone who opens it gets your project loaded ' +
          'and running in their CodeRunner. It works once CodeRunner is hosted on a real URL ' +
          '(e.g. GitHub Pages); on localhost it only works on your machine.'}
      <br><br><b>Want a real website URL?</b> Use 📦 Export → Standalone HTML or Web App ZIP and drop it
      on GitHub Pages / Netlify (free) — that gives you a permanent public link, and the ZIP's PWA
      manifest makes it installable on phones.
    </div>`;
  $('publishOverlay').classList.add('open');
  $('copyLinkBtn').onclick = () => {
    $('shareLinkInput').select();
    try { navigator.clipboard.writeText($('shareLinkInput').value); } catch (e) { document.execCommand('copy'); }
    $('copyLinkBtn').textContent = 'Copied ✓';
    setTimeout(() => { $('copyLinkBtn').textContent = 'Copy'; }, 1500);
  };
};

/* ---------- built-in showcase entries ---------- */
const SHOWCASE = [
  {
    id: 'showcase_football', name: 'World Football 3D', emoji: '⚽',
    author: 'CodeRunner Showcase', url: 'game/index.html',
    meta: '3D football · 211 nations · World Cup · penalties · Dream Squad',
  },
];

/* ---------- gallery ---------- */
function renderGallery() {
  const list = $('galleryList');
  list.replaceChildren();

  const add = (item, opts) => {
    const el = document.createElement('div');
    el.className = 'g-item';
    el.innerHTML = `<span class="g-emoji">${item.emoji}</span>
      <div class="g-body"><div class="g-name">${item.name}</div>
      <div class="g-meta">${opts.meta}</div></div>`;
    const test = document.createElement('button');
    test.className = 'g-test'; test.textContent = '▶ Test';
    test.onclick = () => testProject(item);
    el.appendChild(test);
    if (!item.url) {
      const open = document.createElement('button');
      open.className = 'g-open'; open.textContent = 'Open in editor';
      open.onclick = () => {
        newProject(item.name + ' (copy)', item.files);
        runProject();
        $('galleryOverlay').classList.remove('open');
      };
      el.appendChild(open);
      if (opts.deletable) {
        const del = document.createElement('button');
        del.className = 'g-del'; del.textContent = '✕';
        del.onclick = () => {
          savePublished(loadPublished().filter(x => x.id !== item.id));
          renderGallery();
        };
        el.appendChild(del);
      }
    } else {
      const open = document.createElement('button');
      open.className = 'g-open'; open.textContent = 'Open ↗';
      open.onclick = () => window.open(item.url, '_blank');
      el.appendChild(open);
    }
    list.appendChild(el);
  };

  for (const s of SHOWCASE) add(s, { meta: s.meta });
  const pub = loadPublished();
  if (!pub.length) {
    const empty = document.createElement('div');
    empty.className = 'ov-note';
    empty.innerHTML = 'No published projects yet — build something and hit 🔗 <b>Publish</b>!';
    list.appendChild(empty);
  }
  for (const p of [...pub].reverse())
    add(p, { meta: 'by ' + p.author + ' · ' + p.files.length + ' files · ' + new Date(p.published).toLocaleDateString(), deletable: true });
}

$('galleryBtn').onclick = () => { renderGallery(); $('galleryOverlay').classList.add('open'); };

/* run a gallery project in the fullscreen test frame */
function testProject(item) {
  $('testTitle').textContent = '▶ ' + item.name;
  if (item.url) $('testFrame').src = item.url;
  else $('testFrame').srcdoc = buildRunnableHTML(item.files, { noHook: true });
  $('testRunner').classList.add('open');
}

/* ---------- import from a share link ---------- */
(function crTryImportFromHash() {
  const m = location.hash.match(/^#p=(.+)$/);
  if (!m) return;
  try {
    const shared = decodeProject(m[1]);
    history.replaceState(null, '', location.pathname);
    newProject(shared.name, shared.files);
    runProject();
    logSys('📥 imported shared project "' + shared.name + '" from link');
    showMsg('Shared project loaded', `<b>${shared.name}</b> was loaded from the link and is now running
      in the preview. It's saved as your own copy — edit away!`);
  } catch (e) {
    showMsg('Broken share link', 'That link\'s project data couldn\'t be read.');
  }
})();
