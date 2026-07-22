/* =========================================================
   CodeRunner — project templates & Pro Runner's built-in brain
   ========================================================= */

'use strict';

const CR_CONSOLE_HOOK = `<script>
(function(){
  var send=function(t,a){try{parent.postMessage({crConsole:t,args:a},'*')}catch(e){}};
  var fmt=function(x){try{if(typeof x==='object'&&x!==null)return JSON.stringify(x);return String(x)}catch(e){return String(x)}};
  ['log','warn','error','info'].forEach(function(k){
    var o=console[k];
    console[k]=function(){send(k,[].map.call(arguments,fmt));o.apply(console,arguments)};
  });
  window.addEventListener('error',function(e){send('error',[e.message+' ('+(e.filename||'')+':'+e.lineno+')'])});
})();
<\/script>`;

/* ---------- GameLang example programs ---------- */
const GM_COLLECTOR = `# GameLang 🎮 — the coding language that understands games.
# No definitions, no imports, no boilerplate. Every game concept just works.

title = Crystal Rush
game: collector

# --- player & stats (thousands of names resolve automatically) ---
playerspeed = 12
playercolor = neon blue
playerhealth = 5
jumpheight = 11

# --- EQUIPMENT: just name an item and it equips + boosts you ---
glove = red         # gloves/swords/guns add damage
boots = gold        # boots/cape add speed
armor = silver      # armor/shield/potion add health
# also try: sword, axe, hammer, bow, gun, staff, helmet, jetpack, wings

# --- enemies & pickups ---
coins = 12
coincolor = gold
enemies = 4
enemyspeed = 5
enemy1color = purple
enemy1size = 1.6

# --- world ---
skycolor = sunset
groundcolor = grass
gravity = 24

# --- MULTIPLAYER (same keyboard): P1 = WASD, P2 = arrow keys ---
# Works in collector, soccer and racing. True online needs a game server.
multiplayer = off

# Change "game:" to racing, obby, shooter or soccer and hit Run!
# GameLang understands names like herospeed, zombiecolor, ballspeed,
# jetpackjump, playerdamage, enemydefense, camerazoom, fogdensity, laps...`;

const GM_RACING = `# GameLang racing — a whole 3D racing game, zero boilerplate 🏁
title = Turbo GP
game: racing

carcolor = red
carspeed = 30
steering = 2.6
laps = 3

bots = 4
aispeed = 24

night = on
trackcolor = dark gray

# multiplayer = on gives Player 2 the arrow keys (same keyboard).
# True online multiplayer needs a game server — that part no browser can fake.
multiplayer = on`;

const GM_OBBY = `# GameLang obby — a roblox-style 3D obstacle course 🧗
title = Mega Obby
game: obby

platforms = 20
platformgap = 5.4
jumpheight = 12
playerspeed = 9
playercolor = yellow

lavacolor = lava
gravity = 26
skycolor = purple

# fall = respawn at your last checkpoint (every 4th platform)`;

/* ---------- new-project starter templates ---------- */
const CR_STARTERS = [
  {
    id: 'gm', emoji: '🎮', name: 'GameLang (.gm)',
    desc: 'The language that understands games — 3D, zero boilerplate',
    files: [{ name: 'main.gm', content: GM_COLLECTOR }],
  },
  {
    id: 'gmracing', emoji: '🏁', name: 'GameLang: Racing',
    desc: 'A full 3D racing game in 12 lines',
    files: [{ name: 'race.gm', content: GM_RACING }],
  },
  {
    id: 'gmobby', emoji: '🧗', name: 'GameLang: Obby',
    desc: 'Roblox-style obstacle course in 10 lines',
    files: [{ name: 'obby.gm', content: GM_OBBY }],
  },
  {
    id: 'web', emoji: '🌐', name: 'Website (HTML/CSS/JS)',
    desc: 'index.html + style.css + script.js wired together',
    files: [
      { name: 'index.html', content: `<!DOCTYPE html>
<html>
<head>
  <title>My Website</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Hello, CodeRunner! ⚡</h1>
  <p>Edit the files on the left, then hit <b>▶ Run</b>.</p>
  <button id="btn">Click me</button>
  <p id="out"></p>
  <script src="script.js"><\/script>
</body>
</html>` },
      { name: 'style.css', content: `body {
  font-family: system-ui, sans-serif;
  max-width: 640px;
  margin: 48px auto;
  padding: 0 20px;
  background: #f7f9fc;
  color: #1c2430;
}
h1 { color: #2563eb; }
button {
  background: #2563eb; color: #fff; border: none;
  padding: 10px 22px; border-radius: 8px; font-size: 15px; cursor: pointer;
}
button:hover { background: #1d4ed8; }` },
      { name: 'script.js', content: `let clicks = 0;
console.log('script.js loaded — welcome to CodeRunner!');

document.getElementById('btn').addEventListener('click', () => {
  clicks++;
  document.getElementById('out').textContent = 'Clicked ' + clicks + ' times!';
  console.log('click #' + clicks);
});` },
    ],
  },
  {
    id: 'js', emoji: '🟨', name: 'JavaScript Playground',
    desc: 'Just a script — output goes to the console pane',
    files: [
      { name: 'main.js', content: `// JavaScript playground — output shows in the CONSOLE pane below the preview
console.log('Hello from CodeRunner!');

const fib = n => n < 2 ? n : fib(n - 1) + fib(n - 2);
for (let i = 0; i < 10; i++) console.log('fib(' + i + ') =', fib(i));` },
    ],
  },
  {
    id: 'python', emoji: '🐍', name: 'Python',
    desc: 'Runs in-browser via Pyodide (needs internet)',
    files: [
      { name: 'main.py', content: `# Python — runs in your browser via Pyodide (needs internet the first time)
print("Hello from Python in CodeRunner!")

def fib(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a

for i in range(10):
    print(f"fib({i}) = {fib(i)}")` },
    ],
  },
  {
    id: 'ts', emoji: '🔷', name: 'TypeScript',
    desc: 'Compiled in-browser via Babel (needs internet)',
    files: [
      { name: 'main.ts', content: `// TypeScript — compiled in your browser, output in the CONSOLE pane
interface Player {
  name: string;
  score: number;
}

const players: Player[] = [
  { name: 'Ada', score: 92 },
  { name: 'Linus', score: 87 },
  { name: 'Grace', score: 95 },
];

const top = (list: Player[]): Player =>
  list.reduce((a, b) => (b.score > a.score ? b : a));

console.log('Top player:', top(players).name, 'with', top(players).score);
players.forEach(p => console.log(\`\${p.name}: \${p.score}\`));` },
    ],
  },
  {
    id: 'react', emoji: '⚛️', name: 'React (JSX)',
    desc: 'React 18 + Babel from CDN (needs internet)',
    files: [
      { name: 'app.jsx', content: `// React runs right here — render into <div id="root">
const { useState } = React;

function Counter() {
  const [n, setN] = useState(0);
  return (
    <div style={{ fontFamily: 'system-ui', textAlign: 'center', marginTop: 40 }}>
      <h1>⚛️ React in CodeRunner</h1>
      <p style={{ fontSize: 40, margin: 10 }}>{n}</p>
      <button onClick={() => { setN(n + 1); console.log('count:', n + 1); }}
        style={{ fontSize: 18, padding: '10px 26px', borderRadius: 10, border: 'none',
                 background: '#2563eb', color: '#fff', cursor: 'pointer' }}>
        +1
      </button>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<Counter />);` },
    ],
  },
  {
    id: 'lua', emoji: '🌙', name: 'Lua',
    desc: 'Runs via Fengari (needs internet)',
    files: [
      { name: 'main.lua', content: `-- Lua — print() output shows in the CONSOLE pane
print("Hello from Lua!")

local function fib(n)
  if n < 2 then return n end
  return fib(n - 1) + fib(n - 2)
end

for i = 0, 9 do
  print("fib(" .. i .. ") = " .. fib(i))
end` },
    ],
  },
  {
    id: 'ruby', emoji: '💎', name: 'Ruby',
    desc: 'Runs via ruby.wasm (large download, needs internet)',
    files: [
      { name: 'main.rb', content: `# Ruby — runs in your browser via ruby.wasm (first load is big!)
puts "Hello from Ruby!"

def fib(n)
  n < 2 ? n : fib(n - 1) + fib(n - 2)
end

(0..9).each { |i| puts "fib(#{i}) = #{fib(i)}" }` },
    ],
  },
  {
    id: 'php', emoji: '🐘', name: 'PHP',
    desc: 'Runs via php-wasm — output renders in the preview',
    files: [
      { name: 'index.php', content: `<?php
// PHP — output renders straight into the preview via php-wasm
echo "<h2>Hello from PHP!</h2>";

function fib($n) {
    return $n < 2 ? $n : fib($n - 1) + fib($n - 2);
}

echo "<ul>";
for ($i = 0; $i < 10; $i++) {
    echo "<li>fib($i) = " . fib($i) . "</li>";
}
echo "</ul>";` },
    ],
  },
  {
    id: 'sql', emoji: '🗄️', name: 'SQL (SQLite)',
    desc: 'Real SQLite via sql.js — results render as tables',
    files: [
      { name: 'query.sql', content: `-- Real SQLite in your browser. Results render as tables in the preview.
CREATE TABLE players (name TEXT, country TEXT, rating INTEGER);

INSERT INTO players VALUES
  ('Douglas Ferreira', 'Brazil', 95),
  ('Adrien Mercier',   'France', 94),
  ('Sota Ito',         'Japan',  89),
  ('Sadio Traore',     'Senegal', 88);

SELECT * FROM players ORDER BY rating DESC;

SELECT country, MAX(rating) AS best FROM players GROUP BY country ORDER BY best DESC;` },
    ],
  },
  {
    id: 'md', emoji: '📝', name: 'Markdown',
    desc: 'Rendered instantly, fully offline',
    files: [
      { name: 'notes.md', content: `# Markdown in CodeRunner 📝

Write docs, notes or a README — it renders **live** in the preview, *offline*.

## What works
- Headings, **bold**, *italics*, \`inline code\`
- Lists (like this one)
- [Links](https://example.com)

> Blockquotes too!

\`\`\`
code blocks
render like this
\`\`\`` },
    ],
  },
  {
    id: 'bf', emoji: '🤯', name: 'Brainfuck',
    desc: 'Yes, really. Built-in interpreter, offline',
    files: [
      { name: 'main.bf', content: `Classic Hello World program (all other characters are comments)
++++++++[>++++[>++>+++>+++>+<<<<-]>+>+>->>+[<]<-]>>.>---.+++++++..+++.>>.<-.<.+++.------.--------.>>+.>++.` },
    ],
  },
  {
    id: 'game', emoji: '🎮', name: 'Canvas Game Starter',
    desc: 'A moving square you control with arrow keys',
    files: [
      { name: 'index.html', content: `<!DOCTYPE html>
<html>
<head><title>My Game</title>
<style>body{margin:0;background:#111;display:grid;place-items:center;height:100vh}canvas{background:#1b2838;border-radius:8px}</style>
</head>
<body>
<canvas id="c" width="480" height="320"></canvas>
<script src="game.js"><\/script>
</body>
</html>` },
      { name: 'game.js', content: `const ctx = document.getElementById('c').getContext('2d');
const keys = {};
onkeydown = e => keys[e.key] = true;
onkeyup = e => keys[e.key] = false;

const player = { x: 220, y: 140, s: 4 };

function loop() {
  if (keys.ArrowLeft) player.x -= player.s;
  if (keys.ArrowRight) player.x += player.s;
  if (keys.ArrowUp) player.y -= player.s;
  if (keys.ArrowDown) player.y += player.s;
  ctx.clearRect(0, 0, 480, 320);
  ctx.fillStyle = '#4dd97e';
  ctx.fillRect(player.x, player.y, 40, 40);
  requestAnimationFrame(loop);
}
loop();
console.log('Game started — use the arrow keys!');` },
    ],
  },
];

/* ---------- Pro Runner: built-in brain ----------
   Each entry: keys (all lowercase substrings), name, reply, files.
   The brain picks the entry with the most keyword hits.        */
const PRO_TEMPLATES = [
  {
    keys: ['racing', 'race', 'kart', 'driving', 'car game', 'need for speed'], emoji: '🏁', name: 'Turbo GP',
    reply: 'Say no more — one line of GameLang and you get a whole 3D racing game: AI rivals, laps, night mode, and same-keyboard multiplayer (P2 = arrow keys). True internet play needs a game server, but everything else is real and running. 🏁',
    files: [{ name: 'race.gm', content: GM_RACING }],
  },
  {
    keys: ['roblox', 'obby', 'parkour', 'obstacle course', 'platformer'], emoji: '🧗', name: 'Mega Obby',
    reply: 'Built you a roblox-style obby in GameLang — blocky avatar, floating platforms over lava, moving parts, checkpoints. Ten lines of .gm, whole 3D game. 🧗',
    files: [{ name: 'obby.gm', content: GM_OBBY }],
  },
  {
    keys: ['gamelang', 'gm file', 'game language', '3d game'], emoji: '🎮', name: 'GameLang Demo',
    reply: 'This is GameLang — the language that understands games. playerspeed, enemycolor, jumpheight, gravity… thousands of names just work, and "game:" generates an entire 3D game. Switch it to racing / obby / shooter / soccer and re-run! 🎮',
    files: [{ name: 'main.gm', content: GM_COLLECTOR }],
  },
  {
    keys: ['snake'], emoji: '🐍', name: 'Snake Game',
    reply: "Built you a classic Snake game — arrow keys to steer, eat the red food, don't bite yourself! 🐍",
    files: [
      { name: 'index.html', content: `<!DOCTYPE html>
<html><head><title>Snake</title>
<style>body{margin:0;background:#0d1117;display:grid;place-items:center;height:100vh;font-family:monospace;color:#fff}
canvas{background:#161b22;border-radius:8px}#score{margin:10px;font-size:18px}</style></head>
<body><div id="score">Score: 0</div><canvas id="c" width="400" height="400"></canvas>
<script src="snake.js"><\/script></body></html>` },
      { name: 'snake.js', content: `const ctx = document.getElementById('c').getContext('2d');
const G = 20, N = 20;
let snake, dir, food, score, dead, tick = 0;

function reset() {
  snake = [{x: 10, y: 10}];
  dir = {x: 1, y: 0};
  food = spawn();
  score = 0; dead = false;
  document.getElementById('score').textContent = 'Score: 0';
}
function spawn() {
  let p;
  do { p = {x: Math.floor(Math.random()*N), y: Math.floor(Math.random()*N)}; }
  while (snake.some(s => s.x === p.x && s.y === p.y));
  return p;
}
onkeydown = e => {
  if (e.key === 'ArrowUp' && dir.y !== 1) dir = {x: 0, y: -1};
  if (e.key === 'ArrowDown' && dir.y !== -1) dir = {x: 0, y: 1};
  if (e.key === 'ArrowLeft' && dir.x !== 1) dir = {x: -1, y: 0};
  if (e.key === 'ArrowRight' && dir.x !== -1) dir = {x: 1, y: 0};
  if (dead && e.key === ' ') reset();
};
function step() {
  const h = {x: (snake[0].x + dir.x + N) % N, y: (snake[0].y + dir.y + N) % N};
  if (snake.some(s => s.x === h.x && s.y === h.y)) { dead = true; return; }
  snake.unshift(h);
  if (h.x === food.x && h.y === food.y) {
    score += 10; food = spawn();
    document.getElementById('score').textContent = 'Score: ' + score;
    console.log('nom! score =', score);
  } else snake.pop();
}
function draw() {
  ctx.fillStyle = '#161b22'; ctx.fillRect(0, 0, 400, 400);
  ctx.fillStyle = '#ff5470'; ctx.fillRect(food.x*G+2, food.y*G+2, G-4, G-4);
  snake.forEach((s, i) => {
    ctx.fillStyle = i ? '#2fd672' : '#4dd97e';
    ctx.fillRect(s.x*G+1, s.y*G+1, G-2, G-2);
  });
  if (dead) {
    ctx.fillStyle = '#fff'; ctx.font = '26px monospace'; ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', 200, 190);
    ctx.font = '14px monospace'; ctx.fillText('press SPACE to restart', 200, 220);
  }
}
reset();
setInterval(() => { if (!dead && ++tick) step(); draw(); }, 110);
console.log('Snake ready — arrow keys!');` },
    ],
  },
  {
    keys: ['pong', 'paddle'], emoji: '🏓', name: 'Pong',
    reply: 'One Pong, coming up — W/S for the left paddle, you vs a simple AI. First to 7! 🏓',
    files: [
      { name: 'index.html', content: `<!DOCTYPE html>
<html><head><title>Pong</title>
<style>body{margin:0;background:#0d1117;display:grid;place-items:center;height:100vh}canvas{background:#161b22;border-radius:8px}</style>
</head><body><canvas id="c" width="560" height="360"></canvas><script src="pong.js"><\/script></body></html>` },
      { name: 'pong.js', content: `const ctx = document.getElementById('c').getContext('2d');
const W = 560, H = 360;
let ly = 150, ry = 150, bx = 280, by = 180, vx = 4, vy = 2.4, ls = 0, rs = 0;
const keys = {};
onkeydown = e => keys[e.key.toLowerCase()] = true;
onkeyup = e => keys[e.key.toLowerCase()] = false;

function reset(d) { bx = 280; by = 180; vx = 4 * d; vy = (Math.random() * 4 - 2) || 1.5; }
setInterval(() => {
  if (keys.w) ly -= 6; if (keys.s) ly += 6;
  ly = Math.max(0, Math.min(H - 60, ly));
  ry += Math.sign(by - (ry + 30)) * 4.2;           // AI follows the ball
  ry = Math.max(0, Math.min(H - 60, ry));
  bx += vx; by += vy;
  if (by < 6 || by > H - 6) vy = -vy;
  if (bx < 22 && by > ly && by < ly + 60) { vx = Math.abs(vx) * 1.04; vy += (by - ly - 30) * 0.06; }
  if (bx > W - 22 && by > ry && by < ry + 60) { vx = -Math.abs(vx) * 1.04; vy += (by - ry - 30) * 0.06; }
  if (bx < 0) { rs++; console.log('AI scores!', ls + '-' + rs); reset(1); }
  if (bx > W) { ls++; console.log('You score!', ls + '-' + rs); reset(-1); }
  ctx.fillStyle = '#161b22'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#2b3442'; for (let y = 0; y < H; y += 24) ctx.fillRect(W/2 - 2, y, 4, 12);
  ctx.fillStyle = '#4dd97e'; ctx.fillRect(14, ly, 8, 60);
  ctx.fillStyle = '#ff5470'; ctx.fillRect(W - 22, ry, 8, 60);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 6, 0, 7); ctx.fill();
  ctx.font = '22px monospace'; ctx.textAlign = 'center';
  ctx.fillText(ls + '   ' + rs, W / 2, 30);
}, 16);
console.log('Pong ready — W/S to move!');` },
    ],
  },
  {
    keys: ['calculator', 'calc'], emoji: '🧮', name: 'Calculator',
    reply: 'Here is a clean working calculator with keyboard support. 🧮',
    files: [
      { name: 'index.html', content: `<!DOCTYPE html>
<html><head><title>Calculator</title><link rel="stylesheet" href="calc.css"></head>
<body><div id="calc"><input id="display" readonly value="0"><div id="pad"></div></div>
<script src="calc.js"><\/script></body></html>` },
      { name: 'calc.css', content: `body{margin:0;height:100vh;display:grid;place-items:center;background:#0d1117;font-family:system-ui}
#calc{background:#161b22;padding:18px;border-radius:16px;box-shadow:0 20px 60px #0008}
#display{width:100%;box-sizing:border-box;font-size:30px;text-align:right;padding:12px;border:none;border-radius:10px;background:#0a0e14;color:#4dd97e;margin-bottom:12px;font-family:monospace}
#pad{display:grid;grid-template-columns:repeat(4,64px);gap:8px}
#pad button{height:52px;font-size:19px;border:none;border-radius:10px;background:#242c3b;color:#e6edf3;cursor:pointer}
#pad button:hover{background:#2f3a4d}
#pad button.op{background:#2563eb;color:#fff}
#pad button.eq{background:#16a34a;color:#fff}` },
      { name: 'calc.js', content: `const d = document.getElementById('display');
const pad = document.getElementById('pad');
let cur = '0';
'C ± % ÷ 7 8 9 × 4 5 6 − 1 2 3 + 0 . ⌫ ='.split(' ').forEach(k => {
  const b = document.createElement('button');
  b.textContent = k;
  if ('÷×−+'.includes(k)) b.className = 'op';
  if (k === '=') b.className = 'eq';
  b.onclick = () => press(k);
  pad.appendChild(b);
});
function press(k) {
  if (k === 'C') cur = '0';
  else if (k === '⌫') cur = cur.length > 1 ? cur.slice(0, -1) : '0';
  else if (k === '±') cur = cur.startsWith('-') ? cur.slice(1) : '-' + cur;
  else if (k === '%') cur = String(parseFloat(evaluate(cur)) / 100);
  else if (k === '=') { const r = evaluate(cur); console.log(cur, '=', r); cur = r; }
  else cur = cur === '0' && '0123456789'.includes(k) ? k : cur + k;
  d.value = cur;
}
function evaluate(s) {
  try {
    const js = s.replace(/÷/g, '/').replace(/×/g, '*').replace(/−/g, '-');
    if (!/^[-+*/.() 0-9]+$/.test(js)) return 'ERR';
    const r = Function('"use strict";return(' + js + ')')();
    return Number.isFinite(r) ? String(Math.round(r * 1e10) / 1e10) : 'ERR';
  } catch (e) { return 'ERR'; }
}
onkeydown = e => {
  const map = { '/': '÷', '*': '×', '-': '−', 'Enter': '=', 'Backspace': '⌫', 'Escape': 'C' };
  const k = map[e.key] || e.key;
  if ('0123456789.+'.includes(e.key) || map[e.key]) press(k);
};
console.log('Calculator ready — clicks or keyboard both work.');` },
    ],
  },
  {
    keys: ['todo', 'to-do', 'task list', 'checklist'], emoji: '✅', name: 'Todo App',
    reply: 'Made you a todo app with add / complete / delete, and it saves to localStorage so your list survives refreshes. ✅',
    files: [
      { name: 'index.html', content: `<!DOCTYPE html>
<html><head><title>Todo</title>
<style>body{font-family:system-ui;background:#f2f5f9;max-width:480px;margin:40px auto;padding:0 16px}
h1{color:#2563eb}#row{display:flex;gap:8px}#inp{flex:1;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font-size:15px}
#add{background:#2563eb;color:#fff;border:none;border-radius:8px;padding:0 18px;font-size:20px;cursor:pointer}
li{list-style:none;display:flex;align-items:center;gap:10px;background:#fff;margin:8px 0;padding:10px 12px;border-radius:10px;box-shadow:0 2px 8px #0001}
li.done span{text-decoration:line-through;color:#94a3b8}li span{flex:1}
li button{border:none;background:none;cursor:pointer;font-size:15px}</style></head>
<body><h1>📝 Todo</h1><div id="row"><input id="inp" placeholder="What needs doing?"><button id="add">+</button></div>
<ul id="list"></ul><script src="todo.js"><\/script></body></html>` },
      { name: 'todo.js', content: `let todos = JSON.parse(localStorage.getItem('todos') || '[]');
const list = document.getElementById('list');
const inp = document.getElementById('inp');

function save() { localStorage.setItem('todos', JSON.stringify(todos)); }
function render() {
  list.innerHTML = '';
  todos.forEach((t, i) => {
    const li = document.createElement('li');
    li.className = t.done ? 'done' : '';
    const check = document.createElement('button');
    check.textContent = t.done ? '✅' : '⬜';
    check.onclick = () => { t.done = !t.done; save(); render(); };
    const span = document.createElement('span');
    span.textContent = t.text;
    const del = document.createElement('button');
    del.textContent = '🗑️';
    del.onclick = () => { todos.splice(i, 1); save(); render(); };
    li.append(check, span, del);
    list.appendChild(li);
  });
}
function add() {
  const v = inp.value.trim();
  if (!v) return;
  todos.push({ text: v, done: false });
  inp.value = '';
  save(); render();
  console.log('added todo:', v);
}
document.getElementById('add').onclick = add;
inp.onkeydown = e => { if (e.key === 'Enter') add(); };
render();
console.log('Todo app ready —', todos.length, 'saved items loaded.');` },
    ],
  },
  {
    keys: ['clock', 'timer', 'stopwatch'], emoji: '⏰', name: 'Clock & Stopwatch',
    reply: 'A live digital clock plus a stopwatch with start/stop/reset. ⏰',
    files: [
      { name: 'index.html', content: `<!DOCTYPE html>
<html><head><title>Clock</title>
<style>body{margin:0;height:100vh;display:grid;place-items:center;background:#0d1117;color:#e6edf3;font-family:monospace;text-align:center}
#time{font-size:64px;color:#4dd97e}#date{color:#8b98a9;margin-top:6px}
#sw{font-size:40px;margin-top:34px;color:#3bb2f6}
button{background:#242c3b;color:#e6edf3;border:none;border-radius:8px;padding:9px 18px;margin:12px 4px 0;font-size:14px;cursor:pointer}</style></head>
<body><div><div id="time"></div><div id="date"></div><div id="sw">00:00.0</div>
<div><button id="go">start</button><button id="rst">reset</button></div></div>
<script src="clock.js"><\/script></body></html>` },
      { name: 'clock.js', content: `const pad = n => String(n).padStart(2, '0');
setInterval(() => {
  const n = new Date();
  document.getElementById('time').textContent = pad(n.getHours()) + ':' + pad(n.getMinutes()) + ':' + pad(n.getSeconds());
  document.getElementById('date').textContent = n.toDateString();
}, 250);

let ms = 0, on = false, last = 0;
setInterval(() => {
  if (on) { ms += Date.now() - last; last = Date.now(); }
  const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, t = Math.floor(ms / 100) % 10;
  document.getElementById('sw').textContent = pad(m) + ':' + pad(s) + '.' + t;
}, 100);
document.getElementById('go').onclick = function () {
  on = !on; last = Date.now();
  this.textContent = on ? 'stop' : 'start';
  console.log(on ? 'stopwatch started' : 'stopwatch stopped');
};
document.getElementById('rst').onclick = () => { ms = 0; console.log('stopwatch reset'); };
console.log('Clock running.');` },
    ],
  },
  {
    keys: ['particle', 'fireworks', 'confetti'], emoji: '✨', name: 'Particle Fireworks',
    reply: 'Click anywhere in the preview for fireworks! ✨',
    files: [
      { name: 'index.html', content: `<!DOCTYPE html>
<html><head><title>Fireworks</title>
<style>body{margin:0;overflow:hidden;background:#05070d}canvas{display:block}</style></head>
<body><canvas id="c"></canvas><script src="fx.js"><\/script></body></html>` },
      { name: 'fx.js', content: `const c = document.getElementById('c'), ctx = c.getContext('2d');
c.width = innerWidth; c.height = innerHeight;
onresize = () => { c.width = innerWidth; c.height = innerHeight; };
const parts = [];
function boom(x, y) {
  const hue = Math.random() * 360;
  for (let i = 0; i < 90; i++) {
    const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 5;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 60 + Math.random() * 40, hue: hue + Math.random() * 40 });
  }
  console.log('boom at', Math.round(x), Math.round(y));
}
onclick = e => boom(e.clientX, e.clientY);
setInterval(() => boom(Math.random() * c.width, Math.random() * c.height * 0.6), 1400);
(function loop() {
  ctx.fillStyle = 'rgba(5,7,13,0.22)'; ctx.fillRect(0, 0, c.width, c.height);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.045; p.life--;
    ctx.fillStyle = 'hsla(' + p.hue + ',90%,60%,' + Math.max(0, p.life / 80) + ')';
    ctx.fillRect(p.x, p.y, 2.5, 2.5);
    if (p.life <= 0) parts.splice(i, 1);
  }
  requestAnimationFrame(loop);
})();` },
    ],
  },
  {
    keys: ['quiz', 'trivia'], emoji: '❓', name: 'Quiz App',
    reply: 'A little trivia quiz with scoring — edit the questions array in quiz.js to make it yours. ❓',
    files: [
      { name: 'index.html', content: `<!DOCTYPE html>
<html><head><title>Quiz</title>
<style>body{font-family:system-ui;background:#0d1117;color:#e6edf3;max-width:520px;margin:48px auto;padding:0 18px}
#q{font-size:20px;font-weight:700;margin-bottom:16px}
.opt{display:block;width:100%;text-align:left;background:#161b22;color:#e6edf3;border:1px solid #2b3442;border-radius:10px;padding:12px 14px;margin:8px 0;font-size:15px;cursor:pointer}
.opt:hover{border-color:#3bb2f6}.opt.right{background:#14532d;border-color:#22c55e}.opt.wrong{background:#5a1a2a;border-color:#ff5470}
#score{color:#8b98a9;margin-top:16px}</style></head>
<body><div id="q"></div><div id="opts"></div><div id="score"></div>
<script src="quiz.js"><\/script></body></html>` },
      { name: 'quiz.js', content: `const questions = [
  { q: 'What does HTML stand for?', o: ['HyperText Markup Language', 'HighText Machine Language', 'Hyperlink Text Mode Language'], a: 0 },
  { q: 'Which language runs natively in browsers?', o: ['Python', 'JavaScript', 'C++'], a: 1 },
  { q: 'What does CSS control?', o: ['Logic', 'Style & layout', 'Databases'], a: 1 },
  { q: 'console.log() does what?', o: ['Prints to the console', 'Logs the user in', 'Saves a file'], a: 0 },
];
let i = 0, score = 0, locked = false;
function show() {
  locked = false;
  const cur = questions[i];
  document.getElementById('q').textContent = (i + 1) + '. ' + cur.q;
  const opts = document.getElementById('opts');
  opts.innerHTML = '';
  cur.o.forEach((t, j) => {
    const b = document.createElement('button');
    b.className = 'opt'; b.textContent = t;
    b.onclick = () => pick(b, j);
    opts.appendChild(b);
  });
  document.getElementById('score').textContent = 'Score: ' + score + ' / ' + questions.length;
}
function pick(btn, j) {
  if (locked) return;
  locked = true;
  const right = questions[i].a === j;
  btn.className = 'opt ' + (right ? 'right' : 'wrong');
  if (right) score++;
  console.log(right ? 'correct!' : 'wrong!', 'score =', score);
  setTimeout(() => {
    i++;
    if (i < questions.length) show();
    else {
      document.getElementById('q').textContent = '🎉 Done! You scored ' + score + ' / ' + questions.length;
      document.getElementById('opts').innerHTML = '';
    }
  }, 800);
}
show();` },
    ],
  },
  {
    keys: ['portfolio', 'personal site', 'landing'], emoji: '💼', name: 'Portfolio Site',
    reply: 'A sleek one-page portfolio — swap in your name, links and projects. 💼',
    files: [
      { name: 'index.html', content: `<!DOCTYPE html>
<html><head><title>Portfolio</title><link rel="stylesheet" href="style.css"></head>
<body>
<header><h1>Your Name</h1><p>Developer • Designer • Builder of cool things</p></header>
<section><h2>Projects</h2>
  <div class="grid">
    <div class="card"><h3>⚽ World Football 3D</h3><p>A 3D football game with 211 nations.</p></div>
    <div class="card"><h3>⚡ CodeRunner</h3><p>An in-browser IDE with an AI assistant.</p></div>
    <div class="card"><h3>🚀 Your Next Idea</h3><p>Describe it to Pro Runner…</p></div>
  </div>
</section>
<footer>Built with CodeRunner ⚡</footer>
</body></html>` },
      { name: 'style.css', content: `*{box-sizing:border-box}body{margin:0;font-family:system-ui;background:#0b1020;color:#e6edf3}
header{padding:90px 24px 60px;text-align:center;background:radial-gradient(600px 300px at 50% -60px,#1d3a6e,transparent)}
header h1{font-size:44px;margin:0;background:linear-gradient(90deg,#4dd97e,#3bb2f6);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
header p{color:#8b98a9}
section{max-width:900px;margin:0 auto;padding:20px 24px 60px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px}
.card{background:#141a2e;border:1px solid #253055;border-radius:14px;padding:18px;transition:transform .15s}
.card:hover{transform:translateY(-4px)}
footer{text-align:center;color:#586380;padding:30px}` },
    ],
  },
];

/* generic per-language starters for "write X in <lang>" asks the brain can't template */
const PRO_LANG_STARTERS = {
  gamelang:   { file: 'main.gm',  runs: true,  note: 'GameLang understands everything about games — playerspeed, enemies, gravity, thousands of names just work. Change "game:" to racing / obby / shooter / soccer.' },
  game:       { file: 'main.gm',  runs: true,  note: 'Made it in GameLang (.gm) — the language that understands games. Change "game:" to racing / obby / shooter / soccer and re-run.' },
  python:     { file: 'main.py',  runs: true,  note: 'Python runs right here via Pyodide (needs internet).' },
  typescript: { file: 'main.ts',  runs: true,  note: 'TypeScript compiles & runs right here via Babel (needs internet).' },
  javascript: { file: 'main.js',  runs: true,  note: 'JavaScript runs natively in the preview.' },
  react:      { file: 'app.jsx',  runs: true,  note: 'React 18 runs right here (CDN, needs internet).' },
  html:       { file: 'index.html', runs: true, note: 'Runs live in the preview.' },
  lua:        { file: 'main.lua', runs: true,  note: 'Lua runs right here via Fengari (needs internet).' },
  ruby:       { file: 'main.rb',  runs: true,  note: 'Ruby runs right here via ruby.wasm (big first download, needs internet).' },
  php:        { file: 'index.php', runs: true, note: 'PHP runs right here via php-wasm — output renders in the preview (needs internet).' },
  sql:        { file: 'query.sql', runs: true, note: 'Real SQLite via sql.js — SELECT results render as tables (needs internet).' },
  markdown:   { file: 'notes.md', runs: true,  note: 'Markdown renders instantly in the preview, fully offline.' },
  brainfuck:  { file: 'main.bf',  runs: true,  note: 'Runs on the built-in interpreter, fully offline. Why? Because we can.' },
  java:       { file: 'Main.java', runs: false, note: 'Browsers can\'t run Java — download the file and run it with `javac Main.java && java Main`.' },
  'c++':      { file: 'main.cpp', runs: false, note: 'Browsers can\'t run C++ — download and build with `g++ main.cpp -o app`.' },
  c:          { file: 'main.c',   runs: false, note: 'Browsers can\'t run C — download and build with `gcc main.c -o app`.' },
  'c#':       { file: 'Program.cs', runs: false, note: 'Browsers can\'t run C# — download and run with `dotnet run`.' },
  go:         { file: 'main.go',  runs: false, note: 'Browsers can\'t run Go — download and run with `go run main.go`.' },
  rust:       { file: 'main.rs',  runs: false, note: 'Browsers can\'t run Rust — download and build with `rustc main.rs`.' },
};
