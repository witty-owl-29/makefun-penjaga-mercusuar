[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/witty-owl-29/makefun-penjaga-mercusuar/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/witty-owl-29/makefun-penjaga-mercusuar/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

# PENJAGA MERCUSUAR — 9 Mercusuar · 1 Kepulauan · 1 Badai · Perahu + Jalan Kaki

Open world 3D untuk bounty make.fun
[best-open-world-game-20261224-0000](https://make.fun/bounty/best-open-world-game-20261224-0000).
Penjaga mercusuar menyeberangi kepulauan cincin mengelilingi gunung berapi saat
senja teal-ungu: jalan kaki di 9 pulau, berlayar antar pulau mengikuti rute
bercahaya di air, ambil jeriken, isi tangki, putar roda penyala, dan buat
sembilan beam menyapu laut sebelum badai tiba.

## Cara main

- **WASD** jalan kaki / berlayar, **mouse seret** kamera, **Shift** lari / layar penuh
- **E** naik-turun perahu, ambil jeriken, tahan untuk mengisi tangki,
  tekan saat jarum roda di zona hijau (3x)
- **M** peta besar + rute, **P** jeda, **H** bantuan, **N** suara
- Sistem: bahan bakar perahu + depot, angin berubah, arus selat sempit vs rute
  luar aman, penemuan landmark bernama, timer badai, menang/kalah + ulang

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
