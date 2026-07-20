/* =========================================================
   CodeRunner — core app: project state, editor, run engine,
   console capture, ad rotator, dropdowns & overlays.
   ========================================================= */

'use strict';

const $ = (id) => document.getElementById(id);

/* ================= state ================= */
const CR = {
  project: null,          // {id, name, files:[{name, content}], updated}
  currentFile: null,      // filename
  saveTimer: null,
};

function uid() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function loadProjects() {
  try { return JSON.parse(localStorage.getItem('cr_projects')) || []; } catch (e) { return []; }
}
function saveProjects(list) {
  try { localStorage.setItem('cr_projects', JSON.stringify(list)); } catch (e) {}
}
function persistProject() {
  if (!CR.project) return;
  CR.project.updated = Date.now();
  const list = loadProjects();
  const i = list.findIndex(p => p.id === CR.project.id);
  if (i >= 0) list[i] = CR.project;
  else list.push(CR.project);
  saveProjects(list.slice(-40));
  try { localStorage.setItem('cr_current', CR.project.id); } catch (e) {}
  $('stSaved').textContent = 'saved ✓';
  clearTimeout(CR._savedFade);
  CR._savedFade = setTimeout(() => { $('stSaved').textContent = ''; }, 1500);
}
function schedulePersist() {
  clearTimeout(CR.saveTimer);
  CR.saveTimer = setTimeout(persistProject, 500);
}

function newProject(name, files) {
  CR.project = { id: uid(), name, files: files.map(f => ({ ...f })), updated: Date.now() };
  CR.currentFile = files[0] ? files[0].name : null;
  $('projName').value = name;
  renderFiles();
  loadFileIntoEditor();
  persistProject();
}

function openProject(p) {
  CR.project = JSON.parse(JSON.stringify(p));
  CR.currentFile = p.files[0] ? p.files[0].name : null;
  $('projName').value = p.name;
  renderFiles();
  loadFileIntoEditor();
  persistProject();
}

/* ================= files UI ================= */
function fileIcon(name) {
  if (name.endsWith('.html')) return '🌐';
  if (name.endsWith('.css')) return '🎨';
  if (name.endsWith('.js')) return '🟨';
  if (name.endsWith('.py')) return '🐍';
  if (name.endsWith('.md')) return '📄';
  if (name.endsWith('.json')) return '🧾';
  return '📄';
}
function langOf(name) {
  const m = { html: 'HTML', css: 'CSS', js: 'JavaScript', py: 'Python', md: 'Markdown', json: 'JSON' };
  return m[(name.split('.').pop() || '').toLowerCase()] || 'text';
}

function renderFiles() {
  const list = $('fileList');
  list.replaceChildren();
  for (const f of CR.project.files) {
    const row = document.createElement('div');
    row.className = 'file-row' + (f.name === CR.currentFile ? ' active' : '');
    row.innerHTML = `<span class="f-ico">${fileIcon(f.name)}</span><span class="f-name">${f.name}</span>`;
    const del = document.createElement('button');
    del.className = 'f-del'; del.textContent = '✕'; del.title = 'Delete file';
    del.onclick = (e) => {
      e.stopPropagation();
      CR.project.files = CR.project.files.filter(x => x.name !== f.name);
      if (CR.currentFile === f.name) { CR.currentFile = CR.project.files[0]?.name || null; loadFileIntoEditor(); }
      renderFiles(); schedulePersist();
    };
    row.appendChild(del);
    row.onclick = () => { saveEditorToFile(); CR.currentFile = f.name; renderFiles(); loadFileIntoEditor(); };
    row.ondblclick = () => {
      const nn = prompt('Rename file:', f.name);
      if (nn && !CR.project.files.some(x => x.name === nn)) {
        f.name = nn.trim();
        if (CR.currentFile !== f.name) CR.currentFile = f.name;
        renderFiles(); loadFileIntoEditor(); schedulePersist();
      }
    };
    list.appendChild(row);
  }
}

function currentFileObj() {
  return CR.project.files.find(f => f.name === CR.currentFile) || null;
}
function loadFileIntoEditor() {
  const f = currentFileObj();
  $('editor').value = f ? f.content : '';
  $('stFile').textContent = f ? f.name : 'no file';
  $('stLang').textContent = f ? langOf(f.name) : '';
}
function saveEditorToFile() {
  const f = currentFileObj();
  if (f) f.content = $('editor').value;
}

/* add file */
$('addFileBtn').onclick = () => {
  $('newFileRow').style.display = 'block';
  $('newFileInput').value = '';
  $('newFileInput').focus();
};
$('newFileInput').onkeydown = (e) => {
  if (e.key === 'Escape') $('newFileRow').style.display = 'none';
  if (e.key === 'Enter') {
    const name = $('newFileInput').value.trim();
    if (name && !CR.project.files.some(f => f.name === name)) {
      CR.project.files.push({ name, content: '' });
      CR.currentFile = name;
      $('newFileRow').style.display = 'none';
      renderFiles(); loadFileIntoEditor(); schedulePersist();
    }
  }
};

/* editor behavior */
$('editor').addEventListener('input', () => { saveEditorToFile(); schedulePersist(); });
$('editor').addEventListener('keydown', function (e) {
  if (e.key === 'Tab') {
    e.preventDefault();
    const s = this.selectionStart, epos = this.selectionEnd;
    this.value = this.value.slice(0, s) + '  ' + this.value.slice(epos);
    this.selectionStart = this.selectionEnd = s + 2;
    saveEditorToFile(); schedulePersist();
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') runProject();
  if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); persistProject(); }
});
$('projName').addEventListener('input', () => {
  if (CR.project) { CR.project.name = $('projName').value; schedulePersist(); }
});

/* ================= run engine ================= */
function inlineAssets(html, files) {
  let out = html;
  for (const f of files) {
    if (f.name.endsWith('.js')) {
      const re = new RegExp(`<script[^>]*src=["']\\.?/?${f.name.replace('.', '\\.')}["'][^>]*>\\s*</script>`, 'gi');
      out = out.replace(re, () => `<script>\n${f.content}\n</script>`);
    }
    if (f.name.endsWith('.css')) {
      const re = new RegExp(`<link[^>]*href=["']\\.?/?${f.name.replace('.', '\\.')}["'][^>]*>`, 'gi');
      out = out.replace(re, () => `<style>\n${f.content}\n</style>`);
    }
  }
  return out;
}

function buildRunnableHTML(files, opts) {
  const withHook = !(opts && opts.noHook);
  const htmlFile = files.find(f => f.name === 'index.html') || files.find(f => f.name.endsWith('.html'));
  if (htmlFile) {
    let html = inlineAssets(htmlFile.content, files);
    if (withHook) {
      html = /<head[^>]*>/i.test(html)
        ? html.replace(/<head[^>]*>/i, m => m + CR_CONSOLE_HOOK)
        : CR_CONSOLE_HOOK + html;
    }
    return html;
  }
  const pyFile = files.find(f => f.name.endsWith('.py'));
  if (pyFile) {
    return `<!DOCTYPE html><html><head>${withHook ? CR_CONSOLE_HOOK : ''}
<style>body{background:#0d1117;color:#8b98a9;font-family:monospace;padding:20px}</style></head><body>
<div id="s">🐍 Loading Python runtime (Pyodide, ~10 MB, needs internet)…</div>
<script src="https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js"><\/script>
<script>
(async () => {
  const s = document.getElementById('s');
  try {
    if (typeof loadPyodide === 'undefined') throw new Error('Pyodide failed to load — are you online?');
    const py = await loadPyodide();
    py.setStdout({ batched: (t) => console.log(t) });
    py.setStderr({ batched: (t) => console.error(t) });
    s.textContent = '🐍 Running ' + ${JSON.stringify(pyFile.name)} + ' — output is in the CONSOLE pane.';
    await py.runPythonAsync(${JSON.stringify(pyFile.content)});
    s.textContent += ' ✓ done';
  } catch (e) { console.error(String(e)); s.textContent = '❌ ' + e.message; }
})();
<\/script></body></html>`;
  }
  const jsFiles = files.filter(f => f.name.endsWith('.js'));
  if (jsFiles.length) {
    return `<!DOCTYPE html><html><head>${withHook ? CR_CONSOLE_HOOK : ''}
<style>body{background:#0d1117;color:#8b98a9;font-family:monospace;padding:20px}</style></head><body>
<div>🟨 JavaScript running — output is in the CONSOLE pane.</div>
${jsFiles.map(f => `<script>\n${f.content}\n<\/script>`).join('\n')}
</body></html>`;
  }
  const any = files[0];
  return `<!DOCTYPE html><html><head>${withHook ? CR_CONSOLE_HOOK : ''}</head>
<body style="background:#0d1117;color:#e6edf3;font-family:monospace;padding:20px;white-space:pre-wrap">${
    any ? any.content.replace(/&/g, '&amp;').replace(/</g, '&lt;') : 'No files yet — create one!'}</body></html>`;
}

function runProject() {
  saveEditorToFile();
  clearConsole();
  logSys('▶ running "' + CR.project.name + '"…');
  $('preview').srcdoc = buildRunnableHTML(CR.project.files);
  persistProject();
}
$('runBtn').onclick = runProject;

$('popoutBtn').onclick = () => {
  saveEditorToFile();
  const html = buildRunnableHTML(CR.project.files, { noHook: true });
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  window.open(url, '_blank');
};

/* ================= console ================= */
function clearConsole() { $('consoleOut').replaceChildren(); }
$('clearConsoleBtn').onclick = clearConsole;
function logLine(kind, text) {
  const el = document.createElement('div');
  el.className = 'c-line c-' + kind;
  el.textContent = text;
  const out = $('consoleOut');
  out.appendChild(el);
  if (out.children.length > 400) out.removeChild(out.firstChild);
  out.scrollTop = out.scrollHeight;
}
function logSys(t) { logLine('sys', t); }
window.addEventListener('message', (e) => {
  const d = e.data;
  if (d && d.crConsole) logLine(d.crConsole, d.args.join(' '));
});

/* ================= dropdowns ================= */
function wireDropdown(ddId, btnId) {
  const dd = $(ddId);
  $(btnId).onclick = (e) => { e.stopPropagation(); closeDropdowns(dd); dd.classList.toggle('open'); };
}
function closeDropdowns(except) {
  for (const dd of document.querySelectorAll('.dd')) if (dd !== except) dd.classList.remove('open');
}
document.addEventListener('click', () => closeDropdowns());
wireDropdown('newDD', 'newBtn');
wireDropdown('exportDD', 'exportBtn');

/* new-project menu from starters */
(() => {
  const menu = $('newMenu');
  for (const t of CR_STARTERS) {
    const item = document.createElement('div');
    item.className = 'dd-item';
    item.innerHTML = `${t.emoji} <span>${t.name}<br><small>${t.desc}</small></span>`;
    item.onclick = () => {
      newProject(t.name, t.files);
      runProject();
    };
    menu.appendChild(item);
  }
})();

/* ================= overlays ================= */
for (const b of document.querySelectorAll('.ov-close')) {
  b.onclick = () => $(b.dataset.close).classList.remove('open');
}
function showMsg(title, html) {
  $('msgTitle').textContent = title;
  $('msgBody').innerHTML = html;
  $('msgOverlay').classList.add('open');
}

/* ================= ad rotator ================= */
/* House ads. For real revenue, replace with your ad network's unit — see the
   MONETIZATION NOTE in index.html. */
const HOUSE_ADS = [
  { emoji: '⚽', text: 'World Football 3D — 211 nations, World Cup mode, penalty shootouts.', cta: 'Play now →', href: 'game/index.html' },
  { emoji: '🤖', text: 'Pro Runner writes and runs code for you. Snake game in one sentence.', cta: 'Try it →', act: 'pro' },
  { emoji: '🃏', text: 'Dream Squad: open packs, pull Icons, build your ultimate XI.', cta: 'Open packs →', href: 'game/index.html' },
  { emoji: '📢', text: 'Your ad could be here. Plug your AdSense unit into index.html.', cta: 'How →', act: 'adhelp' },
];
let adIdx = 0;
function showAd() {
  const ad = HOUSE_ADS[adIdx % HOUSE_ADS.length];
  $('adSlot').innerHTML = `<span class="ad-emoji">${ad.emoji}</span><span class="ad-text">${ad.text}</span><span class="ad-cta">${ad.cta}</span>`;
  $('adSlot').onclick = () => {
    if (ad.href) window.open(ad.href, '_blank');
    else if (ad.act === 'pro') { $('proPanel').classList.add('open'); }
    else if (ad.act === 'adhelp') showMsg('Selling this ad slot', `
      This bar rotates <b>house ads</b> right now — no money moves. To earn real ad revenue you need
      your own ad network account (most people use Google AdSense):<br><br>
      1. Host CodeRunner on your domain (e.g. GitHub Pages)<br>
      2. Sign up at adsense.google.com and get approved<br>
      3. Paste your ad unit snippet into <b>#adSlot</b> in index.html (see the MONETIZATION NOTE comment)<br><br>
      Payments then go from Google directly to your bank account.`);
  };
  adIdx++;
}
showAd();
setInterval(showAd, 8000);
$('adClose').onclick = () => { $('adBar').style.display = 'none'; };

/* ================= boot ================= */
(function boot() {
  // share links are handled by projects.js (crTryImportFromHash) after load
  const list = loadProjects();
  const curId = localStorage.getItem('cr_current');
  const cur = list.find(p => p.id === curId) || list[list.length - 1];
  if (cur) openProject(cur);
  else newProject('My Project', CR_STARTERS[0].files);
  runProject();
})();
