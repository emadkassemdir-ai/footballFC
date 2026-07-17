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

## Game modes

- **Kick Off** — quick match, any nation vs any nation.
- **Dream Squad** — Ultimate-Team-style card mode: open Bronze/Silver/Gold packs
  with coins or gems, pull player cards up to rare **Icons** (88–96 OVR), and an
  auto-built best XI (out-of-position cards take a rating penalty) that you take
  into real matches in a custom purple kit. Everything is procedurally generated —
  the pack/card *mechanics* are the genre standard; no real player likenesses,
  names, or EA assets are used.
- **World Cup** — pick your home country and lead it through a full 32-team
  tournament: seeded group-stage draw, 3 group matches, then R16 → QF → SF → Final.
  Every other fixture is simulated from team ratings; drawn knockout ties go to
  penalties. Win it for a huge coin/gem reward. Tournament progress is saved.
- **Penalty Shootout** — best-of-five from the spot: aim with a moving reticle
  when shooting, pick your dive when keeping.

## Coins, gems, quests & the store

- **🪙 Coins** are earned from every match (result + goals) and from quests.
- **💎 Gems** are the premium currency: earn them from quests, the (demo)
  rewarded ad, or (demo) gem-pack purchases.
- **Quests** — 3 daily quests that reset each day plus 7 career quests
  (hat-tricks, shootout wins, winning the World Cup…), each paying coins/gems.
- **Store** — gem packs, gems→coins exchange, one-match boosts (Team Talk +3 OVR,
  Rocket Boots +12% speed, Precision shooting) selectable on the match-up screen,
  and permanent cosmetics (Golden Ball, Mega Fireworks).

### About the in-app purchases and ads (please read)

Purchases and rewarded ads run in **demo mode** — clearly labelled, no real money
moves and no real ads load. Real revenue requires accounts only you can create:
a payment provider (Stripe, or an app store's billing if you wrap the game as an
app) and an ad network (e.g. AdMob/AdSense) tied to your identity and bank
account. The integration points are marked with `MONETIZATION NOTE` /
`PRODUCTION:` comments at the top of `js/economy.js` — plug the SDKs in there
and grant the gems in their verified success callbacks.

### About player likenesses

Real players' names, faces and bodies are licensed (FIFPro/club deals), so they
can't be shipped in this game. Instead every nation gets a deterministic
generated squad with region-styled names and visually varied players — heights,
builds, skin tones, hairstyles, boots and shirt numbers are all generated
per player.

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
| Lob / cross | C |
| Knock-on sprint burst | E |
| Shoot / Tackle | Space or X |
| Sprint | Shift |
| Pause | P |

## Broadcast presentation

Matches come with the full TV package: a looping crowd-ambience bed that erupts
on goals, a commentary ticker, lower-third goal graphics with scorer and minute,
slow-motion **instant replays** of every goal from a pitchside camera (skippable
with shoot/pass), and post-match **player ratings** with a Man of the Match.

You always control the highlighted player (green ring); control switches
automatically to the player nearest the ball.

## Project layout

```
index.html       UI screens (hub, nation select, match-up, World Cup, Dream
                 Squad, quests, store, HUD, full time) and styles
js/data.js       All 211 nations + procedural squad generation
js/economy.js    Coins & gems, quests, store, demo IAP/ads, screen navigation
js/auth.js       Login with Google (GIS) + guest profiles + career stats
js/dreamsquad.js Dream Squad: card packs, rarities, collection, best-XI builder
js/worldcup.js   32-team World Cup: seeded draw, groups, knockout, simulation
js/game.js       Three.js match engine: rendering, physics, AI, penalties,
                 replays, commentary, ratings, confetti, input, audio
lib/three.min.js Three.js r160 (vendored, so the game works offline)
```

Squads are fictional — names are generated deterministically per country from
regional name pools, so the same nation always fields the same players.
