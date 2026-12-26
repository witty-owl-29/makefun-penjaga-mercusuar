// Dunia kepulauan: laut BIRU jelas senja keemasan, 9 pulau cincin hijau,
// gunung berapi tengah membulat hijau,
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
  // V3: senja TERANG realistis — biru lembut di atas, peach keemasan di horizon,
  // matahari rendah terlihat, kilau hangat di sisi matahari.
  const skyGeometry = new THREE.SphereGeometry(1500, 40, 20);
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x6fa8dc) },
      midColor: { value: new THREE.Color(0xf6b98a) },
      horizonColor: { value: new THREE.Color(0xffe0ae) },
      glowColor: { value: new THREE.Color(0xff9a52) },
    },
    vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'varying vec3 vPos;',
      'uniform vec3 topColor; uniform vec3 midColor; uniform vec3 horizonColor; uniform vec3 glowColor;',
      'void main(){',
      '  vec3 dir = normalize(vPos);',
      '  float h = dir.y;',
      '  vec3 col = mix(horizonColor, midColor, smoothstep(-0.02, 0.20, h));',
      '  col = mix(col, topColor, smoothstep(0.16, 0.62, h));',
      '  vec3 sunDir = normalize(vec3(-0.72, 0.10, -0.55));',
      '  float sunAmount = max(0.0, dot(dir, sunDir));',
      '  col += glowColor * pow(sunAmount, 6.0) * 0.42;',
      '  col += vec3(1.0, 0.82, 0.55) * pow(sunAmount, 42.0) * 0.75;',
      '  col = mix(col, horizonColor * 1.02, exp(-abs(h + 0.01) * 14.0) * 0.55);',
      '  gl_FragColor = vec4(col, 1.0);',
      '}',
    ].join('\n'),
  });
  const dome = new THREE.Mesh(skyGeometry, skyMaterial);
  scene.add(dome);
  // Cakram matahari rendah + halo lembut (bukan bulan malam).
  const sunPos = new THREE.Vector3(-0.72, 0.10, -0.55).normalize().multiplyScalar(1380);
  const sunDisc = addMesh(scene, new THREE.CircleGeometry(34, 40),
    new THREE.MeshBasicMaterial({ color: 0xfff0c4, fog: false }), sunPos.x, sunPos.y, sunPos.z);
  sunDisc.lookAt(0, 40, 0);
  const sunHalo = addMesh(scene, new THREE.CircleGeometry(105, 40),
    new THREE.MeshBasicMaterial({ color: 0xffbe78, fog: false, transparent: true, opacity: 0.14,
      blending: THREE.AdditiveBlending, depthWrite: false }), sunPos.x, sunPos.y, sunPos.z);
  sunHalo.lookAt(0, 40, 0);
  return dome;
}

export function buildStars(scene) {
  // Senja terang: hanya segelintir bintang sangat samar jauh di atas.
  const positions = [];
  for (let i = 0; i < 140; i++) {
    const theta = seededRandom() * Math.PI * 2;
    const phi = Math.acos(1 - seededRandom() * 0.38);
    const r = 1400;
    positions.push(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) + 120, r * Math.sin(phi) * Math.sin(theta));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const stars = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xfff6e0, size: 1.8, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.35,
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
      // Biru laut realistis senja: kanal biru jauh di atas hijau supaya
      // laut sekejap beda dari daratan/pulau/gunung yang hijau.
      deepColor: { value: new THREE.Color(0x0e558f) },
      shallowColor: { value: new THREE.Color(0x1d7fb8) },
      sparkleColor: { value: new THREE.Color(0xffdf9e) },
      fogColor: { value: new THREE.Color(0xf4c795) },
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
      '  vec3 col = mix(shallowColor, deepColor, clamp(dist / 700.0, 0.0, 1.0));',
      '  col += vec3(0.010, 0.030, 0.060) * smoothstep(0.45, 1.0, vWave);',
      '  float fineRipple = sin(vWorld.x * 0.85 + vWorld.z * 0.62 + time * 1.7)',
      '    * sin(vWorld.z * 1.05 - vWorld.x * 0.38 - time * 1.3);',
      '  col += vec3(0.005, 0.012, 0.028) * fineRipple;',
      '  vec2 cell = floor(vWorld.xz * 3.6 + vec2(time * 2.2, -time * 1.5));',
      '  float glint = step(0.984, hash(cell)) * (0.55 + 0.45 * sin(time * 3.0 + hash(cell + 7.0) * 40.0));',
      '  col += sparkleColor * glint * 0.34;',
      // Jalur kilau matahari di air menuju sisi matahari (-x,-z).
      '  vec2 toFrag = normalize(vWorld.xz - cameraPosition.xz + vec2(0.001));',
      '  float sunPath = pow(max(0.0, dot(toFrag, normalize(vec2(-0.72, -0.55)))), 7.0);',
      '  float ripple = 0.55 + 0.45 * sin(vWorld.x * 1.35 + vWorld.z * 1.1 + time * 2.6);',
      '  col += vec3(1.0, 0.62, 0.30) * sunPath * ripple * 0.17;',
      '  float foamBand = smoothstep(9.0, 0.0, abs(dist - 255.0) - 34.0);',
      '  col = mix(col, vec3(0.82, 0.92, 1.0), foamBand * 0.13);',
      '  float fogMix = smoothstep(560.0, 1750.0, length(vWorld.xz - cameraPosition.xz));',
      '  col = mix(col, fogColor, fogMix * 0.50);',
      // Shader kustom tidak melewati konversi output bawaan Three.js:
      // tanpa baris ini warna biru tampil gelap kehijauan di layar.
      '  col = pow(max(col, vec3(0.0)), vec3(0.4545));',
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
  const sand = new THREE.Color(0xf2dda6);
  const grass = new THREE.Color(0x4cc47e);
  const deepGrass = new THREE.Color(0x2f9a68);
  const rock = new THREE.Color(0x9a8a76);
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
    new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.34, side: THREE.DoubleSide }),
    0, 0.28, 0);
  foam.rotation.x = -Math.PI / 2;
  return { group, radius, hillHeight, topY: hillHeight + 1.8 };
}

function buildPineTree(scale) {
  const tree = new THREE.Group();
  const trunk = addMesh(tree, new THREE.CylinderGeometry(0.22, 0.34, 1.7, 7),
    standardMaterial(0x5a3d2b, 0.95), 0, 0.85, 0);
  trunk.castShadow = true;
  const greens = [0x1f7a56, 0x2a9468, 0x3cb87e];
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
  const greens = [0x35a873, 0x45b87e, 0x2a9468, 0x5cc98d];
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
    for (let t = 0; t < 15; t++) {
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
    for (let r = 0; r < 5; r++) {
      const angle = seededRandom() * Math.PI * 2;
      const dist = radius * (0.55 + seededRandom() * 0.48);
      const rock = addMesh(group, new THREE.DodecahedronGeometry(0.9 + seededRandom() * 1.9, 0),
        standardMaterial(r % 2 ? 0x8d7d68 : 0xa08b70, 0.97, { flatShading: true }),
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
    for (let f = 0; f < 10; f++) {
      const fAngle = seededRandom() * Math.PI * 2;
      const fDist = radius * (0.30 + seededRandom() * 0.55);
      const flower = addMesh(group, new THREE.SphereGeometry(0.30, 8, 7),
        standardMaterial(flowerColors[f % 4], 0.6,
          { emissive: flowerColors[f % 4], emissiveIntensity: 0.55 }),
        Math.cos(fAngle) * fDist, hillHeight * (1 - fDist / radius) + 1.15,
        Math.sin(fAngle) * fDist);
      flower.scale.y = 0.75;
    }
    for (let lamp = 0; lamp < 2; lamp++) {
      const lampT = lamp / 1;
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
  // V3: gunung MEMBULAT hijau — profil lathe melengkung (bukan kerucut lancip
  // ungu), kawah batu hangat, lava pita tipis menuruni lereng, asap pipih
  // berlapis menyatu tertiup angin.
  const volcano = new THREE.Group();
  const profile = [];
  const profileSteps = 14;
  for (let i = 0; i <= profileSteps; i++) {
    const t = i / profileSteps;
    const radius = 98 * Math.pow(1 - t, 0.72) + 13 * t;
    profile.push(new THREE.Vector2(Math.max(0.1, radius), t * 84 - 4));
  }
  const coneGeometry = new THREE.LatheGeometry(profile, 56);
  const positions = coneGeometry.attributes.position;
  const colors = [];
  const baseGreen = new THREE.Color(0x2f8a5e);
  const midGreen = new THREE.Color(0x4aa873);
  const upperRock = new THREE.Color(0x8a7a66);
  const craterRock = new THREE.Color(0x6e5c4c);
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    const t = THREE.MathUtils.clamp((y + 4) / 84, 0, 1);
    let color;
    if (t < 0.55) color = baseGreen.clone().lerp(midGreen, t / 0.55);
    else if (t < 0.86) color = midGreen.clone().lerp(upperRock, (t - 0.55) / 0.31);
    else color = upperRock.clone().lerp(craterRock, (t - 0.86) / 0.14);
    const shade = 0.94 + seededRandom() * 0.10;
    colors.push(color.r * shade, color.g * shade, color.b * shade);
  }
  coneGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  coneGeometry.computeVertexNormals();
  const cone = new THREE.Mesh(coneGeometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }));
  cone.castShadow = true;
  cone.receiveShadow = true;
  volcano.add(cone);
  const crater = addMesh(volcano, new THREE.TorusGeometry(13.5, 2.6, 10, 36),
    standardMaterial(0x6e5c4c, 0.97, { flatShading: true }), 0, 80.5, 0);
  crater.rotation.x = Math.PI / 2;
  crater.scale.y = 1;
  const lava = addMesh(volcano, new THREE.CircleGeometry(12.6, 30),
    standardMaterial(0xff7a3c, 0.35, { emissive: 0xff5a1f, emissiveIntensity: 2.2 }), 0, 79.6, 0);
  lava.rotation.x = -Math.PI / 2;
  const lavaLight = new THREE.PointLight(0xff7a3c, 700, 320, 1.8);
  lavaLight.position.set(0, 92, 0);
  volcano.add(lavaLight);
  // Pohon pinus berlapis di lereng bawah-tengah, mengikuti lengkung gunung.
  for (let t = 0; t < 30; t++) {
    const angle = seededRandom() * Math.PI * 2;
    const dist = 44 + seededRandom() * 50;
    const slopeT = Math.pow(Math.max(0, (98 - dist) / 85), 1 / 0.72);
    const groundY = Math.max(1.5, slopeT * 84 - 4);
    if (groundY > 46) continue;
    const tree = buildPineTree(1.15 + seededRandom() * 0.95);
    tree.position.set(Math.cos(angle) * dist, groundY - 0.4, Math.sin(angle) * dist);
    volcano.add(tree);
  }
  // Aliran lava: pita tipis memanjang menempel lereng, bukan gumpalan bola.
  for (let flow = 0; flow < 4; flow++) {
    const flowAngle = flow * 1.62 + 2.35;
    for (let seg = 0; seg < 9; seg++) {
      const segT = seg / 8;
      const segDist = 16 + segT * 52;
      const slopeT = Math.pow(Math.max(0, (98 - segDist) / 85), 1 / 0.72);
      const segY = slopeT * 84 - 2.6;
      const ribbon = addMesh(volcano, new THREE.BoxGeometry(1.35 - segT * 0.4, 0.45, 8.5),
        standardMaterial(0xff7a3c, 0.4, { emissive: 0xff5a1f, emissiveIntensity: 1.0 }),
        Math.cos(flowAngle + segT * 0.16) * segDist, segY,
        Math.sin(flowAngle + segT * 0.16) * segDist);
      ribbon.rotation.y = -flowAngle - segT * 0.16 + Math.PI / 2;
      ribbon.rotation.x = 0.62 - segT * 0.30;
    }
  }
  // Teras hijau melingkar: garis kontur lembut memecah lereng polos.
  [[62, 17.5, 0x3f9e6c], [46, 34.5, 0x55b57e], [31, 52.5, 0x6db98a]].forEach(([ringR, ringY, ringC]) => {
    const terrace = addMesh(volcano, new THREE.TorusGeometry(ringR, 1.15, 8, 56),
      standardMaterial(ringC, 0.95), 0, ringY, 0);
    terrace.rotation.x = Math.PI / 2;
    terrace.scale.set(1, 1, 0.55);
  });
  // Air terjun sisi timur: pita biru-putih menuruni lereng ke kolam buih.
  for (let seg = 0; seg < 10; seg++) {
    const segT = seg / 9;
    const segDist = 24 + segT * 66;
    const slopeT = Math.pow(Math.max(0, (98 - segDist) / 85), 1 / 0.72);
    const segY = slopeT * 84 - 1.2;
    const fall = addMesh(volcano, new THREE.BoxGeometry(3.4 - segT * 0.8, 0.5, 9.5),
      standardMaterial(0xbfe6f7, 0.35, { emissive: 0x5aa8cc, emissiveIntensity: 0.55 }),
      Math.cos(0.32) * segDist, segY, Math.sin(0.32) * segDist);
    fall.rotation.y = -0.32 + Math.PI / 2;
    fall.rotation.x = 0.58 - segT * 0.34;
  }
  const fallPool = addMesh(volcano, new THREE.CircleGeometry(10, 24),
    new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.55, depthWrite: false }),
    Math.cos(0.32) * 96, 0.45, Math.sin(0.32) * 96);
  fallPool.rotation.x = -Math.PI / 2;
  // Asap: lapisan pipih memanjang menyatu, makin lebar+transparan ke atas.
  for (let layer = 0; layer < 6; layer++) {
    const drift = layer * 7.5;
    const smoke = addMesh(volcano, new THREE.SphereGeometry(9 + layer * 3.4, 18, 12),
      new THREE.MeshBasicMaterial({ color: layer % 2 ? 0xf7e6d4 : 0xeed9c8,
        transparent: true, opacity: 0.40 - layer * 0.045 }),
      drift, 88 + layer * 6.5, -drift * 0.45);
    smoke.scale.set(1.65, 0.30, 0.95);
    smoke.rotation.y = -0.5;
  }
  const foam = addMesh(volcano, new THREE.RingGeometry(92, 108, 56),
    new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.30, side: THREE.DoubleSide }), 0, 0.3, 0);
  foam.rotation.x = -Math.PI / 2;
  scene.add(volcano);
  return volcano;
}

export function buildCloudLayer(scene) {
  // V3: awan PIPIH BERLAPIS menyatu memanjang (strata senja) — pita elips
  // sangat pipih yang saling tumpang tindih jadi satu lapisan, atas krem
  // terang kena matahari, bawah peach lembut. Bukan telur/bulat terpisah.
  const clouds = new THREE.Group();
  // Material dasar (bukan standard): underside tidak kehijauan oleh cahaya
  // hemisphere; warna strata senja tetap krem/peach dari segala sudut.
  const cloudTop = new THREE.MeshBasicMaterial({ color: 0xfff0da, transparent: true, opacity: 0.96 });
  const cloudMid = new THREE.MeshBasicMaterial({ color: 0xffd3a6, transparent: true, opacity: 0.94 });
  const cloudBase = new THREE.MeshBasicMaterial({ color: 0xf2a97e, transparent: true, opacity: 0.92 });
  const bandCount = 18;
  for (let c = 0; c < bandCount; c++) {
    const band = new THREE.Group();
    const angle = (c / bandCount) * Math.PI * 2 + seededRandom() * 0.24;
    const dist = 680 + seededRandom() * 560;
    const height = 215 + seededRandom() * 165;
    band.position.set(Math.cos(angle) * dist, height, Math.sin(angle) * dist);
    band.rotation.y = -angle + Math.PI / 2 + (seededRandom() - 0.5) * 0.35;
    const length = 210 + seededRandom() * 200;
    const layers = 3;
    for (let layer = 0; layer < layers; layer++) {
      const layerY = layer * 7.5;
      const layerLength = length * (1 - layer * 0.18);
      const segments = 6;
      for (let s = 0; s < segments; s++) {
        const t = s / (segments - 1);
        const x = (t - 0.5) * layerLength;
        const taper = Math.sin(Math.PI * (0.10 + t * 0.80));
        const puff = addMesh(band, new THREE.SphereGeometry(30, 16, 12),
          layer === 2 ? cloudTop : (layer === 1 ? cloudMid : cloudBase),
          x, layerY + Math.sin(t * 9 + c) * 2.2, (seededRandom() - 0.5) * 16);
        puff.scale.set(1.45 * taper + 0.5, 0.30 + layer * 0.05, 0.55 * taper + 0.32);
      }
    }
    clouds.add(band);
  }
  scene.add(clouds);
  return clouds;
}

export function buildBuoysAndBirds(scene) {
  const buoys = [];
  const buoyMaterial = standardMaterial(0xd94f3d, 0.7);
  const buoyStripe = standardMaterial(0xf6ead0, 0.7);
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2 + 0.17;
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
  const birdMaterial = new THREE.MeshBasicMaterial({ color: 0x3a2c28, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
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
  // V3: pegunungan jauh MEMBULAT hijau — kubah elips halus berlapis kabut
  // hangat, bukan kerucut ungu lancip.
  const group = new THREE.Group();
  // Material dasar berkabut: siluet hijau lembut perspektif udara, sisi
  // bayangan tidak jadi hitam seperti material standard.
  const greens = [0x74b294, 0x64a484, 0x84ba9e, 0x6da98c];
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 + 0.10;
    const dist = 1020 + (i % 4) * 120;
    const height = 82 + ((i * 37) % 58);
    const width = 240 + (i % 3) * 70;
    const dome = addMesh(group, new THREE.SphereGeometry(1, 24, 16),
      new THREE.MeshBasicMaterial({ color: greens[i % greens.length] }),
      Math.cos(angle) * dist, -height * 0.34, Math.sin(angle) * dist);
    dome.scale.set(width, height, width * 0.72);
    dome.rotation.y = i * 0.7;
    const shoulder = addMesh(group, new THREE.SphereGeometry(1, 20, 14),
      new THREE.MeshBasicMaterial({ color: greens[(i + 1) % greens.length] }),
      Math.cos(angle + 0.09) * (dist - 70), -height * 0.44, Math.sin(angle + 0.09) * (dist - 70));
    shoulder.scale.set(width * 0.62, height * 0.66, width * 0.5);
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
        standardMaterial(0x9a8a76, 0.95, { flatShading: true }), 0, 0.4, 0);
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
  const sailTints = [0xf6ead0, 0xbfe0f2, 0xffd9a0, 0xf2b8c6, 0xc9d8ff, 0xffe9b0];
  for (let b = 0; b < 3; b++) {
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
