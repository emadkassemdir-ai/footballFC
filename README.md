# ⚽ World Football 3D

A FIFA-style 3D football game that runs entirely in the browser — no build step, no
server, no dependencies to install. Pick any of the **211 FIFA nations** (every
confederation: UEFA, CONMEBOL, CONCACAF, CAF, AFC, OFC), each with its own generated
23-man squad, kit colours, and team rating, and play a full 11-v-11 match.

## Play

Open `index.html` in any modern browser. That's it.

If your browser blocks local files, serve the folder instead:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Features

- **All 211 FIFA member nations** with flags, confederations, and realistic team ratings
- **Full squads** — every country has a deterministic generated squad (names styled by
  region, per-player ratings, pace, and skill that affect gameplay)
- **3D match engine** built on Three.js: stadium, stands, floodlit night atmosphere,
  animated low-poly players in national kits, TV-style chase camera
- **Real match flow**: kickoffs, goals with celebrations and scorer credits, corners,
  goal kicks, throw-ins, goalkeepers who catch and distribute, own goals
- **AI teammates and opponents** — formation play (4-3-3), pressing, support runs,
  dribbling, passing, and shooting, all scaled by team rating
- **Match HUD**: scoreboard, 90-minute clock, live minimap, possession & shot stats
  at full time
- **Touch controls** (virtual joystick + buttons) on mobile, plus sound effects
  (whistle, kicks, crowd) via WebAudio

## Controls

| Action | Keys |
|--------|------|
| Move | WASD / Arrow keys |
| Pass | Z or K |
| Shoot / Tackle | Space or X |
| Sprint | Shift |
| Pause | P |

You always control the highlighted player (green ring); control switches
automatically to the player nearest the ball.

## Project layout

```
index.html    UI screens (nation select, match-up, HUD, full time) and styles
js/data.js    All 211 nations + procedural squad generation
js/game.js    Three.js match engine: rendering, physics, AI, input, audio
lib/three.min.js  Three.js r160 (vendored, so the game works offline)
```

Squads are fictional — names are generated deterministically per country from
regional name pools, so the same nation always fields the same players.
