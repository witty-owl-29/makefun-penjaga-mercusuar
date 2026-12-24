// Dunia kepulauan: laut senja teal-ungu, 9 pulau cincin, gunung berapi tengah,
// langit bergradasi, awan pipih berlapis, pelampung, burung, dan landmark bernama.
import * as THREE from 'three';

export const RING_RADIUS = 255;
export const ISLAND_NAMES = [
  'Pulau Awal', 'Pulau Ombak', 'Tanjung Angin', 'Pulau Pinus', 'Karang Bintang',
  'Pulau Kabut', 'Tanjung Arus', 'Pulau Layar', 'Ujung Badai',
];
export const LANDMARKS = [
  { name: 'Batu Penjaga', island: 0, dx: 16, dz: -10 },
  { name: 'Pohon Angin', island: 2, dx: -14, dz: 12 },
  { name: 'Gerbang Karang', island: 4, dx: 18, dz: 6 },
  { name: 'Menara Kabut', island: 5, dx: -16, dz: -8 },
  { name: 'Batu Layar', island: 7, dx: 12, dz: 14 },
  { name: 'Puncak Berapi', island: -1, dx: 0, dz: 0 },
];

export function islandCenter(index) {
  const angle = (index / 9) * Math.PI * 2 - Math.PI / 2;
  return new THREE.Vector3(Math.cos(angle) * RING_RADIUS, 0, Math.sin(angle) * RING_RADIUS);
}
export function islandRadius(index) { return 36 + ((index * 7) % 11); }

let seedState = 1234567;
export function seededRandom() {
  seedState = (seedState * 16807) % 2147483647;
  return (seedState - 1) / 2147483646;
}
export function resetSeed(value) { seedState = value * 7919 + 13; }

export function standardMaterial(color, roughness = 0.85, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02, ...extra });
}
export function addMesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function buildSkyDome(scene) {
  const skyGeometry = new THREE.SphereGeometry(1400, 32, 18);
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x4a3a8e) },
      midColor: { value: new THREE.Color(0x8a5cb0) },
      horizonColor: { value: new THREE.Color(0x3ec8bc) },
      glowColor: { value: new THREE.Color(0xffb088) },
    },
    vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'varying vec3 vPos;',
      'uniform vec3 topColor; uniform vec3 midColor; uniform vec3 horizonColor; uniform vec3 glowColor;',
      'void main(){',
      '  float h = normalize(vPos).y;',
      '  vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));',
      '  col = mix(col, topColor, smoothstep(0.24, 0.75, h));',
      '  float sunSide = pow(max(0.0, dot(normalize(vec3(vPos.x, 0.0, vPos.z)), normalize(vec3(-0.75, 0.0, -0.45)))), 3.0);',
      '  col += glowColor * sunSide * exp(-abs(h - 0.03) * 9.0) * 0.55;',
      '  gl_FragColor = vec4(col, 1.0);',
      '}',
    ].join('\n'),
  });
  const dome = new THREE.Mesh(skyGeometry, skyMaterial);
  scene.add(dome);
  const moon = addMesh(scene, new THREE.CircleGeometry(46, 40),
    new THREE.MeshBasicMaterial({ color: 0xf6ead0, fog: false }), 620, 520, -980);
  moon.lookAt(0, 60, 0);
  const moonShade = addMesh(scene, new THREE.CircleGeometry(40, 40),
    new THREE.MeshBasicMaterial({ color: 0x35206e, fog: false, transparent: true, opacity: 0.55 }), 648, 536, -976);
  moonShade.lookAt(0, 60, 0);
  return dome;
}

export function buildStars(scene) {
  const positions = [];
  for (let i = 0; i < 900; i++) {
    const theta = seededRandom() * Math.PI * 2;
    const phi = Math.acos(1 - seededRandom() * 0.85);
    const r = 1280;
    positions.push(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) + 40, r * Math.sin(phi) * Math.sin(theta));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const stars = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xfff2d8, size: 2.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85,
  }));
  scene.add(stars);
  return stars;
}

export function buildSea(scene) {
  const seaGeometry = new THREE.PlaneGeometry(2400, 2400, 96, 96);
  const seaMaterial = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      time: { value: 0 },
      deepColor: { value: new THREE.Color(0x1a6a94) },
      shallowColor: { value: new THREE.Color(0x2ab8bc) },
      sparkleColor: { value: new THREE.Color(0xffe2b0) },
      fogColor: { value: new THREE.Color(0x4a5a9e) },
    },
    vertexShader: [
      'uniform float time; varying vec3 vWorld; varying float vWave;',
      'void main(){ vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  float w = sin(wp.x * 0.055 + time * 1.15) * cos(wp.z * 0.047 - time * 0.9);',
      '  wp.y += w * 0.55; vWave = w; vWorld = wp.xyz;',
      '  gl_Position = projectionMatrix * viewMatrix * wp; }',
    ].join('\n'),
    fragmentShader: [
      'uniform float time; uniform vec3 deepColor; uniform vec3 shallowColor;',
      'uniform vec3 sparkleColor; uniform vec3 fogColor;',
      'varying vec3 vWorld; varying float vWave;',
      'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
      'void main(){',
      '  float dist = length(vWorld.xz);',
      '  vec3 col = mix(shallowColor, deepColor, clamp(dist / 620.0, 0.0, 1.0));',
      '  col += vec3(0.05, 0.12, 0.12) * smoothstep(0.55, 1.0, vWave);',
      '  vec2 cell = floor(vWorld.xz * 2.7 + vec2(time * 2.2, -time * 1.5));',
      '  float glint = step(0.986, hash(cell)) * (0.55 + 0.45 * sin(time * 3.0 + hash(cell + 7.0) * 40.0));',
      '  col += sparkleColor * glint * 0.38;',
      '  float foamBand = smoothstep(9.0, 0.0, abs(dist - 255.0) - 34.0);',
      '  col = mix(col, vec3(0.75, 0.95, 0.92), foamBand * 0.10);',
      '  float fogMix = smoothstep(320.0, 1150.0, length(vWorld.xz - cameraPosition.xz));',
      '  col = mix(col, fogColor, fogMix * 0.75);',
      '  gl_FragColor = vec4(col, 0.96);',
      '}',
    ].join('\n'),
  });
  const sea = new THREE.Mesh(seaGeometry, seaMaterial);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = 0;
  scene.add(sea);
  return sea;
}

function buildIslandTerrain(index) {
  const radius = islandRadius(index);
  const group = new THREE.Group();
  const center = islandCenter(index);
  group.position.copy(center);
  const hillHeight = 7 + (index % 3) * 1.6;
  const terrainGeometry = new THREE.ConeGeometry(radius, hillHeight + 6, 42, 5);
  const positions = terrainGeometry.attributes.position;
  const colors = [];
  const sand = new THREE.Color(0xe8cf9e);
  const grass = new THREE.Color(0x3cb87e);
  const deepGrass = new THREE.Color(0x268a66);
  const rock = new THREE.Color(0x6b5a7d);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i); const y = positions.getY(i); const z = positions.getZ(i);
    const t = THREE.MathUtils.clamp((y + (hillHeight + 6) / 2) / (hillHeight + 6), 0, 1);
    const wobble = 1 + Math.sin(Math.atan2(z, x) * 5 + index * 2.1) * 0.055;
    positions.setX(i, x * wobble); positions.setZ(i, z * wobble);
    let color = sand.clone();
    if (t > 0.30) color = grass.clone().lerp(deepGrass, seededRandom() * 0.7);
    if (t > 0.78) color = rock.clone().lerp(grass, 0.35);
    colors.push(color.r, color.g, color.b);
  }
  terrainGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrainGeometry.computeVertexNormals();
  const terrain = new THREE.Mesh(terrainGeometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  terrain.position.y = (hillHeight + 6) / 2 - 4.2;
  terrain.receiveShadow = true;
  group.add(terrain);
  const foam = addMesh(group, new THREE.RingGeometry(radius * 0.94, radius * 1.13, 48),
    new THREE.MeshBasicMaterial({ color: 0xbdf3e6, transparent: true, opacity: 0.30, side: THREE.DoubleSide }),
    0, 0.28, 0);
  foam.rotation.x = -Math.PI / 2;
  return { group, radius, hillHeight, topY: hillHeight + 1.8 };
}

function buildPineTree(scale) {
  const tree = new THREE.Group();
  const trunk = addMesh(tree, new THREE.CylinderGeometry(0.22, 0.34, 1.7, 7),
    standardMaterial(0x5a3d2b, 0.95), 0, 0.85, 0);
  trunk.castShadow = true;
  const greens = [0x17624f, 0x1d7a5c, 0x2a9468];
  for (let layer = 0; layer < 3; layer++) {
    const cone = addMesh(tree, new THREE.ConeGeometry(1.85 - layer * 0.42, 2.3, 10),
      standardMaterial(greens[layer], 0.9, { flatShading: true }), 0, 2.1 + layer * 1.25, 0);
    cone.castShadow = true;
  }
  tree.scale.setScalar(scale);
  return tree;
}

function buildRoundTree(scale) {
  const tree = new THREE.Group();
  addMesh(tree, new THREE.CylinderGeometry(0.26, 0.42, 2.1, 7),
    standardMaterial(0x66452e, 0.95), 0, 1.05, 0).castShadow = true;
  const blobs = [[0, 3.3, 0, 1.75], [1.05, 2.7, 0.3, 1.15], [-1.0, 2.85, -0.25, 1.05], [0.2, 4.15, -0.4, 1.0]];
  const greens = [0x2a9468, 0x37a873, 0x1d7a5c, 0x45b87e];
  blobs.forEach((blob, i) => {
    const leaf = addMesh(tree, new THREE.IcosahedronGeometry(blob[3], 1),
      standardMaterial(greens[i % greens.length], 0.92, { flatShading: true }), blob[0], blob[1], blob[2]);
    leaf.scale.y = 0.82;
    leaf.castShadow = true;
  });
  tree.scale.setScalar(scale);
  return tree;
}

function buildKeeperHouse() {
  const house = new THREE.Group();
  const wall = standardMaterial(0xf2e3c2, 0.9);
  const trim = standardMaterial(0x14586b, 0.8);
  addMesh(house, new THREE.BoxGeometry(6.4, 3.6, 5.2), wall, 0, 1.8, 0).castShadow = true;
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-3.9, 0); roofShape.lineTo(3.9, 0); roofShape.lineTo(0, 2.5); roofShape.closePath();
  const roof = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roofShape, { depth: 5.9, bevelEnabled: false }),
    standardMaterial(0x8c3b54, 0.85, { flatShading: true }));
  roof.position.set(0, 3.6, -2.95);
  roof.castShadow = true;
  house.add(roof);
  addMesh(house, new THREE.BoxGeometry(1.25, 2.5, 0.18), trim, 0, 1.25, 2.66);
  const windowGlow = standardMaterial(0xffd98a, 0.4, { emissive: 0xffb84d, emissiveIntensity: 1.5 });
  addMesh(house, new THREE.BoxGeometry(1.05, 1.05, 0.14), windowGlow, -2.0, 2.1, 2.66);
  addMesh(house, new THREE.BoxGeometry(1.05, 1.05, 0.14), windowGlow, 2.0, 2.1, 2.66);
  addMesh(house, new THREE.BoxGeometry(0.14, 1.0, 1.0), windowGlow, 3.26, 2.1, 0);
  addMesh(house, new THREE.BoxGeometry(0.85, 1.9, 0.85), standardMaterial(0x7a6a86, 0.95), 2.2, 5.2, -1.2);
  const lampPost = addMesh(house, new THREE.CylinderGeometry(0.09, 0.09, 3.1, 6), trim, -3.8, 1.55, 3.2);
  lampPost.castShadow = true;
  addMesh(house, new THREE.SphereGeometry(0.34, 12, 10),
    standardMaterial(0xffe2a0, 0.3, { emissive: 0xffc46b, emissiveIntensity: 2.2 }), -3.8, 3.3, 3.2);
  return house;
}

function buildDock(directionAngle) {
  const dock = new THREE.Group();
  const plankMaterial = standardMaterial(0x8a5f3d, 0.92);
  const postMaterial = standardMaterial(0x5f4028, 0.95);
  for (let i = 0; i < 9; i++) {
    addMesh(dock, new THREE.BoxGeometry(3.6, 0.28, 1.55), plankMaterial, 0, 1.05, i * 1.62).receiveShadow = true;
  }
  for (let i = 0; i < 5; i++) {
    addMesh(dock, new THREE.CylinderGeometry(0.24, 0.24, 3.4, 7), postMaterial, -1.65, -0.4, i * 3.2);
    addMesh(dock, new THREE.CylinderGeometry(0.24, 0.24, 3.4, 7), postMaterial, 1.65, -0.4, i * 3.2);
  }
  addMesh(dock, new THREE.CylinderGeometry(0.3, 0.36, 1.15, 8), postMaterial, 1.5, 1.75, 12.6);
  addMesh(dock, new THREE.SphereGeometry(0.42, 12, 10),
    standardMaterial(0xffe2a0, 0.3, { emissive: 0xffc46b, emissiveIntensity: 2.0 }), 1.5, 2.65, 12.6);
  dock.rotation.y = directionAngle;
  return dock;
}

function buildSignpost(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#5f4028'; ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 7; ctx.strokeRect(9, 9, 494, 110);
  ctx.fillStyle = '#ffe9b0'; ctx.font = '900 54px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text.toUpperCase(), 256, 68);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Group();
  addMesh(sign, new THREE.CylinderGeometry(0.16, 0.2, 3.4, 7), standardMaterial(0x5f4028, 0.95), 0, 1.7, 0);
  const board = addMesh(sign, new THREE.BoxGeometry(5.6, 1.4, 0.18),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.85 }), 0, 3.15, 0);
  board.castShadow = true;
  return sign;
}

export function buildArchipelago(scene) {
  const islands = [];
  for (let index = 0; index < 9; index++) {
    const { group, radius, hillHeight, topY } = buildIslandTerrain(index);
    const center = islandCenter(index);
    const outward = Math.atan2(center.z, center.x);
    const dockAngle = -outward + Math.PI / 2;
    const dock = buildDock(0);
    dock.position.set(Math.cos(outward) * (radius * 0.72), 0, Math.sin(outward) * (radius * 0.72));
    dock.rotation.y = -outward - Math.PI / 2;
    group.add(dock);
    const house = buildKeeperHouse();
    const houseAngle = outward + 2.25;
    house.position.set(Math.cos(houseAngle) * radius * 0.42, hillHeight * 0.52, Math.sin(houseAngle) * radius * 0.42);
    house.rotation.y = -houseAngle + Math.PI / 2;
    group.add(house);
    const sign = buildSignpost(ISLAND_NAMES[index]);
    const signAngle = outward - 0.62;
    sign.position.set(Math.cos(signAngle) * radius * 0.52, hillHeight * 0.36, Math.sin(signAngle) * radius * 0.52);
    sign.rotation.y = -signAngle + Math.PI / 2;
    group.add(sign);
    for (let t = 0; t < 17; t++) {
      const angle = seededRandom() * Math.PI * 2;
      const dist = radius * (0.34 + seededRandom() * 0.52);
      const x = Math.cos(angle) * dist; const z = Math.sin(angle) * dist;
      if (Math.hypot(x, z) < 11) continue;
      const stationLocalX = Math.cos(outward) * 13.5;
      const stationLocalZ = Math.sin(outward) * 13.5;
      if (Math.hypot(x - stationLocalX, z - stationLocalZ) < 11) continue;
      const depotLocalX = Math.cos(outward + 0.85) * 17;
      const depotLocalZ = Math.sin(outward + 0.85) * 17;
      if (Math.hypot(x - depotLocalX, z - depotLocalZ) < 9) continue;
      const groundY = Math.max(0.6, hillHeight * (1 - dist / radius) + 0.4);
      const tree = seededRandom() > 0.45 ? buildPineTree(0.95 + seededRandom() * 0.85)
        : buildRoundTree(0.9 + seededRandom() * 0.7);
      tree.position.set(x, groundY, z);
      tree.rotation.y = seededRandom() * Math.PI * 2;
      group.add(tree);
    }
    for (let r = 0; r < 9; r++) {
      const angle = seededRandom() * Math.PI * 2;
      const dist = radius * (0.55 + seededRandom() * 0.48);
      const rock = addMesh(group, new THREE.DodecahedronGeometry(0.9 + seededRandom() * 1.9, 0),
        standardMaterial(r % 2 ? 0x6b5a7d : 0x7d6c8f, 0.97, { flatShading: true }),
        Math.cos(angle) * dist, 0.5 + seededRandom() * 1.4, Math.sin(angle) * dist);
      rock.rotation.set(seededRandom() * 3, seededRandom() * 3, seededRandom() * 3);
      rock.castShadow = true;
    }
    for (let s = 0; s < 7; s++) {
      const t = s / 6;
      const px = Math.cos(outward) * radius * (0.62 - t * 0.5);
      const pz = Math.sin(outward) * radius * (0.62 - t * 0.5);
      const stone = addMesh(group, new THREE.CylinderGeometry(1.25, 1.45, 0.32, 9),
        standardMaterial(0xcbb894, 0.95), px, hillHeight * (0.30 + t * 0.55) + 0.55, pz);
      stone.receiveShadow = true;
    }
    const flowerColors = [0xffd166, 0xff8fab, 0x8ff5dc, 0xf6ead0];
    for (let f = 0; f < 15; f++) {
      const fAngle = seededRandom() * Math.PI * 2;
      const fDist = radius * (0.30 + seededRandom() * 0.55);
      const flower = addMesh(group, new THREE.SphereGeometry(0.30, 8, 7),
        standardMaterial(flowerColors[f % 4], 0.6,
          { emissive: flowerColors[f % 4], emissiveIntensity: 0.55 }),
        Math.cos(fAngle) * fDist, hillHeight * (1 - fDist / radius) + 1.15,
        Math.sin(fAngle) * fDist);
      flower.scale.y = 0.75;
    }
    for (let lamp = 0; lamp < 4; lamp++) {
      const lampT = lamp / 3;
      const lampSide = lamp % 2 ? 1 : -1;
      const lampDist = radius * (0.60 - lampT * 0.42);
      const lampX = Math.cos(outward) * lampDist - Math.sin(outward) * lampSide * 3.4;
      const lampZ = Math.sin(outward) * lampDist + Math.cos(outward) * lampSide * 3.4;
      const lampY = hillHeight * (0.32 + lampT * 0.50) + 0.6;
      addMesh(group, new THREE.CylinderGeometry(0.09, 0.11, 2.6, 6),
        standardMaterial(0x2e3a56, 0.8), lampX, lampY + 1.3, lampZ);
      addMesh(group, new THREE.SphereGeometry(0.38, 12, 10),
        standardMaterial(0xffe2a0, 0.3, { emissive: 0xffc46b, emissiveIntensity: 2.6 }),
        lampX, lampY + 2.85, lampZ);
    }
    scene.add(group);
    islands.push({
      index, name: ISLAND_NAMES[index], center, radius, hillHeight, topY, group,
      dockWorld: new THREE.Vector3(
        center.x + Math.cos(outward) * (radius * 0.72 + 13), 1.2,
        center.z + Math.sin(outward) * (radius * 0.72 + 13)),
      outward,
    });
  }
  return islands;
}

export function groundHeightAt(island, x, z) {
  const dist = Math.hypot(x - island.center.x, z - island.center.z);
  const t = THREE.MathUtils.clamp(1 - dist / island.radius, 0, 1);
  return Math.max(0.7, island.hillHeight * t + 1.1);
}

export function buildVolcano(scene) {
  const volcano = new THREE.Group();
  const coneGeometry = new THREE.CylinderGeometry(21, 96, 92, 48, 6);
  const positions = coneGeometry.attributes.position;
  const colors = [];
  const base = new THREE.Color(0x2c5f5e);
  const mid = new THREE.Color(0x4a3a6e);
  const peak = new THREE.Color(0x8d7ba8);
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    const t = THREE.MathUtils.clamp((y + 46) / 92, 0, 1);
    const color = t < 0.45 ? base.clone().lerp(mid, t / 0.45) : mid.clone().lerp(peak, (t - 0.45) / 0.55);
    colors.push(color.r, color.g, color.b);
  }
  coneGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  coneGeometry.computeVertexNormals();
  const cone = new THREE.Mesh(coneGeometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }));
  cone.position.y = 40;
  volcano.add(cone);
  const crater = addMesh(volcano, new THREE.TorusGeometry(19.5, 3.4, 10, 32),
    standardMaterial(0x5a487e, 0.97, { flatShading: true }), 0, 86.5, 0);
  crater.rotation.x = Math.PI / 2;
  crater.castShadow = false;
  const lava = addMesh(volcano, new THREE.CircleGeometry(18.5, 28),
    standardMaterial(0xff7a3c, 0.35, { emissive: 0xff5a1f, emissiveIntensity: 2.4 }), 0, 86.2, 0);
  lava.rotation.x = -Math.PI / 2;
  const lavaLight = new THREE.PointLight(0xff7a3c, 900, 340, 1.8);
  lavaLight.position.set(0, 98, 0);
  volcano.add(lavaLight);
  for (let t = 0; t < 46; t++) {
    const angle = seededRandom() * Math.PI * 2;
    const dist = 58 + seededRandom() * 34;
    const tree = buildPineTree(1.1 + seededRandom() * 0.9);
    tree.position.set(Math.cos(angle) * dist, Math.max(2, 40 - (dist - 40) * 0.72), Math.sin(angle) * dist);
    volcano.add(tree);
  }
  for (let flow = 0; flow < 5; flow++) {
    const flowAngle = flow * 1.31 + 0.5;
    for (let seg = 0; seg < 6; seg++) {
      const segT = seg / 5;
      const segDist = 24 + segT * 58;
      const segY = 82 - segT * 66;
      const lavaSeg = addMesh(volcano, new THREE.SphereGeometry(1.9 - segT * 0.6, 10, 8),
        standardMaterial(0xff7a3c, 0.4, { emissive: 0xff5a1f, emissiveIntensity: 1.35 }),
        Math.cos(flowAngle + segT * 0.22) * segDist, segY,
        Math.sin(flowAngle + segT * 0.22) * segDist);
      lavaSeg.scale.set(1, 0.55, 1.6);
      lavaSeg.rotation.y = -flowAngle;
    }
  }
  for (let puff = 0; puff < 7; puff++) {
    const smoke = addMesh(volcano, new THREE.IcosahedronGeometry(5 + puff * 1.3, 1),
      standardMaterial(0x9a8fc0, 1, { flatShading: true, transparent: true, opacity: 0.34 }),
      puff * 4.2 - 6, 95 + puff * 5.5, -puff * 2.4);
    smoke.scale.y = 0.78;
  }
  const foam = addMesh(volcano, new THREE.RingGeometry(88, 104, 56),
    new THREE.MeshBasicMaterial({ color: 0xbdf3e6, transparent: true, opacity: 0.24, side: THREE.DoubleSide }), 0, 0.3, 0);
  foam.rotation.x = -Math.PI / 2;
  scene.add(volcano);
  return volcano;
}

export function buildCloudLayer(scene) {
  const clouds = new THREE.Group();
  const cloudMaterial = standardMaterial(0x6e5aa8, 1, { flatShading: true });
  const cloudDark = standardMaterial(0x4c3a82, 1, { flatShading: true });
  const cloudRim = standardMaterial(0x8a76b8, 1, { flatShading: true });
  for (let c = 0; c < 26; c++) {
    const cluster = new THREE.Group();
    const angle = (c / 26) * Math.PI * 2 + seededRandom() * 0.2;
    const dist = 430 + seededRandom() * 520;
    cluster.position.set(Math.cos(angle) * dist, 150 + seededRandom() * 100, Math.sin(angle) * dist);
    const puffs = 4 + Math.floor(seededRandom() * 4);
    for (let p = 0; p < puffs; p++) {
      const puff = addMesh(cluster, new THREE.IcosahedronGeometry(16 + seededRandom() * 20, 1),
        p % 3 === 0 ? cloudRim : (p % 2 ? cloudMaterial : cloudDark),
        (p - puffs / 2) * 22 + seededRandom() * 8, seededRandom() * 7, seededRandom() * 16 - 8);
      puff.scale.y = 0.52;
    }
    clouds.add(cluster);
  }
  scene.add(clouds);
  return clouds;
}

export function buildBuoysAndBirds(scene) {
  const buoys = [];
  const buoyMaterial = standardMaterial(0xd94f3d, 0.7);
  const buoyStripe = standardMaterial(0xf6ead0, 0.7);
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 + 0.17;
    const dist = i % 2 ? RING_RADIUS - 62 : RING_RADIUS + 64;
    const buoy = new THREE.Group();
    buoy.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
    addMesh(buoy, new THREE.CylinderGeometry(1.15, 1.55, 1.7, 10), buoyMaterial, 0, 0.7, 0);
    addMesh(buoy, new THREE.CylinderGeometry(1.22, 1.22, 0.5, 10), buoyStripe, 0, 1.25, 0);
    addMesh(buoy, new THREE.ConeGeometry(0.85, 1.5, 10), buoyMaterial, 0, 2.3, 0);
    addMesh(buoy, new THREE.SphereGeometry(0.34, 10, 8),
      standardMaterial(0xffe2a0, 0.3, { emissive: 0xffc46b, emissiveIntensity: 2.4 }), 0, 3.25, 0);
    scene.add(buoy);
    buoys.push({ group: buoy, phase: seededRandom() * Math.PI * 2 });
  }
  const birds = [];
  const birdMaterial = new THREE.MeshBasicMaterial({ color: 0x1c1440, side: THREE.DoubleSide });
  for (let i = 0; i < 14; i++) {
    const bird = new THREE.Group();
    const wingGeometry = new THREE.BufferGeometry();
    wingGeometry.setAttribute('position', new THREE.Float32BufferAttribute(
      [0, 0, 0, -2.6, 0.5, 0.9, -2.6, 0.5, -0.9, 0, 0, 0, 2.6, 0.5, -0.9, 2.6, 0.5, 0.9], 3));
    wingGeometry.computeVertexNormals();
    bird.add(new THREE.Mesh(wingGeometry, birdMaterial));
    scene.add(bird);
    birds.push({ group: bird, radius: 190 + seededRandom() * 260, height: 62 + seededRandom() * 46,
      speed: 0.018 + seededRandom() * 0.02, phase: seededRandom() * Math.PI * 2 });
  }
  return { buoys, birds };
}

export function buildDistantMountains(scene) {
  const group = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + 0.12;
    const dist = 880 + (i % 4) * 90;
    const height = 78 + ((i * 37) % 58);
    const peak = addMesh(group, new THREE.ConeGeometry(190 + (i % 3) * 55, height, 9),
      standardMaterial(i % 2 ? 0x40306e : 0x35457e, 1, { flatShading: true }),
      Math.cos(angle) * dist, height / 2 - 12, Math.sin(angle) * dist);
    peak.rotation.y = i * 0.7;
  }
  scene.add(group);
  return group;
}

export function buildLandmarkMarkers(scene, islands) {
  const markers = [];
  const goldMaterial = standardMaterial(0xffd166, 0.35, { emissive: 0xcc8a1f, emissiveIntensity: 0.9 });
  LANDMARKS.forEach((landmark) => {
    const base = landmark.island >= 0
      ? new THREE.Vector3(islands[landmark.island].center.x + landmark.dx, 0,
          islands[landmark.island].center.z + landmark.dz)
      : new THREE.Vector3(0, 0, 0);
    const group = new THREE.Group();
    group.position.copy(base);
    if (landmark.island >= 0) {
      const groundY = groundHeightAt(islands[landmark.island], base.x, base.z);
      group.position.y = groundY;
      const arch = addMesh(group, new THREE.TorusGeometry(3.4, 0.65, 8, 18, Math.PI),
        standardMaterial(0x7d6c8f, 0.95, { flatShading: true }), 0, 0.4, 0);
      arch.castShadow = true;
      addMesh(group, new THREE.OctahedronGeometry(0.85, 0), goldMaterial, 0, 4.6, 0);
      const sign = buildSignpost(landmark.name);
      sign.scale.setScalar(0.72);
      sign.position.set(4.6, 0, 1.6);
      group.add(sign);
    }
    scene.add(group);
    markers.push({ ...landmark, group, position: group.position.clone(), found: false });
  });
  return markers;
}

export function buildDistantSailboats(scene) {
  const fleet = new THREE.Group();
  const sailTints = [0xf6ead0, 0x9fe8d8, 0xffd9a0, 0xf2b8c6, 0xc9d8ff, 0xffe9b0];
  for (let b = 0; b < 6; b++) {
    const boat = new THREE.Group();
    const angle = b * 1.07 + 0.42;
    const dist = 430 + (b % 3) * 85;
    boat.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
    boat.rotation.y = -angle + 0.8;
    const hull = addMesh(boat, new THREE.SphereGeometry(1, 16, 10),
      standardMaterial(0x6b4a2f, 0.85), 0, 1.0, 0);
    hull.scale.set(1.7, 1.0, 5.2);
    addMesh(boat, new THREE.CylinderGeometry(0.12, 0.16, 10.5, 7),
      standardMaterial(0x4a3220, 0.9), 0, 6.2, 0.4);
    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0); sailShape.lineTo(0, 8.6); sailShape.lineTo(-4.6, 0.6);
    sailShape.closePath();
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape),
      new THREE.MeshStandardMaterial({ color: sailTints[b], side: THREE.DoubleSide, roughness: 0.9 }));
    sail.position.set(0, 2.2, 0.2);
    sail.rotation.y = Math.PI / 2;
    boat.add(sail);
    addMesh(boat, new THREE.SphereGeometry(0.42, 10, 8),
      standardMaterial(0xffe2a0, 0.3, { emissive: 0xffc46b, emissiveIntensity: 2.4 }), 0, 3.4, 4.6);
    fleet.add(boat);
  }
  scene.add(fleet);
  return fleet;
}
