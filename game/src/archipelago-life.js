// V4 lapisan kehidupan kepulauan: hutan lereng gunung, bendera dermaga,
// peti dan tong di tiap pulau, jalur pelampung lentera antar pulau,
// perahu layar warna-warni yang berlayar pelan, dan kawanan burung.
// Semua bergerak halus mengikuti waktu; tidak mengubah aturan main.
import * as THREE from 'three';
import { standardMaterial, addMesh } from './world-archipelago.js';

let lifeSeed = 987654321;
function lifeRandom() {
  lifeSeed = (lifeSeed * 48271) % 2147483647;
  return (lifeSeed - 1) / 2147483646;
}

const FLAG_TINTS = [0xe4572e, 0xf2b544, 0x2e8f86, 0xf6ead0, 0xc94f6d];
const SAIL_TINTS = [0xe4572e, 0x2e8f86, 0xf2b544, 0xf6ead0, 0xc94f6d, 0x4a7fb5];

function slopePine(scale) {
  const pine = new THREE.Group();
  addMesh(pine, new THREE.CylinderGeometry(0.22, 0.34, 2.4, 7),
    standardMaterial(0x5a4030, 0.95), 0, 1.1, 0);
  const greens = [0x2f6b45, 0x37754c, 0x2a5f3e];
  for (let tier = 0; tier < 3; tier++) {
    const cone = addMesh(pine,
      new THREE.ConeGeometry(2.5 - tier * 0.62, 3.6, 9),
      standardMaterial(greens[tier % 3], 0.92), 0, 3.1 + tier * 1.85, 0);
    cone.castShadow = true;
  }
  pine.scale.setScalar(scale);
  return pine;
}

function volcanoForest(scene) {
  const forest = new THREE.Group();
  for (let i = 0; i < 92; i++) {
    const angle = lifeRandom() * Math.PI * 2;
    const dist = 34 + lifeRandom() * 60;
    const heightFrac = Math.max(0, 1 - Math.pow(dist / 101, 1.32));
    const groundY = heightFrac * 82 - 5.5;
    if (groundY < 1.5) continue;
    const pine = slopePine(0.85 + lifeRandom() * 0.9);
    pine.position.set(Math.cos(angle) * dist, groundY, Math.sin(angle) * dist);
    pine.rotation.y = lifeRandom() * Math.PI * 2;
    forest.add(pine);
  }
  for (let i = 0; i < 26; i++) {
    const angle = lifeRandom() * Math.PI * 2;
    const dist = 88 + lifeRandom() * 26;
    const rock = addMesh(forest, new THREE.DodecahedronGeometry(1.4 + lifeRandom() * 2.2, 0),
      standardMaterial(i % 2 ? 0x7d6a55 : 0x937c60, 0.97, { flatShading: true }),
      Math.cos(angle) * dist, 0.4, Math.sin(angle) * dist);
    rock.rotation.set(lifeRandom() * 3, lifeRandom() * 3, lifeRandom() * 3);
  }
  scene.add(forest);
  return forest;
}

function flagString(from, to, sag) {
  const group = new THREE.Group();
  const points = [];
  const segments = 12;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const point = from.clone().lerp(to, t);
    point.y -= Math.sin(t * Math.PI) * sag;
    points.push(point);
  }
  const rope = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color: 0x3a2e22 }));
  group.add(rope);
  const flagShape = new THREE.Shape();
  flagShape.moveTo(-0.55, 0);
  flagShape.lineTo(0.55, 0);
  flagShape.lineTo(0, -1.25);
  flagShape.closePath();
  const flagGeometry = new THREE.ShapeGeometry(flagShape);
  const heading = Math.atan2(to.x - from.x, to.z - from.z);
  for (let i = 1; i < segments; i++) {
    const flag = new THREE.Mesh(flagGeometry, new THREE.MeshStandardMaterial({
      color: FLAG_TINTS[i % FLAG_TINTS.length], side: THREE.DoubleSide, roughness: 0.85,
    }));
    flag.position.copy(points[i]);
    flag.rotation.y = heading + Math.PI / 2;
    group.add(flag);
  }
  return group;
}

function dockProps(island) {
  const group = new THREE.Group();
  const outward = island.outward;
  const baseDist = island.radius * 0.60;
  const sideX = -Math.sin(outward);
  const sideZ = Math.cos(outward);
  const anchorX = island.center.x + Math.cos(outward) * baseDist;
  const anchorZ = island.center.z + Math.sin(outward) * baseDist;
  const groundY = island.hillHeight * 0.40 + 0.8;
  const poleTops = [];
  for (const side of [-1, 1]) {
    const poleX = anchorX + sideX * side * 6.5;
    const poleZ = anchorZ + sideZ * side * 6.5;
    addMesh(group, new THREE.CylinderGeometry(0.14, 0.18, 7.5, 7),
      standardMaterial(0x4a3626, 0.9), poleX, groundY + 3.4, poleZ);
    addMesh(group, new THREE.SphereGeometry(0.42, 12, 10),
      standardMaterial(0xffe2a0, 0.3, { emissive: 0xffc46b, emissiveIntensity: 2.8 }),
      poleX, groundY + 7.35, poleZ);
    poleTops.push(new THREE.Vector3(poleX, groundY + 7.1, poleZ));
  }
  group.add(flagString(poleTops[0], poleTops[1], 1.5));
  const innerX = island.center.x + Math.cos(outward) * island.radius * 0.34;
  const innerZ = island.center.z + Math.sin(outward) * island.radius * 0.34;
  const innerY = island.hillHeight * 0.66 + 0.8;
  group.add(flagString(poleTops[0],
    new THREE.Vector3(innerX + sideX * 4, innerY + 5.6, innerZ + sideZ * 4), 1.9));
  for (let i = 0; i < 5; i++) {
    const crateX = anchorX + sideX * (3.6 + (i % 3) * 1.7) - Math.cos(outward) * (i % 2) * 1.6;
    const crateZ = anchorZ + sideZ * (3.6 + (i % 3) * 1.7) - Math.sin(outward) * (i % 2) * 1.6;
    const crate = addMesh(group, new THREE.BoxGeometry(1.35, 1.35, 1.35),
      standardMaterial(i % 2 ? 0x9a7448 : 0x84643c, 0.92), crateX, groundY + 0.65, crateZ);
    crate.rotation.y = lifeRandom() * 0.9;
    crate.castShadow = true;
  }
  for (let i = 0; i < 4; i++) {
    const barrelX = anchorX - sideX * (3.8 + i * 1.55);
    const barrelZ = anchorZ - sideZ * (3.8 + i * 1.55);
    const barrel = addMesh(group, new THREE.CylinderGeometry(0.62, 0.62, 1.5, 12),
      standardMaterial(i % 2 ? 0x7a4a2e : 0x8a5a36, 0.88), barrelX, groundY + 0.72, barrelZ);
    barrel.castShadow = true;
    const hoop = addMesh(group, new THREE.TorusGeometry(0.63, 0.05, 6, 18),
      standardMaterial(0x3c3c44, 0.55, { metalness: 0.5 }), barrelX, groundY + 1.15, barrelZ);
    hoop.rotation.x = Math.PI / 2;
  }
  return group;
}

function meadowPatches(island) {
  const group = new THREE.Group();
  const petalTints = [0xffd166, 0xff8fab, 0xf6ead0, 0xff9e6b];
  for (let patch = 0; patch < 5; patch++) {
    const angle = lifeRandom() * Math.PI * 2;
    const dist = island.radius * (0.36 + lifeRandom() * 0.42);
    const centerX = island.center.x + Math.cos(angle) * dist;
    const centerZ = island.center.z + Math.sin(angle) * dist;
    const centerY = island.hillHeight * (1 - dist / island.radius) + 1.0;
    for (let i = 0; i < 6; i++) {
      const tuft = addMesh(group, new THREE.ConeGeometry(0.55, 1.5, 6),
        standardMaterial(i % 2 ? 0x4c9a5c : 0x5cab68, 0.92),
        centerX + (lifeRandom() - 0.5) * 5.5, centerY + 0.6,
        centerZ + (lifeRandom() - 0.5) * 5.5);
      tuft.rotation.z = (lifeRandom() - 0.5) * 0.35;
    }
    for (let i = 0; i < 5; i++) {
      const bloom = addMesh(group, new THREE.SphereGeometry(0.34, 9, 8),
        standardMaterial(petalTints[(patch + i) % 4], 0.55,
          { emissive: petalTints[(patch + i) % 4], emissiveIntensity: 0.5 }),
        centerX + (lifeRandom() - 0.5) * 6.5, centerY + 1.15,
        centerZ + (lifeRandom() - 0.5) * 6.5);
      bloom.scale.y = 0.72;
    }
  }
  return group;
}

function lanternLane(islands) {
  const buoys = [];
  const group = new THREE.Group();
  for (let i = 0; i < islands.length; i++) {
    const from = islands[i].dockWorld;
    const to = islands[(i + 1) % islands.length].dockWorld;
    for (let step = 1; step <= 3; step++) {
      const t = step / 4;
      const x = from.x + (to.x - from.x) * t;
      const z = from.z + (to.z - from.z) * t;
      const buoy = new THREE.Group();
      const base = addMesh(buoy, new THREE.CylinderGeometry(0.85, 1.15, 1.1, 10),
        standardMaterial(step % 2 ? 0xc94f3d : 0x2e6f8e, 0.7), 0, 0.35, 0);
      base.castShadow = true;
      addMesh(buoy, new THREE.CylinderGeometry(0.09, 0.09, 1.7, 6),
        standardMaterial(0x2e3a56, 0.8), 0, 1.6, 0);
      addMesh(buoy, new THREE.SphereGeometry(0.46, 12, 10),
        standardMaterial(0xffe9b0, 0.25, { emissive: 0xffc46b, emissiveIntensity: 3.0 }),
        0, 2.65, 0);
      const foam = addMesh(buoy, new THREE.TorusGeometry(1.55, 0.16, 6, 20),
        standardMaterial(0xeaf6ff, 0.6, { transparent: true, opacity: 0.75 }), 0, 0.12, 0);
      foam.rotation.x = Math.PI / 2;
      buoy.position.set(x, 0, z);
      group.add(buoy);
      buoys.push({ group: buoy, phase: i * 1.7 + step * 0.9 });
    }
  }
  return { group, buoys };
}

function sailingFleet() {
  const boats = [];
  const group = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const boat = new THREE.Group();
    const hull = addMesh(boat, new THREE.SphereGeometry(1, 16, 10),
      standardMaterial(i % 2 ? 0x7d5636 : 0x8a6238, 0.85), 0, 0.9, 0);
    hull.scale.set(1.9, 1.3, 5.8);
    hull.castShadow = true;
    const deck = addMesh(boat, new THREE.BoxGeometry(2.7, 0.35, 8.6),
      standardMaterial(0xc9a06b, 0.9), 0, 1.85, 0);
    deck.castShadow = true;
    const bow = addMesh(boat, new THREE.ConeGeometry(1.25, 3.4, 4),
      standardMaterial(0x6b4a2f, 0.85), 0, 1.15, 6.4);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.y = 1;
    addMesh(boat, new THREE.CylinderGeometry(0.13, 0.18, 11.5, 7),
      standardMaterial(0x4a3220, 0.9), 0, 6.6, 0.4);
    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0);
    sailShape.lineTo(0, 9.4);
    sailShape.lineTo(-5.2, 0.7);
    sailShape.closePath();
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape),
      new THREE.MeshStandardMaterial({
        color: SAIL_TINTS[i], side: THREE.DoubleSide, roughness: 0.88,
      }));
    sail.position.set(0, 2.3, 0.2);
    sail.rotation.y = Math.PI / 2;
    sail.castShadow = true;
    boat.add(sail);
    const pennantShape = new THREE.Shape();
    pennantShape.moveTo(0, 0);
    pennantShape.lineTo(2.3, -0.42);
    pennantShape.lineTo(0, -0.85);
    pennantShape.closePath();
    const pennant = new THREE.Mesh(new THREE.ShapeGeometry(pennantShape),
      new THREE.MeshStandardMaterial({
        color: FLAG_TINTS[i % FLAG_TINTS.length], side: THREE.DoubleSide, roughness: 0.85,
      }));
    pennant.position.set(0, 12.3, 0.4);
    boat.add(pennant);
    addMesh(boat, new THREE.SphereGeometry(0.45, 10, 8),
      standardMaterial(0xffe2a0, 0.3, { emissive: 0xffc46b, emissiveIntensity: 2.6 }),
      0, 3.6, 5.1);
    group.add(boat);
    boats.push({
      group: boat,
      orbitRadius: 352 + (i % 3) * 46,
      phase: i * 1.13 + 0.35,
      speed: 0.011 + (i % 3) * 0.0022,
      direction: i % 2 ? -1 : 1,
    });
  }
  return { group, boats };
}

function birdFlocks() {
  const flocks = [];
  const group = new THREE.Group();
  const birdMaterial = new THREE.MeshStandardMaterial({
    color: 0x2c3444, side: THREE.DoubleSide, roughness: 0.9,
  });
  for (let f = 0; f < 3; f++) {
    const flock = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const bird = new THREE.Group();
      for (const side of [-1, 1]) {
        const wingShape = new THREE.Shape();
        wingShape.moveTo(0, 0);
        wingShape.lineTo(side * 2.6, 0.75);
        wingShape.lineTo(side * 2.9, 0.1);
        wingShape.lineTo(0, -0.4);
        wingShape.closePath();
        const wing = new THREE.Mesh(new THREE.ShapeGeometry(wingShape), birdMaterial);
        wing.rotation.x = -Math.PI / 2;
        bird.add(wing);
      }
      const row = Math.ceil(i / 2);
      const sideSign = i === 0 ? 0 : (i % 2 ? 1 : -1);
      bird.position.set(sideSign * row * 4.6, (i % 3) * 0.7, row * 4.2);
      flock.add(bird);
    }
    group.add(flock);
    flocks.push({
      group: flock,
      orbitRadius: 205 + f * 72,
      height: 80 + f * 17,
      phase: [3.85, 1.35, 5.25][f],
      speed: 0.02 + f * 0.004,
    });
  }
  return { group, flocks };
}

export function buildArchipelagoLife(scene, islands) {
  volcanoForest(scene);
  for (const island of islands) {
    scene.add(dockProps(island));
    scene.add(meadowPatches(island));
  }
  const lane = lanternLane(islands);
  scene.add(lane.group);
  const fleet = sailingFleet();
  scene.add(fleet.group);
  const birds = birdFlocks();
  scene.add(birds.group);
  return { laneBuoys: lane.buoys, fleetBoats: fleet.boats, flocks: birds.flocks };
}

export function updateArchipelagoLife(life, time) {
  for (const buoy of life.laneBuoys) {
    buoy.group.position.y = Math.sin(time * 1.35 + buoy.phase) * 0.34;
    buoy.group.rotation.z = Math.sin(time * 1.05 + buoy.phase) * 0.09;
    buoy.group.rotation.x = Math.cos(time * 0.85 + buoy.phase) * 0.07;
  }
  for (const boat of life.fleetBoats) {
    const angle = boat.phase + time * boat.speed * boat.direction;
    boat.group.position.set(
      Math.cos(angle) * boat.orbitRadius,
      Math.sin(time * 0.9 + boat.phase * 3) * 0.4,
      Math.sin(angle) * boat.orbitRadius);
    boat.group.rotation.y = -angle + (boat.direction > 0 ? Math.PI : 0);
    boat.group.rotation.z = Math.sin(time * 0.8 + boat.phase * 2) * 0.045;
  }
  for (const flock of life.flocks) {
    const angle = flock.phase + time * flock.speed;
    flock.group.position.set(
      Math.cos(angle) * flock.orbitRadius,
      flock.height + Math.sin(time * 0.55 + flock.phase) * 4,
      Math.sin(angle) * flock.orbitRadius);
    flock.group.rotation.y = -angle + Math.PI / 2;
    flock.group.children.forEach((bird, i) => {
      bird.scale.y = 0.8 + Math.abs(Math.sin(time * 5.2 + i * 0.8)) * 0.55;
    });
  }
}
