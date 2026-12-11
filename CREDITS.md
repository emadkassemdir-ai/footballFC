# Credits

No textures, models or sounds were made for this game. Every 3D model and sound effect is a free asset copied from GitHub, except the realistic T-rex, which the owner supplied.

| Asset | Author / license | Copied from (GitHub) |
|---|---|---|
| 5 animated dinosaurs (`assets/dinos/*.glb`, all but the T-rex) | Quaternius, *LowPoly Animated Dinosaurs*, CC0 1.0 | [ucpu/cage-examples](https://github.com/ucpu/cage-examples) `data/cage-tests/mazetd/monsters` |
| Realistic T-rex (`assets/dinos/Trex.glb`) | Supplied by the project owner | (not from GitHub) |
| 40 gun models (`assets/guns/*.glb`) | Quaternius, *Ultimate Gun Pack*, CC0 1.0 | [series-ai/jam-ready-assets](https://github.com/series-ai/jam-ready-assets) `quaternius-ultimate-guns` |
| Trees, rocks, bushes, grass, ferns, flowers (`assets/nature/`) | Quaternius, *Stylized Nature MegaKit*, CC0 1.0 | [series-ai/jam-ready-assets](https://github.com/series-ai/jam-ready-assets) `quaternius-stylized-nature` |
| Fossil Collector character, chest, container, barrels, water tower (`assets/camp/`) | Quaternius, *Zombie Apocalypse Kit*, CC0 1.0 | [series-ai/jam-ready-assets](https://github.com/series-ai/jam-ready-assets) `quaternius-zombie-apocalypse` |
| Fossil bone and coin (`assets/props/`) | Pixel Art Atlas 3D by Angais / codepawl, CC0 1.0 | [series-ai/jam-ready-assets](https://github.com/series-ai/jam-ready-assets) `codepawl-pixel-art-atlas-models` |
| Gunshots: pistol, rifle, shotgun, sniper (`assets/sfx/shot_pistol/rifle/shotgun/sniper.mp3`) | **Michel Baradari** (apollo-music.de), CC BY 3.0, hosted on OpenGameArt | [Assangejulian/unwritten-world-civbench](https://github.com/Assangejulian/unwritten-world-civbench) `art-source/audio/shots` |
| SMG and carbine shots, hit marker, dino growls/roars, hurt, bite, pickup, campfire, purchase jingle | Blip, Apache License 2.0 | [bliporg/blip](https://github.com/bliporg/blip) `bundle/audio` |
| Footsteps, coin bag (sell), reload clicks, equip, UI click | Kenney, *RPG Audio*, CC0 1.0 | [series-ai/jam-ready-assets](https://github.com/series-ai/jam-ready-assets) `kenney-rpg-audio` |
| three.js r160 + GLTFLoader, SkeletonUtils, meshopt decoder (`lib/`) | three.js authors, MIT | [mrdoob/three.js](https://github.com/mrdoob/three.js) |

Changes made to the assets: the realistic T-rex was reduced from 800,000 to 30,000 triangles with 1024×1024 textures, and was given a skeleton and walk, run, idle, attack and death animations (it came without any); the nature textures were downscaled to 512×512 to keep the download small, and
normal maps were dropped. Special-edition gun colours are material tints applied in code. Sound files were converted to mono MP3 so every browser can play them; the game changes their pitch (for example, deeper roars for bigger dinos) at runtime.

Animated Monsters / Dinosaurs by Quaternius: https://www.patreon.com/quaternius
