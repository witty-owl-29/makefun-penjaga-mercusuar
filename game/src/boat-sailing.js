// Perahu penjaga: lambung kayu, layar, kemudi, wake, fisika berlayar
// dengan momentum, ombak, angin, arus selat, dan tabrakan pulau sederhana.
import * as THREE from 'three';
import { addMesh, standardMaterial, islandCenter, islandRadius } from './world-archipelago.js';

export function buildKeeperBoat() {
  const boat = new THREE.Group();
  const hullMaterial = standardMaterial(0x7a4a2b, 0.82);
  const hullDark = standardMaterial(0x5f3a22, 0.85);
  const tealPaint = standardMaterial(0x14586b, 0.78);
  const hull = addMesh(boat, new THREE.SphereGeometry(1, 28, 18), hullMaterial, 0, 1.18, -0.2);
  hull.scale.set(1.95, 1.28, 5.7);
  hull.castShadow = true;
  const bowWedge = addMesh(boat, new THREE.ConeGeometry(1.55, 3.4, 14), hullMaterial, 0, 1.55, 5.1);
  bowWedge.rotation.x = Math.PI / 2.25;
  bowWedge.scale.set(1, 1, 0.72);
  bowWedge.castShadow = true;
  const gunwale = addMesh(boat, new THREE.TorusGeometry(1, 0.14, 10, 40), tealPaint, 0, 2.24, -0.2);
  gunwale.rotation.x = Math.PI / 2;
  gunwale.scale.set(1.92, 5.55, 1);
  gunwale.castShadow = true;
  const waterline = addMesh(boat, new THREE.TorusGeometry(1, 0.10, 8, 40),
    standardMaterial(0xf6ead0, 0.8), 0, 0.62, -0.2);
  waterline.rotation.x = Math.PI / 2;
  waterline.scale.set(1.78, 5.25, 1);
  const deckBase = addMesh(boat, new THREE.CylinderGeometry(1, 1, 0.22, 28),
    standardMaterial(0x8a5f3d, 0.9), 0, 2.22, -0.2);
  deckBase.scale.set(1.82, 1, 5.35);
  deckBase.receiveShadow = true;
  const deckMaterial = standardMaterial(0xa97a4a, 0.9);
  for (let i = 0; i < 7; i++) {
    const plankLength = 9.6 - Math.abs(i - 3) * 1.15;
    addMesh(boat, new THREE.BoxGeometry(0.42, 0.13, plankLength), deckMaterial,
      -1.32 + i * 0.44, 2.38, -0.2).receiveShadow = true;
  }
  const sternBoard = addMesh(boat, new THREE.BoxGeometry(2.5, 0.85, 0.22), tealPaint, 0, 1.95, -5.55);
  sternBoard.rotation.x = -0.28;
  sternBoard.castShadow = true;
  const bowPost = addMesh(boat, new THREE.CylinderGeometry(0.14, 0.20, 2.5, 8), hullDark, 0, 3.0, 4.55);
  bowPost.rotation.x = -0.38;
  addMesh(boat, new THREE.SphereGeometry(0.34, 12, 10),
    standardMaterial(0xffe2a0, 0.3, { emissive: 0xffc46b, emissiveIntensity: 2.3 }), 0, 4.05, 5.0);
  const bowLight = new THREE.PointLight(0xffc46b, 46, 30, 1.7);
  bowLight.position.set(0, 4.1, 5.0);
  boat.add(bowLight);
  const sternPost = addMesh(boat, new THREE.CylinderGeometry(0.13, 0.18, 2.0, 8), hullDark, 0, 2.9, -4.55);
  sternPost.rotation.x = 0.3;
  const mast = addMesh(boat, new THREE.CylinderGeometry(0.13, 0.19, 9.6, 10), hullDark, 0, 6.9, 0.7);
  mast.castShadow = true;
  const boom = addMesh(boat, new THREE.CylinderGeometry(0.09, 0.09, 5.6, 8), hullDark, 0, 3.15, -1.55);
  boom.rotation.x = Math.PI / 2;
  const sailCanvas = document.createElement('canvas');
  sailCanvas.width = 256; sailCanvas.height = 256;
  const sailCtx = sailCanvas.getContext('2d');
  sailCtx.fillStyle = '#f6ead0'; sailCtx.fillRect(0, 0, 256, 256);
  sailCtx.fillStyle = '#17808a'; sailCtx.fillRect(0, 168, 256, 44);
  sailCtx.fillStyle = '#d94f3d'; sailCtx.beginPath();
  sailCtx.arc(128, 84, 42, 0, Math.PI * 2); sailCtx.fill();
  sailCtx.fillStyle = '#ffd166'; sailCtx.beginPath();
  sailCtx.arc(128, 84, 24, 0, Math.PI * 2); sailCtx.fill();
  sailCtx.strokeStyle = 'rgba(122,74,43,0.35)'; sailCtx.lineWidth = 3;
  for (let i = 1; i < 6; i++) { sailCtx.beginPath(); sailCtx.moveTo(0, i * 42); sailCtx.lineTo(256, i * 42); sailCtx.stroke(); }
  const sailTexture = new THREE.CanvasTexture(sailCanvas);
  sailTexture.colorSpace = THREE.SRGBColorSpace;
  const sailGeometry = new THREE.BufferGeometry();
  const sailRows = 9; const sailCols = 7;
  const sailPositions = []; const sailUvs = []; const sailIndices = [];
  for (let r = 0; r <= sailRows; r++) {
    const v = r / sailRows;
    const width = 4.9 * (1 - v * 0.94);
    for (let c = 0; c <= sailCols; c++) {
      const u = c / sailCols;
      const belly = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.85;
      sailPositions.push(belly, 3.35 + v * 7.6, 0.55 - u * width);
      sailUvs.push(u, v);
    }
  }
  for (let r = 0; r < sailRows; r++) {
    for (let c = 0; c < sailCols; c++) {
      const a = r * (sailCols + 1) + c; const b = a + 1; const d = a + sailCols + 1;
      sailIndices.push(a, d, b, b, d, d + 1);
    }
  }
  sailGeometry.setAttribute('position', new THREE.Float32BufferAttribute(sailPositions, 3));
  sailGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(sailUvs, 2));
  sailGeometry.setIndex(sailIndices);
  sailGeometry.computeVertexNormals();
  const sail = new THREE.Mesh(sailGeometry, new THREE.MeshStandardMaterial({
    map: sailTexture, side: THREE.DoubleSide, roughness: 0.88,
  }));
  sail.castShadow = true;
  boat.add(sail);
  const jibGeometry = new THREE.BufferGeometry();
  jibGeometry.setAttribute('position', new THREE.Float32BufferAttribute(
    [0, 10.6, 0.7, 0, 3.4, 0.7, 0.55, 3.6, 4.5], 3));
  jibGeometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0], 2));
  jibGeometry.setIndex([0, 1, 2]);
  jibGeometry.computeVertexNormals();
  const jib = new THREE.Mesh(jibGeometry, new THREE.MeshStandardMaterial({
    color: 0x9fe8d8, side: THREE.DoubleSide, roughness: 0.88,
  }));
  boat.add(jib);
  const flagGeometry = new THREE.PlaneGeometry(1.7, 0.62, 8, 2);
  const flag = new THREE.Mesh(flagGeometry, new THREE.MeshStandardMaterial({
    color: 0xd94f3d, side: THREE.DoubleSide, roughness: 0.85,
  }));
  flag.position.set(0.85, 11.55, 0.7);
  boat.add(flag);
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(0, 3.55, -3.15);
  const wheelRim = addMesh(wheelGroup, new THREE.TorusGeometry(0.78, 0.09, 10, 28), hullDark, 0, 0, 0);
  wheelRim.castShadow = true;
  for (let i = 0; i < 6; i++) {
    const spoke = addMesh(wheelGroup, new THREE.CylinderGeometry(0.05, 0.05, 1.95, 6), hullDark, 0, 0, 0);
    spoke.rotation.z = (i / 6) * Math.PI;
  }
  addMesh(wheelGroup, new THREE.SphereGeometry(0.20, 12, 10),
    standardMaterial(0xb8862e, 0.45, { metalness: 0.5 }), 0, 0, 0.05);
  boat.add(wheelGroup);
  addMesh(boat, new THREE.BoxGeometry(0.5, 1.5, 0.5), hullDark, 0, 2.85, -3.25);
  const crateMaterial = standardMaterial(0x9a6c40, 0.9);
  const crateA = addMesh(boat, new THREE.BoxGeometry(1.25, 1.05, 1.25), crateMaterial, -1.05, 2.9, 2.5);
  crateA.rotation.y = 0.3; crateA.castShadow = true;
  const crateB = addMesh(boat, new THREE.BoxGeometry(1.0, 0.85, 1.0), crateMaterial, 1.1, 2.8, 2.9);
  crateB.rotation.y = -0.2; crateB.castShadow = true;
  const barrel = addMesh(boat, new THREE.CylinderGeometry(0.52, 0.52, 1.25, 14),
    standardMaterial(0x14586b, 0.75), 1.15, 3.0, -2.0);
  barrel.castShadow = true;
  addMesh(boat, new THREE.TorusGeometry(0.53, 0.05, 8, 20), hullDark, 1.15, 3.35, -2.0).rotation.x = Math.PI / 2;
  addMesh(boat, new THREE.TorusGeometry(0.53, 0.05, 8, 20), hullDark, 1.15, 2.68, -2.0).rotation.x = Math.PI / 2;
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 6; i++) {
      addMesh(boat, new THREE.CylinderGeometry(0.06, 0.06, 1.0, 6), hullDark,
        side * 1.62, 2.85, -3.9 + i * 1.62);
    }
    const rail = addMesh(boat, new THREE.CylinderGeometry(0.055, 0.055, 8.4, 6), hullDark,
      side * 1.62, 3.36, 0.15);
    rail.rotation.x = Math.PI / 2;
  }
  const wakeGeometry = new THREE.PlaneGeometry(4.6, 26, 1, 12);
  const wakeMaterial = new THREE.MeshBasicMaterial({
    color: 0xbdf3e6, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide,
  });
  const wake = new THREE.Mesh(wakeGeometry, wakeMaterial);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.22, -17);
  boat.add(wake);
  const foamBow = addMesh(boat, new THREE.TorusGeometry(2.4, 0.32, 8, 22),
    new THREE.MeshBasicMaterial({ color: 0xd8fff4, transparent: true, opacity: 0.35, depthWrite: false }),
    0, 0.28, 2.2);
  foamBow.rotation.x = Math.PI / 2;
  foamBow.scale.set(0.85, 1.9, 0.5);
  boat.userData = { sail, flag, wheelGroup, wake, foamBow, bowLight };
  return boat;
}

export function createBoatState(islands) {
  const start = islands[0].dockWorld.clone();
  return {
    position: start, heading: Math.atan2(-islands[0].center.x, -islands[0].center.z) + Math.PI,
    velocity: new THREE.Vector3(), speed: 0, rudder: 0, fuel: 100, bobPhase: 0,
  };
}

export function windAt(time) {
  const angle = 2.25 + Math.sin(time * 0.021) * 0.85;
  return { angle, strength: 0.55 + Math.sin(time * 0.037 + 1.4) * 0.3,
    vector: new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle)) };
}

export function straitCurrentAt(position) {
  const distFromCenter = Math.hypot(position.x, position.z);
  const ringBand = Math.exp(-Math.pow(distFromCenter - 255, 2) / (2 * 46 * 46));
  const tangent = new THREE.Vector3(-position.z, 0, position.x).normalize();
  return tangent.multiplyScalar(ringBand * 2.6);
}

export function updateBoatSailing(boatState, input, delta, time, islands) {
  const wind = windAt(time);
  const forward = new THREE.Vector3(Math.sin(boatState.heading), 0, Math.cos(boatState.heading));
  const windPush = Math.max(0, forward.dot(wind.vector)) * wind.strength;
  const sailPower = input.forward > 0 ? (7.5 + windPush * 7) * (input.boost ? 1.45 : 1) : 0;
  const reversePower = input.forward < 0 ? -3.2 : 0;
  const targetSpeed = boatState.fuel > 0 ? sailPower + reversePower : reversePower * 0.4;
  boatState.speed += (targetSpeed - boatState.speed) * Math.min(1, delta * 0.55);
  boatState.rudder += ((input.turn || 0) - boatState.rudder) * Math.min(1, delta * 5);
  const turnRate = boatState.rudder * (0.34 + Math.min(0.3, Math.abs(boatState.speed) * 0.02));
  boatState.heading += turnRate * delta * (boatState.speed < -0.2 ? -1 : 1);
  const current = straitCurrentAt(boatState.position);
  const drift = wind.vector.clone().multiplyScalar(wind.strength * 0.55);
  boatState.velocity.copy(forward).multiplyScalar(boatState.speed).add(current).add(drift);
  boatState.position.addScaledVector(boatState.velocity, delta);
  if (input.forward > 0 && boatState.fuel > 0) {
    boatState.fuel = Math.max(0, boatState.fuel - delta * (input.boost ? 1.15 : 0.62));
  }
  for (let i = 0; i < 9; i++) {
    const center = islandCenter(i);
    const minDist = islandRadius(i) * 0.96 + 4.5;
    const offset = boatState.position.clone().sub(center);
    offset.y = 0;
    const dist = offset.length();
    if (dist < minDist && dist > 0.001) {
      boatState.position.copy(center).addScaledVector(offset.normalize(), minDist);
      boatState.speed *= 0.55;
    }
  }
  const volcanoDist = Math.hypot(boatState.position.x, boatState.position.z);
  if (volcanoDist < 104) {
    const push = boatState.position.clone().setY(0).normalize();
    boatState.position.copy(push.multiplyScalar(104));
    boatState.speed *= 0.55;
  }
  const edge = Math.hypot(boatState.position.x, boatState.position.z);
  if (edge > 560) {
    boatState.position.multiplyScalar(560 / edge);
    boatState.speed *= 0.7;
  }
  boatState.bobPhase += delta * (1.1 + Math.abs(boatState.speed) * 0.06);
  return { wind, forward };
}

export function poseBoatOnWaves(boat, boatState, time) {
  boat.position.set(boatState.position.x,
    Math.sin(boatState.bobPhase * 1.7) * 0.22 + Math.sin(time * 0.9) * 0.12,
    boatState.position.z);
  boat.rotation.y = boatState.heading;
  boat.rotation.z = Math.sin(boatState.bobPhase * 1.3) * 0.035 - boatState.rudder * 0.10;
  boat.rotation.x = Math.cos(boatState.bobPhase * 1.55) * 0.028;
  const parts = boat.userData;
  parts.wheelGroup.rotation.z = -boatState.rudder * 1.6;
  parts.wake.material.opacity = THREE.MathUtils.clamp(Math.abs(boatState.speed) / 34, 0, 0.20);
  parts.wake.scale.y = 0.7 + Math.abs(boatState.speed) * 0.05;
  parts.foamBow.material.opacity = 0.18 + Math.min(0.3, Math.abs(boatState.speed) * 0.02);
  const flagPositions = parts.flag.geometry.attributes.position;
  for (let i = 0; i < flagPositions.count; i++) {
    const x = flagPositions.getX(i);
    flagPositions.setZ(i, Math.sin(time * 7 + x * 3.2) * 0.13 * (x + 0.85));
  }
  flagPositions.needsUpdate = true;
}
