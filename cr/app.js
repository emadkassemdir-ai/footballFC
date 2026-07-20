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
  const ext = (name.split('.').pop() || '').toLowerCase();
  const m = { html: '🌐', css: '🎨', js: '🟨', ts: '🔷', tsx: '⚛️', jsx: '⚛️', py: '🐍',
    gm: '🎮', lua: '🌙', rb: '💎', php: '🐘', sql: '🗄️', md: '📝', json: '🧾', bf: '🤯',
    java: '☕', cpp: '⚙️', c: '⚙️', cs: '🎯', go: '🐹', rs: '🦀' };
  return m[ext] || '📄';
}
function langOf(name) {
  const m = { html: 'HTML', css: 'CSS', js: 'JavaScript', ts: 'TypeScript', tsx: 'React TSX',
    jsx: 'React JSX', py: 'Python', gm: 'GameLang 🎮', lua: 'Lua', rb: 'Ruby', php: 'PHP',
    sql: 'SQL', md: 'Markdown', json: 'JSON', bf: 'Brainfuck', java: 'Java', cpp: 'C++',
    c: 'C', cs: 'C#', go: 'Go', rs: 'Rust' };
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

/* ---- language runtimes (loaded on demand from CDNs, like Pyodide) ---- */
const CR_CDN = {
  pyodide: 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js',
  babel: 'https://cdn.jsdelivr.net/npm/@babel/standalone@7.24.7/babel.min.js',
  react: 'https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js',
  reactDom: 'https://cdn.jsdelivr.net/npm/react-dom@18.3.1/umd/react-dom.production.min.js',
  fengari: 'https://cdn.jsdelivr.net/npm/fengari-web@0.1.4/dist/fengari-web.js',
  ruby: 'https://cdn.jsdelivr.net/npm/@ruby/3.3-wasm-wasi@2.6.2/dist/browser.script.iife.js',
  phpTags: 'https://cdn.jsdelivr.net/npm/php-wasm/php-tags.jsdelivr.mjs',
  sqljs: 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.2/sql-wasm.js',
  sqlBase: 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.2/',
};

const escScript = (code) => code.replace(/<\/script/gi, '<\\/script');
function runnerShell(hook, statusText, bodyExtra) {
  return `<!DOCTYPE html><html><head>${hook}
<style>body{background:#0d1117;color:#8b98a9;font-family:monospace;padding:20px;line-height:1.6}
table{border-collapse:collapse;margin:10px 0}td,th{border:1px solid #2b3442;padding:5px 10px;color:#e6edf3}
th{background:#161b22}</style></head><body>
<div id="s">${statusText}</div>${bodyExtra || ''}`;
}

function buildRunnableHTML(files, opts) {
  const withHook = !(opts && opts.noHook);
  const hook = withHook ? CR_CONSOLE_HOOK : '';
  const find = (ext) => files.find(f => f.name.toLowerCase().endsWith(ext));

  /* 1 — HTML project: inline linked css/js, run as a page */
  const htmlFile = files.find(f => f.name === 'index.html') || find('.html');
  if (htmlFile) {
    let html = inlineAssets(htmlFile.content, files);
    if (withHook) {
      html = /<head[^>]*>/i.test(html)
        ? html.replace(/<head[^>]*>/i, m => m + CR_CONSOLE_HOOK)
        : CR_CONSOLE_HOOK + html;
    }
    return html;
  }

  /* 2 — GameLang (.gm): the language that understands games */
  const gm = find('.gm');
  if (gm) {
    const base = new URL('.', location.href).href;
    return `<!DOCTYPE html><html><head>${hook}<base href="${base}">
<style>html,body{margin:0;height:100%;overflow:hidden;background:#0d1117;font-family:system-ui}
#gmMount canvas{display:block}
#gmTitle{position:fixed;top:10px;left:14px;color:#fff;font-weight:800;font-size:15px;text-shadow:0 2px 6px #000a;z-index:5}
#gmHud{position:fixed;top:10px;right:14px;color:#fff;font-weight:800;font-size:18px;text-shadow:0 2px 6px #000a;z-index:5}
#gmBanner{display:none;position:fixed;top:36%;left:0;right:0;text-align:center;font-size:44px;font-weight:900;color:#ffd75e;text-shadow:0 4px 20px #000;z-index:6}
#gmHelp{position:fixed;bottom:10px;left:0;right:0;text-align:center;color:#ffffffaa;font-size:12px;z-index:5}
</style></head><body>
<div id="gmMount"></div><div id="gmTitle"></div><div id="gmHud"></div><div id="gmBanner"></div>
<div id="gmHelp">WASD / arrows to move · SPACE to jump or shoot · click the preview first!</div>
<script src="game/lib/three.min.js"><\/script>
<script src="cr/gamelang.js"><\/script>
<script>
try {
  if (typeof THREE === 'undefined') throw new Error('3D engine failed to load (three.min.js)');
  if (typeof GameLang === 'undefined') throw new Error('GameLang runtime failed to load');
  GameLang.run(${JSON.stringify(gm.content)});
} catch (e) {
  console.error('GameLang: ' + e.message);
  document.body.innerHTML = '<pre style="color:#ff5470;padding:20px;font-family:monospace">GameLang: ' + e.message + '</pre>';
}
<\/script></body></html>`;
  }

  /* 3 — Python via Pyodide */
  const py = find('.py');
  if (py) {
    return runnerShell(hook, '🐍 Loading Python runtime (Pyodide, needs internet)…') +
`<script src="${CR_CDN.pyodide}"><\/script>
<script>
(async () => {
  const s = document.getElementById('s');
  try {
    if (typeof loadPyodide === 'undefined') throw new Error('Pyodide failed to load — are you online?');
    const pyo = await loadPyodide();
    pyo.setStdout({ batched: (t) => console.log(t) });
    pyo.setStderr({ batched: (t) => console.error(t) });
    s.textContent = '🐍 Running ${py.name} — output is in the CONSOLE pane.';
    await pyo.runPythonAsync(${JSON.stringify(py.content)});
    s.textContent += ' ✓ done';
  } catch (e) { console.error(String(e)); s.textContent = '❌ ' + e.message; }
})();
<\/script></body></html>`;
  }

  /* 3 — React (JSX/TSX) via Babel standalone + React UMD */
  const jsx = find('.jsx') || find('.tsx');
  if (jsx) {
    const isTS = jsx.name.endsWith('.tsx');
    return runnerShell(hook, '⚛️ Loading React + Babel (needs internet)…', '<div id="root"></div>') +
`<script src="${CR_CDN.react}"><\/script>
<script src="${CR_CDN.reactDom}"><\/script>
<script src="${CR_CDN.babel}"><\/script>
<script>
try {
  if (typeof Babel === 'undefined' || typeof React === 'undefined') throw new Error('CDN load failed — are you online?');
  const out = Babel.transform(${JSON.stringify(jsx.content)},
    { presets: [${isTS ? "['typescript', {isTSX: true, allExtensions: true}], " : ''}'react'], filename: '${jsx.name}' }).code;
  document.getElementById('s').textContent = '⚛️ ${jsx.name} running — render into <div id="root">.';
  (new Function(out))();
} catch (e) { console.error(e.message); document.getElementById('s').textContent = '❌ ' + e.message; }
<\/script></body></html>`;
  }

  /* 4 — TypeScript via Babel standalone */
  const ts = find('.ts');
  if (ts) {
    return runnerShell(hook, '🔷 Loading TypeScript compiler (needs internet)…') +
`<script src="${CR_CDN.babel}"><\/script>
<script>
try {
  if (typeof Babel === 'undefined') throw new Error('Babel failed to load — are you online?');
  const out = Babel.transform(${JSON.stringify(ts.content)}, { presets: ['typescript'], filename: '${ts.name}' }).code;
  document.getElementById('s').textContent = '🔷 ${ts.name} compiled & running — output in the CONSOLE pane.';
  (new Function(out))();
} catch (e) { console.error(e.message); document.getElementById('s').textContent = '❌ ' + e.message; }
<\/script></body></html>`;
  }

  /* 5 — Lua via Fengari */
  const lua = find('.lua');
  if (lua) {
    return runnerShell(hook, '🌙 Loading Lua runtime (Fengari, needs internet)…') +
`<script src="${CR_CDN.fengari}"><\/script>
<script>
if (typeof fengari === 'undefined') { console.error('Fengari failed to load — are you online?'); document.getElementById('s').textContent = '❌ Lua runtime unavailable offline.'; }
else document.getElementById('s').textContent = '🌙 ${lua.name} running — print() output is in the CONSOLE pane.';
<\/script>
<script type="application/lua">
${escScript(lua.content)}
<\/script></body></html>`;
  }

  /* 6 — Ruby via ruby.wasm */
  const rb = find('.rb');
  if (rb) {
    return runnerShell(hook, '💎 Loading Ruby runtime (ruby.wasm ~25 MB first time, needs internet)…') +
`<script>
setTimeout(() => { if (!window.__rbStarted) document.getElementById('s').textContent = '💎 Still loading Ruby… (large runtime)'; }, 4000);
window.addEventListener('error', () => {}, true);
<\/script>
<script src="${CR_CDN.ruby}"><\/script>
<script type="text/ruby">
${escScript(rb.content)}
<\/script>
<script>
window.__rbStarted = true;
document.getElementById('s').textContent = '💎 ${rb.name} — puts output appears in the CONSOLE pane once Ruby boots.';
<\/script></body></html>`;
  }

  /* 7 — PHP via php-wasm (output renders into the page) */
  const php = find('.php');
  if (php) {
    return runnerShell(hook, '🐘 Loading PHP runtime (php-wasm, needs internet)… output renders below:') +
`<script async type="module" src="${CR_CDN.phpTags}"><\/script>
<script type="text/php">
${escScript(php.content.includes('<?php') ? php.content : '<?php\n' + php.content)}
<\/script></body></html>`;
  }

  /* 8 — SQL via sql.js (SQLite): runs statements, renders result tables */
  const sql = find('.sql');
  if (sql) {
    return runnerShell(hook, '🗄️ Loading SQLite (sql.js, needs internet)…', '<div id="out"></div>') +
`<script src="${CR_CDN.sqljs}"><\/script>
<script>
(async () => {
  const s = document.getElementById('s'), out = document.getElementById('out');
  try {
    if (typeof initSqlJs === 'undefined') throw new Error('sql.js failed to load — are you online?');
    const SQL = await initSqlJs({ locateFile: f => '${CR_CDN.sqlBase}' + f });
    const db = new SQL.Database();
    const results = db.exec(${JSON.stringify(sql.content)});
    s.textContent = '🗄️ ${sql.name} executed — ' + results.length + ' result set(s):';
    if (!results.length) out.innerHTML = '<i>(statements ran, nothing to display — add a SELECT!)</i>';
    for (const r of results) {
      console.log(r.columns.join(' | '));
      r.values.forEach(v => console.log(v.join(' | ')));
      const t = document.createElement('table');
      t.innerHTML = '<tr>' + r.columns.map(c => '<th>' + c + '</th>').join('') + '</tr>' +
        r.values.map(v => '<tr>' + v.map(x => '<td>' + String(x) + '</td>').join('') + '</tr>').join('');
      out.appendChild(t);
    }
  } catch (e) { console.error(String(e.message || e)); s.textContent = '❌ ' + (e.message || e); }
})();
<\/script></body></html>`;
  }

  /* 9 — Markdown: rendered offline with a tiny built-in parser */
  const md = find('.md');
  if (md) {
    return `<!DOCTYPE html><html><head>${hook}
<style>body{background:#fff;color:#1c2430;font-family:system-ui;max-width:720px;margin:30px auto;padding:0 22px;line-height:1.65}
h1,h2,h3{color:#111}code{background:#f0f2f6;padding:2px 6px;border-radius:5px;font-family:monospace}
pre{background:#0d1117;color:#e6edf3;padding:14px;border-radius:10px;overflow-x:auto}pre code{background:none;color:inherit}
a{color:#2563eb}blockquote{border-left:4px solid #cbd5e1;margin:0;padding:4px 14px;color:#475569}</style>
</head><body><div id="doc"></div>
<script>
const SRC = ${JSON.stringify(md.content)};
function mdToHtml(src) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const blocks = src.split(/\\n{2,}/);
  return blocks.map(b => {
    if (/^\`\`\`/.test(b)) return '<pre><code>' + esc(b.replace(/^\`\`\`\\w*\\n?/, '').replace(/\`\`\`\\s*$/, '')) + '</code></pre>';
    let h = esc(b);
    h = h.replace(/^###### (.*)$/gm, '<h6>$1</h6>').replace(/^##### (.*)$/gm, '<h5>$1</h5>')
         .replace(/^#### (.*)$/gm, '<h4>$1</h4>').replace(/^### (.*)$/gm, '<h3>$1</h3>')
         .replace(/^## (.*)$/gm, '<h2>$1</h2>').replace(/^# (.*)$/gm, '<h1>$1</h1>');
    h = h.replace(/\\*\\*([^*]+)\\*\\*/g, '<b>$1</b>').replace(/\\*([^*]+)\\*/g, '<i>$1</i>')
         .replace(/\`([^\`]+)\`/g, '<code>$1</code>')
         .replace(/\\[([^\\]]+)\\]\\(([^)]+)\\)/g, '<a href="$2" target="_blank">$1</a>');
    if (/^&gt; /m.test(h)) return '<blockquote>' + h.replace(/^&gt; /gm, '') + '</blockquote>';
    if (/^[-*] /m.test(h)) return '<ul>' + h.split(/\\n/).map(l => l.replace(/^[-*] (.*)$/, '<li>$1</li>')).join('') + '</ul>';
    if (/^\\d+\\. /m.test(h)) return '<ol>' + h.split(/\\n/).map(l => l.replace(/^\\d+\\. (.*)$/, '<li>$1</li>')).join('') + '</ol>';
    if (/^<h\\d/.test(h)) return h;
    return '<p>' + h.replace(/\\n/g, '<br>') + '</p>';
  }).join('\\n');
}
document.getElementById('doc').innerHTML = mdToHtml(SRC);
console.log('markdown rendered:', SRC.length, 'chars');
<\/script></body></html>`;
  }

  /* 10 — Brainfuck: tiny built-in interpreter, fully offline */
  const bf = find('.bf') || find('.b');
  if (bf) {
    return runnerShell(hook, '🤯 Running Brainfuck…', '<pre id="out" style="color:#4dd97e;font-size:16px"></pre>') +
`<script>
try {
  const code = ${JSON.stringify(bf.content)}.replace(/[^><+\\-.,\\[\\]]/g, '');
  const mem = new Uint8Array(30000);
  let p = 0, i = 0, out = '', steps = 0;
  const jump = {}, stack = [];
  for (let k = 0; k < code.length; k++) {
    if (code[k] === '[') stack.push(k);
    if (code[k] === ']') { const s2 = stack.pop(); jump[s2] = k; jump[k] = s2; }
  }
  while (i < code.length && ++steps < 5e6) {
    const c = code[i];
    if (c === '>') p = (p + 1) % 30000;
    else if (c === '<') p = (p + 29999) % 30000;
    else if (c === '+') mem[p]++;
    else if (c === '-') mem[p]--;
    else if (c === '.') out += String.fromCharCode(mem[p]);
    else if (c === '[' && !mem[p]) i = jump[i];
    else if (c === ']' && mem[p]) i = jump[i];
    i++;
  }
  document.getElementById('out').textContent = out || '(no output)';
  document.getElementById('s').textContent = '🤯 Brainfuck finished in ' + steps + ' steps:';
  console.log('bf output:', out);
} catch (e) { console.error(e.message); }
<\/script></body></html>`;
  }

  /* 11 — plain JS files */
  const jsFiles = files.filter(f => f.name.endsWith('.js'));
  if (jsFiles.length) {
    return runnerShell(hook, '🟨 JavaScript running — output is in the CONSOLE pane.') +
      jsFiles.map(f => `<script>\n${escScript(f.content)}\n<\/script>`).join('\n') + '</body></html>';
  }

  /* 12 — anything else: show source, explain how to run it */
  const any = files[0];
  const lang = any ? langOf(any.name) : '';
  const dl = any && ['Java', 'C++', 'C', 'C#', 'Go', 'Rust'].includes(lang);
  return `<!DOCTYPE html><html><head>${hook}</head>
<body style="background:#0d1117;color:#e6edf3;font-family:monospace;padding:20px;white-space:pre-wrap">${
    any ? (dl ? '⬇️ ' + lang + ' can\'t run inside a browser — use 📦 Export to download and build it locally.\n\n' : '') +
      any.content.replace(/&/g, '&amp;').replace(/</g, '&lt;') : 'No files yet — create one!'}</body></html>`;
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
