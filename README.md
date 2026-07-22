# ⚡ CodeRunner

**Code it. Run it. Ship it.** CodeRunner is a browser IDE that runs entirely as a
static site — no server, no build step, no signup. Write multi-file projects,
run them live, get AI help from **Pro Runner**, publish share-links, and export
your project as a website or a ready-to-build iOS/Android app.

Open `index.html` and you're coding.

## What it does

- **Multi-file editor** — create/rename/delete files (HTML, CSS, JS, Python, more),
  tab-friendly editor, auto-save to your browser, Ctrl+Enter to run.
- **▶ Run with live preview** — your files are combined (scripts & stylesheets
  inlined by filename) and executed in a sandboxed preview, with a real
  **console pane** capturing `console.log/warn/error` and runtime errors from
  your code.
- **🎮 GameLang (`.gm`) — CodeRunner's own language that understands games.**
  No definitions, no imports, no boilerplate: the engine ships with a huge
  built-in vocabulary of game concepts, so `playerspeed = 12` just works and
  `game: racing` generates an entire playable 3D game (built on Three.js,
  runs offline).
  - **Game types:** `racing` (laps, AI rivals, same-keyboard multiplayer),
    `obby` (roblox-style obstacle course with blocky avatar, lava,
    checkpoints), `shooter`, `soccer`, `collector`, `platformer`.
  - **Effectively unlimited variables:** ~45 entities × ~30 properties ×
    synonyms × indexes all resolve — `playerspeed`, `herospeed`,
    `zombiecolor`, `enemy3size`, `enemy2defense`, `jumpheight`, `gravity`,
    `skycolor`, `fogdensity`, `camerazoom`, `ballspeed`, `playerdamage`,
    `cooldown`, `mana`, `lapcount`, `bots`… plus color words (`neon blue`,
    `dark red`, `sunset`, `rainbow`), plurals, and `spawn 12 enemies` style
    commands. Unknown lines are ignored gracefully.
  - **Items & equipment:** name a `glove`, `sword`, `axe`, `hammer`, `bow`,
    `gun`, `staff`, `shield`, `armor`, `helmet`, `boots`, `jetpack`, `wings`,
    `cape` or `potion` and it equips automatically — weapons add damage
    (and render in your avatar's hand), boots add speed, armor/shield add
    health, jetpack/wings add jump. Override any stat: `glovedamage = 8`,
    `bootsspeed = 6`.
  - **Multiplayer:** `multiplayer = on` gives real same-keyboard 2-player in
    **racing** (P2 = arrow keys), **soccer** (blue vs red 1v1) and
    **collector** (co-op, split-follow camera). True *online* multiplayer
    needs a game server, and GameLang says so honestly.

  ```gm
  title = Turbo GP
  game: racing
  carcolor = red
  carspeed = 30
  laps = 3
  bots = 4
  night = on
  multiplayer = on
  ```
  …is a complete 3D racing game.

- **12 more runnable languages** (runtimes load on demand from CDNs, so most
  need internet the first time):
  | Language | How it runs |
  |---|---|
  | HTML / CSS / JavaScript | natively, offline |
  | TypeScript | compiled in-browser (Babel) |
  | React JSX / TSX | React 18 + Babel from CDN, renders into `#root` |
  | Python | Pyodide (CPython in WebAssembly) |
  | Lua | Fengari |
  | Ruby | ruby.wasm |
  | PHP | php-wasm (output renders into the preview) |
  | SQL | sql.js — real SQLite, SELECT results render as tables |
  | Markdown | built-in renderer, offline |
  | Brainfuck | built-in interpreter, offline 🤯 |

  Java, C, C++, C#, Go and Rust can be **written and exported** with starter
  files, but browsers genuinely can't execute them — CodeRunner says so
  honestly and gives you the exact build command instead.
- **🤖 Pro Runner** — the robot in the sidebar that writes code *and runs it for you*:
  - **Built-in brain** (offline, instant): ask for a snake game, pong,
    calculator, todo app, clock, quiz, fireworks, portfolio site… it writes the
    files, loads them, and hits Run. Plus starter files for 10 languages.
  - **Claude-powered mode** (optional): paste an Anthropic API key in ⚙️ and Pro
    Runner calls the Claude API (`claude-opus-4-8`) directly from your browser
    to build *anything you describe*, using structured outputs so the generated
    files always land cleanly. The key lives only in your localStorage.
- **🔗 Publish** — one click publishes to the **Online Projects** gallery and
  mints a share-link that carries your whole project inside the URL. Anyone who
  opens the link gets your project loaded and running in their CodeRunner.
- **🌐 Online Projects** — browse published projects, **▶ Test** any of them in a
  full-screen runner, or open a copy in your editor. Ships with a showcase
  project: **World Football 3D** (see below).
- **📦 Export**
  - **Standalone HTML** — one merged file that runs anywhere.
  - **Web App ZIP** — all files + a PWA manifest, ready to drop on GitHub
    Pages/Netlify (that's how you get a permanent public URL).
  - **iOS App Package** — a complete Capacitor project zip +
    `BUILD_IPA_INSTRUCTIONS.md`. *Honesty note:* a signed `.ipa` can only be
    produced by Xcode with your Apple Developer account — that's an Apple
    platform rule, so CodeRunner gives you the finished project and the
    10-minute build walkthrough instead of a fake binary.
  - **Android App Package** — same idea: Capacitor project +
    `BUILD_APK_AAB_INSTRUCTIONS.md` for producing the `.apk`/`.aab` in Android
    Studio with your keystore.
- **Ad banner** — the top bar rotates house ads (and can be closed). To earn
  real revenue, plug your own ad network unit (e.g. AdSense) into the marked
  slot — see the `MONETIZATION NOTE` comment in `index.html`.

## Project layout

```
index.html        CodeRunner shell (layout, styles, ad slot)
cr/app.js         Editor, files, project storage, run engine, console, ads
cr/templates.js   Starter templates + Pro Runner's built-in brain library
cr/prorunner.js   Pro Runner chat: built-in brain + optional Claude API mode
cr/projects.js    Publish, share-links (#p=), Online Projects gallery
cr/export.js      ZIP writer + Standalone HTML / Web / iOS / Android exports
cr/gamelang.js    GameLang (.gm): parser + Three.js game engine (6 game types)
game/             ⚽ World Football 3D — full 3D football game (showcase
                  project; own README inside)
```

## Hosting it (recommended)

Push this repo to GitHub and enable GitHub Pages — CodeRunner, the share-links,
and the World Football 3D showcase all work from any static host, no backend
needed.
