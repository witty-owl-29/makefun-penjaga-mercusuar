[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/witty-owl-29/makefun-penjaga-mercusuar/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/witty-owl-29/makefun-penjaga-mercusuar/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

# PENJAGA MERCUSUAR — 9 Lighthouses · 9 Islands · 6 Golden Rings · 3 Rescues · 1 Volcano · 1 Storm · Sail + On Foot

A 3D open world for the make.fun bounty
[best-open-world-game-20261224-0000](https://make.fun/bounty/best-open-world-game-20261224-0000).
The lighthouse keeper crosses a ring of nine green islands around a rounded
volcano at bright golden-hour dusk: walk each island on foot, sail between
them along the chevron route ribbon on the blue sea, carry the fuel can,
fill the tank, crank the ignition wheel, sail through six golden rings,
rescue three stranded fishing boats at their red SOS flares, ride periodic
gust fronts while dolphins race the bow, and set nine beams sweeping the
sea before the storm arrives.

## How to play

- **WASD** walk / sail, **mouse drag** camera, **Shift** run / full sail
- **E** board or leave the boat, take the fuel can, hold to fill the tank,
  press in the green zone (3x) to crank the wheel
- **M** big map + route, **P** pause, **H** help, **N** sound
- Systems: boat fuel + depots, shifting wind, narrow-strait current vs the
  safer outer route, 6 golden rings (+250 each, sail through the middle),
  3 SOS rescues (+400 each, towed behind you), gust fronts that shove the
  hull, dolphins leaping alongside, named landmark discoveries, storm
  timer, win/lose + restart

## Struktur

- `game/index.html` + `game/style.css` — halaman dan HUD
- `game/src/world-archipelago.js` — laut, langit, 9 pulau, gunung berapi
- `game/src/lighthouse-keeper.js` — karakter penjaga + lentera
- `game/src/boat-sailing.js` — perahu + fisika berlayar
- `game/src/lighthouse-tasks.js` — mercusuar, stasiun roda, depot, beam
- `game/src/storm-system.js` — dinding badai, hujan, timer
- `game/src/map-and-route.js` — minimap, peta besar, rute bercahaya
- `game/src/hud-and-screens.js` — HUD, menu, jeda, hasil
- `game/src/audio-ambience.js` — suara WebAudio tersintesis
- `game/src/input-controls.js` — keyboard + mouse
- `game/src/main.js` — state permainan dan loop
- `game/vendor/` — Three.js vendored (minified, tanpa network)
- `main.ts` — menyalin `game/` + `screenshots/` ke output dan menulis dossier

Jalankan lokal: sajikan folder `game/` dengan server statis apa pun, lalu buka
`index.html`. Serahkan: `MAKEFUN_OUTPUT_DIR=out node main.ts`.

Lisensi MIT.
