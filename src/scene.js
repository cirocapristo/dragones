import * as THREE from 'three';
import { FIELD, RESONANCE_RINGS, RESONANCE_RING_HEIGHT, RESONANCE_RING_RADIUS, RITUAL_TARGETS,
  capsulePanels, goalBackDepthAt, goalCornerCaps } from './game.js';

const turf = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
const turfAlternate = new THREE.MeshStandardMaterial({ color: 0x315e50, transparent: true, opacity: 0.12, roughness: 1 });
const blueTurfGlow = new THREE.MeshBasicMaterial({ color: 0x1878bb, transparent: true, opacity: 0.09, depthWrite: false });
const orangeTurfGlow = new THREE.MeshBasicMaterial({ color: 0xd46b24, transparent: true, opacity: 0.09, depthWrite: false });
const white = new THREE.MeshStandardMaterial({ color: 0xe6f5f0, emissive: 0x234841, emissiveIntensity: 0.25 });
const blue = new THREE.MeshStandardMaterial({ color: 0x38a7ef, emissive: 0x0b4c7b, emissiveIntensity: 0.55 });
const orange = new THREE.MeshStandardMaterial({ color: 0xffa24a, emissive: 0x7b3109, emissiveIntensity: 0.55 });
const rail = new THREE.MeshStandardMaterial({ color: 0x283849, metalness: 0.6, roughness: 0.42 });
const dark = new THREE.MeshStandardMaterial({ color: 0x15212d, metalness: 0.3, roughness: 0.7 });
const fence = new THREE.MeshBasicMaterial({ color: 0x769bb0, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.FrontSide });
const structure = new THREE.MeshStandardMaterial({ color: 0x46596a, metalness: 0.7, roughness: 0.35 });
const concrete = new THREE.MeshStandardMaterial({ color: 0x192632, roughness: 0.9 });

function turfTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#2c6150';
  context.fillRect(0, 0, 256, 256);
  let seed = 17;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 17000; i++) {
    const x = random() * 256;
    const y = random() * 256;
    context.fillStyle = random() > 0.5 ? 'rgba(145,196,142,0.13)' : 'rgba(5,31,29,0.13)';
    context.fillRect(x, y, 1 + random() * 1.5, 2 + random() * 3);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(Math.round(FIELD.halfWidth * 2 / 7), Math.round(FIELD.halfLength * 2 / 7));
  texture.anisotropy = 4;
  return texture;
}

function box(scene, width, height, depth, x, y, z, material, castsShadow = false) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castsShadow;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function fieldLine(scene, width, depth, x, z) {
  box(scene, width, 0.025, depth, x, 0.045, z, white);
}

function lightStrip(scene, points, color, radius = 0.055) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(16, points.length * 8), radius, 6, false),
    new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  scene.add(mesh);
  return mesh;
}

function addCapsulePanels(scene) {
  const groups = new Map([[rail, []], [fence, []]]);
  for (const panel of capsulePanels()) {
    groups.get(panel.upper || panel.y >= 2.4 && !panel.goalSide ? fence : rail).push(panel);
  }
  const dummy = new THREE.Object3D();
  const rotation = new THREE.Quaternion();
  const axisX = new THREE.Vector3(1, 0, 0);
  const axisY = new THREE.Vector3(0, 1, 0);
  const axisZ = new THREE.Vector3(0, 0, 1);
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  for (const [material, panels] of groups) {
    const mesh = new THREE.InstancedMesh(geometry, material, panels.length);
    mesh.receiveShadow = material === rail;
    mesh.frustumCulled = false;
    panels.forEach((panel, i) => {
      dummy.position.set(panel.x, panel.y, panel.z);
      dummy.quaternion.identity();
      if (panel.rotationY) dummy.quaternion.multiply(rotation.setFromAxisAngle(axisY, panel.rotationY));
      if (panel.rotationX) dummy.quaternion.multiply(rotation.setFromAxisAngle(axisX, panel.rotationX));
      if (panel.rotationZ) dummy.quaternion.multiply(rotation.setFromAxisAngle(axisZ, panel.rotationZ));
      dummy.scale.set(panel.width, panel.height, panel.depth);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
  }
}

function addGoalCornerCaps(scene) {
  const material = structure.clone();
  material.side = THREE.DoubleSide;
  for (const cap of goalCornerCaps()) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(cap.vertices, 3));
    geometry.setIndex(cap.indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}

function addHexFence(scene) {
  const lines = [];
  const radius = 3;
  const zStep = radius * 2.2;
  const yStep = radius * 1.55;
  for (const side of [-1, 1]) {
    const x = side * (FIELD.halfWidth + 0.11);
    let row = 0;
    for (let y = FIELD.curveRadius + 2; y + radius < FIELD.roofHeight; y += yStep, row++) {
      for (let z = -FIELD.halfLength + FIELD.curveRadius + radius + (row % 2) * zStep / 2;
        z + radius < FIELD.halfLength - FIELD.curveRadius; z += zStep) {
        for (let edge = 0; edge < 6; edge++) {
          const a = edge * Math.PI / 3;
          const b = (edge + 1) * Math.PI / 3;
          lines.push(x, y + Math.cos(a) * radius, z + Math.sin(a) * radius,
            x, y + Math.cos(b) * radius, z + Math.sin(b) * radius);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  scene.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0x9bdfff,
    transparent: true, opacity: 0.27, depthWrite: false })));
}

function addGoalNet(scene, side, z, color) {
  const points = [];
  const hexagons = (minU, maxU, minV, maxV, radius, project) => {
    const stepU = radius * 2.25;
    const stepV = radius * 1.75;
    let row = 0;
    for (let v = minV + radius; v + radius <= maxV; v += stepV, row++) {
      for (let u = minU + radius + (row % 2) * stepU / 2; u + radius <= maxU; u += stepU) {
        for (let edge = 0; edge < 6; edge++) {
          const a = edge * Math.PI / 3;
          const b = (edge + 1) * Math.PI / 3;
          points.push(...project(u + radius * Math.cos(a), v + radius * Math.sin(a)),
            ...project(u + radius * Math.cos(b), v + radius * Math.sin(b)));
        }
      }
    }
  };
  const width = FIELD.goalHalfWidth;
  const height = FIELD.goalHeight;
  hexagons(-width, width, 0, height, 1.1,
    (x, y) => [x, y, side * (FIELD.halfLength + goalBackDepthAt(x)) - side * 0.08]);
  for (const x of [-width + 0.27, width - 0.27]) {
    hexagons(0, goalBackDepthAt(width), 0, height, 1.05, (depth, y) => [x, y, z + side * depth]);
  }
  hexagons(-width, width, 0, goalBackDepthAt(width), 1.15,
    (x, depth) => [x, height - 0.08, z + side * depth]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const net = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color,
    transparent: true, opacity: 0.38, depthWrite: false }));
  scene.add(net);
  return net;
}

function goal(scene, side) {
  const z = side * FIELD.halfLength;
  const back = z + side * FIELD.goalDepth;
  const width = FIELD.goalHalfWidth;
  const height = FIELD.goalHeight;
  const accent = side < 0 ? orange : blue;
  const glowColor = side < 0 ? 0xffa34f : 0x58c6ff;
  const netColor = side < 0 ? 0xffd5ac : 0xb2e8ff;
  const sideDepth = goalBackDepthAt(width);
  const lining = new THREE.MeshStandardMaterial({ color: 0x1a3445, metalness: 0.28,
    roughness: 0.62, emissive: glowColor, emissiveIntensity: 0.08, side: THREE.DoubleSide });
  box(scene, width * 2 + 1.4, 0.18, FIELD.goalDepth + 0.8, 0, -0.1, z + side * FIELD.goalDepth / 2, concrete);
  const flankWidth = FIELD.halfWidth - FIELD.curveRadius - width;
  const flankX = (FIELD.halfWidth - FIELD.curveRadius + width) / 2;
  for (const x of [-flankX, flankX]) {
    box(scene, flankWidth, FIELD.curveRadius, 0.72, x, FIELD.curveRadius / 2,
      z + side * 0.35, structure, true);
  }
  box(scene, 0.42, height, 0.42, -width, height / 2, z, structure, true);
  box(scene, 0.42, height, 0.42, width, height / 2, z, structure, true);
  box(scene, width * 2, 0.42, 0.42, 0, height, z, structure, true);
  const shoulder = 2.5;
  const ledStrips = [];
  const frameAt = (depth) => [[-width, 0, depth], [-width, height - shoulder, depth],
    [-width + 0.7, height - 0.7, depth], [-width + shoulder, height, depth],
    [width - shoulder, height, depth], [width - 0.7, height - 0.7, depth],
    [width, height - shoulder, depth], [width, 0, depth]];
  lightStrip(scene, frameAt(z - side * 0.15), 0x172b38, 0.38);
  ledStrips.push(lightStrip(scene, frameAt(z - side * 0.22), glowColor, 0.15));
  const backVertices = [];
  const backIndices = [];
  const backLower = [];
  const backUpper = [];
  for (let i = 0; i <= 24; i++) {
    const x = -width + i * width * 2 / 24;
    const curvedZ = side * (FIELD.halfLength + goalBackDepthAt(x));
    backVertices.push(x, 0, curvedZ, x, height, curvedZ);
    backLower.push([x, 0.12, curvedZ - side * 0.06]);
    backUpper.push([x, height - 0.12, curvedZ - side * 0.06]);
    if (i < 24) backIndices.push(i * 2, i * 2 + 1, i * 2 + 2,
      i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const backGeometry = new THREE.BufferGeometry();
  backGeometry.setAttribute('position', new THREE.Float32BufferAttribute(backVertices, 3));
  backGeometry.setIndex(backIndices);
  backGeometry.computeVertexNormals();
  scene.add(new THREE.Mesh(backGeometry, lining));
  ledStrips.push(lightStrip(scene, backLower, glowColor, 0.06));
  ledStrips.push(lightStrip(scene, backUpper, glowColor, 0.06));
  for (const x of [-width, width]) {
    box(scene, 0.38, height, sideDepth, x, height / 2,
      z + side * sideDepth / 2, lining, true);
    box(scene, 0.24, height, 0.24, x, height / 2, z + side * sideDepth, structure);
    for (const y of [0.12, height - shoulder]) {
      ledStrips.push(lightStrip(scene, [[x, y, z], [x, y, z + side * sideDepth]], glowColor, 0.06));
    }
    for (const fraction of [0.35, 0.7]) {
      const supportZ = z + side * sideDepth * fraction;
      box(scene, 0.17, height, 0.17, x, height / 2, supportZ, structure);
      box(scene, 0.36, 0.36, 0.36, x, height - shoulder, supportZ, accent);
    }
  }
  for (const x of [-width * 0.7, 0, width * 0.7]) {
    ledStrips.push(lightStrip(scene, [[x, 0.06, z + side * 0.5],
      [x, 0.06, z + side * (goalBackDepthAt(x) - 0.5)]], glowColor, 0.05));
  }
  const net = addGoalNet(scene, side, z, netColor);
  const goalLight = new THREE.PointLight(glowColor, 5, 42);
  goalLight.position.set(0, height * 0.65, back - side * 2);
  scene.add(goalLight);
  box(scene, width * 2, FIELD.roofHeight - height, 0.7, 0,
    (FIELD.roofHeight + height) / 2, z + side * 0.35, fence);
  box(scene, width * 2, FIELD.roofHeight - height, 0.4, 0,
    (FIELD.roofHeight + height) / 2, back + side * 0.2, fence);
  box(scene, 0.4, FIELD.roofHeight - height, FIELD.goalDepth, -width,
    (FIELD.roofHeight + height) / 2, z + side * FIELD.goalDepth / 2, fence);
  box(scene, 0.4, FIELD.roofHeight - height, FIELD.goalDepth, width,
    (FIELD.roofHeight + height) / 2, z + side * FIELD.goalDepth / 2, fence);
  return {
    setColor(hex) {
      accent.color.setHex(hex);
      accent.emissive.setHex(hex).multiplyScalar(0.28);
      for (const strip of ledStrips) strip.material.color.setHex(hex);
      net.material.color.setHex(hex).lerp(new THREE.Color(0xffffff), 0.42);
      lining.emissive.setHex(hex);
      goalLight.color.setHex(hex);
    },
    setIntensity(value) { goalLight.intensity = value; },
  };
}

export function createArena(scene) {
  scene.background = new THREE.Color(0x0b1521);
  scene.fog = new THREE.FogExp2(0x0b1521, 0.0025);
  turf.map = turfTexture();

  const radius = FIELD.curveRadius;
  const innerX = FIELD.halfWidth - radius;
  const innerZ = FIELD.halfLength - radius;
  const groundShape = new THREE.Shape();
  const cornerArc = (centerX, centerZ, startAngle) => {
    for (let i = 1; i <= 12; i++) {
      const angle = startAngle + i * Math.PI / 24;
      groundShape.lineTo(centerX + radius * Math.cos(angle), centerZ + radius * Math.sin(angle));
    }
  };
  groundShape.moveTo(-innerX, -FIELD.halfLength);
  groundShape.lineTo(innerX, -FIELD.halfLength);
  cornerArc(innerX, -innerZ, -Math.PI / 2);
  groundShape.lineTo(FIELD.halfWidth, innerZ);
  cornerArc(innerX, innerZ, 0);
  groundShape.lineTo(-innerX, FIELD.halfLength);
  cornerArc(-innerX, innerZ, Math.PI / 2);
  groundShape.lineTo(-FIELD.halfWidth, -innerZ);
  cornerArc(-innerX, -innerZ, Math.PI);
  const groundGeometry = new THREE.ShapeGeometry(groundShape);
  const groundPositions = groundGeometry.getAttribute('position');
  const groundUvs = groundGeometry.getAttribute('uv');
  for (let i = 0; i < groundPositions.count; i++) {
    groundUvs.setXY(i, (groundPositions.getX(i) + FIELD.halfWidth) / (FIELD.halfWidth * 2),
      (groundPositions.getY(i) + FIELD.halfLength) / (FIELD.halfLength * 2));
  }
  groundUvs.needsUpdate = true;
  const ground = new THREE.Mesh(groundGeometry, turf);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const flatWidth = innerX * 2;
  const flatLength = innerZ * 2;
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) box(scene, flatWidth, 0.01, flatLength / 8, 0, 0.01, -flatLength / 2 + (i + 0.5) * flatLength / 8, turfAlternate);
  }
  box(scene, flatWidth, 0.014, flatLength / 2, 0, 0.022, flatLength / 4, blueTurfGlow);
  box(scene, flatWidth, 0.014, flatLength / 2, 0, 0.022, -flatLength / 4, orangeTurfGlow);

  fieldLine(scene, flatWidth, 0.17, 0, 0);
  const outline = groundShape.getPoints(12).map((point) => [point.x * 0.99, 0.065, -point.y * 0.99]);
  outline.push(outline[0]);
  lightStrip(scene, outline, 0xe6f5f0, 0.065);

  const circle = new THREE.Mesh(new THREE.RingGeometry(11.8, 11.98, 64), white);
  circle.rotation.x = -Math.PI / 2;
  circle.position.y = 0.04;
  scene.add(circle);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), white);
  spot.rotation.x = -Math.PI / 2;
  spot.position.y = 0.045;
  scene.add(spot);
  for (const side of [-1, 1]) {
    box(scene, FIELD.goalHalfWidth * 2, 0.02, FIELD.curveRadius + FIELD.goalDepth, 0, -0.005,
      side * (FIELD.halfLength - FIELD.curveRadius + (FIELD.curveRadius + FIELD.goalDepth) / 2), turf);
    const penaltyDepth = 14;
    const z = side * (FIELD.halfLength - FIELD.curveRadius - penaltyDepth);
    fieldLine(scene, FIELD.goalHalfWidth * 2 + 8, 0.12, 0, z);
    fieldLine(scene, 0.12, penaltyDepth, -FIELD.goalHalfWidth - 4,
      side * (FIELD.halfLength - FIELD.curveRadius - penaltyDepth / 2));
    fieldLine(scene, 0.12, penaltyDepth, FIELD.goalHalfWidth + 4,
      side * (FIELD.halfLength - FIELD.curveRadius - penaltyDepth / 2));
    const penaltySpot = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), white);
    penaltySpot.rotation.x = -Math.PI / 2;
    penaltySpot.position.set(0, 0.06, side * (FIELD.halfLength - FIELD.curveRadius - 20));
    scene.add(penaltySpot);
  }

  addCapsulePanels(scene);
  addGoalCornerCaps(scene);
  addHexFence(scene);
  const goalVisuals = new Map();
  const sideRails = [];
  const flatHalfWidth = FIELD.halfWidth - radius;
  const upperWallY = FIELD.roofHeight - radius;
  for (let z = -FIELD.halfLength + 4; z <= FIELD.halfLength - 4; z += 12) {
    const arc = [];
    for (let i = 0; i <= 8; i++) {
      const angle = i * Math.PI / 16;
      arc.push([-flatHalfWidth - radius * Math.sin(angle), radius * (1 - Math.cos(angle)), z]);
    }
    arc.push([-FIELD.halfWidth, upperWallY, z]);
    for (let i = 8; i >= 0; i--) {
      const angle = i * Math.PI / 16;
      arc.push([-flatHalfWidth - radius * Math.sin(angle), upperWallY + radius * Math.cos(angle), z]);
    }
    arc.push([flatHalfWidth, FIELD.roofHeight, z]);
    for (let i = 0; i <= 8; i++) {
      const angle = i * Math.PI / 16;
      arc.push([flatHalfWidth + radius * Math.sin(angle), upperWallY + radius * Math.cos(angle), z]);
    }
    arc.push([FIELD.halfWidth, radius, z]);
    for (let i = 8; i >= 0; i--) {
      const angle = i * Math.PI / 16;
      arc.push([flatHalfWidth + radius * Math.sin(angle), radius * (1 - Math.cos(angle)), z]);
    }
    lightStrip(scene, arc, 0x3d5c71, 0.045);
  }

  for (const side of [-1, 1]) {
    box(scene, FIELD.goalHalfWidth * 2, 0.05, FIELD.goalDepth, 0, -0.02, side * (FIELD.halfLength + FIELD.goalDepth / 2), side < 0 ? orange : blue);
    box(scene, 0.7, FIELD.roofHeight - radius, (FIELD.halfLength - radius) * 2 + 0.7,
      side * (FIELD.halfWidth + 0.35), (FIELD.roofHeight + radius) / 2, 0, fence);
    box(scene, FIELD.halfWidth - radius - FIELD.goalHalfWidth, FIELD.roofHeight - radius, 0.7,
      -(FIELD.halfWidth - radius + FIELD.goalHalfWidth) / 2, (FIELD.roofHeight + radius) / 2,
      side * (FIELD.halfLength + 0.35), fence);
    box(scene, FIELD.halfWidth - radius - FIELD.goalHalfWidth, FIELD.roofHeight - radius, 0.7,
      (FIELD.halfWidth - radius + FIELD.goalHalfWidth) / 2, (FIELD.roofHeight + radius) / 2,
      side * (FIELD.halfLength + 0.35), fence);
    goalVisuals.set(side, goal(scene, side));
    for (const y of [radius + 0.2, FIELD.roofHeight - radius + 0.1, FIELD.roofHeight - 0.2]) {
      box(scene, 0.12, 0.12, FIELD.halfLength * 2 + 2, side * (FIELD.halfWidth + 0.13), y, 0,
        y === radius + 0.2 ? (side < 0 ? orange : blue) : structure);
    }
  }
  for (const wall of [-1, 1]) {
    for (const side of [-1, 1]) {
      const strip = lightStrip(scene, [[wall * (FIELD.halfWidth + 0.12), radius + 0.2, 0],
        [wall * (FIELD.halfWidth + 0.12), radius + 0.2, side * (FIELD.halfLength - radius)]],
      side < 0 ? 0xff984a : 0x5cc6ff, 0.09);
      sideRails.push({ side, strip });
    }
  }
  box(scene, FIELD.halfWidth * 2 + 2, 0.5, FIELD.halfLength * 2 + FIELD.goalDepth * 2 + 2,
    0, FIELD.roofHeight + 0.25, 0, fence);

  for (const side of [-1, 1]) {
    for (let tier = 0; tier < 5; tier++) {
      const x = side * (FIELD.halfWidth + 4.5 + tier * 1.4);
      box(scene, 2.2, 1.2 + tier * 1.5, FIELD.halfLength * 2 + 18, x, (1.2 + tier * 1.5) / 2, 0, tier % 2 ? concrete : dark);
    }
    box(scene, FIELD.halfWidth * 2 + 22, 11, 3, 0, 4, side * (FIELD.halfLength + FIELD.goalDepth + 9), dark);
  }
  const crowd = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff }), 900);
  const dummy = new THREE.Object3D();
  const palette = [0x67b6e4, 0xf4a45f, 0xe1e7dd, 0x596a84, 0x85bdab];
  const spectators = [];
  for (let i = 0; i < 900; i++) {
    const side = i < 450 ? -1 : 1;
    const row = Math.floor((i % 450) / 90);
    const seat = i % 90;
    const x = side * (FIELD.halfWidth + 4.2 + row * 1.4);
    const y = 1.5 + row * 1.5;
    const z = -FIELD.halfLength - 4 + seat * (FIELD.halfLength * 2 + 8) / 89;
    const scale = 0.75 + (i * 17 % 9) / 20;
    const color = new THREE.Color(palette[(i * 37 + row) % palette.length]);
    spectators.push({ x, y, z, scale, color });
    dummy.position.set(x, y, z);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    crowd.setMatrixAt(i, dummy.matrix);
    crowd.setColorAt(i, color);
  }
  scene.add(crowd);
  const waveMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true,
    opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const waveBeacons = new THREE.Group();
  const beaconGeometry = new THREE.BoxGeometry(1.8, 0.32, 8);
  for (const side of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      const beacon = new THREE.Mesh(beaconGeometry, waveMaterial);
      beacon.position.set(side * (FIELD.halfWidth + 4.2 + row * 1.4), 1.5 + row * 1.5, 0);
      waveBeacons.add(beacon);
    }
  }
  waveBeacons.visible = false;
  scene.add(waveBeacons);
  const crowdWave = { active: false, time: 0, duration: 3.4, team: 'blue', color: new THREE.Color() };
  const waveColor = new THREE.Color();
  function restoreCrowd() {
    spectators.forEach((spectator, index) => {
      dummy.position.set(spectator.x, spectator.y, spectator.z);
      dummy.scale.setScalar(spectator.scale);
      dummy.updateMatrix();
      crowd.setMatrixAt(index, dummy.matrix);
      crowd.setColorAt(index, spectator.color);
    });
    crowd.instanceMatrix.needsUpdate = true;
    crowd.instanceColor.needsUpdate = true;
  }
  return {
    triggerCrowdWave(team, colorHex) {
      crowdWave.active = true;
      crowdWave.time = 0;
      crowdWave.team = team;
      crowdWave.color.setHex(colorHex);
      waveMaterial.color.setHex(colorHex);
      waveBeacons.visible = true;
    },
    updateCrowdWave(dt) {
      if (!crowdWave.active || dt <= 0) return;
      crowdWave.time = Math.min(crowdWave.duration, crowdWave.time + dt);
      const span = FIELD.halfLength * 2 + 8;
      const start = crowdWave.team === 'blue' ? -FIELD.halfLength - 4 : FIELD.halfLength + 4;
      const direction = crowdWave.team === 'blue' ? 1 : -1;
      const front = start + direction * span * crowdWave.time / crowdWave.duration;
      spectators.forEach((spectator, index) => {
        const pulse = Math.max(0, 1 - Math.abs(spectator.z - front) / 18);
        dummy.position.set(spectator.x, spectator.y + pulse * 0.35, spectator.z);
        dummy.scale.set(spectator.scale, spectator.scale * (1 + pulse * 3), spectator.scale);
        dummy.updateMatrix();
        crowd.setMatrixAt(index, dummy.matrix);
        waveColor.copy(spectator.color).lerp(crowdWave.color, pulse * 0.92);
        crowd.setColorAt(index, waveColor);
      });
      crowd.instanceMatrix.needsUpdate = true;
      crowd.instanceColor.needsUpdate = true;
      for (const beacon of waveBeacons.children) beacon.position.z = front;
      if (crowdWave.time >= crowdWave.duration) {
        crowdWave.active = false;
        waveBeacons.visible = false;
        restoreCrowd();
      }
    },
    resetCrowdWave() {
      crowdWave.active = false;
      waveBeacons.visible = false;
      restoreCrowd();
    },
    setColors(playerHex, rivalHex) {
      goalVisuals.get(1).setColor(playerHex);
      goalVisuals.get(-1).setColor(rivalHex);
      blueTurfGlow.color.setHex(playerHex);
      orangeTurfGlow.color.setHex(rivalHex);
      for (const { side, strip } of sideRails) strip.material.color.setHex(side < 0 ? rivalHex : playerHex);
    },
    setNightMode(enabled) {
      scene.background.setHex(enabled ? 0x020711 : 0x0b1521);
      scene.fog.color.setHex(enabled ? 0x07101d : 0x0b1521);
      scene.fog.density = enabled ? 0.0031 : 0.0025;
      turf.color.setHex(enabled ? 0x9bb8c9 : 0xffffff);
      turfAlternate.opacity = enabled ? 0.07 : 0.12;
      blueTurfGlow.opacity = orangeTurfGlow.opacity = enabled ? 0.16 : 0.09;
      white.emissiveIntensity = enabled ? 0.85 : 0.25;
      blue.emissiveIntensity = orange.emissiveIntensity = enabled ? 1.1 : 0.55;
      fence.opacity = enabled ? 0.18 : 0.1;
      for (const visual of goalVisuals.values()) visual.setIntensity(enabled ? 12 : 5);
    },
  };
}

export function createCar(scene, color, simple = false, variant = 'classic') {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.48, roughness: 0.29, clearcoat: 0.85, clearcoatRoughness: 0.15 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x102d3d, metalness: 0.25, roughness: 0.12, clearcoat: 1 });
  const tire = new THREE.MeshStandardMaterial({ color: 0x171a1f, roughness: 0.95 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x11171b, roughness: 0.8 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x778a91, metalness: 0.85, roughness: 0.3 });
  const rimMaterial = new THREE.MeshStandardMaterial({ color: 0x778a91, metalness: 0.85, roughness: 0.3 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xf8f5db, emissive: 0xfff4c8,
    emissiveIntensity: 0.7, roughness: 0.3, toneMapped: false });
  const rearLamp = new THREE.MeshStandardMaterial({ color: 0x7e2420, emissive: 0xff3827,
    emissiveIntensity: 0.45, roughness: 0.35, toneMapped: false });
  const accentColors = { sport: 0xffd36d, phoenix: 0xffa14c, titan: 0x69d9ff, ray: 0x9df4ff,
    fury: 0xff6655, idol: 0xffd36d, nova: 0xe9b8ff, meteor: 0xffbf5a,
    vortex: 0x83fff0, eclipse: 0x9fafff, spectra: 0xffb5f3,
    aurora: 0x8cffe6, inferno: 0xffaa52, sovereign: 0xffe38b, phantom: 0xaaf5ff,
    dragon: 0xffaa50, storm: 0xa7d8ff, colossus: 0xffd287,
    chimera: 0xf4a8ed, arrow: 0x9cfff5, leviathan: 0x8ef1da };
  const accent = new THREE.MeshStandardMaterial({ color: accentColors[variant] || 0xe8fbff,
    metalness: 0.58, roughness: 0.27 });
  const wheelMeshes = [];
  const wheelPivots = [];
  const headlightBeams = new THREE.Group();
  headlightBeams.name = 'headlight-beams';
  const beamGeometry = new THREE.ConeGeometry(0.9, 9, 14, 1, true);
  const beamMaterial = new THREE.MeshBasicMaterial({ color: 0xbce9ff, transparent: true,
    opacity: 0.055, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const x of [-0.76, 0.76]) {
    const beam = new THREE.Mesh(beamGeometry, beamMaterial);
    beam.rotation.x = Math.PI / 2;
    beam.position.set(x, 0.75, -6.35);
    headlightBeams.add(beam);
  }
  headlightBeams.visible = false;
  group.add(headlightBeams);
  function part(width, height, depth, x, y, z, material, shadow = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    bodyGroup.add(mesh);
    return mesh;
  }

  function sculptedPart(width, height, depth, x, y, z, material, reshape) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const positions = geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      const [newX, newY, newZ] = reshape(positions.getX(i), positions.getY(i), positions.getZ(i));
      positions.setXYZ(i, newX, newY, newZ);
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    bodyGroup.add(mesh);
    return mesh;
  }

  const sportsBody = ['sport', 'nova', 'meteor', 'eclipse', 'inferno', 'phantom', 'dragon', 'storm', 'arrow'].includes(variant) && !simple;
  if (sportsBody) {
    sculptedPart(2.3, 0.5, 3.7, 0, 0.72, 0, paint, (x, y, z) => [
      z < 0 ? x * 0.88 : x, y > 0 && z < 0 ? y - 0.17 : y, z,
    ]);
    sculptedPart(1.72, 0.62, 1.55, 0, 1.19, 0.28, glass, (x, y, z) => [
      y > 0 ? x * 0.84 : x, y, y > 0 ? z * 0.58 : z,
    ]);
    part(1.48, 0.07, 0.92, 0, 1.52, 0.26, paint, true);
  } else {
    part(2.15, 0.57, 3.4, 0, 0.74, 0, paint, true);
    part(1.7, 0.72, 1.62, 0, 1.26, 0.26, glass, true);
    part(1.84, 0.17, 1.2, 0, 1.06, -1.03, paint, true);
  }
  if (sportsBody) {
    part(2.42, 0.11, 0.34, 0, 0.5, -1.9, rubber);
    part(2.33, 0.15, 0.26, 0, 0.55, 1.85, rubber);
    part(0.45, 0.055, 1.25, 0, 1.03, -1.04, accent);
    part(2.5, 0.11, 0.45, 0, 1.73, 1.66, accent, true);
    for (const x of [-0.87, 0.87]) {
      part(0.15, 0.59, 0.16, x, 1.43, 1.55, metal, true);
      part(0.5, 0.1, 0.09, x, 0.78, -1.83, lamp);
      part(0.46, 0.1, 0.09, x, 0.78, 1.83, rearLamp);
      part(0.13, 0.17, 2.3, x * 1.28, 0.55, 0, accent);
    }
    if (variant === 'nova') {
      part(0.28, 0.055, 2.5, 0, 1.045, -0.35, accent);
      part(2.72, 0.1, 0.45, 0, 1.94, 1.72, accent, true);
      for (const x of [-0.95, 0.95]) part(0.14, 0.42, 0.16, x, 1.71, 1.7, accent, true);
    }
    if (variant === 'meteor') {
      part(0.48, 0.08, 2.4, 0, 1.03, -0.47, accent, true);
      for (const x of [-0.8, 0.8]) {
        part(0.3, 0.12, 0.95, x, 1.65, 1.4, accent, true);
        part(0.24, 0.18, 0.44, x * 0.7, 0.56, 2.04, metal, true);
      }
    }
    if (variant === 'eclipse') {
      part(1.58, 0.075, 1.2, 0, 1.04, -1.16, accent, true);
      part(2.2, 0.09, 0.56, 0, 1.55, -0.2, accent, true);
      for (const x of [-1, 1]) part(0.12, 0.3, 2.8, x, 0.7, 0, accent, true);
    }
    if (variant === 'inferno') {
      part(0.55, 0.09, 2.6, 0, 1.04, -0.5, accent, true);
      part(2.85, 0.13, 0.48, 0, 1.88, 1.68, accent, true);
      for (const x of [-1, 1]) {
        part(0.2, 0.42, 0.55, x, 1.61, 1.5, accent, true);
        part(0.22, 0.13, 2.2, x * 1.1, 0.7, -0.25, accent, true);
      }
    }
    if (variant === 'phantom') {
      part(0.24, 0.065, 2.7, 0, 1.04, -0.46, accent, true);
      part(2.56, 0.1, 0.33, 0, 1.91, 1.62, accent, true);
      for (const x of [-1, 1]) {
        part(0.1, 0.28, 2.85, x * 1.06, 0.72, -0.16, accent, true);
        part(0.15, 0.58, 0.3, x * 0.9, 1.64, 1.56, accent, true);
      }
    }
    if (variant === 'dragon') {
      const glow = new THREE.MeshBasicMaterial({ color: 0xff9c3a, toneMapped: false });
      part(0.42, 0.08, 2.7, 0, 1.05, -0.42, accent, true);
      for (const x of [-1, 1]) {
        const wing = part(1.25, 0.13, 1.72, x * 1.48, 1.42, 0.84, paint, true);
        wing.rotation.z = -x * 0.26;
        wing.rotation.y = x * 0.2;
        const edge = part(1.31, 0.08, 0.18, x * 1.51, 1.53, 1.61, accent, true);
        edge.rotation.z = -x * 0.26;
        part(0.35, 0.11, 0.12, x * 0.72, 0.81, -1.86, glow);
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.75, 6), accent);
        horn.position.set(x * 0.55, 1.75, -0.12);
        horn.rotation.x = -0.38;
        horn.castShadow = true;
        bodyGroup.add(horn);
      }
      for (const [height, z] of [[0.29, 0.45], [0.42, 0.96], [0.55, 1.47]]) {
        const spine = new THREE.Mesh(new THREE.ConeGeometry(0.18, height, 5), accent);
        spine.position.set(0, 1.58 + height / 2, z);
        spine.rotation.x = 0.24;
        spine.castShadow = true;
        bodyGroup.add(spine);
      }
      part(2.86, 0.12, 0.27, 0, 1.82, 1.85, accent, true);
    }
    if (variant === 'storm') {
      part(0.32, 0.07, 2.35, 0, 1.05, -0.5, accent, true);
      for (const x of [-1, 1]) {
        const fin = part(0.12, 0.38, 1.28, x * 0.98, 1.57, 0.58, accent, true);
        fin.rotation.z = -x * 0.25;
        part(0.14, 0.13, 2.72, x * 1.13, 0.69, -0.12, accent, true);
      }
    }
    if (variant === 'arrow') {
      part(0.18, 0.07, 2.76, 0, 1.04, -0.44, accent, true);
      part(2.68, 0.08, 0.28, 0, 1.86, 1.68, accent, true);
      for (const x of [-1, 1]) {
        const blade = part(0.1, 0.29, 1.87, x * 1.06, 0.93, -0.08, accent, true);
        blade.rotation.y = x * 0.14;
      }
    }
  } else if (!simple) {
    part(2.3, 0.18, 0.3, 0, 0.53, -1.76, rubber);
    part(2.26, 0.2, 0.28, 0, 0.55, 1.75, rubber);
    part(0.9, 0.2, 0.08, 0, 0.65, -1.92, metal);
    part(1.48, 0.06, 0.82, 0, 1.64, 0.28, paint);
    part(0.13, 0.035, 1.05, 0, 1.16, -0.93, metal, false);
    part(1.8, 0.1, 0.55, 0, 1.44, 1.75, paint);
    for (const x of [-0.72, 0.72]) {
      part(0.11, 0.52, 0.1, x, 1.12, 1.65, metal);
      part(0.42, 0.16, 0.1, x, 0.88, -1.74, lamp, false);
      part(0.5, 0.12, 0.08, x, 0.89, 1.74, rearLamp, false);
      part(0.26, 0.24, 0.28, x * 0.85, 0.68, 1.92, metal);
    }
    for (const x of [-1.04, 1.04]) part(0.12, 0.22, 2.36, x, 0.62, 0, rubber);
    if (variant === 'comet') {
      part(0.38, 0.06, 1.62, 0, 1.19, -0.96, accent);
      part(2.55, 0.12, 0.55, 0, 1.74, 1.56, accent, true);
      for (const x of [-0.88, 0.88]) part(0.14, 0.55, 0.68, x, 1.36, 1.44, paint, true);
    } else if (variant === 'phoenix') {
      part(0.52, 0.07, 1.74, 0, 1.19, -0.95, accent);
      part(2.4, 0.12, 0.36, 0, 1.8, 1.63, accent, true);
      for (const x of [-0.78, 0.78]) {
        part(0.18, 0.73, 0.25, x, 1.48, 1.56, accent, true);
        part(0.12, 0.09, 1.18, x, 1.43, 0.1, accent);
      }
    } else if (variant === 'titan') {
      part(1.96, 0.15, 1.78, 0, 1.68, 0.27, accent, true);
      part(2.56, 0.3, 0.25, 0, 0.66, -1.88, metal, true);
      for (const x of [-1.24, 1.24]) part(0.2, 0.42, 3.12, x, 0.78, 0, accent, true);
    } else if (variant === 'ray') {
      part(0.28, 0.07, 2.25, 0, 1.2, -0.55, accent);
      for (const x of [-1.08, 1.08]) {
        part(0.16, 0.12, 2.15, x, 0.84, -0.28, accent, true);
        part(0.12, 0.44, 0.65, x * 0.78, 1.58, 1.37, accent, true);
      }
    } else if (variant === 'fury') {
      part(2.55, 0.26, 0.3, 0, 0.72, -1.85, accent, true);
      for (const x of [-0.86, 0.86]) {
        part(0.22, 0.3, 1.75, x, 1.21, -0.43, accent, true);
        part(0.22, 0.65, 0.5, x, 1.52, 1.47, accent, true);
      }
    } else if (variant === 'idol') {
      part(0.5, 0.07, 1.7, 0, 1.2, -0.9, accent);
      part(2.5, 0.12, 0.48, 0, 1.78, 1.58, accent, true);
      for (const x of [-0.84, 0.84]) {
        part(0.13, 0.58, 0.38, x, 1.47, 1.5, accent, true);
        part(0.14, 0.1, 1.5, x, 1.45, 0.12, accent);
      }
    } else if (variant === 'vortex') {
      part(0.64, 0.09, 1.8, 0, 1.19, -0.85, accent, true);
      part(2.6, 0.12, 0.43, 0, 1.82, 1.53, accent, true);
      for (const x of [-1.12, 1.12]) part(0.2, 0.3, 1.7, x, 0.67, -0.12, accent, true);
    } else if (variant === 'spectra') {
      part(0.18, 0.07, 2.2, 0, 1.2, -0.52, accent, true);
      part(1.74, 0.11, 0.4, 0, 1.73, 1.43, accent, true);
      for (const x of [-0.94, 0.94]) {
        part(0.12, 0.13, 2.42, x, 0.91, -0.26, accent, true);
        part(0.15, 0.46, 0.2, x, 1.48, 1.43, accent, true);
      }
    } else if (variant === 'aurora') {
      part(0.42, 0.07, 2.15, 0, 1.2, -0.62, accent, true);
      part(2.36, 0.1, 0.4, 0, 1.78, 1.54, accent, true);
      for (const x of [-0.92, 0.92]) {
        part(0.13, 0.68, 0.22, x, 1.53, 1.44, accent, true);
        part(0.18, 0.08, 2.54, x, 0.94, -0.24, accent, true);
      }
    } else if (variant === 'sovereign') {
      part(1.52, 0.08, 0.55, 0, 1.69, 0.26, accent, true);
      part(2.66, 0.13, 0.48, 0, 1.84, 1.59, accent, true);
      part(0.52, 0.07, 1.9, 0, 1.19, -0.88, accent, true);
      for (const x of [-0.88, 0.88]) {
        part(0.16, 0.52, 0.26, x, 1.58, 1.51, accent, true);
        part(0.14, 0.14, 2.58, x * 1.26, 0.75, -0.05, accent, true);
      }
    } else if (variant === 'colossus') {
      part(2.52, 0.2, 1.55, 0, 1.7, 0.28, accent, true);
      part(2.84, 0.31, 0.37, 0, 0.69, -1.81, metal, true);
      for (const x of [-1, 1]) {
        part(0.26, 0.48, 2.9, x * 1.18, 0.8, -0.02, accent, true);
        part(0.2, 0.76, 0.3, x * 0.91, 1.55, 1.48, metal, true);
      }
    } else if (variant === 'leviathan') {
      part(0.4, 0.1, 2.36, 0, 1.2, -0.38, accent, true);
      for (const x of [-1, 1]) {
        const fin = part(0.12, 0.72, 1.68, x * 1.03, 1.55, 0.19, accent, true);
        fin.rotation.z = -x * 0.28;
        part(0.3, 0.2, 2.46, x * 1.18, 0.78, -0.08, metal, true);
      }
      for (const z of [-0.48, 0.28, 1.02]) {
        const crest = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 5), accent);
        crest.position.set(0, 1.83, z);
        crest.rotation.x = 0.25;
        crest.castShadow = true;
        bodyGroup.add(crest);
      }
    } else if (variant === 'chimera') {
      part(0.44, 0.08, 2.24, 0, 1.2, -0.5, accent, true);
      for (const x of [-1, 1]) {
        const wing = part(0.72, 0.1, 1.45, x * 1.22, 1.38, 0.77, paint, true);
        wing.rotation.z = -x * 0.22;
        part(0.14, 0.21, 2.34, x * 1.09, 0.83, -0.18, accent, true);
      }
    }
  }

  const decalMaterial = new THREE.MeshBasicMaterial({ color: 0xf5fbff, side: THREE.DoubleSide, toneMapped: false });
  const decalStripes = new THREE.Group();
  const decalBolt = new THREE.Group();
  const decalScales = new THREE.Group();
  const decalAstral = new THREE.Group();
  const decalY = sportsBody ? 1.015 : 1.161;
  for (const x of [-0.48, 0.48]) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 1.2), decalMaterial);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(x, decalY, -1.03);
    decalStripes.add(stripe);
  }
  for (const [x, z, angle, length] of [[-0.32, -1.46, -0.4, 0.65], [0.04, -1.06, 0.55, 0.7], [-0.18, -0.68, -0.35, 0.6]]) {
    const segment = new THREE.Mesh(new THREE.PlaneGeometry(0.2, length), decalMaterial);
    segment.rotation.set(-Math.PI / 2, 0, angle);
    segment.position.set(x, decalY + 0.003, z);
    decalBolt.add(segment);
  }
  const scaleGeometry = new THREE.CircleGeometry(0.12, 6, 0, Math.PI);
  for (let row = 0; row < 5; row++) {
    for (let column = 0; column < 3; column++) {
      const scale = new THREE.Mesh(scaleGeometry, decalMaterial);
      scale.rotation.x = -Math.PI / 2;
      scale.rotation.z = Math.PI;
      scale.position.set((column - 1) * 0.34 + (row % 2 ? 0.08 : 0), decalY + 0.006, -1.54 + row * 0.27);
      decalScales.add(scale);
    }
  }
  for (const radius of [0.44, 0.26]) {
    const circle = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.035, 6, 32), decalMaterial);
    circle.rotation.x = -Math.PI / 2;
    circle.position.set(0, decalY + 0.012, -1.08);
    decalAstral.add(circle);
  }
  for (let spoke = 0; spoke < 6; spoke++) {
    const angle = spoke * Math.PI / 3;
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.45), decalMaterial);
    ray.rotation.set(-Math.PI / 2, 0, angle);
    ray.position.set(Math.sin(angle) * 0.57, decalY + 0.014, -1.08 + Math.cos(angle) * 0.57);
    decalAstral.add(ray);
  }
  decalStripes.visible = false;
  decalBolt.visible = false;
  decalScales.visible = false;
  decalAstral.visible = false;
  bodyGroup.add(decalStripes, decalBolt, decalScales, decalAstral);

  for (const x of sportsBody ? [-1.16, 1.16] : [-1.12, 1.12]) {
    for (const z of sportsBody ? [-1.2, 1.2] : [-1.12, 1.12]) {
      const wheelRadius = sportsBody ? 0.5 : 0.46;
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.32, 24), tire);
      wheel.rotation.z = Math.PI / 2;
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.47, z);
      wheel.castShadow = true;
      pivot.add(wheel);
      group.add(pivot);
      wheelMeshes.push(wheel);
      wheelPivots.push(pivot);
      if (!simple) {
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.02, 16), rimMaterial);
        hub.position.set(0, -Math.sign(x) * 0.18, 0);
        wheel.add(hub);
      }
    }
  }
  const boostFlame = new THREE.Group();
  const flameMaterial = new THREE.MeshBasicMaterial({ color: 0x55d8ff, transparent: true, opacity: 0.88, depthWrite: false, toneMapped: false });
  const coreMaterial = new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
  for (const x of [-0.55, 0.55]) {
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.55, 10), flameMaterial);
    outer.rotation.x = Math.PI / 2;
    outer.position.set(x, 0.68, 2.35);
    boostFlame.add(outer);
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.94, 10), coreMaterial);
    core.rotation.x = Math.PI / 2;
    core.position.set(x, 0.68, 2.3);
    boostFlame.add(core);
  }
  boostFlame.visible = false;
  group.add(boostFlame);

  const jumpFlames = new THREE.Group();
  const outerFlame = new THREE.MeshBasicMaterial({ color: 0xff6b1d, transparent: true, opacity: 0.9, depthWrite: false });
  const innerFlame = new THREE.MeshBasicMaterial({ color: 0xffe56a, transparent: true, opacity: 0.95, depthWrite: false });
  const outerGeometry = new THREE.ConeGeometry(0.28, 1.15, 8);
  const innerGeometry = new THREE.ConeGeometry(0.13, 0.8, 8);
  for (const x of [-0.7, 0.7]) {
    for (const z of [-0.65, 0.65]) {
      const outer = new THREE.Mesh(outerGeometry, outerFlame);
      outer.rotation.z = Math.PI;
      outer.position.set(x, -0.16, z);
      jumpFlames.add(outer);
      const inner = new THREE.Mesh(innerGeometry, innerFlame);
      inner.rotation.z = Math.PI;
      inner.position.set(x, -0.13, z);
      jumpFlames.add(inner);
    }
  }
  jumpFlames.visible = false;
  group.add(jumpFlames);

  scene.add(group);
  return { group, bodyGroup, wheels: wheelMeshes, wheelPivots, headlightBeams,
    headlightMaterial: lamp, boostFlame, jumpFlames, paint, rimMaterial,
    rearLampMaterial: rearLamp,
    decalMaterial, decalStripes, decalBolt, decalScales, decalAstral,
    boostMaterial: flameMaterial, boostCoreMaterial: coreMaterial, flamePhase: 0, previousSpeed: 0 };
}

export function createBall(scene) {
  const group = new THREE.Group();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(FIELD.ballRadius, 40, 32),
    new THREE.MeshPhysicalMaterial({ color: 0x244b67, metalness: 0.52, roughness: 0.27,
      clearcoat: 0.9, emissive: 0x123f61, emissiveIntensity: 0.55 }),
  );
  sphere.castShadow = true;
  group.add(sphere);
  const seams = new THREE.Mesh(
    new THREE.IcosahedronGeometry(FIELD.ballRadius + 0.015, 1),
    new THREE.MeshBasicMaterial({ color: 0x7bdcf5, wireframe: true, transparent: true,
      opacity: 0.48, depthWrite: false, toneMapped: false }),
  );
  group.add(seams);
  const bandGeometry = new THREE.TorusGeometry(FIELD.ballRadius + 0.035, 0.045, 8, 64);
  const bandMaterial = new THREE.MeshBasicMaterial({ color: 0xffc979,
    toneMapped: false, depthWrite: false });
  for (const [x, y, z] of [[0.2, 0.4, 0], [1.15, -0.3, 0.25], [-0.4, 1.25, 0.5]]) {
    const band = new THREE.Mesh(bandGeometry, bandMaterial);
    band.rotation.set(x, y, z);
    group.add(band);
  }
  scene.add(group);
  return group;
}

export function createResonanceRings(scene) {
  const rings = RESONANCE_RINGS.map(({ team, z, direction }) => {
    const group = new THREE.Group();
    group.position.set(0, RESONANCE_RING_HEIGHT, z);
    const spin = new THREE.Group();
    group.add(spin);
    const color = team === 'blue' ? 0x52c6ff : 0xffa45a;
    const outer = new THREE.Mesh(new THREE.TorusGeometry(RESONANCE_RING_RADIUS, 0.2, 10, 64),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.83,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    const halo = new THREE.Mesh(new THREE.TorusGeometry(RESONANCE_RING_RADIUS + 0.43, 0.065, 8, 64),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    spin.add(outer, halo);
    const nodes = new THREE.Group();
    const nodeMaterial = new THREE.MeshBasicMaterial({ color, toneMapped: false });
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2;
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), nodeMaterial);
      node.position.set(Math.cos(angle) * RESONANCE_RING_RADIUS,
        Math.sin(angle) * RESONANCE_RING_RADIUS, 0);
      nodes.add(node);
    }
    spin.add(nodes);
    const floor = new THREE.Mesh(new THREE.RingGeometry(RESONANCE_RING_RADIUS - 0.25,
      RESONANCE_RING_RADIUS + 0.25, 64),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.19,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -RESONANCE_RING_HEIGHT + 0.06;
    group.add(floor);
    scene.add(group);
    return { team, direction, group, spin, outer, halo, floor, nodeMaterial, flash: 0, phase: 0 };
  });
  return {
    rings,
    setColors(blueHex, orangeHex) {
      for (const ring of rings) {
        const color = ring.team === 'blue' ? blueHex : orangeHex;
        ring.outer.material.color.setHex(color);
        ring.halo.material.color.setHex(color);
        ring.floor.material.color.setHex(color);
        ring.nodeMaterial.color.setHex(color);
      }
    },
  };
}

export function createRitualGate(scene) {
  const group = new THREE.Group();
  const radius = RITUAL_TARGETS[0].radius;
  const spinner = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.32, 12, 72),
    new THREE.MeshBasicMaterial({ color: 0xffd783, toneMapped: false }));
  const halo = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.65, 0.09, 8, 72),
    new THREE.MeshBasicMaterial({ color: 0xb9a3ff, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  spinner.add(rim, halo);
  const gemGeometry = new THREE.OctahedronGeometry(0.6, 0);
  const gemMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  for (let index = 0; index < 6; index++) {
    const angle = index * Math.PI / 3;
    const gem = new THREE.Mesh(gemGeometry, gemMaterial);
    gem.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
    spinner.add(gem);
  }
  group.add(spinner);
  group.visible = false;
  scene.add(group);
  let phase = 0;
  let flash = 0;
  return {
    group,
    setTarget(target) { group.position.set(target.x, target.y, target.z); },
    trigger() { flash = 1; },
    update(dt) {
      if (!group.visible) return;
      phase += dt;
      flash = Math.max(0, flash - dt * 1.6);
      spinner.rotation.z += dt * 0.6;
      spinner.scale.setScalar(1 + flash * 0.12 + Math.sin(phase * 2) * 0.012);
      halo.material.opacity = 0.38 + flash * 0.55;
    },
  };
}

export function triggerResonanceRing(visuals, team) {
  const ring = visuals.rings.find((item) => item.team === team);
  if (ring) ring.flash = 1;
}

export function updateResonanceRings(visuals, dt) {
  for (const ring of visuals.rings) {
    ring.phase += dt;
    ring.flash = Math.max(0, ring.flash - dt * 1.5);
    ring.spin.rotation.z += dt * ring.direction * 0.65;
    ring.outer.material.opacity = 0.7 + Math.sin(ring.phase * 2.2) * 0.1 + ring.flash * 0.2;
    ring.halo.material.opacity = 0.16 + ring.flash * 0.55;
    ring.floor.material.opacity = 0.13 + ring.flash * 0.26;
    ring.spin.scale.setScalar(1 + ring.flash * 0.05);
  }
}

export function createBoostTrail(scene, color) {
  const count = 28;
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 0),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const particles = Array.from({ length: count }, () => ({ position: new THREE.Vector3(), velocity: new THREE.Vector3(), life: 0 }));
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, dummy.matrix);
  scene.add(mesh);
  return { mesh, particles, dummy, cursor: 0, emission: 0 };
}

export function createChargedBallEffect(scene) {
  const group = new THREE.Group();
  const rings = [0, 1].map((index) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.34 + index * 0.18, 0.055, 6, 48),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    ring.rotation.x = index ? Math.PI / 3 : Math.PI / 2.5;
    group.add(ring);
    return ring;
  });
  group.visible = false;
  scene.add(group);
  const count = 64;
  const trail = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.14, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), count);
  trail.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  trail.frustumCulled = false;
  trail.visible = false;
  scene.add(trail);
  const dummy = new THREE.Object3D();
  const particles = Array.from({ length: count }, () => ({ position: new THREE.Vector3(), velocity: new THREE.Vector3(), life: 0 }));
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  for (let i = 0; i < count; i++) trail.setMatrixAt(i, dummy.matrix);
  trail.instanceMatrix.needsUpdate = true;
  return { group, rings, trail, particles, dummy, cursor: 0, emission: 0, phase: 0 };
}

export function triggerChargedBallEffect(effect, colorHex) {
  const color = new THREE.Color(colorHex);
  for (const ring of effect.rings) ring.material.color.copy(color);
  for (let i = 0; i < effect.particles.length; i++) {
    effect.particles[i].life = 0;
    effect.trail.setColorAt(i, i % 3 === 0 ? new THREE.Color(0xffffff) : color);
  }
  effect.trail.instanceColor.needsUpdate = true;
  effect.cursor = 0;
  effect.emission = 0;
  effect.phase = 0;
  effect.group.visible = true;
  effect.trail.visible = true;
}

export function updateChargedBallEffect(effect, ball, remaining, dt) {
  if (remaining <= 0) {
    effect.group.visible = false;
    effect.trail.visible = false;
    effect.emission = 0;
    return;
  }
  effect.group.visible = true;
  effect.group.position.set(ball.x, ball.y, ball.z);
  effect.phase += dt * 4;
  effect.rings[0].rotation.z = effect.phase;
  effect.rings[1].rotation.y = -effect.phase * 0.8;
  const fade = Math.min(1, remaining / 0.5);
  for (const ring of effect.rings) ring.material.opacity = fade * 0.82;
  effect.emission += dt * 90;
  while (effect.emission >= 1) {
    effect.emission--;
    const index = effect.cursor++ % effect.particles.length;
    const particle = effect.particles[index];
    const angle = index * Math.PI * (3 - Math.sqrt(5)) + effect.phase;
    particle.position.set(ball.x + Math.cos(angle) * 0.9, ball.y + Math.sin(angle) * 0.9, ball.z);
    particle.velocity.set(-ball.vx * 0.3, 0.6 + index % 3, -ball.vz * 0.3);
    particle.life = 0.62;
  }
  for (let i = 0; i < effect.particles.length; i++) {
    const particle = effect.particles[i];
    particle.life = Math.max(0, particle.life - dt);
    if (particle.life) particle.position.addScaledVector(particle.velocity, dt);
    effect.dummy.position.copy(particle.position);
    effect.dummy.scale.setScalar(particle.life ? particle.life / 0.62 * fade : 0);
    effect.dummy.updateMatrix();
    effect.trail.setMatrixAt(i, effect.dummy.matrix);
  }
  effect.trail.instanceMatrix.needsUpdate = true;
}

export function updateBoostTrail(trail, car, active, dt) {
  trail.emission += active ? dt * 70 : 0;
  const behind = new THREE.Vector3(0, 0, 1).applyQuaternion(car.group.quaternion);
  while (trail.emission >= 1) {
    trail.emission--;
    const index = trail.cursor++ % trail.particles.length;
    const particle = trail.particles[index];
    const side = index % 2 ? -0.55 : 0.55;
    particle.position.set(side, 0.68, 1.95).applyQuaternion(car.group.quaternion).add(car.group.position);
    particle.velocity.copy(behind).multiplyScalar(6 + index % 4);
    particle.velocity.y += (index % 5 - 2) * 0.35;
    particle.life = 0.38;
  }
  for (let i = 0; i < trail.particles.length; i++) {
    const particle = trail.particles[i];
    particle.life = Math.max(0, particle.life - dt);
    if (particle.life) particle.position.addScaledVector(particle.velocity, dt);
    trail.dummy.position.copy(particle.position);
    trail.dummy.scale.setScalar(particle.life ? particle.life / 0.38 : 0);
    trail.dummy.updateMatrix();
    trail.mesh.setMatrixAt(i, trail.dummy.matrix);
  }
  trail.mesh.instanceMatrix.needsUpdate = true;
}

export function createDriftSparks(scene) {
  const count = 40;
  const mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const particles = Array.from({ length: count }, () => ({ position: new THREE.Vector3(), velocity: new THREE.Vector3(), life: 0 }));
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, new THREE.Color(i % 3 === 0 ? 0xfff2b5 : 0xffa957));
  }
  mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);
  return { mesh, particles, dummy, cursor: 0, emission: 0 };
}

export function updateDriftSparks(effect, car, active, dt) {
  effect.emission = active ? Math.min(effect.emission + dt * 90, 6) : 0;
  while (effect.emission >= 1) {
    effect.emission--;
    const index = effect.cursor++ % effect.particles.length;
    const particle = effect.particles[index];
    const side = index % 2 ? -1 : 1;
    particle.position.set(side * 1.15, 0.16, 1.18)
      .applyQuaternion(car.group.quaternion).add(car.group.position);
    particle.velocity.set(side * (1.5 + index % 3), 1 + index % 4, 3 + index % 5)
      .applyQuaternion(car.group.quaternion);
    particle.life = 0.22 + index % 4 * 0.04;
  }
  for (let i = 0; i < effect.particles.length; i++) {
    const particle = effect.particles[i];
    particle.life = Math.max(0, particle.life - dt);
    if (particle.life) particle.position.addScaledVector(particle.velocity, dt);
    effect.dummy.position.copy(particle.position);
    effect.dummy.scale.setScalar(particle.life ? particle.life * 3 : 0);
    effect.dummy.updateMatrix();
    effect.mesh.setMatrixAt(i, effect.dummy.matrix);
  }
  effect.mesh.instanceMatrix.needsUpdate = true;
}

export function createPulseEffect(scene) {
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10),
    new THREE.MeshBasicMaterial({ color: 0x75dfff, wireframe: true, transparent: true,
      opacity: 0.55, depthWrite: false, toneMapped: false }));
  sphere.visible = false;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.18, 1, 8),
    new THREE.MeshBasicMaterial({ color: 0x75dfff, transparent: true,
      opacity: 0.65, depthWrite: false, toneMapped: false }));
  beam.visible = false;
  scene.add(sphere, beam);
  return { sphere, beam, life: 0 };
}

export function triggerPulseEffect(effect, event, colorHex) {
  effect.life = 0.45;
  effect.sphere.position.set(event.x, event.y, event.z);
  effect.sphere.scale.setScalar(1);
  effect.sphere.material.color.setHex(colorHex);
  effect.sphere.material.opacity = 0.55;
  effect.sphere.visible = true;
  effect.beam.visible = event.hit;
  if (event.hit) {
    const origin = new THREE.Vector3(event.x, event.y, event.z);
    const target = new THREE.Vector3(event.ballX, event.ballY, event.ballZ);
    const direction = target.clone().sub(origin);
    effect.beam.position.copy(origin).addScaledVector(direction, 0.5);
    effect.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
    effect.beam.scale.set(1, direction.length(), 1);
    effect.beam.material.color.setHex(colorHex);
    effect.beam.material.opacity = 0.65;
  }
}

export function updatePulseEffect(effect, dt) {
  if (effect.life <= 0) return;
  effect.life = Math.max(0, effect.life - dt);
  const progress = 1 - effect.life / 0.45;
  effect.sphere.scale.setScalar(1 + progress * 14);
  effect.sphere.material.opacity = 0.55 * (1 - progress);
  effect.beam.material.opacity = 0.65 * (1 - progress);
  if (effect.life === 0) {
    effect.sphere.visible = false;
    effect.beam.visible = false;
  }
}

export function createCollisionEffects(scene) {
  const count = 48;
  const mesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.12),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const dummy = new THREE.Object3D();
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, dummy.matrix);
  scene.add(mesh);
  return { mesh, dummy, particles: Array.from({ length: count }, () => ({
    position: new THREE.Vector3(), velocity: new THREE.Vector3(), life: 0, duration: 0.3,
  })), cursor: 0 };
}

export function triggerCollisionEffect(effect, event) {
  for (let i = 0; i < 10; i++) {
    const index = effect.cursor++ % effect.particles.length;
    const particle = effect.particles[index];
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    const speed = 3 + event.strength * 5;
    particle.position.set(event.x, event.y, event.z);
    particle.velocity.set(Math.cos(angle), 0.5 + (i % 3) * 0.45, Math.sin(angle))
      .normalize().multiplyScalar(speed);
    particle.life = 0.22 + event.strength * 0.16;
    particle.duration = particle.life;
    effect.mesh.setColorAt(index, new THREE.Color(i % 3 === 0 ? 0xffffff : 0xffbb69));
  }
  effect.mesh.instanceColor.needsUpdate = true;
  effect.mesh.visible = true;
}

export function updateCollisionEffects(effect, dt) {
  if (!effect.mesh.visible) return;
  let active = false;
  for (let i = 0; i < effect.particles.length; i++) {
    const particle = effect.particles[i];
    if (particle.life > 0) {
      particle.life = Math.max(0, particle.life - dt);
      particle.position.addScaledVector(particle.velocity, dt);
      particle.velocity.y -= 9 * dt;
      active ||= particle.life > 0;
    }
    effect.dummy.position.copy(particle.position);
    effect.dummy.scale.setScalar(particle.life ? particle.life / particle.duration : 0);
    effect.dummy.updateMatrix();
    effect.mesh.setMatrixAt(i, effect.dummy.matrix);
  }
  effect.mesh.instanceMatrix.needsUpdate = true;
  effect.mesh.visible = active;
}

export function createSkidMarks(scene) {
  const count = 400;
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 1.5),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  const dummy = new THREE.Object3D();
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  const dark = new THREE.Color(0x172521);
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, dark);
  }
  mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);
  return { mesh, dummy, marks: Array.from({ length: count }, () => ({ life: 0, x: 0, z: 0, yaw: 0 })),
    cursor: 0, distance: 0, hasLiveMarks: false, lastPosition: new THREE.Vector3(),
    yawQuaternion: new THREE.Quaternion(), yawAxis: new THREE.Vector3(0, 1, 0),
    planeQuaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2),
    dark, faded: new THREE.Color(0x315e50), color: new THREE.Color() };
}

export function clearSkidMarks(effect) {
  effect.cursor = 0;
  effect.distance = 0;
  effect.hasLiveMarks = false;
  effect.lastPosition.set(0, 0, 0);
  effect.dummy.scale.setScalar(0);
  effect.dummy.updateMatrix();
  for (let i = 0; i < effect.marks.length; i++) {
    effect.marks[i].life = 0;
    effect.mesh.setMatrixAt(i, effect.dummy.matrix);
  }
  effect.mesh.instanceMatrix.needsUpdate = true;
}

export function updateSkidMarks(effect, car, carState, active, dt) {
  const travel = effect.lastPosition.distanceTo(car.group.position);
  effect.lastPosition.copy(car.group.position);
  effect.distance = active && travel < 10 ? Math.min(effect.distance + Math.min(travel, 2), 2.8) : 0;
  if (!active && !effect.hasLiveMarks) return;
  const yaw = Math.atan2(-carState.body.velocity.x, -carState.body.velocity.z);
  while (effect.distance >= 1.4) {
    effect.distance -= 1.4;
    for (const side of [-1, 1]) {
      const mark = effect.marks[effect.cursor++ % effect.marks.length];
      mark.x = carState.x + side * 1.14 * Math.cos(carState.yaw) + 1.15 * Math.sin(carState.yaw);
      mark.z = carState.z - side * 1.14 * Math.sin(carState.yaw) + 1.15 * Math.cos(carState.yaw);
      mark.yaw = yaw;
      mark.life = 8;
      effect.hasLiveMarks = true;
    }
  }
  let live = false;
  for (let i = 0; i < Math.min(effect.cursor, effect.marks.length); i++) {
    const mark = effect.marks[i];
    mark.life = Math.max(0, mark.life - dt);
    live ||= mark.life > 0;
    effect.dummy.position.set(mark.x, 0.065, mark.z);
    effect.yawQuaternion.setFromAxisAngle(effect.yawAxis, mark.yaw);
    effect.dummy.quaternion.copy(effect.yawQuaternion).multiply(effect.planeQuaternion);
    effect.dummy.scale.setScalar(mark.life ? Math.min(1, mark.life / 1.2) : 0);
    effect.dummy.updateMatrix();
    effect.mesh.setMatrixAt(i, effect.dummy.matrix);
    effect.color.copy(effect.dark).lerp(effect.faded, 1 - mark.life / 8);
    effect.mesh.setColorAt(i, effect.color);
  }
  effect.mesh.instanceMatrix.needsUpdate = true;
  effect.mesh.instanceColor.needsUpdate = true;
  effect.hasLiveMarks = live;
}

export function createBoostPadVisuals(scene, pads) {
  const visuals = [];
  for (const kind of ['small', 'large']) {
    const indices = pads.map((pad, index) => pad.kind === kind ? index : -1).filter((index) => index >= 0);
    const large = kind === 'large';
    const radius = large ? 1.65 : 0.92;
    const color = large ? 0xffc64b : 0xff9e3d;
    const base = new THREE.InstancedMesh(new THREE.CylinderGeometry(radius, radius, 0.09, 24),
      new THREE.MeshStandardMaterial({ color: large ? 0x58472d : 0x40505a, metalness: 0.55, roughness: 0.45 }), indices.length);
    const ring = new THREE.InstancedMesh(new THREE.TorusGeometry(radius * 0.78, large ? 0.11 : 0.075, 6, 24),
      new THREE.MeshBasicMaterial({ color, toneMapped: false }), indices.length);
    const core = new THREE.InstancedMesh(large ? new THREE.IcosahedronGeometry(0.72, 1) : new THREE.OctahedronGeometry(0.32),
      new THREE.MeshBasicMaterial({ color: large ? 0xffe79a : 0xffb76b, toneMapped: false }), indices.length);
    const dummy = new THREE.Object3D();
    indices.forEach((padIndex, index) => {
      const pad = pads[padIndex];
      dummy.position.set(pad.x, 0.07, pad.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      base.setMatrixAt(index, dummy.matrix);
    });
    base.instanceMatrix.needsUpdate = true;
    scene.add(base, ring, core);
    visuals.push({ indices, ring, core, dummy, large });
  }
  return visuals;
}

export function updateBoostPadVisuals(visuals, pads, time) {
  for (const visual of visuals) {
    const { indices, ring, core, dummy, large } = visual;
    indices.forEach((padIndex, index) => {
      const pad = pads[padIndex];
      const scale = pad.active ? 1 + Math.sin(time * 3 + index) * 0.07 : 0;
      dummy.position.set(pad.x, 0.14, pad.z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      ring.setMatrixAt(index, dummy.matrix);
      dummy.position.set(pad.x, large ? 0.9 : 0.43, pad.z);
      dummy.rotation.set(0, time * 1.7 + index, 0);
      dummy.scale.setScalar(pad.active ? 1 + Math.sin(time * 4 + index) * 0.08 : 0);
      dummy.updateMatrix();
      core.setMatrixAt(index, dummy.matrix);
    });
    ring.instanceMatrix.needsUpdate = true;
    core.instanceMatrix.needsUpdate = true;
  }
}

export function createDemolitionEffects(scene) {
  const count = 72;
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.28, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const dummy = new THREE.Object3D();
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, dummy.matrix);
  const particles = Array.from({ length: count }, () => ({ position: new THREE.Vector3(), velocity: new THREE.Vector3(), life: 0, duration: 0.7 }));
  const flashes = Array.from({ length: 3 }, () => {
    const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xffad42, transparent: true, opacity: 0.7,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    flash.visible = false;
    scene.add(flash);
    return { mesh: flash, life: 0 };
  });
  scene.add(mesh);
  return { mesh, particles, dummy, flashes, cursor: 0, flashCursor: 0 };
}

export function triggerDemolitionEffect(effect, position) {
  const colors = [0xff702d, 0xffb441, 0xffe9a3];
  for (let i = 0; i < 24; i++) {
    const index = effect.cursor++ % effect.particles.length;
    const particle = effect.particles[index];
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    const height = -0.45 + (i % 9) * 0.17;
    particle.position.set(position.x, position.y, position.z);
    particle.velocity.set(Math.cos(angle), height, Math.sin(angle)).normalize().multiplyScalar(7 + i % 5 * 1.7);
    particle.life = 0.65 + i % 4 * 0.07;
    particle.duration = particle.life;
    effect.mesh.setColorAt(index, new THREE.Color(colors[i % colors.length]));
  }
  effect.mesh.instanceColor.needsUpdate = true;
  effect.mesh.visible = true;
  const flash = effect.flashes[effect.flashCursor++ % effect.flashes.length];
  flash.mesh.position.set(position.x, position.y, position.z);
  flash.mesh.scale.setScalar(0.8);
  flash.mesh.visible = true;
  flash.life = 0.28;
}

export function updateDemolitionEffects(effect, dt) {
  if (!effect.mesh.visible && effect.flashes.every((flash) => flash.life === 0)) return;
  let active = false;
  for (let i = 0; i < effect.particles.length; i++) {
    const particle = effect.particles[i];
    if (particle.life > 0) {
      particle.life = Math.max(0, particle.life - dt);
      particle.position.addScaledVector(particle.velocity, dt);
      particle.velocity.y -= 13 * dt;
      active ||= particle.life > 0;
    }
    effect.dummy.position.copy(particle.position);
    effect.dummy.scale.setScalar(particle.life > 0 ? particle.life / particle.duration : 0);
    effect.dummy.updateMatrix();
    effect.mesh.setMatrixAt(i, effect.dummy.matrix);
  }
  effect.mesh.instanceMatrix.needsUpdate = true;
  effect.mesh.visible = active;
  for (const flash of effect.flashes) {
    if (flash.life <= 0) continue;
    flash.life = Math.max(0, flash.life - dt);
    flash.mesh.scale.setScalar(0.8 + (0.28 - flash.life) * 9);
    flash.mesh.material.opacity = flash.life / 0.28 * 0.7;
    flash.mesh.visible = flash.life > 0;
  }
}

export function createGoalCelebration(scene) {
  const count = 48;
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.25, 0),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const dummy = new THREE.Object3D();
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, dummy.matrix);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  ring.visible = false;
  const secondaryRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  secondaryRing.visible = false;
  const particles = Array.from({ length: count }, () => ({ position: new THREE.Vector3(), velocity: new THREE.Vector3(), life: 0 }));
  scene.add(mesh, ring, secondaryRing);
  return { mesh, ring, secondaryRing, particles, dummy, origin: new THREE.Vector3(),
    ringLife: 0, ringDuration: 1.1, orbital: false, style: 'standard', phase: 0 };
}

export function triggerGoalCelebration(effect, scorer, colorHex, orbital = false, style = 'standard') {
  const side = scorer === 'blue' ? -1 : 1;
  const palette = {
    crown: [0xffcf67, 0xffffff, 0xffa936],
    portal: [0xa66cff, 0x77e8ff, 0xf5d4ff],
    firestorm: [0xff612b, 0xffd268, 0xff2e48],
    supernova: [0xffedaa, 0xffffff, 0x9d72ff],
  }[style];
  const color = new THREE.Color(palette ? palette[0] : colorHex);
  const origin = new THREE.Vector3(0, FIELD.goalHeight / 2, side * (FIELD.halfLength + 1));
  effect.origin.copy(origin);
  effect.style = palette ? style : 'standard';
  effect.phase = 0;
  effect.orbital = orbital;
  effect.ringDuration = (style === 'supernova' ? 1.9 : style === 'portal' ? 1.65 : style === 'firestorm' ? 1.35 : 1.1) + (orbital ? 0.4 : 0);
  effect.ring.position.copy(origin);
  effect.ring.scale.setScalar(1);
  effect.ring.material.color.copy(color);
  effect.ring.material.opacity = 0.8;
  effect.ring.visible = true;
  effect.secondaryRing.position.copy(origin);
  effect.secondaryRing.position.y += style === 'crown' ? 3 : 0;
  effect.secondaryRing.rotation.set(style === 'crown' || style === 'firestorm' || style === 'supernova' ? Math.PI / 2 : 0,
    style === 'portal' ? Math.PI / 3 : 0, 0);
  effect.secondaryRing.scale.setScalar(1);
  effect.secondaryRing.material.color.setHex(style === 'portal' ? 0x77e8ff : style === 'firestorm' ? 0xffa13b : style === 'supernova' ? 0xbca0ff : 0xffedab);
  effect.secondaryRing.material.opacity = 0.7;
  effect.secondaryRing.visible = effect.style !== 'standard';
  effect.ringLife = effect.ringDuration;
  for (let i = 0; i < effect.particles.length; i++) {
    const particle = effect.particles[i];
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    const speed = (7 + i % 6 * 1.4) * (orbital ? 1.45 : 1);
    particle.position.copy(origin);
    if (effect.style === 'crown') particle.velocity.set(Math.cos(angle) * speed * 0.65,
      7 + i % 5 * 1.5, Math.sin(angle) * speed * 0.65);
    else if (effect.style === 'firestorm') particle.velocity.set(Math.cos(angle) * speed * 1.4,
      2 + i % 5, Math.sin(angle) * speed * 1.4);
    else if (effect.style === 'portal') particle.velocity.set(Math.cos(angle) * speed,
      Math.sin(angle * 2) * 2, Math.sin(angle) * speed);
    else if (effect.style === 'supernova') particle.velocity.set(Math.cos(angle) * speed * 1.55,
      3 + i % 7 * 1.35, Math.sin(angle) * speed * 1.55);
    else particle.velocity.set(Math.cos(angle) * speed, Math.sin(angle) * speed, -side * (2 + i % 4));
    particle.life = (orbital ? 0.95 : 0.7) + (effect.style === 'portal' ? 0.3 : effect.style === 'supernova' ? 0.65 : 0) + i % 4 * 0.08;
    effect.mesh.setColorAt(i, orbital && i % 5 === 0 ? new THREE.Color(0xffffff)
      : palette ? new THREE.Color(palette[i % palette.length]) : color);
  }
  effect.mesh.instanceColor.needsUpdate = true;
  effect.mesh.visible = true;
}

export function updateGoalCelebration(effect, dt) {
  if (effect.ringLife > 0) {
    effect.ringLife = Math.max(0, effect.ringLife - dt);
    effect.phase += dt * (effect.style === 'portal' ? 6 : 3);
    effect.ring.scale.setScalar(1 + (effect.ringDuration - effect.ringLife)
      * (effect.style === 'supernova' ? 21 : effect.style === 'firestorm' ? 18 : effect.orbital ? 16 : 12));
    effect.ring.material.opacity = effect.ringLife / effect.ringDuration * 0.8;
    effect.ring.visible = effect.ringLife > 0;
    effect.secondaryRing.visible = effect.ringLife > 0 && effect.style !== 'standard';
    effect.secondaryRing.scale.setScalar(1 + (effect.ringDuration - effect.ringLife)
      * (effect.style === 'supernova' ? 15 : effect.style === 'firestorm' ? 13 : 8));
    effect.secondaryRing.rotation.z = effect.phase;
    effect.secondaryRing.material.opacity = effect.ringLife / effect.ringDuration * 0.7;
  }
  if (!effect.mesh.visible) return;
  let active = false;
  for (let i = 0; i < effect.particles.length; i++) {
    const particle = effect.particles[i];
    particle.life = Math.max(0, particle.life - dt);
    if (particle.life > 0) {
      active = true;
      particle.position.addScaledVector(particle.velocity, dt);
      if (effect.style === 'portal') {
        const dx = particle.position.x - effect.origin.x;
        const dz = particle.position.z - effect.origin.z;
        const spin = dt * 2.8;
        particle.position.x = effect.origin.x + dx * Math.cos(spin) - dz * Math.sin(spin);
        particle.position.z = effect.origin.z + dx * Math.sin(spin) + dz * Math.cos(spin);
      }
      particle.velocity.y -= (effect.style === 'firestorm' ? 3 : 7) * dt;
    }
    effect.dummy.position.copy(particle.position);
    effect.dummy.scale.setScalar(particle.life > 0 ? particle.life : 0);
    effect.dummy.updateMatrix();
    effect.mesh.setMatrixAt(i, effect.dummy.matrix);
  }
  effect.mesh.instanceMatrix.needsUpdate = true;
  effect.mesh.visible = active;
}
