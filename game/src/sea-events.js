// V5 event laut yang benar-benar berfungsi: 3 perahu nelayan karam minta
// diselamatkan (flare SOS merah + nelayan melambai), kawanan lumba-lumba
// melompat di samping perahu saat berlayar, dan gust front berkala yang
// mendorong lambung + memunculkan garis buih angin di permukaan laut.
import * as THREE from 'three';
import { addMesh, standardMaterial } from './world-archipelago.js';

// Posisi karam tetap di jalur antar pulau, jauh dari daratan (>60 dari pusat
// pulau terdekat) supaya perahu pemain bisa mendekat tanpa tabrakan pulau.
export const RESCUE_SPOTS = [
  { name: 'Nelayan Ombak', x: 292, z: -118 },
  { name: 'Nelayan Kabut', x: -196, z: 214 },
  { name: 'Nelayan Layar', x: -286, z: -96 },
];

function buildFishingBoat(index) {
  const boat = new THREE.Group();
  const hullPaint = [0xc94f3d, 0x2e7f9e, 0xe08a2e][index % 3];
  const hull = addMesh(boat, new THREE.SphereGeometry(1, 20, 12),
    standardMaterial(hullPaint, 0.82), 0, 0.85, 0);
  hull.scale.set(1.75, 1.30, 4.9);
  hull.castShadow = true;
  const rim = addMesh(boat, new THREE.TorusGeometry(1, 0.12, 8, 36),
    standardMaterial(0xf6ead0, 0.8), 0, 1.72, 0);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.68, 4.7, 1);
  addMesh(boat, new THREE.BoxGeometry(2.9, 0.22, 7.6),
    standardMaterial(0xa97a4a, 0.9), 0, 1.78, 0).receiveShadow = true;
  // Tiang patah miring + layar robek terkulai: terbaca "karam" sekejap.
  const mast = addMesh(boat, new THREE.CylinderGeometry(0.11, 0.16, 8.6, 8),
    standardMaterial(0x4a3220, 0.9), 0, 5.2, 0.5);
  mast.rotation.z = 0.30;
  mast.castShadow = true;
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0); sailShape.lineTo(0.9, 6.4); sailShape.lineTo(-3.4, 0.8);
  sailShape.lineTo(-1.2, 2.2); sailShape.closePath();
  const tornSail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape),
    new THREE.MeshStandardMaterial({ color: 0xe8dcc0, side: THREE.DoubleSide, roughness: 0.92 }));
  tornSail.position.set(0, 2.1, 0.4);
  tornSail.rotation.y = Math.PI / 2;
  tornSail.rotation.z = 0.18;
  boat.add(tornSail);
  // Nelayan: badan, kepala, topi, satu lengan melambai (dianimasikan).
  const fisher = new THREE.Group();
  fisher.position.set(0.3, 1.9, -2.4);
  fisher.scale.setScalar(1.30);
  addMesh(fisher, new THREE.CylinderGeometry(0.52, 0.68, 1.55, 12),
    standardMaterial(0xf2b544, 0.85), 0, 0.78, 0).castShadow = true;
  addMesh(fisher, new THREE.SphereGeometry(0.46, 14, 12),
    standardMaterial(0xe8b08a, 0.75), 0, 1.95, 0);
  addMesh(fisher, new THREE.CylinderGeometry(0.72, 0.78, 0.16, 14),
    standardMaterial(0xd94f3d, 0.85), 0, 2.32, 0);
  addMesh(fisher, new THREE.CylinderGeometry(0.42, 0.46, 0.42, 12),
    standardMaterial(0xd94f3d, 0.85), 0, 2.58, 0);
  const waveArm = new THREE.Group();
  waveArm.position.set(0.58, 1.42, 0);
  const armMesh = addMesh(waveArm, new THREE.CylinderGeometry(0.15, 0.18, 1.5, 8),
    standardMaterial(0xf2b544, 0.85), 0, 0.72, 0);
  armMesh.castShadow = true;
  addMesh(waveArm, new THREE.SphereGeometry(0.22, 10, 8),
    standardMaterial(0xe8b08a, 0.75), 0, 1.55, 0);
  fisher.add(waveArm);
  const restArm = addMesh(fisher, new THREE.CylinderGeometry(0.15, 0.18, 1.3, 8),
    standardMaterial(0xf2b544, 0.85), -0.62, 0.85, 0);
  restArm.rotation.z = 0.35;
  boat.add(fisher);
  // Flare SOS: bola merah menyala + kolom cahaya tipis + cincin denyut di air.
  const flare = addMesh(boat, new THREE.SphereGeometry(0.55, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xff4a3d }), -0.8, 4.6, 2.6);
  const flareHalo = addMesh(boat, new THREE.SphereGeometry(1.5, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xff6a4d, transparent: true, opacity: 0.30,
      blending: THREE.AdditiveBlending, depthWrite: false }), -0.8, 4.6, 2.6);
  const flareColumn = addMesh(boat, new THREE.CylinderGeometry(0.5, 1.15, 26, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xff7a5c, transparent: true, opacity: 0.13,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    -0.8, 17, 2.6);
  const sosRing = addMesh(boat, new THREE.TorusGeometry(6.4, 0.30, 8, 40),
    new THREE.MeshBasicMaterial({ color: 0xff7043, transparent: true, opacity: 0.85, depthWrite: false }),
    0, 0.45, 0);
  sosRing.rotation.x = Math.PI / 2;
  const foam = addMesh(boat, new THREE.TorusGeometry(3.1, 0.30, 8, 30),
    new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.42, depthWrite: false }),
    0, 0.30, 0);
  foam.rotation.x = Math.PI / 2;
  foam.scale.set(0.85, 1.75, 0.5);
  boat.userData = { fisher, waveArm, flare, flareHalo, flareColumn, sosRing, tornSail };
  return boat;
}

export function buildSeaEvents(scene) {
  const rescues = RESCUE_SPOTS.map((spot, index) => {
    const group = buildFishingBoat(index);
    group.position.set(spot.x, 0, spot.z);
    group.rotation.y = index * 2.15 + 0.7;
    group.scale.setScalar(1.35);
    scene.add(group);
    return { ...spot, group, rescued: false, phase: index * 2.4 };
  });
  // Lumba-lumba: badan ramping, sirip punggung, ekor; melompat berurutan.
  const dolphins = [];
  const dolphinMat = standardMaterial(0x6fa8c8, 0.5);
  const bellyMat = standardMaterial(0xf2f8fc, 0.55);
  for (let i = 0; i < 5; i++) {
    const dolphin = new THREE.Group();
    const body = addMesh(dolphin, new THREE.SphereGeometry(1, 18, 12), dolphinMat, 0, 0, 0);
    body.scale.set(0.62, 0.66, 2.15);
    body.castShadow = true;
    const belly = addMesh(dolphin, new THREE.SphereGeometry(1, 16, 10), bellyMat, 0, -0.34, 0.20);
    belly.scale.set(0.54, 0.46, 1.90);
    const snout = addMesh(dolphin, new THREE.SphereGeometry(1, 14, 10), dolphinMat, 0, -0.10, 2.30);
    snout.scale.set(0.34, 0.30, 0.85);
    const dorsal = addMesh(dolphin, new THREE.ConeGeometry(0.36, 0.78, 4), dolphinMat, 0, 0.72, -0.35);
    dorsal.scale.set(0.24, 1, 1.05);
    dorsal.rotation.x = -0.35;
    for (const side of [-1, 1]) {
      const flipper = addMesh(dolphin, new THREE.ConeGeometry(0.34, 1.25, 4), dolphinMat,
        side * 0.78, -0.42, 0.75);
      flipper.scale.set(1, 1, 0.30);
      flipper.rotation.z = side * 1.15;
    }
    const tail = addMesh(dolphin, new THREE.ConeGeometry(0.58, 1.25, 4), dolphinMat, 0, 0.12, -2.55);
    tail.scale.set(1.35, 1, 0.20);
    tail.rotation.x = -Math.PI / 2 + 0.25;
    dolphin.visible = false;
    scene.add(dolphin);
    dolphins.push({ group: dolphin, offset: i * 0.16, side: i % 2 ? 1 : -1, lane: 19 + (i % 3) * 4.2 });
  }
  // V6 Golden Rings: 6 gerbang emas melayang di jalur antar pulau.
  // Berlayar menembus tengahnya = +250, cincin berubah hijau.
  const rings = [];
  for (let i = 0; i < 6; i++) {
    const angle = i * (Math.PI / 3) - 0.30;
    const ringX = Math.cos(angle) * 252;
    const ringZ = Math.sin(angle) * 252;
    const ringGroup = new THREE.Group();
    ringGroup.position.set(ringX, 7.5, ringZ);
    ringGroup.rotation.y = -angle;
    const torus = addMesh(ringGroup, new THREE.TorusGeometry(7.4, 0.58, 12, 44),
      standardMaterial(0xffc94d, 0.32, { emissive: 0xcc7a12, emissiveIntensity: 1.15 }), 0, 0, 0);
    torus.castShadow = true;
    const innerGlow = addMesh(ringGroup, new THREE.CircleGeometry(7.0, 36),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.13,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0);
    innerGlow.renderOrder = 2;
    for (const side of [-1, 1]) {
      const post = addMesh(ringGroup, new THREE.CylinderGeometry(0.42, 0.58, 8.5, 10),
        standardMaterial(0x8a5a34, 0.85), side * 7.4, -6.2, 0);
      post.castShadow = true;
      addMesh(ringGroup, new THREE.SphereGeometry(0.95, 12, 10),
        standardMaterial(0xd94f3d, 0.7), side * 7.4, -10.2, 0);
    }
    const star = addMesh(ringGroup, new THREE.OctahedronGeometry(1.25, 0),
      standardMaterial(0xfff0bc, 0.3, { emissive: 0xffb84d, emissiveIntensity: 1.8 }), 0, 9.2, 0);
    scene.add(ringGroup);
    rings.push({ group: ringGroup, torus, innerGlow, star, x: ringX, z: ringZ, hit: false, justHit: false, phase: i * 1.13 });
  }
  // Garis buih gust: pita putih tipis meluncur searah angin di sekitar perahu.
  const gustStreaks = [];
  const gustGroup = new THREE.Group();
  for (let i = 0; i < 22; i++) {
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(9 + (i % 4) * 3.5, 0.55),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0,
        depthWrite: false, side: THREE.DoubleSide }));
    streak.rotation.x = -Math.PI / 2;
    streak.renderOrder = 2;
    gustGroup.add(streak);
    gustStreaks.push({ mesh: streak, seed: i * 37.7 });
  }
  scene.add(gustGroup);
  return { rescues, dolphins, rings, gustStreaks, gustGroup };
}

export function resetSeaEvents(events) {
  (events.rings || []).forEach((ring) => {
    ring.hit = false;
    ring.justHit = false;
    ring.torus.material.color.set(0xffc94d);
    ring.torus.material.emissive.set(0xcc7a12);
    ring.innerGlow.material.color.set(0xffe9a8);
    ring.innerGlow.material.opacity = 0.13;
    ring.group.scale.setScalar(1);
  });
  events.rescues.forEach((rescue) => {
    rescue.rescued = false;
    const parts = rescue.group.userData;
    parts.flare.visible = true;
    parts.flareHalo.visible = true;
    parts.flareColumn.visible = true;
    parts.sosRing.visible = true;
  });
}

// Perbarui event; mengembalikan daftar rescue yang BARU terselamatkan frame ini.
export function updateSeaEvents(events, state, time, delta) {
  const newlyRescued = [];
  for (const rescue of events.rescues) {
    const parts = rescue.group.userData;
    rescue.group.position.y = Math.sin(time * 1.25 + rescue.phase) * 0.30;
    rescue.group.rotation.z = Math.sin(time * 0.95 + rescue.phase) * (rescue.rescued ? 0.025 : 0.075);
    rescue.group.rotation.x = Math.cos(time * 0.8 + rescue.phase) * 0.04;
    if (!rescue.rescued) {
      parts.waveArm.rotation.z = -2.55 + Math.sin(time * 6.2 + rescue.phase) * 0.55;
      const pulse = 0.82 + Math.sin(time * 4.4 + rescue.phase) * 0.30;
      parts.flare.scale.setScalar(pulse);
      parts.flareHalo.scale.setScalar(1.15 + Math.sin(time * 4.4 + rescue.phase) * 0.35);
      parts.sosRing.scale.setScalar(1 + Math.sin(time * 2.6 + rescue.phase) * 0.16);
      parts.sosRing.material.opacity = 0.62 + Math.sin(time * 2.6 + rescue.phase) * 0.28;
      if (state.playing && state.mode === 'boat') {
        const dist = Math.hypot(state.boat.position.x - rescue.x, state.boat.position.z - rescue.z);
        if (dist < 19) {
          rescue.rescued = true;
          parts.flare.visible = false;
          parts.flareHalo.visible = false;
          parts.flareColumn.visible = false;
          parts.sosRing.visible = false;
          newlyRescued.push(rescue);
        }
      }
    } else {
      // Sudah selamat: nelayan melambai pelan, perahu mengikuti di belakang.
      parts.waveArm.rotation.z = -2.4 + Math.sin(time * 2.4 + rescue.phase) * 0.30;
      if (state.mode === 'boat' && delta > 0) {
        const back = new THREE.Vector3(
          state.boat.position.x - Math.sin(state.boat.heading) * 26,
          0,
          state.boat.position.z - Math.cos(state.boat.heading) * 26);
        rescue.group.position.x += (back.x - rescue.group.position.x) * Math.min(1, delta * 0.55);
        rescue.group.position.z += (back.z - rescue.group.position.z) * Math.min(1, delta * 0.55);
        rescue.x = rescue.group.position.x;
        rescue.z = rescue.group.position.z;
        rescue.group.rotation.y = state.boat.heading;
      }
    }
  }
  // Golden Rings berdenyut; tembus tengah saat berlayar = hit sekali.
  (events.rings || []).forEach((ring) => {
    ring.group.position.y = 7.5 + Math.sin(time * 1.35 + ring.phase) * 0.65;
    ring.star.rotation.y = time * 2.2 + ring.phase;
    ring.star.position.y = 9.2 + Math.sin(time * 2.0 + ring.phase) * 0.5;
    if (!ring.hit) {
      const pulse = 1 + Math.sin(time * 2.6 + ring.phase) * 0.035;
      ring.group.scale.setScalar(pulse);
      ring.innerGlow.material.opacity = 0.10 + Math.sin(time * 2.6 + ring.phase) * 0.05;
      if (state.playing && state.mode === 'boat' && Math.abs(state.boat.speed) > 2) {
        const ringDist = Math.hypot(state.boat.position.x - ring.x, state.boat.position.z - ring.z);
        if (ringDist < 10.5) {
          ring.hit = true;
          ring.justHit = true;
          ring.torus.material.color.set(0x3ecf8e);
          ring.torus.material.emissive.set(0x149a5c);
          ring.innerGlow.material.color.set(0xb8ffd9);
          ring.innerGlow.material.opacity = 0.30;
          ring.group.scale.setScalar(1.12);
        }
      }
    }
  });
  // Lumba-lumba hanya muncul saat berlayar cukup kencang (atau shot panggung).
  const sailing = state.mode === 'boat' && (Math.abs(state.boat.speed) > 3.5 || state.shotCamera);
  const heading = state.boat.heading;
  const fwdX = Math.sin(heading); const fwdZ = Math.cos(heading);
  const sideX = fwdZ; const sideZ = -fwdX;
  events.dolphins.forEach((dolphin, i) => {
    dolphin.group.visible = sailing;
    if (!sailing) return;
    const cycle = ((time * 0.42 + dolphin.offset) % 1 + 1) % 1;
    const leap = Math.sin(cycle * Math.PI);
    const along = -2 + cycle * 34;
    const lateral = dolphin.side * dolphin.lane + Math.sin(time * 0.9 + i) * 1.2;
    dolphin.group.position.set(
      state.boat.position.x + fwdX * along + sideX * lateral,
      -1.9 + leap * 4.4,
      state.boat.position.z + fwdZ * along + sideZ * lateral);
    dolphin.group.rotation.y = heading;
    dolphin.group.rotation.x = -Math.cos(cycle * Math.PI) * 0.85;
    dolphin.group.scale.setScalar(0.66);
  });
  // Buih gust terlihat hanya saat gust aktif; meluncur searah angin.
  const gust = state.gustStrength || 0;
  events.gustStreaks.forEach((streak) => {
    const travel = ((time * 26 + streak.seed * 13) % 150) - 75;
    const laneOffset = Math.sin(streak.seed * 12.9898) * 58;
    const windAngle = state.gustAngle || 0;
    const wx = Math.sin(windAngle); const wz = Math.cos(windAngle);
    streak.mesh.position.set(
      state.boat.position.x + wx * travel - wz * laneOffset,
      0.55,
      state.boat.position.z + wz * travel + wx * laneOffset);
    streak.mesh.rotation.z = -windAngle + Math.PI / 2;
    streak.mesh.material.opacity = gust * 0.26;
  });
  return newlyRescued;
}
