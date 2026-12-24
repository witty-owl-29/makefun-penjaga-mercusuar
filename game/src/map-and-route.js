// Peta + rute: minimap selalu terlihat, peta besar (M) yang cocok dengan dunia,
// dan rute bercahaya di air menuju mercusuar target (titik cahaya + panah).
import * as THREE from 'three';
import { ISLAND_NAMES, LANDMARKS, islandCenter, islandRadius } from './world-archipelago.js';

export function buildGlowingRoute(scene) {
  const group = new THREE.Group();
  const dots = [];
  const dotGeometry = new THREE.SphereGeometry(0.85, 12, 10);
  for (let i = 0; i < 42; i++) {
    const material = new THREE.MeshBasicMaterial({
      color: 0xffd166, transparent: true, opacity: 0.9, depthWrite: false,
    });
    const dot = new THREE.Mesh(dotGeometry, material);
    dot.scale.y = 0.45;
    group.add(dot);
    dots.push(dot);
  }
  const chevrons = [];
  for (let i = 0; i < 7; i++) {
    const chevron = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.9, 4),
      new THREE.MeshBasicMaterial({ color: 0x5ff0c8, transparent: true, opacity: 0.92, depthWrite: false }));
    chevron.rotation.x = Math.PI / 2;
    group.add(chevron);
    chevrons.push(chevron);
  }
  const targetRing = new THREE.Mesh(new THREE.TorusGeometry(7, 0.45, 10, 40),
    new THREE.MeshBasicMaterial({ color: 0x5ff0c8, transparent: true, opacity: 0.85, depthWrite: false }));
  targetRing.rotation.x = Math.PI / 2;
  group.add(targetRing);
  const beamOfLight = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.9, 80, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x5ff0c8, transparent: true, opacity: 0.07,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  group.add(beamOfLight);
  scene.add(group);
  return { group, dots, chevrons, targetRing, beamOfLight, curve: null };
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
  route.dots.forEach((dot, i) => {
    const t = i / (route.dots.length - 1);
    const point = curve.getPoint(t);
    dot.position.set(point.x, 0.75 + Math.sin(time * 3.2 - t * 14) * 0.28, point.z);
    const pulse = 0.75 + Math.sin(time * 4.5 - t * 18) * 0.35;
    dot.scale.set(pulse, 0.45, pulse);
    dot.material.opacity = 0.45 + t * 0.55;
  });
  route.chevrons.forEach((chevron, i) => {
    const t = ((time * 0.055 + i / route.chevrons.length) % 1);
    const point = curve.getPoint(t);
    const ahead = curve.getPoint(Math.min(1, t + 0.02));
    chevron.position.set(point.x, 1.15, point.z);
    chevron.lookAt(ahead.x, 1.15, ahead.z);
    chevron.rotateX(Math.PI / 2);
    chevron.visible = true;
    const chevronScale = 1.15 + Math.sin(time * 5 - i) * 0.18;
    chevron.scale.setScalar(chevronScale);
  });
  route.targetRing.position.set(target.x, 1.0 + Math.sin(time * 2.4) * 0.3, target.z);
  const ringScale = 1 + Math.sin(time * 2.4) * 0.10;
  route.targetRing.scale.set(ringScale, ringScale, 1);
  route.beamOfLight.position.set(target.x, 45, target.z);
  route.beamOfLight.visible = true;
  route.beamOfLight.material.opacity = 0.055 + Math.sin(time * 2.8) * 0.02;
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
  seaGradient.addColorStop(0, '#1b6f7d');
  seaGradient.addColorStop(0.62, '#14486e');
  seaGradient.addColorStop(1, '#241a5e');
  ctx.fillStyle = seaGradient;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(169,242,226,0.20)';
  ctx.lineWidth = 1;
  for (let ring = 1; ring <= 3; ring++) {
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, ring * 92 * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  const [vx, vy] = toMap(0, 0);
  ctx.fillStyle = '#4a3a6e';
  ctx.beginPath(); ctx.arc(vx, vy, 92 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b5a8f';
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
    ctx.fillStyle = entry.lit ? '#ffd166' : (isTarget ? '#37e0b0' : '#5b5f8f');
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
      const labelAbove = index === 5 || index === 6;
      const labelY = labelAbove ? my - radiusPx - 12 : my + radiusPx + 16;
      const labelOffsets = { 2: 18, 4: 20, 5: -22, 6: -14, 7: -18 };
      const labelX = mx + (labelOffsets[index] || 0);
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
      ctx.font = '700 12px Trebuchet MS, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(landmark.name, mx + 8, my - 6);
    }
  });
  const stormY = oy + 14 + (1 - state.stormProgress) * 8;
  ctx.fillStyle = 'rgba(23,18,51,0.88)';
  ctx.beginPath();
  ctx.ellipse(width / 2, stormY - 30 + state.stormProgress * 40, size * 0.52, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9d8a';
  ctx.font = '900 ' + (options.labels ? 16 : 11) + 'px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▼ STORM ▼', width / 2, stormY - 2 + state.stormProgress * 40);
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
