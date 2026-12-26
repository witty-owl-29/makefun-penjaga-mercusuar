// HUD + layar: judul, timer badai, checklist tugas, bahan bakar, kompas,
// menu awal, jeda, bantuan, peta besar, dan layar menang/kalah.
import { formatStormClock } from './storm-system.js';
import { drawArchipelagoMap } from './map-and-route.js';

export function grabHudElements() {
  const byId = (id) => document.getElementById(id);
  return {
    objective: byId('objective-line'), score: byId('score-line'),
    stormTimer: byId('storm-timer'), litCount: byId('lit-count'),
    minimap: byId('minimap'), compassDir: byId('compass-dir'), windLine: byId('wind-line'),
    taskTitle: byId('task-title'), progressBar: byId('progress-bar'),
    checks: { can: byId('check-can'), fill: byId('check-fill'),
      wheel: byId('check-wheel'), beam: byId('check-beam') },
    fuelValue: byId('fuel-value'), fuelBar: byId('fuel-bar'),
    prompt: byId('prompt'), toast: byId('toast'), routeBanner: byId('route-banner'),
    menu: byId('menu'), pause: byId('pause'), help: byId('help'),
    bigMap: byId('big-map'), bigMapCanvas: byId('bigmap-canvas'),
    result: byId('result'), resultKicker: byId('result-kicker'),
    resultTitle: byId('result-title'), resultBody: byId('result-body'),
    resultStats: byId('result-stats'),
  };
}

const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export function compassPointFor(heading) {
  const normalized = ((heading % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return COMPASS_POINTS[Math.round(normalized / (Math.PI / 4)) % 8];
}
export function windNameFor(angle) {
  return 'Wind ' + compassPointFor(angle);
}

export function showToast(hud, message, seconds = 2.6) {
  hud.toast.textContent = message;
  hud.toast.style.display = 'block';
  hud.toastUntil = performance.now() / 1000 + seconds;
}
export function hideExpiredToast(hud) {
  if (hud.toastUntil && performance.now() / 1000 > hud.toastUntil) {
    hud.toast.style.display = 'none';
    hud.toastUntil = 0;
  }
}
export function setPrompt(hud, message) {
  if (message) {
    hud.prompt.textContent = message;
    hud.prompt.style.display = 'block';
  } else {
    hud.prompt.style.display = 'none';
  }
}
export function setRouteBanner(hud, message) {
  if (message) {
    hud.routeBanner.textContent = message;
    hud.routeBanner.style.display = 'block';
  } else {
    hud.routeBanner.style.display = 'none';
  }
}

export function updateHud(hud, state, stations, wind) {
  const lit = stations.filter((entry) => entry.lit).length;
  hud.stormTimer.textContent = formatStormClock(state.stormSeconds);
  hud.stormTimer.style.color = state.stormSeconds < 60 ? '#ff9d8a' : '#fff3cf';
  hud.litCount.textContent = 'Lighthouses ' + lit + '/9';
  hud.score.textContent = 'Discoveries ' + state.foundLandmarks.size + '/6 · Rescues '
    + (state.rescuesDone || 0) + '/3 · Rings ' + (state.ringsDone || 0) + '/6 · Points ' + state.points
    + (state.mode === 'boat' ? ' · Sailing' : ' · On foot');
  hud.fuelValue.textContent = Math.round(state.boat.fuel) + '%';
  hud.fuelBar.style.width = state.boat.fuel + '%';
  hud.fuelBar.style.background = state.boat.fuel < 22
    ? 'linear-gradient(90deg, #d94f3d, #ff9d8a)' : 'linear-gradient(90deg, #2f9be8, #ffd166)';
  hud.compassDir.textContent = compassPointFor(state.playerHeading);
  hud.windLine.textContent = windNameFor(wind.angle);
  const target = stations[state.targetIndex];
  if (target && !target.lit) {
    hud.taskTitle.textContent = 'Task: ' + target.island.name;
    hud.objective.textContent = 'Light the ' + target.island.name + ' lighthouse';
  } else if (lit >= 9) {
    hud.taskTitle.textContent = 'All 9 lighthouses lit!';
    hud.objective.textContent = 'Nine beams sweep the sea';
  }
  const stage = state.taskStage;
  const order = ['can', 'fill', 'wheel', 'beam'];
  const stageIndex = stage === 'done' ? 4 : order.indexOf(stage);
  order.forEach((key, i) => {
    hud.checks[key].className = i < stageIndex ? 'done' : (i === stageIndex ? 'active' : '');
  });
  hud.checks.wheel.textContent = 'Crank the ignition wheel'
    + (target && target.wheelHits > 0 ? ' (' + target.wheelHits + '/3)' : '');
  hud.progressBar.style.width = Math.round(state.taskProgress * 100) + '%';
  drawArchipelagoMap(hud.minimap, state, stations, { worldRadius: 400 });
  if (!hud.bigMap.classList.contains('hidden')) {
    drawArchipelagoMap(hud.bigMapCanvas, state, stations, { worldRadius: 400, labels: true });
  }
}

export function showResultScreen(hud, won, state, stations) {
  const lit = stations.filter((entry) => entry.lit).length;
  hud.resultKicker.textContent = won ? 'THE STORM HELD BACK BY LIGHT' : 'THE STORM ARRIVES';
  hud.resultTitle.textContent = lit + '/9 LIGHTHOUSES LIT';
  hud.resultBody.textContent = won
    ? 'Nine beams sweep the sea and guide every ship home. The archipelago is safe tonight.'
    : 'The storm swallowed the horizon before every beam was lit. The dark lighthouses wait for their keeper.';
  hud.resultStats.innerHTML = 'Points ' + state.points + ' · Discoveries ' + state.foundLandmarks.size + '/6'
    + ' · Rescues ' + (state.rescuesDone || 0) + '/3 · Rings ' + (state.ringsDone || 0) + '/6'
    + '<br>Storm left ' + formatStormClock(state.stormSeconds)
    + ' · Boat fuel ' + Math.round(state.boat.fuel) + '%';
  hud.result.classList.remove('hidden');
}

export function bindScreenButtons(hud, handlers) {
  document.getElementById('start-button').addEventListener('click', handlers.onStart);
  document.getElementById('resume-button').addEventListener('click', handlers.onResume);
  document.getElementById('restart-button').addEventListener('click', handlers.onRestart);
  document.getElementById('help-close').addEventListener('click', handlers.onToggleHelp);
  document.getElementById('result-restart').addEventListener('click', handlers.onRestart);
}
