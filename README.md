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

## Login with Google

The game has a sign-in screen with **Login with Google** (via Google Identity
Services) and a **Play as Guest** option. Signing in gives you a player profile —
your name and avatar in the menu — and a career record (played / won / drawn /
lost, goals for & against) that is saved per account on your device and shown
after every match.

The Google button needs a free OAuth Client ID (guest mode works without it):

1. Go to [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials)
   (create a project if you don't have one).
2. **Create Credentials → OAuth client ID → Web application.**
3. Under **Authorized JavaScript origins** add where you host the game, e.g.
   `https://<your-username>.github.io` and `http://localhost:8000` for local play.
4. Copy the Client ID (ends in `.apps.googleusercontent.com`) and paste it into
   the one-liner near the bottom of `index.html`:

```html
<script>
  window.GOOGLE_CLIENT_ID = 'YOUR_CLIENT_ID.apps.googleusercontent.com';
</script>
```

That's the whole setup. Note: this is a fully static game with no server, so the
Google ID token is decoded in the browser and used only as a game identity —
nothing is sent anywhere, and stats live in your browser's localStorage.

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
