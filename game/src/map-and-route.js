// Peta + rute: minimap selalu terlihat, peta besar (M) yang cocok dengan dunia,
// dan rute bercahaya di air menuju mercusuar target (titik cahaya + panah).
import * as THREE from 'three';
import { ISLAND_NAMES, LANDMARKS, islandCenter, islandRadius } from './world-archipelago.js';

const ROUTE_SEGMENTS = 72;

function buildChevronTexture() {
  // Tekstur pita rute: chevron emas/navy berulang menunjuk arah perjalanan;
  // emas kontras kuat di atas laut biru.
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 64);
  ctx.fillStyle = 'rgba(255, 166, 56, 0.62)';
  ctx.fillRect(0, 4, 128, 56);
  ctx.strokeStyle = 'rgba(255, 243, 207, 0.98)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(128, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 57); ctx.lineTo(128, 57); ctx.stroke();
  ctx.fillStyle = '#fff3cf';
  ctx.strokeStyle = 'rgba(146, 64, 14, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(34, 10); ctx.lineTo(80, 32); ctx.lineTo(34, 54); ctx.lineTo(50, 32);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#123f6e';
  ctx.beginPath();
  ctx.moveTo(78, 15); ctx.lineTo(110, 32); ctx.lineTo(78, 49); ctx.lineTo(89, 32);
  ctx.closePath(); ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function buildGlowingRoute(scene) {
  // V3: rute = PITA cahaya rata di permukaan air dengan chevron arah yang
  // mengalir ke target + panah melayang besar. Terbaca sebagai rute.
  const group = new THREE.Group();
  const positions = new Float32Array((ROUTE_SEGMENTS + 1) * 2 * 3);
  const uvs = new Float32Array((ROUTE_SEGMENTS + 1) * 2 * 2);
  const indices = [];
  for (let i = 0; i <= ROUTE_SEGMENTS; i++) {
    uvs[(i * 2) * 2] = i * 0.17; uvs[(i * 2) * 2 + 1] = 0;
    uvs[(i * 2 + 1) * 2] = i * 0.17; uvs[(i * 2 + 1) * 2 + 1] = 1;
    if (i < ROUTE_SEGMENTS) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const ribbonGeometry = new THREE.BufferGeometry();
  ribbonGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  ribbonGeometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  ribbonGeometry.setIndex(indices);
  const ribbonTexture = buildChevronTexture();
  const ribbon = new THREE.Mesh(ribbonGeometry, new THREE.MeshBasicMaterial({
    map: ribbonTexture, transparent: true, opacity: 0.96, depthWrite: false,
    side: THREE.DoubleSide,
  }));
  ribbon.frustumCulled = false;
  ribbon.renderOrder = 3;
  group.add(ribbon);
  const chevrons = [];
  for (let i = 0; i < 6; i++) {
    const chevron = new THREE.Mesh(new THREE.ConeGeometry(1.9, 5.0, 4),
      new THREE.MeshBasicMaterial({ color: 0xffa63c, transparent: true, opacity: 0.97, depthWrite: false }));
    chevron.renderOrder = 4;
    group.add(chevron);
    chevrons.push(chevron);
  }
  const targetRing = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.5, 10, 44),
    new THREE.MeshBasicMaterial({ color: 0xff7043, transparent: true, opacity: 0.95, depthWrite: false }));
  targetRing.rotation.x = Math.PI / 2;
  targetRing.renderOrder = 4;
  group.add(targetRing);
  const beamOfLight = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.4, 84, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.08,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  group.add(beamOfLight);
  scene.add(group);
  return { group, ribbon, ribbonTexture, chevrons, targetRing, beamOfLight, curve: null };
}

export function routeCurvePoints(from, to, preferStrait) {
  const mid = from.clone().add(to).multiplyScalar(0.5);
  const centerDist = Math.hypot(mid.x, mid.z);
  const outward = centerDist > 1 ? mid.clone().setY(0).normalize() : new THREE.Vector3(1, 0, 0);
  const controlRadius = centerDist + (preferStrait ? -26 : 30);
  const control = outward.multiplyScalar(controlRadius);
  control.y = 0.6;
  const curve = new THREE.QuadraticBezierCurve3(
    from.clone().setY(0.6), control, to.clone().setY(0.6));
  return curve;
}

export function updateGlowingRoute(route, from, target, time, preferStrait) {
  if (!target) {
    route.group.visible = false;
    return;
  }
  route.group.visible = true;
  const curve = routeCurvePoints(from, target, preferStrait);
  route.curve = curve;
  // Pita rata mengikuti kurva: dua tepi tegak lurus arah perjalanan,
  // chevron tekstur mengalir menuju target.
  const positions = route.ribbon.geometry.attributes.position;
  const halfWidth = 2.9;
  for (let i = 0; i <= ROUTE_SEGMENTS; i++) {
    const t = i / ROUTE_SEGMENTS;
    const point = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const sideX = -tangent.z;
    const sideZ = tangent.x;
    const sideLen = Math.hypot(sideX, sideZ) || 1;
    const fade = Math.min(1, t * 9) * Math.min(1, (1 - t) * 14 + 0.25);
    const w = halfWidth * (0.35 + 0.65 * fade);
    const y = 0.85 + Math.sin(time * 2.6 - t * 16) * 0.10;
    positions.setXYZ(i * 2,
      point.x + (sideX / sideLen) * w, y, point.z + (sideZ / sideLen) * w);
    positions.setXYZ(i * 2 + 1,
      point.x - (sideX / sideLen) * w, y, point.z - (sideZ / sideLen) * w);
  }
  positions.needsUpdate = true;
  route.ribbonTexture.offset.x = -time * 0.20;
  route.chevrons.forEach((chevron, i) => {
    const t = ((time * 0.045 + i / route.chevrons.length) % 1);
    const point = curve.getPoint(t);
    const ahead = curve.getPoint(Math.min(1, t + 0.02));
    chevron.position.set(point.x, 1.45 + Math.sin(time * 3 + i * 1.4) * 0.28, point.z);
    chevron.lookAt(ahead.x, chevron.position.y, ahead.z);
    chevron.rotateX(Math.PI / 2);
    chevron.visible = t > 0.03 && t < 0.97;
    const chevronScale = 0.82 + Math.sin(time * 5 - i) * 0.10;
    chevron.scale.set(chevronScale, chevronScale, chevronScale * 0.55);
  });
  route.targetRing.position.set(target.x, 1.0 + Math.sin(time * 2.4) * 0.3, target.z);
  const ringScale = 1 + Math.sin(time * 2.4) * 0.10;
  route.targetRing.scale.set(ringScale, ringScale, 1);
  route.beamOfLight.position.set(target.x, 45, target.z);
  route.beamOfLight.visible = true;
  route.beamOfLight.material.opacity = 0.032 + Math.sin(time * 2.8) * 0.012;
}

function worldToMap(x, z, size, worldRadius) {
  return [size / 2 + (x / worldRadius) * (size / 2 - 8),
    size / 2 + (z / worldRadius) * (size / 2 - 8)];
}

export function drawArchipelagoMap(canvas, state, stations, options = {}) {
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  const size = Math.min(width, height);
  const worldRadius = options.worldRadius || 390;
  const ox = (width - size) / 2;
  const oy = (height - size) / 2;
  const toMap = (x, z) => {
    const [mx, my] = worldToMap(x, z, size, worldRadius);
    return [ox + mx, oy + my];
  };
  const scale = (size / 2 - 8) / worldRadius;
  const seaGradient = ctx.createRadialGradient(width / 2, height / 2, 30, width / 2, height / 2, size / 2);
  seaGradient.addColorStop(0, '#2b8ac6');
  seaGradient.addColorStop(0.62, '#1669a8');
  seaGradient.addColorStop(1, '#0b4a7d');
  ctx.fillStyle = seaGradient;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(190,225,255,0.22)';
  ctx.lineWidth = 1;
  for (let ring = 1; ring <= 3; ring++) {
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, ring * 92 * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  const [vx, vy] = toMap(0, 0);
  ctx.fillStyle = '#2f8a5e';
  ctx.beginPath(); ctx.arc(vx, vy, 92 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4aa873';
  ctx.beginPath(); ctx.arc(vx, vy, 58 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath(); ctx.arc(vx, vy, 17 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(vx, vy, 8 * scale, 0, Math.PI * 2); ctx.fill();
  if (options.labels) {
    ctx.fillStyle = '#f4ecd8';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VOLCANO', vx, vy + 78 * scale + 16);
  }
  if (state.routeFrom && state.routeTo) {
    const curve = routeCurvePoints(state.routeFrom, state.routeTo, state.preferStrait);
    const traceRoute = () => {
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const point = curve.getPoint(i / 40);
        const [mx, my] = toMap(point.x, point.z);
        if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
      }
    };
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = options.labels ? 9 : 5;
    ctx.setLineDash([]);
    traceRoute();
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = options.labels ? 5 : 3;
    ctx.setLineDash([11, 8]);
    traceRoute();
    ctx.stroke();
    ctx.setLineDash([]);
  }
  stations.forEach((entry, index) => {
    const center = islandCenter(index);
    const [mx, my] = toMap(center.x, center.z);
    const radiusPx = islandRadius(index) * scale;
    ctx.fillStyle = '#e8cf9e';
    ctx.beginPath(); ctx.arc(mx, my, radiusPx, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = index % 2 ? '#2e8f6e' : '#37a873';
    ctx.beginPath(); ctx.arc(mx, my, radiusPx * 0.74, 0, Math.PI * 2); ctx.fill();
    if (entry.lit) {
      ctx.fillStyle = 'rgba(255,209,102,0.34)';
      ctx.beginPath(); ctx.arc(mx, my, radiusPx * 1.55, 0, Math.PI * 2); ctx.fill();
    }
    const isTarget = state.targetIndex === index && !entry.lit;
    ctx.fillStyle = entry.lit ? '#ffd166' : (isTarget ? '#ff7043' : '#5b5f8f');
    ctx.strokeStyle = '#f6ead0';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx, my, options.labels ? 11 : 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#10203a';
    ctx.font = '900 ' + (options.labels ? 14 : 9) + 'px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(index + 1), mx, my + 0.5);
    if (options.labels) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 15px Trebuchet MS, sans-serif';
      ctx.shadowColor = 'rgba(8,4,32,0.9)';
      ctx.shadowBlur = 4;
      const labelY = my + radiusPx + 17;
      const labelOffsets = { 0: 0, 1: -20, 2: 30, 3: 26, 4: 36, 5: -36, 6: -48, 7: -48, 8: 20 };
      const labelX = mx + (labelOffsets[index] || 0);
      const labelW = ctx.measureText(ISLAND_NAMES[index]).width + 14;
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(10,32,64,0.72)';
      ctx.beginPath();
      ctx.roundRect(labelX - labelW / 2, labelY - 10, labelW, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(ISLAND_NAMES[index], labelX, labelY);
      ctx.shadowBlur = 0;
    }
  });
  LANDMARKS.forEach((landmark) => {
    if (landmark.island < 0) return;
    const center = islandCenter(landmark.island);
    const [mx, my] = toMap(center.x + landmark.dx, center.z + landmark.dz);
    ctx.fillStyle = '#ffd166';
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(Math.PI / 4);
    const s = options.labels ? 6 : 3.6;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.restore();
    if (options.labels && state.foundLandmarks && state.foundLandmarks.has(landmark.name)) {
      ctx.fillStyle = '#ffe9b0';
      ctx.strokeStyle = 'rgba(10,32,64,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(mx, my, 9, 0, Math.PI * 2); ctx.stroke();
    }
  });
  // Marker SOS rescue: titik merah berdenyut label, hijau bila sudah selamat.
  (state.rescueSpots || []).forEach((rescue) => {
    const [rx, ry] = toMap(rescue.x, rescue.z);
    ctx.fillStyle = rescue.rescued ? '#3ecf8e' : '#ff4a3d';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(rx, ry, options.labels ? 9 : 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 ' + (options.labels ? 10 : 7) + 'px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rescue.rescued ? '✓' : '!', rx, ry + 0.5);
    if (options.labels && !rescue.rescued) {
      ctx.fillStyle = '#ffb59d';
      ctx.font = '900 12px Trebuchet MS, sans-serif';
      ctx.fillText('SOS', rx, ry - 17);
    }
  });
  // Marker Golden Ring: lingkaran emas, hijau bila sudah ditembus.
  (state.ringSpots || []).forEach((ring) => {
    const [rx, ry] = toMap(ring.x, ring.z);
    ctx.strokeStyle = ring.hit ? '#3ecf8e' : '#ffc94d';
    ctx.lineWidth = options.labels ? 3.5 : 2.2;
    ctx.beginPath(); ctx.arc(rx, ry, options.labels ? 8 : 5, 0, Math.PI * 2); ctx.stroke();
  });
  // Label badai menempel tepi atas peta, tidak menimpa titik pulau cincin.
  const stormBandY = oy + 4 + state.stormProgress * (options.labels ? 34 : 16);
  ctx.fillStyle = 'rgba(52, 64, 92, 0.90)';
  ctx.beginPath();
  ctx.ellipse(width / 2, stormBandY - 16, size * 0.52, options.labels ? 30 : 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb59d';
  ctx.font = '900 ' + (options.labels ? 16 : 10.5) + 'px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('▼ STORM ▼', width / 2, stormBandY + (options.labels ? 8 : 5));
  const [px, py] = toMap(state.playerPosition.x, state.playerPosition.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(Math.atan2(Math.sin(state.playerHeading), -Math.cos(state.playerHeading)) + Math.PI);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#d94f3d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const arrow = options.labels ? 15 : 10;
  ctx.moveTo(0, -arrow);
  ctx.lineTo(arrow * 0.62, arrow * 0.8);
  ctx.lineTo(0, arrow * 0.38);
  ctx.lineTo(-arrow * 0.62, arrow * 0.8);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '900 14px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', ox + 18, oy + 20);
  ctx.fillText('S', width / 2, oy + size - 8);
}
