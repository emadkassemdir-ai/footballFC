/* =========================================================
   CodeRunner — Pro Runner 🤖
   The robot in the sidebar that writes and runs code for you.

   Two brains:
   1. Built-in brain (always available, offline): keyword-matched
      project templates for common apps/games + per-language starters.
   2. Claude brain (optional): paste an Anthropic API key in ⚙️ and
      Pro Runner calls the Claude API directly from the browser to
      generate anything. The key never leaves localStorage.
   ========================================================= */

'use strict';

const PRO_SYSTEM = `You are Pro Runner, the AI coding robot inside CodeRunner — a browser IDE.
CodeRunner can RUN: HTML/CSS/JavaScript natively in a sandboxed preview, and Python via Pyodide.
Other languages can be written and downloaded but not executed in the browser.

When the user asks for an app, game, website or script, generate COMPLETE, WORKING files.
Rules for generated code:
- Prefer vanilla HTML/CSS/JS split into index.html + style.css + script.js (index.html links them by filename).
- No external libraries, CDNs, network calls or build steps — everything must run offline in an iframe.
- Games: use <canvas>, requestAnimationFrame, keyboard controls; make them genuinely playable.
- Use console.log for helpful runtime feedback.
CodeRunner also ships GameLang (.gm) — a declarative game language with a built-in 3D engine.
A .gm file is lines of "key = value". "game: racing|obby|shooter|soccer|collector" generates a whole
playable 3D game; keys like playerspeed, playercolor, jumpheight, gravity, coins, enemies, enemyspeed,
skycolor, groundcolor, night, laps, bots, multiplayer (same-keyboard) all just work, including indexed
forms like enemy1color. For 3D-game requests, a single .gm file is often the best answer.

If the user asks a question that needs no code, answer it and return an empty files array.
Keep "reply" short, friendly and concrete (1-3 sentences).`;

const PRO_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    files: {
      type: 'array',
      items: {
        type: 'object',
        properties: { name: { type: 'string' }, content: { type: 'string' } },
        required: ['name', 'content'],
        additionalProperties: false,
      },
    },
  },
  required: ['reply', 'files'],
  additionalProperties: false,
};

const Pro = {
  busy: false,
  key() { return localStorage.getItem('cr_api_key') || ''; },
};

/* ---------- panel wiring ---------- */
$('proBtn').onclick = () => {
  $('proPanel').classList.toggle('open');
  if ($('proPanel').classList.contains('open') && !$('proMsgs').children.length) {
    proSay(`Hey! I'm Pro Runner 🤖 — tell me what to build and I'll write the code AND run it.

Try:
• "make a snake game"
• "build me a calculator"
• "todo app"
• "portfolio website"
• "fibonacci in python"

Built-in brain is instant & offline. Add a Claude API key in ⚙️ and I can build literally anything.`);
  }
};
$('proSettingsBtn').onclick = () => $('proSettings').classList.toggle('open');
$('proKeyInput').value = Pro.key();
$('proKeyInput').addEventListener('input', () => {
  localStorage.setItem('cr_api_key', $('proKeyInput').value.trim());
  updateProMode();
});
function updateProMode() {
  $('proMode').textContent = Pro.key() ? 'Claude-powered ✨' : 'built-in brain';
}
updateProMode();

function proSay(text) {
  const el = document.createElement('div');
  el.className = 'pm bot';
  el.textContent = text;
  $('proMsgs').appendChild(el);
  $('proMsgs').scrollTop = $('proMsgs').scrollHeight;
  return el;
}
function proUser(text) {
  const el = document.createElement('div');
  el.className = 'pm user';
  el.textContent = text;
  $('proMsgs').appendChild(el);
  $('proMsgs').scrollTop = $('proMsgs').scrollHeight;
}

/* ---------- built-in brain ---------- */
function brainMatch(promptLower) {
  let best = null, bestScore = 0;
  for (const t of PRO_TEMPLATES) {
    const score = t.keys.reduce((n, k) => n + (promptLower.includes(k) ? 1 : 0), 0);
    if (score > bestScore) { bestScore = score; best = t; }
  }
  return best;
}
function brainLang(promptLower) {
  for (const lang of Object.keys(PRO_LANG_STARTERS)) {
    // whole-word match so the "c" in "fibonacci" doesn't count as the C language
    const esc = lang.replace(/[+#]/g, '\\$&');
    if (new RegExp('(^|[^a-z0-9])' + esc + '($|[^a-z0-9])').test(promptLower)) return lang;
  }
  return null;
}

function genericLangProject(lang, prompt) {
  const s = PRO_LANG_STARTERS[lang];
  const header = {
    python: '# ', javascript: '// ', html: '<!-- ', java: '// ', 'c++': '// ',
    c: '// ', 'c#': '// ', go: '// ', rust: '// ', ruby: '# ',
    typescript: '// ', react: '// ', lua: '-- ', php: '// ', sql: '-- ',
    markdown: '', brainfuck: '',
  }[lang] || '// ';
  const bodies = {
    gamelang: GM_COLLECTOR,
    game: GM_COLLECTOR,
    python: `${header}${prompt}\nprint("Hello from Python!")\n\nfor i in range(5):\n    print("count", i)`,
    javascript: `${header}${prompt}\nconsole.log('Hello from JavaScript!');\n\nfor (let i = 0; i < 5; i++) console.log('count', i);`,
    typescript: `${header}${prompt}\nconst greet = (name: string): string => 'Hello, ' + name + '!';\nconsole.log(greet('TypeScript'));\n\nfor (let i = 0; i < 5; i++) console.log('count', i);`,
    react: `${header}${prompt}\nfunction App() {\n  return <h1 style={{fontFamily:'system-ui',textAlign:'center',marginTop:60}}>⚛️ Hello from React!</h1>;\n}\nReactDOM.createRoot(document.getElementById('root')).render(<App />);`,
    lua: `-- ${prompt}\nprint("Hello from Lua!")\nfor i = 1, 5 do print("count " .. i) end`,
    php: `<?php\n// ${prompt}\necho "<h2>Hello from PHP!</h2>";\nfor ($i = 0; $i < 5; $i++) echo "<p>count $i</p>";`,
    sql: `-- ${prompt}\nCREATE TABLE demo (id INTEGER, note TEXT);\nINSERT INTO demo VALUES (1, 'hello'), (2, 'from'), (3, 'SQLite');\nSELECT * FROM demo;`,
    markdown: `# Hello 📝\n\n${prompt}\n\n- rendered **live**\n- fully *offline*`,
    brainfuck: `${prompt}\n++++++++[>++++[>++>+++>+++>+<<<<-]>+>+>->>+[<]<-]>>.>---.+++++++..+++.>>.<-.<.+++.------.--------.>>+.>++.`,
    html: `<!DOCTYPE html>\n<html>\n<body>\n  <h1>Hello!</h1>\n  <p>${prompt}</p>\n</body>\n</html>`,
    java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java!");\n    }\n}`,
    'c++': `#include <iostream>\nint main() {\n    std::cout << "Hello from C++!" << std::endl;\n    return 0;\n}`,
    c: `#include <stdio.h>\nint main() {\n    printf("Hello from C!\\n");\n    return 0;\n}`,
    'c#': `using System;\nclass Program {\n    static void Main() {\n        Console.WriteLine("Hello from C#!");\n    }\n}`,
    go: `package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello from Go!")\n}`,
    rust: `fn main() {\n    println!("Hello from Rust!");\n}`,
    ruby: `puts "Hello from Ruby!"\n5.times { |i| puts "count #{i}" }`,
  };
  return { file: s.file, content: bodies[lang] || '', note: s.note, runs: s.runs };
}

function builtinBrain(prompt) {
  const p = prompt.toLowerCase();

  const tpl = brainMatch(p);
  if (tpl) {
    newProject(tpl.name, tpl.files);
    runProject();
    return tpl.reply + '\n\nFiles are in the sidebar, it\'s already running in the preview ▶';
  }

  const lang = brainLang(p);
  if (lang) {
    const g = genericLangProject(lang, prompt);
    newProject(lang[0].toUpperCase() + lang.slice(1) + ' Script', [{ name: g.file, content: g.content }]);
    if (g.runs) runProject();
    return `Started a ${lang} file for you (${g.file}). ${g.note}` +
      (g.runs ? '\n\nIt\'s running ▶' : '\n\nUse 📦 Export to download it.') +
      '\n\nMy built-in brain only writes starters for this one — add a Claude API key in ⚙️ and I\'ll write the whole thing.';
  }

  return `My built-in brain knows these by heart:
• snake game 🐍  • pong 🏓  • calculator 🧮
• todo app ✅  • clock/stopwatch ⏰  • quiz ❓
• fireworks ✨  • portfolio site 💼
…and I can start files in 17 languages: python, typescript, react,
lua, ruby, php, sql, markdown, brainfuck (all RUN in the preview!)
plus java, c, c++, c#, go, rust to write & export.

Say one of those — or paste a Claude API key in ⚙️ and I can build ANYTHING you describe.`;
}

/* ---------- Claude brain ---------- */
async function claudeBrain(prompt) {
  // Direct browser → Claude API call (CORS enabled via the
  // anthropic-dangerous-direct-browser-access header). Key stays local.
  saveEditorToFile();
  const filesCtx = CR.project.files
    .map(f => `--- ${f.name} ---\n${f.content}`).join('\n').slice(0, 8000);
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': Pro.key(),
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-opus-4-8',
      max_tokens: 16000,
      system: PRO_SYSTEM,
      output_config: { format: { type: 'json_schema', schema: PRO_SCHEMA } },
      messages: [{
        role: 'user',
        content: `Current project "${CR.project.name}" files (for context, may be replaced):\n${filesCtx}\n\nUser request: ${prompt}`,
      }],
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err.error && err.error.message) || ('HTTP ' + res.status));
  }
  const data = await res.json();
  if (data.stop_reason === 'refusal') throw new Error('Claude declined that request.');
  const text = (data.content.find(b => b.type === 'text') || {}).text || '{}';
  const out = JSON.parse(text);

  if (out.files && out.files.length) {
    const name = prompt.slice(0, 30).replace(/[^\w ]/g, '').trim() || 'AI Project';
    newProject(name, out.files);
    runProject();
    return (out.reply || 'Done!') + '\n\nBuilt ' + out.files.length + ' file(s) — running now ▶';
  }
  return out.reply || 'Hmm, I came back empty-handed. Try rephrasing?';
}

/* ---------- send ---------- */
async function proHandle() {
  const prompt = $('proInput').value.trim();
  if (!prompt || Pro.busy) return;
  $('proInput').value = '';
  proUser(prompt);
  Pro.busy = true;
  const thinking = proSay(Pro.key() ? 'Thinking with Claude… ⏳' : 'On it… ⚙️');
  try {
    let reply;
    if (Pro.key()) {
      try {
        reply = await claudeBrain(prompt);
      } catch (e) {
        reply = '⚠️ Claude call failed: ' + e.message + '\n\nFalling back to my built-in brain…\n\n' + builtinBrain(prompt);
      }
    } else {
      await new Promise(r => setTimeout(r, 350)); // tiny "thinking" beat
      reply = builtinBrain(prompt);
    }
    thinking.textContent = reply;
  } catch (e) {
    thinking.textContent = '⚠️ ' + e.message;
  } finally {
    Pro.busy = false;
    $('proMsgs').scrollTop = $('proMsgs').scrollHeight;
  }
}
$('proSend').onclick = proHandle;
$('proInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') proHandle(); });
