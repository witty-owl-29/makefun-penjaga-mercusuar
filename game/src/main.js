// PENJAGA MERCUSUAR — open world: 9 mercusuar, 1 kepulauan, 1 badai.
// Jalan kaki di pulau, berlayar antar pulau, nyalakan semua beam sebelum badai.
import * as THREE from 'three';
import {
  resetSeed, buildSkyDome, buildStars, buildSea, buildArchipelago, buildVolcano,
  buildCloudLayer, buildBuoysAndBirds, buildDistantMountains, buildLandmarkMarkers,
  buildDistantSailboats,
  groundHeightAt, islandCenter,
} from './world-archipelago.js';
import { buildKeeper, animateKeeper } from './lighthouse-keeper.js';
import { buildKeeperBoat, createBoatState, updateBoatSailing, poseBoatOnWaves, windAt } from './boat-sailing.js';
import { placeLighthouses, setLighthouseLit, updateLighthouseBeams, taskStageFor } from './lighthouse-tasks.js';
import { buildStormWall, buildRainField, updateRainField, updateStorm, stormProgress, STORM_TOTAL_SECONDS } from './storm-system.js';
import { buildGlowingRoute, updateGlowingRoute } from './map-and-route.js';
import { grabHudElements, updateHud, showToast, hideExpiredToast, setPrompt, setRouteBanner, showResultScreen, bindScreenButtons } from './hud-and-screens.js';
import { createAudioAmbience } from './audio-ambience.js';
import { createInputControls } from './input-controls.js';
import { buildArchipelagoLife, updateArchipelagoLife } from './archipelago-life.js';
import { buildSeaEvents, updateSeaEvents, resetSeaEvents } from './sea-events.js';

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
resetSeed(Number(params.get('seed') || 1));

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
// V3: kabut hangat terang jauh — horizon senja, bukan malam ungu.
scene.fog = new THREE.Fog(0xf4c795, 680, 2300);
const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 3400);

const hemisphere = new THREE.HemisphereLight(0xcfe4ff, 0x2e6ea8, 1.05);
scene.add(hemisphere);
const sunLight = new THREE.DirectionalLight(0xffc98a, 2.75);
sunLight.position.set(-420, 190, -260);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.left = -190;
sunLight.shadow.camera.right = 190;
sunLight.shadow.camera.top = 190;
sunLight.shadow.camera.bottom = -190;
sunLight.shadow.camera.far = 1100;
sunLight.shadow.bias = -0.0006;
scene.add(sunLight);
scene.add(sunLight.target);
const skyFill = new THREE.DirectionalLight(0x8fc3ee, 0.5);
skyFill.position.set(300, 140, 380);
scene.add(skyFill);
const lightningLight = new THREE.PointLight(0xcdd8ff, 0, 1600, 1.2);
lightningLight.position.set(0, 320, -700);
scene.add(lightningLight);

buildSkyDome(scene);
buildStars(scene);
const sea = buildSea(scene);
const islands = buildArchipelago(scene);
buildVolcano(scene);
const clouds = buildCloudLayer(scene);
const { buoys, birds } = buildBuoysAndBirds(scene);
buildDistantMountains(scene);
buildDistantSailboats(scene);
const landmarks = buildLandmarkMarkers(scene, islands);
const stations = placeLighthouses(scene, islands);
const keeper = buildKeeper();
keeper.scale.setScalar(1.14);
scene.add(keeper);
const boatMesh = buildKeeperBoat();
boatMesh.scale.setScalar(1.44);
const archipelagoLife = buildArchipelagoLife(scene, islands);
const seaEvents = buildSeaEvents(scene);
scene.add(boatMesh);
const route = buildGlowingRoute(scene);
const stormWall = buildStormWall(scene);
const rainField = buildRainField(scene);
const hud = grabHudElements();
const audio = createAudioAmbience();

const state = {
  playing: false, paused: false, helpOpen: false, mapOpen: false,
  mode: 'foot', working: false, carryingCan: false,
  keeperPosition: new THREE.Vector3(), keeperHeading: 0, keeperSpeed: 0,
  playerPosition: new THREE.Vector3(), playerHeading: 0,
  boat: createBoatState(islands),
  stormSeconds: STORM_TOTAL_SECONDS, stormProgress: 0,
  targetIndex: 0, taskStage: 'can', taskProgress: 0,
  points: 0, foundLandmarks: new Set(), preferStrait: true,
  routeFrom: new THREE.Vector3(), routeTo: null,
  fillProgress: 0, wheelNeedle: 0, ended: false, won: false,
  shotCamera: null, frozenTime: null, elapsed: 0,
  rescuesDone: 0, rescueSpots: seaEvents.rescues, ringsDone: 0, ringSpots: seaEvents.rings,
  gustTimer: 26, gustActive: 0, gustStrength: 0, gustAngle: 2.25,
};

function placeKeeperAtStart() {
  const island = islands[0];
  const station = stations[0];
  state.keeperPosition.copy(station.stationPos).add(new THREE.Vector3(7, 0, 7));
  state.keeperPosition.y = groundHeightAt(island, state.keeperPosition.x, state.keeperPosition.z);
  state.keeperHeading = Math.atan2(station.stationPos.x - state.keeperPosition.x,
    station.stationPos.z - state.keeperPosition.z);
}
placeKeeperAtStart();

function nearestStation(position, maxDistance) {
  let best = null;
  let bestDist = maxDistance;
  stations.forEach((entry) => {
    const dist = entry.stationPos.distanceTo(position);
    if (dist < bestDist) { best = entry; bestDist = dist; }
  });
  return best;
}
function nearestDepot(position, maxDistance) {
  let best = null;
  let bestDist = maxDistance;
  stations.forEach((entry) => {
    const dist = entry.depotPos.distanceTo(position);
    if (dist < bestDist) { best = entry; bestDist = dist; }
  });
  return best;
}
function refreshTarget() {
  let bestIndex = -1;
  let bestDist = Infinity;
  stations.forEach((entry, index) => {
    if (entry.lit) return;
    const dist = entry.island.center.distanceTo(state.playerPosition);
    if (dist < bestDist) { bestDist = dist; bestIndex = index; }
  });
  state.targetIndex = bestIndex;
  const focus = (state.mode === 'foot' ? nearestStation(state.keeperPosition, 26) : null) || stations[bestIndex];
  state.taskStage = focus ? taskStageFor(state, focus) : 'done';
  if (state.taskStage === 'fill') state.taskProgress = state.fillProgress;
  else if (state.taskStage === 'wheel' && focus) state.taskProgress = focus.wheelHits / 3;
  else if (state.taskStage === 'done') state.taskProgress = 1;
  else state.taskProgress = state.carryingCan ? 0.5 : 0;
  return focus;
}

function lightLighthouse(entry) {
  setLighthouseLit(entry, true);
  state.points += 500;
  audio.lighthouseBell();
  const lit = stations.filter((item) => item.lit).length;
  showToast(hud, '✦ ' + entry.island.name + ' is lit! ' + lit + '/9 ✦', 3.2);
  if (lit >= 9) endGame(true);
}

function endGame(won) {
  if (state.ended) return;
  state.ended = true;
  state.won = won;
  state.playing = false;
  if (won) audio.victory(); else audio.defeat();
  showResultScreen(hud, won, state, stations);
}

function resetGame() {
  stations.forEach((entry) => {
    entry.filled = false;
    entry.wheelHits = 0;
    setLighthouseLit(entry, false, true);
    entry.depot.userData.cans.forEach((can) => { can.visible = true; });
  });
  landmarks.forEach((landmark) => { landmark.found = false; });
  state.boat = createBoatState(islands);
  state.mode = 'foot';
  state.carryingCan = false;
  state.fillProgress = 0;
  state.points = 0;
  state.foundLandmarks = new Set();
  state.stormSeconds = STORM_TOTAL_SECONDS;
  state.rescuesDone = 0;
  state.ringsDone = 0;
  state.gustTimer = 26;
  state.gustActive = 0;
  state.gustStrength = 0;
  resetSeaEvents(seaEvents);
  state.ended = false;
  state.won = false;
  state.paused = false;
  placeKeeperAtStart();
  hud.result.classList.add('hidden');
  hud.pause.classList.add('hidden');
}

function interactPress() {
  if (!state.playing || state.paused || state.ended) return;
  audio.unlock();
  if (state.mode === 'boat') {
    const dockIsland = islands.find((island) => island.dockWorld.distanceTo(state.boat.position) < 20);
    if (dockIsland) {
      state.mode = 'foot';
      state.keeperPosition.copy(dockIsland.dockWorld);
      state.keeperPosition.y = groundHeightAt(dockIsland, state.keeperPosition.x, state.keeperPosition.z);
      state.boat.speed = 0;
      audio.boardBoat();
      showToast(hud, 'Ashore on ' + dockIsland.name, 2.2);
    }
    return;
  }
  const station = nearestStation(state.keeperPosition, 10);
  if (station && !station.lit) {
    if (state.carryingCan) {
      showToast(hud, 'Hold E to fill the tank…', 1.6);
      return;
    }
    if (station.filled) {
      const needle = Math.sin(state.elapsed * 2.7);
      const good = Math.abs(needle) < 0.48;
      station.station.userData.wheelGroup.rotation.z += good ? 2.1 : 0.5;
      audio.wheelHit(good);
      if (good) {
        station.wheelHits += 1;
        state.working = true;
        setTimeout(() => { state.working = false; }, 650);
        if (station.wheelHits >= 3) lightLighthouse(station);
        else showToast(hud, 'Wheel cranks! ' + station.wheelHits + '/3', 1.8);
      } else {
        showToast(hud, 'Needle outside the green zone — again!', 1.8);
      }
      return;
    }
  }
  const depot = nearestDepot(state.keeperPosition, 10);
  if (depot) {
    if (!state.carryingCan) {
      state.carryingCan = true;
      const visibleCan = depot.depot.userData.cans.find((can) => can.visible);
      if (visibleCan) visibleCan.visible = false;
      audio.pickupCan();
      showToast(hud, 'Fuel can taken — carry it to the wheel station', 2.4);
    } else {
      state.boat.fuel = Math.min(100, state.boat.fuel + 55);
      audio.pourFuel();
      showToast(hud, 'Boat fuel +' + '55% (now ' + Math.round(state.boat.fuel) + '%)', 2.4);
    }
    return;
  }
  if (state.boat.position.distanceTo(state.keeperPosition) < 13) {
    state.mode = 'boat';
    audio.boardBoat();
    showToast(hud, 'Sailing! WASD to steer · follow the glowing route', 2.6);
  }
}

const controls = createInputControls(canvas, {
  onInteractPress: interactPress,
  onToggleMap() {
    if (!state.playing) return;
    state.mapOpen = !state.mapOpen;
    hud.bigMap.classList.toggle('hidden', !state.mapOpen);
    const panelDisplay = state.mapOpen ? 'none' : '';
    document.getElementById('hud-map-box').style.display = panelDisplay;
    document.getElementById('hud-storm').style.display = panelDisplay;
    document.getElementById('hud-bottom-right').style.display = panelDisplay;
  },
  onPauseKey(code) {
    if (state.mapOpen && code === 'Escape') {
      state.mapOpen = false;
      hud.bigMap.classList.add('hidden');
      return;
    }
    if (!state.playing || state.ended) return;
    state.paused = !state.paused;
    hud.pause.classList.toggle('hidden', !state.paused);
  },
  onToggleHelp() {
    state.helpOpen = !state.helpOpen;
    hud.help.classList.toggle('hidden', !state.helpOpen);
  },
  onToggleMute() {
    const muted = audio.toggleMute();
    showToast(hud, muted ? 'Sound off (N)' : 'Sound on (N)', 1.6);
  },
  onFirstGesture() { audio.unlock(); },
});
controls.setCamera(2.6, 0.36, 27);

bindScreenButtons(hud, {
  onStart() {
    audio.unlock();
    hud.menu.classList.add('hidden');
    state.playing = true;
    showToast(hud, 'Take the fuel can at the Pulau Awal depot!', 3);
  },
  onResume() {
    state.paused = false;
    hud.pause.classList.add('hidden');
  },
  onRestart() {
    resetGame();
    hud.menu.classList.add('hidden');
    state.playing = true;
    showToast(hud, 'The keeping begins again', 2.2);
  },
  onToggleHelp() {
    state.helpOpen = !state.helpOpen;
    hud.help.classList.toggle('hidden', !state.helpOpen);
  },
});

function updateFootMovement(delta) {
  const input = controls.input;
  const moveX = input.strafe;
  const moveZ = input.forward;
  const magnitude = Math.hypot(moveX, moveZ);
  const speed = input.boost ? 11.5 : 6.8;
  if (magnitude > 0.01 && state.playing && !state.paused) {
    const yaw = input.cameraYaw;
    const forwardVec = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const rightVec = new THREE.Vector3(forwardVec.z, 0, -forwardVec.x);
    const move = forwardVec.multiplyScalar(moveZ).add(rightVec.multiplyScalar(-moveX));
    move.normalize();
    const next = state.keeperPosition.clone().addScaledVector(move, speed * delta);
    const island = islands.reduce((best, item) => {
      const dist = Math.hypot(next.x - item.center.x, next.z - item.center.z);
      return !best || dist < best.dist ? { item, dist } : best;
    }, null);
    const nearDock = island.item.dockWorld.distanceTo(next) < 17;
    if (island.dist < island.item.radius * 1.02 || nearDock) {
      state.keeperPosition.copy(next);
      state.keeperPosition.y = groundHeightAt(island.item, next.x, next.z);
    }
    const targetHeading = Math.atan2(move.x, move.z);
    let diff = targetHeading - state.keeperHeading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    state.keeperHeading += diff * Math.min(1, delta * 10);
    state.keeperSpeed += (speed - state.keeperSpeed) * Math.min(1, delta * 8);
  } else {
    state.keeperSpeed += (0 - state.keeperSpeed) * Math.min(1, delta * 8);
  }
}

function updateInteractions(delta) {
  const input = controls.input;
  const station = nearestStation(state.keeperPosition, 10);
  state.working = state.working && state.mode === 'foot';
  if (station && !station.lit && state.carryingCan && input.interactHeld
      && state.playing && !state.paused && state.mode === 'foot') {
    state.working = true;
    state.fillProgress += delta / 1.7;
    station.station.userData.gaugeNeedle.rotation.z = 2.1 - state.fillProgress * 4.2;
    if (state.fillProgress >= 1) {
      station.filled = true;
      state.carryingCan = false;
      state.fillProgress = 0;
      state.working = false;
      audio.pourFuel();
      showToast(hud, 'Tank full! Press E in the green zone', 2.8);
    }
  } else if (!input.interactHeld && state.fillProgress > 0 && !station) {
    state.fillProgress = 0;
  }
  landmarks.forEach((landmark) => {
    if (landmark.found || landmark.island < 0) return;
    if (landmark.position.distanceTo(state.keeperPosition) < 13 && state.mode === 'foot') {
      landmark.found = true;
      state.foundLandmarks.add(landmark.name);
      state.points += 150;
      audio.discovery();
      showToast(hud, '✦ Discovery: ' + landmark.name + ' +150', 3);
    }
  });
  let prompt = '';
  if (state.playing && !state.paused && !state.ended) {
    if (state.mode === 'boat') {
      const dockIsland = islands.find((island) => island.dockWorld.distanceTo(state.boat.position) < 20);
      const sosNear = seaEvents.rescues.find((rescue) => !rescue.rescued
        && Math.hypot(state.boat.position.x - rescue.x, state.boat.position.z - rescue.z) < 85);
      prompt = dockIsland ? 'E — go ashore on ' + dockIsland.name
        : sosNear ? '🛟 SOS flare ahead — sail close to rescue ' + sosNear.name + '!'
        : 'Sail to the target lighthouse · M map';
    } else if (station && !station.lit) {
      if (state.carryingCan) prompt = 'Hold E — fill the ' + station.island.name + ' tank';
      else if (station.filled) {
        const needle = Math.sin(state.elapsed * 2.7);
        prompt = Math.abs(needle) < 0.48
          ? 'E NOW — needle in the green zone! (' + station.wheelHits + '/3)'
          : 'Wait for green… then E (' + station.wheelHits + '/3)';
      } else prompt = 'Take the fuel can at the depot first';
    } else if (nearestDepot(state.keeperPosition, 10)) {
      prompt = state.carryingCan ? 'E — refuel the boat' : 'E — take the fuel can';
    } else if (state.boat.position.distanceTo(state.keeperPosition) < 13) {
      prompt = 'E — board the boat';
    }
  }
  setPrompt(hud, prompt);
  if (state.mode === 'boat' && state.playing) {
    const distCenter = Math.hypot(state.boat.position.x, state.boat.position.z);
    state.preferStrait = distCenter < 262;
    setRouteBanner(hud, state.preferStrait
      ? 'Narrow strait route: fast, current pushes the hull'
      : 'Outer route: safer, wind fills the sail');
  } else {
    setRouteBanner(hud, '');
  }
}

function poseKeeperAndBoat(time) {
  poseBoatOnWaves(boatMesh, state.boat, time);
  if (state.mode === 'boat') {
    const offset = new THREE.Vector3(0.85, 3.30, -3.35)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), state.boat.heading);
    keeper.position.copy(boatMesh.position).add(offset);
    keeper.rotation.y = state.boat.heading + (state.keeperYawOffset || 0);
    state.playerPosition.copy(state.boat.position);
    state.playerHeading = state.boat.heading;
  } else {
    keeper.position.copy(state.keeperPosition);
    keeper.rotation.y = state.keeperHeading;
    state.playerPosition.copy(state.keeperPosition);
    state.playerHeading = state.keeperHeading;
  }
  state.routeFrom.copy(state.mode === 'boat' ? state.boat.position : state.keeperPosition);
  const target = stations[state.targetIndex];
  state.routeTo = target && !target.lit
    ? target.island.dockWorld.clone().setY(0.6) : null;
}

function updateCamera(delta, time) {
  if (state.shotCamera) {
    camera.position.copy(state.shotCamera.position);
    camera.lookAt(state.shotCamera.lookAt);
    return;
  }
  const input = controls.input;
  if (!state.playing && !state.ended && !shotMode) {
    const orbit = time * 0.045;
    camera.position.set(Math.cos(orbit) * 330, 120, Math.sin(orbit) * 330);
    camera.lookAt(0, 26, 0);
    return;
  }
  const focus = state.mode === 'boat'
    ? state.boat.position.clone().add(new THREE.Vector3(0, 5, 0))
    : state.keeperPosition.clone().add(new THREE.Vector3(0, 3.4, 0));
  const distance = state.mode === 'boat' ? input.cameraDistance + 13 : input.cameraDistance;
  const desired = focus.clone().add(new THREE.Vector3(
    -Math.sin(input.cameraYaw) * Math.cos(input.cameraPitch) * distance,
    Math.sin(input.cameraPitch) * distance,
    -Math.cos(input.cameraYaw) * Math.cos(input.cameraPitch) * distance));
  desired.y = Math.max(desired.y, 3.2);
  camera.position.lerp(desired, Math.min(1, delta * 5.5));
  camera.lookAt(focus);
  sunLight.position.copy(focus).add(new THREE.Vector3(-420, 210, -260));
  sunLight.target.position.copy(focus);
}

function resizeRenderer() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resizeRenderer);
resizeRenderer();

function stageShot(name) {
  hud.menu.classList.add('hidden');
  state.playing = true;
  state.frozenTime = 14.76;
  if (name === 'cover') {
    // V3 cover: hero perahu+penjaga BESAR kanan-depan, wajah 3/4 ke kamera,
    // mercusuar Tanjung Angin tengah, beam Pulau Ombak menyapu laut,
    // pita rute chevron dari perahu ke dermaga target.
    [0, 1, 8].forEach((i) => { stations[i].filled = true; setLighthouseLit(stations[i], true, true); });
    state.mode = 'boat';
    state.boat.position.set(318, 0, -18);
    state.boat.heading = Math.atan2(251 - 318, -44 + 18);
    state.boat.speed = 8.5;
    state.boat.fuel = 76;
    state.keeperYawOffset = 1.92;
    state.preferStrait = true;
    state.stormSeconds = 252;
    state.points = 1650;
    state.foundLandmarks = new Set(['Batu Penjaga', 'Pohon Angin']);
    stations[2].beamAngle = 0.4;
    stations[1].beamAngle = -0.55;
    stations[8].beamAngle = 1.8;
    stations[0].beamAngle = 0.9;
    // Rescue nelayan karam di kiri rute: flare SOS merah terbaca sekejap.
    const coverRescue = seaEvents.rescues[0];
    coverRescue.x = 274; coverRescue.z = -68;
    coverRescue.group.position.set(274, 0, -68);
    coverRescue.group.rotation.y = -0.55;
    state.rescuesDone = 1;
    state.ringsDone = 2;
    state.shotCamera = {
      position: new THREE.Vector3(331, 6.4, 3),
      lookAt: new THREE.Vector3(250, 14, -60),
    };
    setRouteBanner(hud, 'Chevron route → Tanjung Angin · ◎ Golden Ring ahead · 🛟 SOS rescue');
  } else if (name === 'map') {
    [0, 1].forEach((i) => { stations[i].filled = true; setLighthouseLit(stations[i], true, true); });
    state.mode = 'boat';
    state.boat.position.set(196, 0, -158);
    state.boat.heading = Math.atan2(251 - 196, -44 + 158);
    state.boat.speed = 10;
    state.boat.fuel = 64;
    state.stormSeconds = 308;
    state.points = 1150;
    state.foundLandmarks = new Set(['Batu Penjaga']);
    state.mapOpen = true;
    hud.bigMap.classList.remove('hidden');
    document.getElementById('hud-map-box').style.display = 'none';
    document.getElementById('hud-storm').style.display = 'none';
    document.getElementById('hud-bottom-right').style.display = 'none';
    state.keeperYawOffset = 1.35;
    state.rescuesDone = 1;
    state.ringsDone = 1;
    state.boat.position.set(148, 0, -92);
    state.boat.heading = Math.atan2(251 - 148, -44 + 92);
    stations[1].beamAngle = 2.6;
    stations[0].beamAngle = 1.1;
    state.shotCamera = {
      position: new THREE.Vector3(104, 11, -84),
      lookAt: new THREE.Vector3(226, 9, -52),
    };
  } else if (name === 'task') {
    [0, 1, 8].forEach((i) => { stations[i].filled = true; setLighthouseLit(stations[i], true, true); });
    const entry = stations[2];
    entry.filled = true;
    entry.wheelHits = 2;
    state.mode = 'foot';
    state.working = true;
    state.keeperPosition.copy(entry.stationPos).add(new THREE.Vector3(3.6, 0.4, -0.6));
    state.keeperHeading = 2.08;
    state.boat.position.copy(islands[2].dockWorld);
    state.boat.heading = 2.2;
    state.boat.fuel = 58;
    state.stormSeconds = 252;
    state.points = 1800;
    state.foundLandmarks = new Set(['Batu Penjaga', 'Pohon Angin']);
    stations[1].beamAngle = 2.0;
    stations[8].beamAngle = 0.8;
    state.rescuesDone = 1;
    state.ringsDone = 2;
    const camPos = entry.stationPos.clone().add(new THREE.Vector3(19.5, 10.5, -18.5));
    const look = entry.stationPos.clone().add(new THREE.Vector3(-3.6, 4.6, 0.8));
    state.shotCamera = { position: camPos, lookAt: look };
    showToast(hud, 'Wheel cranks! 2/3 — one more!', 60);
    setPrompt(hud, 'E NOW — needle in the green zone! (2/3)');
  } else if (name === 'storm') {
    stations.forEach((entry) => { entry.filled = true; entry.wheelHits = 3; setLighthouseLit(entry, true, true); });
    state.mode = 'boat';
    state.boat.position.set(338, 0, 158);
    state.boat.heading = Math.atan2(120 - 338, 20 - 158);
    state.boat.speed = 5;
    state.boat.fuel = 41;
    state.stormSeconds = 38;
    state.points = 5400;
    state.foundLandmarks = new Set(['Batu Penjaga', 'Pohon Angin', 'Gerbang Karang', 'Menara Kabut', 'Batu Layar']);
    state.keeperYawOffset = 2.15;
    state.rescuesDone = 3;
    state.ringsDone = 6;
    seaEvents.rings.forEach((ring) => { ring.hit = true; });
    state.gustStrength = 1;
    state.gustAngle = 2.25;
    seaEvents.rescues.forEach((rescue) => {
      rescue.rescued = true;
      rescue.group.userData.flare.visible = false;
      rescue.group.userData.flareHalo.visible = false;
      rescue.group.userData.flareColumn.visible = false;
      rescue.group.userData.sosRing.visible = false;
    });
    const towed = seaEvents.rescues[0];
    towed.x = 304; towed.z = 170;
    towed.group.position.set(304, 0, 170);
    towed.group.rotation.y = state.boat.heading;
    stations.forEach((entry, i) => { entry.beamAngle = [0.4, 2.3, 1.1, 2.9, 0.8, 1.9, 2.6, 0.2, 1.5][i]; });
    state.shotCamera = {
      position: new THREE.Vector3(366, 17, 196),
      lookAt: new THREE.Vector3(130, 24, -10),
    };
    showToast(hud, '✦ 9/9 LIGHTHOUSES LIT — storm held back ✦', 60);
    setRouteBanner(hud, 'Nine beams sweep the sea · every ship guided home');
  }
  poseKeeperAndBoat(state.frozenTime);
  refreshTarget();
}

if (shotMode) stageShot(shotMode);

const clock = new THREE.Clock();
let hudTick = 0;
function animate() {
  const rawDelta = Math.min(clock.getDelta(), 0.12);
  const delta = state.frozenTime !== null ? 0 : rawDelta;
  state.elapsed = state.frozenTime !== null ? state.frozenTime : state.elapsed + rawDelta;
  const time = state.elapsed;
  sea.material.uniforms.time.value = time;
  clouds.rotation.y = time * 0.0016;
  buoys.forEach((buoy) => {
    buoy.group.position.y = Math.sin(time * 1.4 + buoy.phase) * 0.32;
    buoy.group.rotation.z = Math.sin(time * 1.1 + buoy.phase) * 0.10;
    buoy.group.rotation.x = Math.cos(time * 0.9 + buoy.phase) * 0.08;
  });
  birds.forEach((bird) => {
    const angle = bird.phase + time * bird.speed;
    bird.group.position.set(Math.cos(angle) * bird.radius,
      bird.height + Math.sin(time * 0.7 + bird.phase) * 3, Math.sin(angle) * bird.radius);
    bird.group.rotation.y = -angle;
    bird.group.scale.y = 0.75 + Math.abs(Math.sin(time * 6 + bird.phase)) * 0.6;
  });
  landmarks.forEach((landmark, i) => {
    if (landmark.island < 0) return;
    landmark.group.children.forEach((child) => {
      if (child.geometry && child.geometry.type === 'OctahedronGeometry') {
        child.rotation.y = time * 1.6 + i;
        child.position.y = 4.6 + Math.sin(time * 2 + i) * 0.35;
        child.material.emissiveIntensity = landmark.found ? 0.25 : 1.1;
      }
    });
  });
  if (state.playing && !state.paused && !state.ended && delta > 0) {
    state.stormSeconds -= delta;
    if (state.stormSeconds <= 0) {
      state.stormSeconds = 0;
      endGame(false);
    }
    if (state.mode === 'boat') {
      updateBoatSailing(state.boat, controls.input, delta, time, islands);
      state.keeperSpeed = Math.abs(state.boat.speed);
    } else {
      updateFootMovement(delta);
    }
    updateInteractions(delta);
    // Gust front berkala: 7 detik angin kencang mendorong lambung.
    if (state.gustActive > 0) {
      state.gustActive -= delta;
      state.gustStrength = Math.min(1, state.gustStrength + delta * 1.6);
      if (state.mode === 'boat') {
        state.boat.position.x += Math.sin(state.gustAngle) * state.gustStrength * 3.4 * delta;
        state.boat.position.z += Math.cos(state.gustAngle) * state.gustStrength * 3.4 * delta;
        if (controls.input.forward > 0) state.boat.speed += state.gustStrength * 1.5 * delta;
      }
      if (state.gustActive <= 0) state.gustTimer = 34 + Math.random() * 16;
    } else {
      state.gustStrength = Math.max(0, state.gustStrength - delta * 1.2);
      state.gustTimer -= delta;
      if (state.gustTimer <= 0) {
        state.gustActive = 7;
        state.gustAngle = windAt(time).angle;
        showToast(hud, '💨 Gust front! Wind pushes the hull — ride it!', 3.0);
        audio.wheelHit(true);
      }
    }
  }
  state.stormProgress = stormProgress(state);
  updateStorm(state, stormWall, Math.max(delta, 0.001), time, lightningLight);
  const rainIntensity = shotMode === 'storm' ? 0.95
    : THREE.MathUtils.clamp((state.stormProgress - 0.55) * 2.0, 0, 0.85);
  updateRainField(rainField, state.playerPosition, rainIntensity, Math.max(delta, 0.016));
  audio.setStormIntensity(state.stormProgress);
  updateArchipelagoLife(archipelagoLife, time);
  const newlyRescued = updateSeaEvents(seaEvents, state, time, delta);
  newlyRescued.forEach((rescue) => {
    state.rescuesDone += 1;
    state.points += 400;
    audio.discovery();
    showToast(hud, '🛟 Rescued ' + rescue.name + '! +400 · ' + state.rescuesDone + '/3', 3.4);
  });
  seaEvents.rings.forEach((ring) => {
    if (!ring.justHit) return;
    ring.justHit = false;
    state.ringsDone += 1;
    state.points += 250;
    audio.discovery();
    showToast(hud, '◎ Golden Ring! +250 · ' + state.ringsDone + '/6', 3.2);
  });
  poseKeeperAndBoat(time);
  refreshTarget();
  updateLighthouseBeams(stations, delta > 0 ? delta : 0.016, time);
  animateKeeper(keeper, state, time, delta > 0 ? delta : 0.016);
  updateGlowingRoute(route, state.routeFrom, state.routeTo, time, state.preferStrait);
  updateCamera(Math.max(delta, 0.016), time);
  hudTick += 1;
  if (hudTick % 3 === 0 || shotMode) updateHud(hud, state, stations, windAt(time));
  hideExpiredToast(hud);
  renderer.render(scene, camera);
  if (!window.__PM_READY) window.__PM_READY = true;
}
renderer.setAnimationLoop(animate);

window.__PM = {
  state, stations, islands, landmarks, controls, hud, seaEvents,
  start() { document.getElementById('start-button').click(); },
  pressE() { interactPress(); },
  setKey(code, down) { controls.pressKeyForTest(code, down); },
  teleportKeeper(x, z) {
    const island = islands.reduce((best, item) => {
      const dist = Math.hypot(x - item.center.x, z - item.center.z);
      return !best || dist < best.dist ? { item, dist } : best;
    }, null).item;
    state.keeperPosition.set(x, groundHeightAt(island, x, z), z);
  },
  litCount() { return stations.filter((entry) => entry.lit).length; },
  islandCenter,
};
