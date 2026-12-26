// Badai yang mendekat: dinding awan gelap di horizon, hujan miring, kilat,
// dan hitung mundur yang menentukan menang atau kalah.
import * as THREE from 'three';
import { addMesh, standardMaterial, seededRandom } from './world-archipelago.js';

export const STORM_TOTAL_SECONDS = 360;

export function buildStormWall(scene) {
  const wall = new THREE.Group();
  // V3: bank badai slate terang berkabut (material dasar) — terbaca sebagai
  // dinding awan badai, bukan gunung hitam.
  const darkMaterial = new THREE.MeshBasicMaterial({ color: 0x7d90ad });
  const darkerMaterial = new THREE.MeshBasicMaterial({ color: 0x687d9e });
  const rimMaterial = new THREE.MeshBasicMaterial({ color: 0xa8bcd4 });
  for (let i = 0; i < 34; i++) {
    const t = i / 33;
    const x = (t - 0.5) * 1500;
    const height = 118 + Math.sin(t * Math.PI) * 102 + seededRandom() * 44;
    const puff = addMesh(wall, new THREE.SphereGeometry(72 + seededRandom() * 46, 20, 14),
      i % 4 === 0 ? rimMaterial : (i % 2 ? darkMaterial : darkerMaterial),
      x, height * 0.52, seededRandom() * 90 - 45);
    puff.scale.set(1.35, height / 150, 0.8);
    const lower = addMesh(wall, new THREE.SphereGeometry(52 + seededRandom() * 34, 18, 12),
      darkerMaterial, x + seededRandom() * 40 - 20, 46 + seededRandom() * 30, 30 + seededRandom() * 40);
    lower.scale.set(1.5, 0.62, 0.8);
  }
  const rainCurtain = new THREE.Mesh(new THREE.PlaneGeometry(1500, 210),
    new THREE.MeshBasicMaterial({ color: 0x5a7296, transparent: true, opacity: 0.20,
      side: THREE.DoubleSide, depthWrite: false }));
  rainCurtain.position.set(0, 100, 85);
  wall.add(rainCurtain);
  wall.position.set(0, 0, -980);
  scene.add(wall);
  return wall;
}

export function buildRainField(scene) {
  const count = 1400;
  const positions = new Float32Array(count * 6);
  const drops = [];
  for (let i = 0; i < count; i++) {
    drops.push({
      x: (seededRandom() - 0.5) * 620, y: seededRandom() * 150,
      z: (seededRandom() - 0.5) * 620, speed: 55 + seededRandom() * 45,
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const rain = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
    color: 0xa9c8e8, transparent: true, opacity: 0.0,
  }));
  rain.frustumCulled = false;
  scene.add(rain);
  return { rain, drops, positions };
}

export function updateRainField(field, center, intensity, delta) {
  field.rain.material.opacity = intensity * 0.55;
  field.rain.visible = intensity > 0.02;
  if (!field.rain.visible) return;
  field.drops.forEach((drop, i) => {
    drop.y -= drop.speed * delta;
    drop.x += delta * 16;
    if (drop.y < 0) {
      drop.y = 130 + Math.random() * 30;
      drop.x = center.x + (Math.random() - 0.5) * 620;
      drop.z = center.z + (Math.random() - 0.5) * 620;
    }
    const base = i * 6;
    field.positions[base] = drop.x;
    field.positions[base + 1] = drop.y;
    field.positions[base + 2] = drop.z;
    field.positions[base + 3] = drop.x - 1.1;
    field.positions[base + 4] = drop.y + 3.4;
    field.positions[base + 5] = drop.z;
  });
  field.rain.geometry.attributes.position.needsUpdate = true;
}

export function stormProgress(state) {
  return THREE.MathUtils.clamp(1 - state.stormSeconds / STORM_TOTAL_SECONDS, 0, 1);
}

export function updateStorm(state, wall, delta, time, lightningLight) {
  const progress = stormProgress(state);
  const distance = THREE.MathUtils.lerp(1020, 430, Math.pow(progress, 1.25));
  wall.position.set(Math.sin(time * 0.008) * 60, 0, -distance);
  wall.rotation.y = Math.sin(time * 0.01) * 0.03;
  const flashCycle = (time * 0.23) % 1;
  const flashing = progress > 0.45 && flashCycle > 0.965;
  lightningLight.intensity = flashing ? 2600 : Math.max(0, lightningLight.intensity - delta * 9000);
  return progress;
}

export function formatStormClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return String(minutes).padStart(2, '0') + ':' + String(rest).padStart(2, '0');
}
