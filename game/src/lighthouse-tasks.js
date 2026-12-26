// Sembilan mercusuar + tugas menyalakannya: depot jeriken, stasiun roda/lever,
// tangki bahan bakar, beam berputar menyapu laut, dan checklist per pulau.
import * as THREE from 'three';
import { addMesh, standardMaterial, groundHeightAt } from './world-archipelago.js';
import { buildJerryCan } from './lighthouse-keeper.js';

const STRIPE_COLORS = [0x14586b, 0xd94f3d, 0x2a7a9e, 0x17808a, 0xc2543a,
  0x2a5f8f, 0x8c3b54, 0x1d7a5c, 0xb8542e];

export function buildLighthouse(index) {
  const tower = new THREE.Group();
  const cream = standardMaterial(0xf6ead0, 0.82);
  const stripe = standardMaterial(STRIPE_COLORS[index], 0.8);
  const base = addMesh(tower, new THREE.CylinderGeometry(5.6, 6.6, 2.4, 18),
    standardMaterial(0x9a8a76, 0.95, { flatShading: true }), 0, 1.2, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  const segments = 6;
  const segmentHeight = 4.1;
  for (let s = 0; s < segments; s++) {
    const radiusBottom = 3.55 - s * 0.24;
    const radiusTop = 3.55 - (s + 1) * 0.24;
    const band = addMesh(tower, new THREE.CylinderGeometry(radiusTop, radiusBottom, segmentHeight, 20),
      s % 2 === 0 ? cream : stripe, 0, 2.4 + segmentHeight / 2 + s * segmentHeight, 0);
    band.castShadow = true;
    band.receiveShadow = true;
  }
  const towerTopY = 2.4 + segments * segmentHeight;
  const gallery = addMesh(tower, new THREE.CylinderGeometry(3.15, 2.55, 0.85, 20),
    standardMaterial(0x24344e, 0.8), 0, towerTopY + 0.42, 0);
  gallery.castShadow = true;
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    addMesh(tower, new THREE.CylinderGeometry(0.055, 0.055, 1.05, 6),
      standardMaterial(0x1c2a44, 0.7), Math.cos(angle) * 2.95, towerTopY + 1.35, Math.sin(angle) * 2.95);
  }
  const rail = addMesh(tower, new THREE.TorusGeometry(2.95, 0.07, 8, 32),
    standardMaterial(0x1c2a44, 0.7), 0, towerTopY + 1.88, 0);
  rail.rotation.x = Math.PI / 2;
  const lampGlass = addMesh(tower, new THREE.CylinderGeometry(1.85, 1.85, 2.7, 16),
    standardMaterial(0x8a93b8, 0.3, { emissive: 0x2a3358, emissiveIntensity: 0.5, transparent: true, opacity: 0.9 }),
    0, towerTopY + 2.2, 0);
  const lampCore = addMesh(tower, new THREE.SphereGeometry(1.05, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0x5a648f }), 0, towerTopY + 2.2, 0);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    addMesh(tower, new THREE.BoxGeometry(0.16, 2.8, 0.16),
      standardMaterial(0x1c2a44, 0.7), Math.cos(angle) * 1.88, towerTopY + 2.2, Math.sin(angle) * 1.88);
  }
  const roof = addMesh(tower, new THREE.ConeGeometry(2.65, 2.5, 18),
    standardMaterial(STRIPE_COLORS[index], 0.82, { flatShading: true }), 0, towerTopY + 4.8, 0);
  roof.castShadow = true;
  addMesh(tower, new THREE.SphereGeometry(0.42, 12, 10),
    standardMaterial(0xffd166, 0.4, { metalness: 0.5 }), 0, towerTopY + 6.25, 0);
  const door = addMesh(tower, new THREE.BoxGeometry(1.5, 2.9, 0.22),
    standardMaterial(0x4a3220, 0.88), 0, 3.85, 3.42);
  door.castShadow = true;
  addMesh(tower, new THREE.SphereGeometry(0.11, 10, 8),
    standardMaterial(0xffd166, 0.4, { metalness: 0.5 }), 0.5, 3.85, 3.58);
  const windowGlow = standardMaterial(0xffd98a, 0.4, { emissive: 0xffb84d, emissiveIntensity: 1.4 });
  for (let w = 0; w < 4; w++) {
    const angle = w * 1.72 + index * 0.4;
    const radiusAt = 3.3 - w * 0.22;
    const win = addMesh(tower, new THREE.BoxGeometry(0.72, 1.0, 0.16), windowGlow,
      Math.sin(angle) * radiusAt, 8.5 + w * 4.6, Math.cos(angle) * radiusAt);
    win.lookAt(Math.sin(angle) * 40, 8.5 + w * 4.6, Math.cos(angle) * 40);
  }
  const beamGroup = new THREE.Group();
  beamGroup.position.y = towerTopY + 2.2;
  const beamMaterial = new THREE.MeshBasicMaterial({
    color: 0xffe9a8, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(3.6, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  beamGroup.add(halo);
  beamGroup.userData.halo = halo;
  for (let side = 0; side < 2; side++) {
    // V3: beam dua lapis (selubung lembut + inti terang) miring turun
    // menyapu permukaan laut, spot cahaya besar di ujungnya.
    const beamTilt = 0.10;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(6.4, 168, 20, 1, true), beamMaterial);
    cone.rotation.z = (side === 0 ? Math.PI / 2 : -Math.PI / 2) + (side === 0 ? beamTilt : -beamTilt);
    cone.position.set(side === 0 ? 83 : -83, -8.4, 0);
    beamGroup.add(cone);
    const core = new THREE.Mesh(new THREE.ConeGeometry(2.3, 164, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: 0.0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    core.rotation.z = cone.rotation.z;
    core.position.copy(cone.position);
    beamGroup.add(core);
    beamGroup.userData['core' + side] = core;
    const glowSpot = new THREE.Mesh(new THREE.CircleGeometry(19, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.0,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    glowSpot.rotation.x = -Math.PI / 2;
    glowSpot.scale.set(1.7, 1, 1);
    glowSpot.position.set(side === 0 ? 186 : -186, -towerTopY - 1.4, 0);
    beamGroup.add(glowSpot);
    beamGroup.userData['spot' + side] = glowSpot;
  }
  tower.add(beamGroup);
  const lampLight = new THREE.PointLight(0xffd98a, 0, 190, 1.6);
  lampLight.position.y = towerTopY + 2.2;
  tower.add(lampLight);
  tower.userData = { lampGlass, lampCore, beamGroup, beamMaterial, lampLight, towerTopY };
  return tower;
}

export function buildMechanismStation() {
  const station = new THREE.Group();
  const iron = standardMaterial(0x2e3a56, 0.65, { metalness: 0.35 });
  const brass = standardMaterial(0xb8862e, 0.45, { metalness: 0.55 });
  const platform = addMesh(station, new THREE.CylinderGeometry(4.6, 5.2, 0.7, 18),
    standardMaterial(0xa89478, 0.95, { flatShading: true }), 0, 0.35, 0);
  platform.receiveShadow = true;
  platform.castShadow = true;
  const tank = addMesh(station, new THREE.CylinderGeometry(1.35, 1.35, 3.1, 16),
    standardMaterial(0xd94f3d, 0.6), -2.3, 2.25, -0.6);
  tank.castShadow = true;
  addMesh(station, new THREE.SphereGeometry(1.35, 16, 10), standardMaterial(0xb83a2c, 0.6), -2.3, 3.8, -0.6)
    .scale.y = 0.45;
  const gauge = addMesh(station, new THREE.CylinderGeometry(0.52, 0.52, 0.18, 18),
    standardMaterial(0xf6ead0, 0.5), -2.3, 2.9, 0.82);
  gauge.rotation.x = Math.PI / 2;
  const gaugeNeedle = addMesh(station, new THREE.BoxGeometry(0.07, 0.44, 0.06),
    standardMaterial(0xd94f3d, 0.5), -2.3, 2.9, 0.95);
  gaugeNeedle.geometry.translate(0, 0.18, 0);
  const pipe = addMesh(station, new THREE.CylinderGeometry(0.17, 0.17, 3.4, 10), brass, -0.75, 1.15, -0.6);
  pipe.rotation.z = Math.PI / 2;
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(1.55, 2.45, 0.4);
  const rim = addMesh(wheelGroup, new THREE.TorusGeometry(1.55, 0.17, 12, 36), iron, 0, 0, 0);
  rim.castShadow = true;
  for (let i = 0; i < 6; i++) {
    const spoke = addMesh(wheelGroup, new THREE.CylinderGeometry(0.09, 0.09, 3.35, 8), brass, 0, 0, 0);
    spoke.rotation.z = (i / 6) * Math.PI;
  }
  addMesh(wheelGroup, new THREE.SphereGeometry(0.38, 14, 12), brass, 0, 0, 0.12);
  const handleKnob = addMesh(wheelGroup, new THREE.SphereGeometry(0.24, 12, 10),
    standardMaterial(0xd94f3d, 0.6), 1.55, 0, 0.28);
  handleKnob.castShadow = true;
  station.add(wheelGroup);
  addMesh(station, new THREE.BoxGeometry(0.55, 2.3, 0.55), iron, 1.55, 1.15, -0.15);
  const leverBase = addMesh(station, new THREE.BoxGeometry(0.9, 0.7, 0.9), iron, 3.35, 1.05, 1.15);
  leverBase.castShadow = true;
  const lever = new THREE.Group();
  lever.position.set(3.35, 1.4, 1.15);
  const leverArm = addMesh(lever, new THREE.CylinderGeometry(0.09, 0.11, 2.1, 8), brass, 0, 1.0, 0);
  leverArm.castShadow = true;
  addMesh(lever, new THREE.SphereGeometry(0.30, 14, 12),
    standardMaterial(0xffd166, 0.45, { emissive: 0xcc8a1f, emissiveIntensity: 0.55 }), 0, 2.12, 0);
  lever.rotation.z = 0.65;
  station.add(lever);
  const lampPost = addMesh(station, new THREE.CylinderGeometry(0.09, 0.11, 3.6, 8), iron, -3.7, 1.8, 2.2);
  lampPost.castShadow = true;
  addMesh(station, new THREE.SphereGeometry(0.40, 14, 12),
    standardMaterial(0xffe2a0, 0.3, { emissive: 0xffc46b, emissiveIntensity: 2.2 }), -3.7, 3.85, 2.2);
  station.userData = { wheelGroup, lever, gaugeNeedle, tank };
  return station;
}

export function buildFuelDepot() {
  const depot = new THREE.Group();
  const rack = addMesh(depot, new THREE.BoxGeometry(4.6, 0.35, 2.2),
    standardMaterial(0x8a5f3d, 0.9), 0, 0.55, 0);
  rack.castShadow = true;
  for (let leg = 0; leg < 4; leg++) {
    addMesh(depot, new THREE.BoxGeometry(0.28, 0.6, 0.28), standardMaterial(0x5f4028, 0.92),
      leg % 2 ? 2.0 : -2.0, 0.28, leg < 2 ? 0.85 : -0.85);
  }
  const cans = [];
  for (let i = 0; i < 3; i++) {
    const can = buildJerryCan();
    can.scale.setScalar(1.45);
    can.position.set(-1.5 + i * 1.5, 0.72, 0);
    can.rotation.y = (i - 1) * 0.18;
    depot.add(can);
    cans.push(can);
  }
  for (let b = 0; b < 2; b++) {
    const barrel = addMesh(depot, new THREE.CylinderGeometry(0.72, 0.72, 1.7, 14),
      standardMaterial(b ? 0x14586b : 0x2e8f6e, 0.75), 3.3, 0.85, -0.7 + b * 1.5);
    barrel.castShadow = true;
    addMesh(depot, new THREE.TorusGeometry(0.73, 0.06, 8, 20),
      standardMaterial(0x2e2a52, 0.8), 3.3, 1.25, -0.7 + b * 1.5).rotation.x = Math.PI / 2;
  }
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 384; signCanvas.height = 128;
  const ctx = signCanvas.getContext('2d');
  ctx.fillStyle = '#8c2f22'; ctx.fillRect(0, 0, 384, 128);
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, 368, 112);
  ctx.fillStyle = '#ffe9b0'; ctx.font = '900 52px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('FUEL DEPOT', 192, 68);
  const signTexture = new THREE.CanvasTexture(signCanvas);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  addMesh(depot, new THREE.CylinderGeometry(0.11, 0.13, 3.0, 7),
    standardMaterial(0x5f4028, 0.92), 0, 1.5, -1.7);
  addMesh(depot, new THREE.BoxGeometry(3.9, 1.3, 0.16),
    new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.85 }), 0, 3.15, -1.7);
  depot.userData = { cans };
  return depot;
}

export function placeLighthouses(scene, islands) {
  const stations = [];
  islands.forEach((island, index) => {
    const tower = buildLighthouse(index);
    const towerY = groundHeightAt(island, island.center.x, island.center.z) - 0.6;
    tower.position.set(island.center.x, towerY, island.center.z);
    tower.rotation.y = -island.outward + Math.PI / 2;
    scene.add(tower);
    const towardDock = island.outward;
    const stationPos = new THREE.Vector3(
      island.center.x + Math.cos(towardDock) * 13.5, 0,
      island.center.z + Math.sin(towardDock) * 13.5);
    stationPos.y = groundHeightAt(island, stationPos.x, stationPos.z) - 0.35;
    const station = buildMechanismStation();
    station.position.copy(stationPos);
    station.rotation.y = -towardDock + Math.PI / 2;
    scene.add(station);
    const depotAngle = towardDock + 0.85;
    const depotPos = new THREE.Vector3(
      island.center.x + Math.cos(depotAngle) * 17, 0,
      island.center.z + Math.sin(depotAngle) * 17);
    depotPos.y = groundHeightAt(island, depotPos.x, depotPos.z) - 0.25;
    const depot = buildFuelDepot();
    depot.position.copy(depotPos);
    depot.rotation.y = -depotAngle + Math.PI / 2;
    scene.add(depot);
    stations.push({
      index, island, tower, station, depot, stationPos, depotPos,
      lit: false, filled: false, wheelHits: 0, beamAngle: index * 0.7,
      lampWorld: new THREE.Vector3(island.center.x, towerY + tower.userData.towerTopY + 2.2, island.center.z),
    });
  });
  return stations;
}

export function setLighthouseLit(entry, lit, instant = false) {
  entry.lit = lit;
  const parts = entry.tower.userData;
  if (lit) {
    parts.lampCore.material.color.set(0xfff0bc);
    parts.lampGlass.material.emissive.set(0xffb84d);
    parts.lampGlass.material.emissiveIntensity = 1.9;
    parts.lampLight.intensity = 2600;
    parts.beamMaterial.opacity = instant ? 0.05 : parts.beamMaterial.opacity;
    parts.beamGroup.userData.halo.material.opacity = 0.14;
    parts.beamGroup.userData.core0.material.opacity = 0.09;
    parts.beamGroup.userData.core1.material.opacity = 0.09;
    entry.station.userData.lever.rotation.z = -0.65;
    entry.station.userData.gaugeNeedle.rotation.z = -2.1;
  } else {
    parts.lampCore.material.color.set(0x5a648f);
    parts.lampGlass.material.emissive.set(0x2a3358);
    parts.lampGlass.material.emissiveIntensity = 0.5;
    parts.lampLight.intensity = 0;
    parts.beamMaterial.opacity = 0;
    parts.beamGroup.userData.halo.material.opacity = 0;
    parts.beamGroup.userData.core0.material.opacity = 0;
    parts.beamGroup.userData.core1.material.opacity = 0;
    entry.station.userData.lever.rotation.z = 0.65;
    entry.station.userData.gaugeNeedle.rotation.z = 2.1;
  }
  entry.tower.userData.beamGroup.userData.spot0.material.opacity = lit ? 0.28 : 0;
  entry.tower.userData.beamGroup.userData.spot1.material.opacity = lit ? 0.28 : 0;
}

export function updateLighthouseBeams(stations, delta, time) {
  stations.forEach((entry) => {
    const parts = entry.tower.userData;
    if (entry.lit) {
      entry.beamAngle += delta * 0.42;
      parts.beamGroup.rotation.y = entry.beamAngle;
      parts.beamMaterial.opacity = Math.min(0.05, parts.beamMaterial.opacity + delta * 0.08);
      parts.lampLight.intensity = 2500 + Math.sin(time * 2.1 + entry.index) * 260;
      entry.station.userData.wheelGroup.rotation.z += delta * 0.7;
    }
  });
}

export function taskStageFor(state, entry) {
  if (!entry || entry.lit) return 'done';
  if (state.carryingCan) return 'fill';
  if (entry.filled) return 'wheel';
  return 'can';
}
