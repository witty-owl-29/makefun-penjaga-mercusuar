// Karakter penjaga mercusuar: mantel panjang menutup sendi, topi, syal, lentera,
// wajah terbaca, sepatu bot berbentuk, animasi jalan/idle/pose dek perahu.
import * as THREE from 'three';
import { addMesh, standardMaterial } from './world-archipelago.js';

const COAT = 0x1d8a9e;
const COAT_DARK = 0x146b7e;
const TRIM = 0xffd166;
const SKIN = 0xf0bc92;
const SCARF = 0xe05236;
const TROUSER = 0x2c3a56;
const BOOT = 0x3a2a20;

function taperedLimb(radiusTop, radiusBottom, length, material) {
  const limb = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 12), material);
  limb.castShadow = true;
  return limb;
}

function buildBoot(side) {
  const boot = new THREE.Group();
  const leather = standardMaterial(BOOT, 0.72);
  const shaft = taperedLimb(0.21, 0.24, 0.62, leather);
  shaft.position.y = 0.36;
  boot.add(shaft);
  const foot = addMesh(boot, new THREE.BoxGeometry(0.34, 0.22, 0.78), leather, 0, 0.11, 0.20);
  foot.castShadow = true;
  const toe = addMesh(boot, new THREE.SphereGeometry(0.20, 12, 10), leather, 0, 0.13, 0.56);
  toe.scale.set(0.9, 0.62, 1.15);
  addMesh(boot, new THREE.BoxGeometry(0.38, 0.10, 0.84), standardMaterial(0x241a12, 0.9), 0, 0.05, 0.20);
  const cuff = addMesh(boot, new THREE.TorusGeometry(0.235, 0.055, 8, 16),
    standardMaterial(0x6b4a2f, 0.85), 0, 0.66, 0);
  cuff.rotation.x = Math.PI / 2;
  boot.position.x = side * 0.24;
  return boot;
}

function buildLeg(side) {
  const hip = new THREE.Group();
  hip.position.set(side * 0.24, 1.52, 0);
  const thigh = taperedLimb(0.27, 0.22, 0.78, standardMaterial(TROUSER, 0.92));
  thigh.position.y = -0.39;
  hip.add(thigh);
  const kneeCover = addMesh(hip, new THREE.SphereGeometry(0.235, 12, 10),
    standardMaterial(TROUSER, 0.92), 0, -0.78, 0.02);
  kneeCover.scale.set(1, 0.9, 1);
  const shin = taperedLimb(0.20, 0.16, 0.72, standardMaterial(TROUSER, 0.92));
  shin.position.y = -1.12;
  hip.add(shin);
  const boot = buildBoot(0);
  boot.position.set(0, -1.52, 0);
  hip.add(boot);
  return hip;
}

function buildArm(side, holdsLantern) {
  const shoulder = new THREE.Group();
  shoulder.position.set(side * 0.58, 2.86, 0);
  const pad = addMesh(shoulder, new THREE.SphereGeometry(0.30, 14, 12),
    standardMaterial(COAT, 0.88), 0, 0.02, 0);
  pad.scale.set(1.05, 0.9, 1.05);
  pad.castShadow = true;
  const upper = taperedLimb(0.235, 0.20, 0.72, standardMaterial(COAT, 0.88));
  upper.position.y = -0.38;
  shoulder.add(upper);
  const elbow = new THREE.Group();
  elbow.position.y = -0.74;
  shoulder.add(elbow);
  const elbowCover = addMesh(elbow, new THREE.SphereGeometry(0.21, 12, 10),
    standardMaterial(COAT_DARK, 0.88), 0, 0, 0);
  elbowCover.scale.set(1, 0.92, 1);
  const forearm = taperedLimb(0.19, 0.155, 0.66, standardMaterial(COAT, 0.88));
  forearm.position.y = -0.34;
  elbow.add(forearm);
  const cuff = addMesh(elbow, new THREE.CylinderGeometry(0.21, 0.23, 0.20, 12),
    standardMaterial(TRIM, 0.75), 0, -0.62, 0);
  cuff.castShadow = true;
  const glove = addMesh(elbow, new THREE.SphereGeometry(0.20, 12, 10),
    standardMaterial(0x7a4a2b, 0.85), 0, -0.82, 0.02);
  glove.scale.set(0.9, 1.12, 0.95);
  glove.castShadow = true;
  if (holdsLantern) {
    const lantern = buildLantern();
    lantern.position.set(0, -1.28, 0.10);
    elbow.add(lantern);
    shoulder.userData.lantern = lantern;
  }
  shoulder.userData.elbow = elbow;
  return shoulder;
}

export function buildLantern() {
  const lantern = new THREE.Group();
  const brass = standardMaterial(0xb8862e, 0.45, { metalness: 0.55 });
  const handle = addMesh(lantern, new THREE.TorusGeometry(0.20, 0.035, 8, 18, Math.PI), brass, 0, 0.34, 0);
  handle.rotation.z = 0;
  addMesh(lantern, new THREE.CylinderGeometry(0.24, 0.30, 0.14, 10), brass, 0, 0.30, 0);
  const glass = addMesh(lantern, new THREE.CylinderGeometry(0.23, 0.26, 0.52, 12),
    standardMaterial(0xffd98a, 0.25, { emissive: 0xffb84d, emissiveIntensity: 2.6, transparent: true, opacity: 0.92 }),
    0, 0, 0);
  glass.castShadow = false;
  const flame = addMesh(lantern, new THREE.SphereGeometry(0.13, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff0bc }), 0, -0.02, 0);
  flame.scale.y = 1.5;
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    addMesh(lantern, new THREE.CylinderGeometry(0.032, 0.032, 0.62, 6), brass,
      Math.cos(angle) * 0.27, 0, Math.sin(angle) * 0.27);
  }
  addMesh(lantern, new THREE.CylinderGeometry(0.32, 0.26, 0.16, 10), brass, 0, -0.34, 0);
  const light = new THREE.PointLight(0xffc46b, 60, 30, 1.7);
  light.position.y = 0.1;
  lantern.add(light);
  lantern.userData.flame = flame;
  lantern.userData.light = light;
  return lantern;
}

function buildHead() {
  const head = new THREE.Group();
  head.position.y = 3.28;
  const skull = addMesh(head, new THREE.SphereGeometry(0.42, 24, 18),
    standardMaterial(SKIN, 0.62), 0, 0.18, 0);
  skull.scale.set(0.92, 1.05, 0.96);
  skull.castShadow = true;
  const nose = addMesh(head, new THREE.ConeGeometry(0.10, 0.30, 10),
    standardMaterial(0xdba075, 0.65), 0, 0.10, 0.44);
  nose.rotation.x = Math.PI / 2.25;
  const eyeMaterial = standardMaterial(0x241a12, 0.35);
  const leftEye = addMesh(head, new THREE.SphereGeometry(0.095, 12, 10), eyeMaterial, -0.155, 0.28, 0.39);
  const rightEye = addMesh(head, new THREE.SphereGeometry(0.095, 12, 10), eyeMaterial, 0.155, 0.28, 0.39);
  const glintMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  addMesh(head, new THREE.SphereGeometry(0.026, 8, 6), glintMaterial, -0.128, 0.345, 0.45);
  addMesh(head, new THREE.SphereGeometry(0.026, 8, 6), glintMaterial, 0.182, 0.345, 0.45);
  const browMaterial = standardMaterial(0x4a3220, 0.9);
  const leftBrow = addMesh(head, new THREE.BoxGeometry(0.19, 0.045, 0.05), browMaterial, -0.16, 0.43, 0.39);
  leftBrow.rotation.z = 0.16;
  const rightBrow = addMesh(head, new THREE.BoxGeometry(0.19, 0.045, 0.05), browMaterial, 0.16, 0.43, 0.39);
  rightBrow.rotation.z = -0.16;
  const cheekMaterial = standardMaterial(0xe59a7a, 0.7);
  const leftCheek = addMesh(head, new THREE.SphereGeometry(0.11, 10, 8), cheekMaterial, -0.26, 0.06, 0.32);
  leftCheek.scale.set(1, 0.7, 0.55);
  const rightCheek = addMesh(head, new THREE.SphereGeometry(0.11, 10, 8), cheekMaterial, 0.26, 0.06, 0.32);
  rightCheek.scale.set(1, 0.7, 0.55);
  const beard = addMesh(head, new THREE.SphereGeometry(0.36, 18, 14),
    standardMaterial(0x7a563c, 0.95), 0, -0.34, 0.10);
  beard.scale.set(0.80, 0.88, 0.72);
  beard.castShadow = true;
  const moustache = addMesh(head, new THREE.TorusGeometry(0.17, 0.075, 8, 16, Math.PI),
    standardMaterial(0x5a4030, 0.95), 0, -0.015, 0.40);
  moustache.rotation.x = 0.35;
  moustache.rotation.z = Math.PI;
  const mouth = addMesh(head, new THREE.TorusGeometry(0.11, 0.032, 8, 14, Math.PI),
    standardMaterial(0x8c4a3a, 0.7), 0, -0.10, 0.415);
  mouth.rotation.z = Math.PI;
  const earMaterial = standardMaterial(SKIN, 0.65);
  addMesh(head, new THREE.SphereGeometry(0.10, 10, 8), earMaterial, -0.40, 0.16, 0);
  addMesh(head, new THREE.SphereGeometry(0.10, 10, 8), earMaterial, 0.40, 0.16, 0);
  const hatGroup = new THREE.Group();
  hatGroup.position.y = 0.60;
  hatGroup.rotation.z = -0.06;
  hatGroup.rotation.x = -0.10;
  const brim = addMesh(hatGroup, new THREE.CylinderGeometry(0.58, 0.62, 0.09, 24),
    standardMaterial(0x8c3b54, 0.85), 0, 0, 0);
  brim.castShadow = true;
  const crown = addMesh(hatGroup, new THREE.CylinderGeometry(0.40, 0.46, 0.52, 20),
    standardMaterial(0xa8445f, 0.85), 0, 0.29, 0);
  crown.castShadow = true;
  addMesh(hatGroup, new THREE.CylinderGeometry(0.475, 0.475, 0.13, 20),
    standardMaterial(TRIM, 0.7), 0, 0.10, 0);
  addMesh(hatGroup, new THREE.SphereGeometry(0.11, 10, 8),
    standardMaterial(TRIM, 0.4, { emissive: 0xcc8a1f, emissiveIntensity: 0.7 }), 0, 0.10, 0.48);
  head.add(hatGroup);
  head.userData.eyes = [leftEye, rightEye];
  return head;
}

export function buildKeeper() {
  const keeper = new THREE.Group();
  const body = new THREE.Group();
  keeper.add(body);
  const coatProfile = [
    new THREE.Vector2(0.02, 0), new THREE.Vector2(0.78, 0.02), new THREE.Vector2(0.74, 0.35),
    new THREE.Vector2(0.60, 0.95), new THREE.Vector2(0.52, 1.45), new THREE.Vector2(0.56, 1.95),
    new THREE.Vector2(0.50, 2.30), new THREE.Vector2(0.34, 2.52), new THREE.Vector2(0.02, 2.58),
  ];
  const coat = new THREE.Mesh(new THREE.LatheGeometry(coatProfile, 26),
    standardMaterial(COAT, 0.88));
  coat.position.y = 0.62;
  coat.scale.set(1, 1, 0.86);
  coat.castShadow = true;
  body.add(coat);
  const coatHem = addMesh(body, new THREE.TorusGeometry(0.76, 0.07, 8, 28),
    standardMaterial(TRIM, 0.75), 0, 0.66, 0);
  coatHem.rotation.x = Math.PI / 2;
  coatHem.scale.set(1, 0.86, 1);
  const belt = addMesh(body, new THREE.CylinderGeometry(0.565, 0.585, 0.24, 24),
    standardMaterial(0x5a3d2b, 0.8), 0, 2.02, 0);
  belt.scale.z = 0.87;
  addMesh(body, new THREE.BoxGeometry(0.30, 0.20, 0.08),
    standardMaterial(TRIM, 0.4, { metalness: 0.5 }), 0, 2.02, 0.50);
  for (let i = 0; i < 4; i++) {
    addMesh(body, new THREE.SphereGeometry(0.065, 10, 8),
      standardMaterial(TRIM, 0.4, { metalness: 0.5 }), 0, 2.72 - i * 0.30, 0.465 - i * 0.012);
  }
  const chestStripe = addMesh(body, new THREE.BoxGeometry(0.16, 1.05, 0.05),
    standardMaterial(COAT_DARK, 0.88), 0, 2.62, 0.455);
  chestStripe.rotation.x = -0.06;
  const satchel = addMesh(body, new THREE.BoxGeometry(0.52, 0.62, 0.26),
    standardMaterial(0x8a5f3d, 0.9), -0.62, 1.78, 0.18);
  satchel.rotation.z = 0.12;
  satchel.castShadow = true;
  addMesh(body, new THREE.BoxGeometry(0.54, 0.20, 0.28), standardMaterial(0x6b4a2f, 0.9), -0.62, 2.02, 0.18);
  const strap = addMesh(body, new THREE.BoxGeometry(0.14, 1.55, 0.05),
    standardMaterial(0x6b4a2f, 0.9), 0.10, 2.55, 0.47);
  strap.rotation.z = 0.62;
  const scarfRing = addMesh(body, new THREE.TorusGeometry(0.40, 0.17, 12, 24),
    standardMaterial(SCARF, 0.92), 0, 3.14, 0.02);
  scarfRing.rotation.x = Math.PI / 2 - 0.12;
  scarfRing.castShadow = true;
  const scarfTail = addMesh(body, new THREE.BoxGeometry(0.34, 0.95, 0.10),
    standardMaterial(SCARF, 0.92), 0.30, 2.66, 0.44);
  scarfTail.rotation.z = -0.14;
  scarfTail.rotation.x = 0.08;
  for (let i = 0; i < 3; i++) {
    addMesh(body, new THREE.BoxGeometry(0.07, 0.22, 0.05),
      standardMaterial(0xb83a2c, 0.92), 0.20 + i * 0.11, 2.12, 0.47);
  }
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  body.add(leftLeg, rightLeg);
  const leftArm = buildArm(-1, false);
  const rightArm = buildArm(1, true);
  leftArm.rotation.z = 0.16;
  rightArm.rotation.z = -0.30;
  rightArm.rotation.x = -0.42;
  rightArm.userData.elbow.rotation.x = -0.55;
  body.add(leftArm, rightArm);
  const head = buildHead();
  body.add(head);
  const carriedCan = buildJerryCan();
  carriedCan.position.set(-0.72, 1.05, 0.30);
  carriedCan.rotation.z = 0.1;
  carriedCan.visible = false;
  body.add(carriedCan);
  keeper.userData = {
    body, head, leftArm, rightArm, leftLeg, rightLeg, carriedCan,
    lantern: rightArm.userData.lantern, scarfTail, walkPhase: 0,
  };
  keeper.scale.setScalar(1.47);
  return keeper;
}

export function buildJerryCan() {
  const can = new THREE.Group();
  const red = standardMaterial(0xd94f3d, 0.62);
  const bodyMesh = addMesh(can, new THREE.BoxGeometry(0.62, 0.82, 0.34), red, 0, 0.41, 0);
  bodyMesh.castShadow = true;
  addMesh(can, new THREE.BoxGeometry(0.50, 0.12, 0.38), standardMaterial(0xb83a2c, 0.62), 0, 0.86, 0);
  const handle = addMesh(can, new THREE.TorusGeometry(0.20, 0.045, 8, 16, Math.PI),
    standardMaterial(0x8c2f22, 0.7), 0, 0.92, 0);
  handle.rotation.y = Math.PI / 2;
  const crossA = addMesh(can, new THREE.BoxGeometry(0.56, 0.10, 0.04),
    standardMaterial(0xf6ead0, 0.7), 0, 0.41, 0.19);
  crossA.rotation.z = 0.72;
  const crossB = addMesh(can, new THREE.BoxGeometry(0.56, 0.10, 0.04),
    standardMaterial(0xf6ead0, 0.7), 0, 0.41, 0.19);
  crossB.rotation.z = -0.72;
  addMesh(can, new THREE.CylinderGeometry(0.09, 0.09, 0.16, 10),
    standardMaterial(0xffd166, 0.5), 0.20, 0.98, 0);
  return can;
}

export function animateKeeper(keeper, state, time, delta) {
  const parts = keeper.userData;
  const speed = state.keeperSpeed;
  if (speed > 0.25 && state.mode === 'foot') {
    parts.walkPhase += delta * (4.6 + speed * 0.55);
  }
  const swing = Math.sin(parts.walkPhase) * Math.min(0.62, speed * 0.085);
  const bob = Math.abs(Math.cos(parts.walkPhase)) * Math.min(0.13, speed * 0.018);
  if (state.mode === 'boat') {
    parts.leftLeg.rotation.x = 0.10;
    parts.rightLeg.rotation.x = -0.16;
    parts.leftArm.rotation.x = -0.85 + Math.sin(time * 0.9) * 0.05;
    parts.leftArm.rotation.z = 0.42;
    parts.leftArm.userData.elbow.rotation.x = -0.35;
    parts.rightArm.rotation.x = -0.55;
    parts.rightArm.rotation.z = -0.34;
    parts.rightArm.userData.elbow.rotation.x = -0.62;
    parts.body.position.y = Math.sin(time * 1.35) * 0.045;
    parts.body.rotation.z = Math.sin(time * 1.1) * 0.028;
    parts.body.rotation.x = 0.05;
  } else if (state.working) {
    const crank = Math.sin(time * 5.2);
    parts.leftArm.rotation.x = -1.05 + crank * 0.38;
    parts.rightArm.rotation.x = -1.05 - crank * 0.38;
    parts.leftArm.userData.elbow.rotation.x = -0.45 - crank * 0.25;
    parts.rightArm.userData.elbow.rotation.x = -0.45 + crank * 0.25;
    parts.leftLeg.rotation.x = 0.18;
    parts.rightLeg.rotation.x = -0.20;
    parts.body.rotation.x = 0.16 + Math.sin(time * 5.2) * 0.035;
    parts.body.position.y = Math.abs(Math.sin(time * 5.2)) * 0.05;
  } else {
    parts.leftLeg.rotation.x = swing;
    parts.rightLeg.rotation.x = -swing;
    parts.leftArm.rotation.x = -swing * 0.75 + Math.sin(time * 1.6) * 0.045;
    parts.leftArm.rotation.z = 0.16;
    parts.leftArm.userData.elbow.rotation.x = -0.28 - Math.max(0, swing) * 0.3;
    parts.rightArm.rotation.x = -0.42 + swing * 0.22;
    parts.rightArm.rotation.z = -0.30;
    parts.rightArm.userData.elbow.rotation.x = -0.55;
    parts.body.position.y = bob + Math.sin(time * 1.6) * 0.022;
    parts.body.rotation.z = Math.sin(parts.walkPhase) * Math.min(0.05, speed * 0.007);
    parts.body.rotation.x = Math.min(0.14, speed * 0.016);
  }
  parts.head.rotation.y = Math.sin(time * 0.55) * 0.14;
  parts.head.rotation.x = Math.sin(time * 0.8) * 0.035 - 0.02;
  const blink = (time % 3.7) > 3.56 ? 0.12 : 1;
  parts.head.userData.eyes.forEach((eye) => { eye.scale.y = blink; });
  parts.scarfTail.rotation.x = 0.08 + Math.sin(time * 2.3) * 0.10 + speed * 0.012;
  const lantern = parts.lantern;
  if (lantern) {
    lantern.rotation.x = Math.sin(time * 1.9) * 0.10;
    lantern.rotation.z = Math.cos(time * 1.6) * 0.09;
    lantern.userData.light.intensity = 56 + Math.sin(time * 11) * 5 + Math.sin(time * 23) * 3;
    lantern.userData.flame.scale.y = 1.45 + Math.sin(time * 13) * 0.16;
  }
  parts.carriedCan.visible = state.carryingCan && state.mode === 'foot';
}
