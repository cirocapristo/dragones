import * as CANNON from 'cannon-es';

export const FIELD = {
  halfWidth: 112,
  halfLength: 168,
  goalHalfWidth: 18,
  goalDepth: 10,
  goalHeight: 10,
  ballRadius: 1.05,
  carRadius: 1.65,
  carBodyRadius: 1.05,
  curveRadius: 16,
  roofHeight: 40,
};

const GOAL_BACK_CURVE = 4;

export function goalBackDepthAt(x) {
  const ratio = Math.min(1, Math.abs(x) / FIELD.goalHalfWidth);
  return FIELD.goalDepth - GOAL_BACK_CURVE + GOAL_BACK_CURVE * Math.sqrt(1 - ratio * ratio);
}

export function goalBackPanels(side, segments = 24) {
  const panels = [];
  for (let index = 0; index < segments; index++) {
    const x1 = -FIELD.goalHalfWidth + index * FIELD.goalHalfWidth * 2 / segments;
    const x2 = -FIELD.goalHalfWidth + (index + 1) * FIELD.goalHalfWidth * 2 / segments;
    const z1 = side * (FIELD.halfLength + goalBackDepthAt(x1));
    const z2 = side * (FIELD.halfLength + goalBackDepthAt(x2));
    panels.push({ width: Math.hypot(x2 - x1, z2 - z1) + 0.08,
      x: (x1 + x2) / 2, z: (z1 + z2) / 2,
      rotationY: -Math.atan2(z2 - z1, x2 - x1) });
  }
  return panels;
}

export function goalCornerCaps() {
  const caps = [];
  const radius = FIELD.curveRadius;
  const innerZ = FIELD.halfLength - radius;
  const innerX = FIELD.halfWidth - radius;
  for (const side of [-1, 1]) {
    for (const flank of [-1, 1]) {
      for (const edge of [FIELD.goalHalfWidth + 0.2, innerX - 0.2]) {
        const vertices = [];
        const indices = [];
        for (let index = 0; index <= 24; index++) {
          const offset = index * radius / 24;
          const height = radius - Math.sqrt(radius * radius - offset * offset);
          vertices.push(flank * edge, 0, side * (innerZ + offset),
            flank * edge, height, side * (innerZ + offset));
          if (index < 24) {
            const start = index * 2;
            indices.push(start, start + 1, start + 2,
              start + 1, start + 3, start + 2);
          }
        }
        caps.push({ side, flank, edge, vertices, indices });
      }
    }
  }
  return caps;
}

export const RESONANCE_RINGS = [
  { team: 'blue', z: -48, direction: -1 },
  { team: 'orange', z: 48, direction: 1 },
];
export const RESONANCE_RING_HEIGHT = 7.5;
export const RESONANCE_RING_RADIUS = 5.2;

export const RITUAL_TARGETS = [
  { x: 0, y: 4.5, z: -28, radius: 11 },
  { x: -6, y: 5, z: -36, radius: 11 },
  { x: 6, y: 4.5, z: -42, radius: 11 },
  { x: 0, y: 5.5, z: -48, radius: 11 },
  { x: -7, y: 5, z: -34, radius: 11 },
  { x: 7, y: 5.5, z: -44, radius: 11 },
];

export const POWERS = [
  { id: 'overdrive', name: 'TURBO INFINITO' },
  { id: 'thunder', name: 'TIRO TRUENO' },
  { id: 'leap', name: 'SUPERSALTO' },
  { id: 'magnet', name: 'IMÁN DE BALÓN' },
  { id: 'shield', name: 'ESCUDO DRACÓNICO' },
  { id: 'frost', name: 'ESCARCHA RIVAL' },
];

const BOOST_PAD_RULES = {
  small: { amount: 12, respawn: 4, radius: 1.8 },
  large: { amount: 100, respawn: 10, radius: 2.6 },
};

function createBoostPads() {
  const pads = [];
  const add = (x, z, kind) => pads.push({ x, z, kind, active: true, cooldown: 0 });
  const flatX = FIELD.halfWidth - FIELD.curveRadius;
  const flatZ = FIELD.halfLength - FIELD.curveRadius;
  for (const x of [-flatX + 7, flatX - 7]) {
    for (const z of [-flatZ + 10, flatZ - 10]) add(x, z, 'large');
  }
  for (const z of [-flatZ * 0.75, -flatZ / 2, -flatZ / 4, flatZ / 4, flatZ / 2, flatZ * 0.75]) add(0, z, 'small');
  for (const x of [-flatX / 2, flatX / 2]) {
    for (const z of [-flatZ / 2, 0, flatZ / 2]) add(x, z, 'small');
  }
  return pads;
}

const CAR_MASS = 6;
const PULSE_RADIUS = 15;
const CAR_HALF_HEIGHT = FIELD.carBodyRadius;
const CAR_HALF_WIDTH = 1.05;
const CAR_HALF_LENGTH = 1.65;
const ARENA_GROUP = 1;
const CAR_GROUP = 2;
const BALL_GROUP = 4;
const UP = new CANNON.Vec3(0, 1, 0);
const FORWARD = new CANNON.Vec3(0, 0, -1);
const RIGHT = new CANNON.Vec3(1, 0, 0);
const BACK = new CANNON.Vec3(0, 0, 1);
const NEUTRAL_INPUT = { throttle: 0, steer: 0, boost: false, drift: false, jump: false };

export function capsulePanels() {
  const panels = [];
  const segments = 10;
  const radius = FIELD.curveRadius;
  const innerX = FIELD.halfWidth - radius;
  const innerZ = FIELD.halfLength - radius;
  for (const side of [-1, 1]) {
    for (let i = 0; i < segments; i++) {
      const a = i * Math.PI / (2 * segments);
      const b = (i + 1) * Math.PI / (2 * segments);
      for (const roof of [false, true]) {
        const x1 = side * (innerX + radius * Math.sin(a));
        const x2 = side * (innerX + radius * Math.sin(b));
        const y1 = roof ? FIELD.roofHeight - radius + radius * Math.cos(a) : radius * (1 - Math.cos(a));
        const y2 = roof ? FIELD.roofHeight - radius + radius * Math.cos(b) : radius * (1 - Math.cos(b));
        panels.push({ width: Math.hypot(x2 - x1, y2 - y1) + 0.05, height: 0.45, depth: innerZ * 2 + 0.1,
          x: (x1 + x2) / 2, y: (y1 + y2) / 2, z: 0, rotationZ: Math.atan2(y2 - y1, x2 - x1), upper: roof });
      }
      const z1 = side * (innerZ + radius * Math.sin(a));
      const z2 = side * (innerZ + radius * Math.sin(b));
      const y1 = radius * (1 - Math.cos(a));
      const y2 = radius * (1 - Math.cos(b));
      const endSegmentWidth = innerX - FIELD.goalHalfWidth;
      const endSegmentX = (innerX + FIELD.goalHalfWidth) / 2;
      for (const x of [-endSegmentX, endSegmentX]) {
        panels.push({ width: endSegmentWidth, height: 0.45, depth: Math.hypot(z2 - z1, y2 - y1) + 0.05,
          x, y: (y1 + y2) / 2, z: (z1 + z2) / 2, rotationX: -Math.atan2(y2 - y1, z2 - z1),
          upper: false, goalSide: true });
      }
    }
  }
  const cornerSegments = 8;
  const cornerLevels = 6;
  const cornerStep = Math.PI / (2 * cornerSegments);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (let j = 0; j < cornerSegments; j++) {
        const theta = (j + 0.5) * cornerStep;
        const angle = Math.atan2(sz * Math.sin(theta), sx * Math.cos(theta));
        const rotationY = -angle;
        const radialX = Math.cos(theta);
        const radialZ = Math.sin(theta);
        for (let i = 0; i < cornerLevels; i++) {
          const a = i * Math.PI / (2 * cornerLevels);
          const b = (i + 1) * Math.PI / (2 * cornerLevels);
          const r1 = radius * Math.sin(a);
          const r2 = radius * Math.sin(b);
          const rMid = (r1 + r2) / 2;
          for (const roof of [false, true]) {
            const y1 = roof ? FIELD.roofHeight - radius + radius * Math.cos(a) : radius * (1 - Math.cos(a));
            const y2 = roof ? FIELD.roofHeight - radius + radius * Math.cos(b) : radius * (1 - Math.cos(b));
            panels.push({ width: Math.hypot(r2 - r1, y2 - y1) + 0.08, height: 0.45,
              depth: Math.max(0.3, rMid * cornerStep + 0.12),
              x: sx * (innerX + rMid * radialX), y: (y1 + y2) / 2,
              z: sz * (innerZ + rMid * radialZ), rotationY,
              rotationZ: Math.atan2(y2 - y1, r2 - r1), upper: roof, goalSide: !roof });
          }
        }
        panels.push({ width: 0.7, height: FIELD.roofHeight - radius,
          depth: radius * cornerStep + 0.15,
          x: sx * (innerX + radius * radialX), y: (FIELD.roofHeight + radius) / 2,
          z: sz * (innerZ + radius * radialZ), rotationY, upper: true });
      }
    }
  }
  return panels;
}

function staticBox(world, material, width, height, depth, x, y, z) {
  const body = new CANNON.Body({ mass: 0, material });
  body.addShape(new CANNON.Box(new CANNON.Vec3(width / 2, height / 2, depth / 2)));
  body.position.set(x, y, z);
  world.addBody(body);
}

function createPhysics() {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -22, 0) });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.solver.iterations = 12;

  const groundMaterial = new CANNON.Material('ground');
  const wallMaterial = new CANNON.Material('wall');
  const carMaterial = new CANNON.Material('car');
  const ballMaterial = new CANNON.Material('ball');
  world.addContactMaterial(new CANNON.ContactMaterial(ballMaterial, groundMaterial, { friction: 0.32, restitution: 0.74 }));
  world.addContactMaterial(new CANNON.ContactMaterial(ballMaterial, wallMaterial, { friction: 0.08, restitution: 0.82 }));
  world.addContactMaterial(new CANNON.ContactMaterial(carMaterial, groundMaterial, { friction: 0, restitution: 0.04 }));
  world.addContactMaterial(new CANNON.ContactMaterial(carMaterial, wallMaterial, { friction: 0, restitution: 0.02 }));

  const ground = new CANNON.Body({ mass: 0, material: groundMaterial });
  ground.addShape(new CANNON.Plane());
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(ground);

  const wallHeight = FIELD.roofHeight;
  const wallY = wallHeight / 2;
  const radius = FIELD.curveRadius;
  for (const panel of capsulePanels()) {
    const body = new CANNON.Body({ mass: 0, material: wallMaterial });
    body.addShape(new CANNON.Box(new CANNON.Vec3(panel.width / 2, panel.height / 2, panel.depth / 2)));
    body.position.set(panel.x, panel.y, panel.z);
    if (panel.rotationY) body.quaternion.setFromAxisAngle(UP, panel.rotationY);
    if (panel.rotationZ || panel.rotationX) {
      const tilt = new CANNON.Quaternion();
      tilt.setFromAxisAngle(panel.rotationX ? RIGHT : BACK, panel.rotationX || panel.rotationZ);
      body.quaternion.copy(body.quaternion.mult(tilt));
    }
    world.addBody(body);
  }
  for (const cap of goalCornerCaps()) {
    const body = new CANNON.Body({ mass: 0, material: wallMaterial });
    body.addShape(new CANNON.Trimesh(cap.vertices, cap.indices));
    world.addBody(body);
  }
  for (const side of [-1, 1]) {
    staticBox(world, wallMaterial, 0.7, wallHeight - radius, (FIELD.halfLength - radius) * 2 + 0.7,
      side * (FIELD.halfWidth + 0.35), (wallHeight + radius) / 2, 0);
    const segmentWidth = FIELD.halfWidth - radius - FIELD.goalHalfWidth;
    const segmentX = (FIELD.halfWidth - radius + FIELD.goalHalfWidth) / 2;
    staticBox(world, wallMaterial, segmentWidth, wallHeight - radius, 0.7, -segmentX,
      (wallHeight + radius) / 2, side * (FIELD.halfLength + 0.35));
    staticBox(world, wallMaterial, segmentWidth, wallHeight - radius, 0.7, segmentX,
      (wallHeight + radius) / 2, side * (FIELD.halfLength + 0.35));
    for (const flank of [-segmentX, segmentX]) {
      staticBox(world, wallMaterial, segmentWidth, radius, 0.7, flank,
        radius / 2, side * (FIELD.halfLength + 0.35));
    }

    staticBox(world, wallMaterial, 0.3, FIELD.goalHeight, 0.3, -FIELD.goalHalfWidth, FIELD.goalHeight / 2, side * FIELD.halfLength);
    staticBox(world, wallMaterial, 0.3, FIELD.goalHeight, 0.3, FIELD.goalHalfWidth, FIELD.goalHeight / 2, side * FIELD.halfLength);
    staticBox(world, wallMaterial, FIELD.goalHalfWidth * 2, 0.3, 0.3, 0, FIELD.goalHeight, side * FIELD.halfLength);
    staticBox(world, wallMaterial, FIELD.goalHalfWidth * 2, wallHeight - FIELD.goalHeight, 0.7, 0, (wallHeight + FIELD.goalHeight) / 2, side * (FIELD.halfLength + 0.35));
    staticBox(world, wallMaterial, FIELD.goalHalfWidth * 2, wallHeight - FIELD.goalHeight, 0.4,
      0, (wallHeight + FIELD.goalHeight) / 2, side * (FIELD.halfLength + FIELD.goalDepth + 0.2));
    for (const panel of goalBackPanels(side)) {
      const body = new CANNON.Body({ mass: 0, material: wallMaterial });
      body.addShape(new CANNON.Box(new CANNON.Vec3(panel.width / 2, FIELD.goalHeight / 2, 0.275)));
      body.position.set(panel.x, FIELD.goalHeight / 2, panel.z + side * 0.275);
      body.quaternion.setFromAxisAngle(UP, panel.rotationY);
      world.addBody(body);
    }
    staticBox(world, wallMaterial, 0.4, wallHeight, FIELD.goalDepth, -FIELD.goalHalfWidth, wallY, side * (FIELD.halfLength + FIELD.goalDepth / 2));
    staticBox(world, wallMaterial, 0.4, wallHeight, FIELD.goalDepth, FIELD.goalHalfWidth, wallY, side * (FIELD.halfLength + FIELD.goalDepth / 2));
  }
  staticBox(world, wallMaterial, FIELD.halfWidth * 2 + 2, 0.5, FIELD.halfLength * 2 + FIELD.goalDepth * 2 + 2, 0, wallHeight + 0.25, 0);

  return { world, carMaterial, ballMaterial };
}

function createCar(world, material, x, z, yaw, team) {
  const body = new CANNON.Body({ mass: CAR_MASS, material });
  body.addShape(new CANNON.Sphere(CAR_HALF_HEIGHT));
  body.collisionFilterGroup = CAR_GROUP;
  body.collisionFilterMask = ARENA_GROUP | CAR_GROUP;
  body.position.set(x, CAR_HALF_HEIGHT, z);
  body.quaternion.setFromAxisAngle(UP, yaw);
  body.linearDamping = 0.12;
  body.angularDamping = 0.95;
  body.fixedRotation = true;
  body.updateMassProperties();
  world.addBody(body);
  return { body, x, y: 0, z, yaw, team, spawnX: x, spawnZ: z, spawnYaw: yaw,
    speed: 0, vy: 0, steerInput: 0, braking: false, normal: UP.clone(), grounded: true,
    surfaceHold: 0, recoveryTime: 0, airBase: body.quaternion.clone(), airPitch: 0, airYaw: 0, airRoll: 0,
    jumpsUsed: 0, jumpFlame: 0, pulseTime: 0, pulseTriggered: false,
    pulseDirection: new CANNON.Vec3(), boost: 100, boosting: false, drifting: false, aiRole: 'support',
    demolished: false, respawnTimer: 0, invulnerableTimer: 0,
    beforeStepVelocity: new CANNON.Vec3() };
}

function createBall(world, material) {
  const body = new CANNON.Body({ mass: 1.1, material });
  body.addShape(new CANNON.Sphere(FIELD.ballRadius));
  body.collisionFilterGroup = BALL_GROUP;
  body.collisionFilterMask = ARENA_GROUP;
  body.position.set(0, FIELD.ballRadius, 0);
  body.linearDamping = 0.025;
  body.angularDamping = 0.16;
  world.addBody(body);
  return { body, x: 0, y: FIELD.ballRadius, z: 0, vx: 0, vy: 0, vz: 0 };
}

function kickoffPositions(teamSize, side) {
  const z = side * FIELD.halfLength / 2;
  if (teamSize === 1) return [[0, z]];
  if (teamSize === 2) return [[-12, z], [12, z + side * 18]];
  return [[0, z], [-18, z + side * 18], [18, z + side * 18]];
}

export function createGame(teamSize = 1, options = {}) {
  const defenseTraining = teamSize === -1;
  const ritualTraining = teamSize === -2;
  const powerMode = teamSize === -3;
  const training = teamSize === 0 || defenseTraining || ritualTraining;
  const localMultiplayer = Boolean(options.localMultiplayer) && !training;
  const trainingDifficulty = ['easy', 'normal', 'hard'].includes(options.trainingDifficulty)
    ? options.trainingDifficulty : 'normal';
  const size = [1, 2, 3].includes(teamSize) ? teamSize : 1;
  const physics = createPhysics();
  const blueTeam = kickoffPositions(size, 1).map(([x, z]) => createCar(physics.world, physics.carMaterial, x, z, 0, 'blue'));
  const orangeTeam = training ? [] : kickoffPositions(size, -1).map(([x, z]) => createCar(physics.world, physics.carMaterial, x, z, Math.PI, 'orange'));
  const state = {
    physicsWorld: physics.world,
    training,
    localMultiplayer,
    defenseTraining,
    ritualTraining,
    powerMode,
    powerTimer: 10,
    powerReady: null,
    powerReadyTimer: 0,
    powerLastGranted: null,
    powerRandom: typeof options.random === 'function' ? options.random : Math.random,
    powerActive: null,
    powerActiveTimer: 0,
    powerEvents: [],
    ritualTargetIndex: 0,
    ritualCoins: 0,
    ritualEvents: [],
    trainingDifficulty,
    trainingShotIndex: 0,
    trainingShotName: '',
    teamSize: size,
    blueTeam,
    orangeTeam,
    cars: [...blueTeam, ...orangeTeam],
    blue: blueTeam[0],
    orange: orangeTeam[0],
    ball: createBall(physics.world, physics.ballMaterial),
    pads: createBoostPads(),
    pickupAmount: 0,
    pickupLabel: 'TURBO',
    pickupTimer: 0,
    playerBoostPickups: 0,
    playerDoubleJumps: 0,
    playerDemolitions: 0,
    demolitionEvents: [],
    collisionEvents: [],
    collisionCooldowns: new Map(),
    awardEvents: [],
    pulseEvents: [],
    chargedBallTime: 0,
    chargedBallTeam: null,
    chargedBallSource: null,
    resonanceCooldown: 0,
    resonanceEvents: [],
    soundEvents: [],
    respawnEvents: [],
    demolitionNoticeTimer: 0,
    scoreBlue: 0,
    scoreOrange: 0,
    remaining: ritualTraining ? 120 : 180,
    overtime: false,
    overtimeElapsed: 0,
    overtimeNoticeTimer: 0,
    phase: training ? 'playing' : 'kickoff',
    kickoffTimer: 3,
    goalTimer: 0,
    lastScorer: null,
    lastBallTouch: null,
    saveAwarded: false,
    shotAwarded: false,
    defenseShotIndex: 0,
    defenseShotTimer: 0,
    defenseTouched: false,
    defenseOutcome: null,
    defenseResultTimer: 0,
  };
  if (defenseTraining) serveDefenseShot(state);
  if (ritualTraining) {
    state.blue.spawnZ = 18;
    resetRitualRound(state);
    state.phase = 'playing';
  }
  return state;
}

export function activatePower(state) {
  if (!state.powerMode || state.phase !== 'playing' || !state.powerReady || state.powerActive || state.blue.demolished) return false;
  const power = state.powerReady;
  const car = state.blue;
  state.powerActive = power;
  state.powerActiveTimer = 30;
  if (power === 'overdrive') {
    car.boost = 100;
  } else if (power === 'thunder') {
    const ball = state.ball.body;
    ball.velocity.set(-ball.position.x * 0.15, 9, -48);
    ball.wakeUp();
    state.lastBallTouch = car;
    state.chargedBallTime = 4;
    state.chargedBallTeam = 'blue';
    state.chargedBallSource = 'power';
    state.soundEvents.push({ type: 'ring' });
  } else if (power === 'leap') {
    car.body.velocity.y = Math.max(car.body.velocity.y, 16);
    car.body.wakeUp();
    car.jumpsUsed = 0;
    car.grounded = false;
    state.soundEvents.push({ type: 'pulse', hit: false });
  } else if (power === 'shield') {
    car.invulnerableTimer = 30;
  }
  state.powerEvents.push({ type: 'used', power });
  state.powerReady = null;
  state.powerReadyTimer = 0;
  state.powerTimer = 10;
  return true;
}

function resetBody(body, x, y, z, yaw = 0) {
  body.position.set(x, y, z);
  body.velocity.set(0, 0, 0);
  body.angularVelocity.set(0, 0, 0);
  body.force.set(0, 0, 0);
  body.torque.set(0, 0, 0);
  body.quaternion.setFromAxisAngle(UP, yaw);
  body.aabbNeedsUpdate = true;
  body.wakeUp();
}

export function resetRitualRound(state) {
  if (!state.ritualTraining || state.phase === 'finished') return;
  const car = state.blue;
  if (car.demolished) state.physicsWorld.addBody(car.body);
  resetBody(car.body, 0, CAR_HALF_HEIGHT, 18);
  Object.assign(car, { x: 0, y: 0, z: 18, yaw: 0, speed: 0, vy: 0, steerInput: 0,
    braking: false, normal: UP.clone(), grounded: true, surfaceHold: 0, recoveryTime: 0,
    airBase: car.body.quaternion.clone(), airPitch: 0, airYaw: 0, airRoll: 0,
    jumpsUsed: 0, jumpFlame: 0, pulseTime: 0, pulseTriggered: false,
    boost: 100, boosting: false, drifting: false, demolished: false, respawnTimer: 0 });
  car.beforeStepVelocity.set(0, 0, 0);
  resetBody(state.ball.body, 0, FIELD.ballRadius, 0);
  Object.assign(state.ball, { x: 0, y: FIELD.ballRadius, z: 0, vx: 0, vy: 0, vz: 0 });
  state.lastBallTouch = null;
  state.chargedBallTime = 0;
  state.chargedBallTeam = null;
  state.chargedBallSource = null;
  state.phase = 'kickoff';
  state.kickoffTimer = 1;
  state.shotAwarded = false;
  state.saveAwarded = false;
}

export function resetTrainingBall(state) {
  if (!state.training || state.defenseTraining) return;
  if (state.ritualTraining) return resetRitualRound(state);
  resetBody(state.ball.body, 0, FIELD.ballRadius, 0);
  Object.assign(state.ball, { x: 0, y: FIELD.ballRadius, z: 0, vx: 0, vy: 0, vz: 0 });
  state.phase = 'playing';
  state.lastScorer = null;
  state.lastBallTouch = null;
  state.chargedBallTime = 0;
  state.chargedBallTeam = null;
  state.chargedBallSource = null;
  state.resonanceCooldown = 0;
  state.saveAwarded = false;
  state.shotAwarded = false;
  state.goalTimer = 0;
}

export function serveTrainingPass(state) {
  if (!state.training || state.defenseTraining) return;
  if (state.ritualTraining) return resetRitualRound(state);
  const car = state.blue;
  const carZ = -65;
  const shot = state.trainingShotIndex++ % 3;
  const speedFactor = { easy: 0.8, normal: 1, hard: 1.25 }[state.trainingDifficulty];
  const startX = shot === 2 ? -14 : 0;
  const ballZ = shot === 0 ? -95 : shot === 1 ? -83 : -100;
  const ballY = shot === 1 ? 4 : FIELD.ballRadius;
  const speedX = shot === 2 ? 5 * speedFactor : 0;
  const speedZ = (shot === 1 ? 20 : 13) * speedFactor;
  const speedY = shot === 1 ? { easy: 7, normal: 8, hard: 9 }[state.trainingDifficulty] : 0;
  resetBody(car.body, 0, CAR_HALF_HEIGHT, carZ);
  Object.assign(car, { x: 0, y: 0, z: carZ, yaw: 0, speed: 0, vy: 0, steerInput: 0, braking: false, normal: UP.clone(), grounded: true,
    surfaceHold: 0, recoveryTime: 0, airBase: car.body.quaternion.clone(), airPitch: 0, airYaw: 0, airRoll: 0,
    jumpsUsed: 0, jumpFlame: 0, pulseTime: 0, pulseTriggered: false,
    boost: 100, boosting: false, drifting: false });
  car.beforeStepVelocity.set(0, 0, 0);
  resetBody(state.ball.body, startX, ballY, ballZ);
  state.ball.body.velocity.set(speedX, speedY, speedZ);
  Object.assign(state.ball, { x: startX, y: ballY, z: ballZ,
    vx: speedX, vy: speedY, vz: speedZ });
  state.trainingShotName = ['PASE RASO', 'PASE AÉREO', 'PASE LATERAL'][shot];
  state.phase = 'playing';
  state.lastScorer = null;
  state.lastBallTouch = null;
  state.chargedBallTime = 0;
  state.chargedBallTeam = null;
  state.chargedBallSource = null;
  state.resonanceCooldown = 0;
  state.saveAwarded = false;
  state.shotAwarded = false;
  state.goalTimer = 0;
}

export function serveDefenseShot(state) {
  if (!state.defenseTraining) return;
  const car = state.blue;
  const carZ = FIELD.halfLength - 17;
  resetBody(car.body, 0, CAR_HALF_HEIGHT, carZ);
  Object.assign(car, { x: 0, y: 0, z: carZ, yaw: 0, speed: 0, vy: 0, steerInput: 0, braking: false, normal: UP.clone(), grounded: true,
    surfaceHold: 0, recoveryTime: 0, airBase: car.body.quaternion.clone(), airPitch: 0, airYaw: 0, airRoll: 0,
    jumpsUsed: 0, jumpFlame: 0, pulseTime: 0, pulseTriggered: false,
    boost: 100, boosting: false, drifting: false });
  car.beforeStepVelocity.set(0, 0, 0);

  const shot = state.defenseShotIndex++;
  const startX = [-18, 0, 18, -12, 12][shot % 5];
  const aimFactor = { easy: 0.7, normal: 1, hard: 1.25 }[state.trainingDifficulty];
  const targetX = [-11, 0, 11, 5, -5][shot % 5] * aimFactor;
  const aerial = shot % 3 === 2 && state.trainingDifficulty !== 'easy';
  const ballZ = FIELD.halfLength - (aerial ? 54 : 74);
  const speedZ = { easy: 24, normal: 30, hard: 37 }[state.trainingDifficulty] + shot % 3 * 2;
  const speedX = (targetX - startX) * speedZ / (FIELD.halfLength - ballZ);
  const ballY = aerial ? 4 : FIELD.ballRadius;
  const speedY = aerial ? { normal: 8, hard: 9 }[state.trainingDifficulty] : 0;
  resetBody(state.ball.body, startX, ballY, ballZ);
  state.ball.body.velocity.set(speedX, speedY, speedZ);
  Object.assign(state.ball, { x: startX, y: ballY, z: ballZ,
    vx: speedX, vy: speedY, vz: speedZ });
  state.trainingShotName = aerial ? 'TIRO AÉREO' : shot % 3 === 1 ? 'TIRO CRUZADO' : 'TIRO RASO';
  state.defenseShotTimer = 8;
  state.defenseTouched = false;
  state.defenseOutcome = null;
  state.defenseResultTimer = 0;
  state.lastScorer = null;
  state.lastBallTouch = null;
  state.chargedBallTime = 0;
  state.chargedBallTeam = null;
  state.chargedBallSource = null;
  state.resonanceCooldown = 0;
  state.saveAwarded = false;
  state.shotAwarded = false;
  state.goalTimer = 0;
  state.phase = 'playing';
}

function resetKickoff(state) {
  for (const car of state.cars) {
    if (car.demolished) state.physicsWorld.addBody(car.body);
    const { spawnX: x, spawnZ: z, spawnYaw: yaw } = car;
    resetBody(car.body, x, CAR_HALF_HEIGHT, z, yaw);
    Object.assign(car, { x, y: 0, z, yaw, speed: 0, vy: 0, steerInput: 0, braking: false, normal: UP.clone(), grounded: true,
      surfaceHold: 0, recoveryTime: 0, airBase: car.body.quaternion.clone(), airPitch: 0, airYaw: 0, airRoll: 0,
      jumpsUsed: 0, jumpFlame: 0, pulseTime: 0, pulseTriggered: false,
      boost: 100, boosting: false, drifting: false, aiRole: 'support',
      respawnTimer: 0, invulnerableTimer: 0, demolished: false });
  }
  resetBody(state.ball.body, 0, FIELD.ballRadius, 0);
  Object.assign(state.ball, { x: 0, y: FIELD.ballRadius, z: 0, vx: 0, vy: 0, vz: 0 });
  for (const pad of state.pads) {
    pad.active = true;
    pad.cooldown = 0;
  }
  state.pickupTimer = 0;
  state.phase = 'kickoff';
  state.kickoffTimer = 3;
  state.lastScorer = null;
  state.lastBallTouch = null;
  state.chargedBallTime = 0;
  state.chargedBallTeam = null;
  state.chargedBallSource = null;
  state.resonanceCooldown = 0;
  state.saveAwarded = false;
  state.shotAwarded = false;
}

function updateBoostPads(state, dt) {
  state.pickupTimer = Math.max(0, state.pickupTimer - dt);
  for (const pad of state.pads) {
    if (!pad.active) {
      pad.cooldown = Math.max(0, pad.cooldown - dt);
      if (pad.cooldown === 0) pad.active = true;
      continue;
    }
    const rule = BOOST_PAD_RULES[pad.kind];
    for (const car of state.cars) {
      if (car.demolished || car.boost >= 100 || car.body.position.y > 2.4) continue;
      const dx = car.x - pad.x;
      const dz = car.z - pad.z;
      if (dx * dx + dz * dz > rule.radius * rule.radius) continue;
      const previous = car.boost;
      car.boost = Math.min(100, car.boost + rule.amount);
      pad.active = false;
      pad.cooldown = rule.respawn;
      if (car === state.blue) {
        state.playerBoostPickups++;
        state.pickupAmount = Math.round(car.boost - previous);
        state.pickupLabel = 'TURBO';
        state.pickupTimer = 0.85;
      }
      break;
    }
  }
}

function angleDifference(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

function ballDistance(car, ball) {
  return Math.hypot(car.x - ball.x, car.z - ball.z);
}

function closestAttacker(cars, ball) {
  return cars.reduce((best, car) =>
    ballDistance(car, ball) - (car.aiRole === 'attack' ? 4 : 0)
      < ballDistance(best, ball) - (best.aiRole === 'attack' ? 4 : 0) ? car : best);
}

function assignTeamRoles(state) {
  const previousRoles = new Map(state.cars.map((car) => [car, car.aiRole]));
  const orangeCars = state.orangeTeam.filter((car) => !car.demolished);
  if (orangeCars.length) {
    const orangeAttacker = closestAttacker(orangeCars, state.ball);
    for (const car of orangeCars) car.aiRole = car === orangeAttacker ? 'attack' : 'support';
    const orangeOthers = orangeCars.filter((car) => car !== orangeAttacker);
    if (orangeOthers.length) {
      const defender = orangeOthers.reduce((best, car) =>
        Math.abs(car.z + FIELD.halfLength) - (previousRoles.get(car) === 'defend' ? 3 : 0)
          < Math.abs(best.z + FIELD.halfLength) - (previousRoles.get(best) === 'defend' ? 3 : 0) ? car : best);
      defender.aiRole = 'defend';
    }
  }

  const allies = state.blueTeam.slice(1).filter((car) => !car.demolished);
  if (!allies.length) return;
  const allyAttacker = closestAttacker(allies, state.ball);
  const playerCanPress = !state.blue.demolished
    && ballDistance(state.blue, state.ball) <= ballDistance(allyAttacker, state.ball) + 6;
  for (const car of allies) car.aiRole = car === allyAttacker && !playerCanPress ? 'attack' : 'support';
  const availableDefenders = allies.filter((car) => car.aiRole !== 'attack');
  if (availableDefenders.length) {
    const defender = availableDefenders.reduce((best, car) =>
      Math.abs(car.z - FIELD.halfLength) - (previousRoles.get(car) === 'defend' ? 3 : 0)
        < Math.abs(best.z - FIELD.halfLength) - (previousRoles.get(best) === 'defend' ? 3 : 0) ? car : best);
    defender.aiRole = 'defend';
  }
}

function aiInput(state, car, attackDirection) {
  const ball = state.ball;
  const leadX = ball.x + ball.vx * 0.35;
  const leadZ = ball.z + ball.vz * 0.35;
  const flatX = FIELD.halfWidth - FIELD.curveRadius - 2;
  const flatZ = FIELD.halfLength - 2;
  const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));
  const ownGoalZ = -attackDirection * FIELD.halfLength;
  const goalX = clamp(leadX * 0.25, FIELD.goalHalfWidth * 0.7);
  const shotX = goalX - leadX;
  const shotZ = attackDirection * FIELD.halfLength - leadZ;
  const shotLength = Math.hypot(shotX, shotZ) || 1;
  let targetX = leadX - shotX / shotLength * 4;
  let targetZ = leadZ - shotZ / shotLength * 4;
  if (car.aiRole === 'defend') {
    const danger = ball.z * -attackDirection > FIELD.halfLength * 0.35;
    targetX = danger ? clamp(leadX, FIELD.goalHalfWidth + 9)
      : clamp(leadX * 0.65, FIELD.goalHalfWidth + 4);
    targetZ = danger ? clamp(leadZ + (ownGoalZ - leadZ) * 0.28, flatZ)
      : ownGoalZ - Math.sign(ownGoalZ) * 26;
  } else if (car.aiRole === 'support') {
    const flank = Math.sign(car.spawnX) || 1;
    targetX = leadX + flank * 18;
    targetZ = leadZ - attackDirection * 17;
  }
  targetX = clamp(targetX, flatX);
  targetZ = clamp(targetZ, flatZ);
  // Keep the formation open when two teammates aim for the same part of the field.
  for (const teammate of car.team === 'blue' ? state.blueTeam : state.orangeTeam) {
    if (teammate === car || teammate.demolished) continue;
    const separation = Math.hypot(targetX - teammate.x, targetZ - teammate.z);
    if (separation < 7 && car.aiRole !== 'attack') {
      targetX = clamp(targetX + (Math.sign(targetX - teammate.x) || Math.sign(car.spawnX) || 1) * (7 - separation), flatX);
    }
  }
  const distance = Math.hypot(targetX - car.x, targetZ - car.z);
  const desiredYaw = Math.atan2(-(targetX - car.x), -(targetZ - car.z));
  const error = angleDifference(desiredYaw, car.yaw);
  return {
    throttle: distance > 5 ? 1 : distance > 2 ? 0.45 : 0,
    steer: Math.max(-1, Math.min(1, error * 1.8)),
    boost: car.aiRole === 'attack' && distance > 22 && Math.abs(error) < 0.25 && car.boost > 25,
    jump: false,
  };
}

function driveCar(car, input, dt) {
  const body = car.body;
  car.jumpFlame = Math.max(0, car.jumpFlame - dt);
  car.pulseTime = Math.max(0, car.pulseTime - dt);
  const throttle = input.throttle || 0;
  car.steerInput = car.grounded ? Math.max(-1, Math.min(1, input.steer || 0)) : 0;
  const normal = car.normal;
  car.drifting = Boolean(input.drift) && car.grounded;
  if (car.grounded) {
    const oldForward = body.quaternion.vmult(FORWARD);
    const forwardSpeed = body.velocity.dot(oldForward);
    const steeringFactor = Math.max(0.25, Math.min(1, Math.abs(forwardSpeed) / 8));
    const steeringRate = car.drifting ? 3.7 : 2.25;
    car.yaw += (input.steer || 0) * steeringRate * steeringFactor * Math.sign(forwardSpeed || 1) * dt;
    const surfaceRotation = new CANNON.Quaternion();
    surfaceRotation.setFromVectors(UP, normal);
    const yawRotation = new CANNON.Quaternion();
    yawRotation.setFromAxisAngle(UP, car.yaw);
    const targetRotation = surfaceRotation.mult(yawRotation);
    if (car.recoveryTime > 0) body.quaternion.slerp(targetRotation, Math.min(1, dt / car.recoveryTime), body.quaternion);
    else body.quaternion.copy(targetRotation);
    car.airBase.copy(body.quaternion);
    car.airPitch = 0;
    car.airYaw = 0;
    car.airRoll = 0;
  } else {
    car.airPitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, car.airPitch + throttle * 2.5 * dt));
    car.airYaw = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, car.airYaw + (input.steer || 0) * 2.5 * dt));
    car.airRoll = car.airYaw * 0.35;
    const airTurn = new CANNON.Quaternion();
    const pitch = new CANNON.Quaternion();
    const roll = new CANNON.Quaternion();
    airTurn.setFromAxisAngle(UP, car.airYaw);
    pitch.setFromAxisAngle(RIGHT, car.airPitch);
    roll.setFromAxisAngle(FORWARD, car.airRoll);
    car.airBase.mult(airTurn, body.quaternion);
    body.quaternion.mult(pitch, body.quaternion);
    body.quaternion.mult(roll, body.quaternion);
  }
  body.angularVelocity.set(0, 0, 0);

  const forward = body.quaternion.vmult(FORWARD);
  car.speed = body.velocity.dot(forward);
  car.braking = car.grounded && throttle < -0.1 && car.speed > 1;
  if (car.grounded) {
    const right = body.quaternion.vmult(RIGHT);
    const sidewaysSpeed = body.velocity.dot(right);
    body.applyForce(right.scale(-sidewaysSpeed * CAR_MASS * (car.drifting ? 1.8 : 12)));
    const surfaceGravity = normal.y < 0.8 ? 110 : 22;
    body.applyForce(new CANNON.Vec3(-normal.x * surfaceGravity * CAR_MASS,
      (22 - normal.y * surfaceGravity) * CAR_MASS, -normal.z * surfaceGravity * CAR_MASS));
    if (throttle) {
      const force = throttle > 0 ? 145 : 95;
      body.applyForce(forward.scale(throttle * force));
    } else {
      body.applyForce(forward.scale(-car.speed * CAR_MASS * 2.2));
    }
  }

  const boosting = input.boost && (!car.grounded || throttle > 0) && car.boost > 0;
  car.boosting = boosting;
  if (boosting) {
    body.applyForce(forward.scale(220));
    car.boost = Math.max(0, car.boost - 35 * dt);
  }

  if (input.jump && car.jumpsUsed < 2) {
    if (car.jumpsUsed === 0) {
      const inwardSpeed = body.velocity.dot(normal);
      if (inwardSpeed < 0) body.velocity.vadd(normal.scale(-inwardSpeed), body.velocity);
    }
    const pulseX = -(input.steer || 0);
    const pulseZ = -throttle;
    const pulseMagnitude = Math.hypot(pulseX, pulseZ);
    const directionalPulse = car.jumpsUsed === 1 && pulseMagnitude > 0.35;
    const impulse = (car.jumpsUsed === 0 ? 9 : 7.5) * (car.powerLeap ? 1.8 : 1);
    body.applyImpulse(normal.scale(CAR_MASS * impulse));
    if (directionalPulse) {
      const localDirection = new CANNON.Vec3(pulseX / pulseMagnitude, 0, pulseZ / pulseMagnitude);
      body.quaternion.vmult(localDirection, car.pulseDirection);
      car.pulseTime = 0.45;
      car.pulseTriggered = true;
    }
    car.jumpsUsed++;
    car.grounded = false;
    car.surfaceHold = 0;
    car.recoveryTime = 0;
    if (car.jumpsUsed === 1) car.airBase.copy(body.quaternion);
    car.jumpFlame = car.jumpsUsed === 2 ? 0.55 : 0.3;
  }
}

function hitBallFromSide(car, ball) {
  const carBody = car.body;
  const ballBody = ball.body;
  if (ballBody.position.y - FIELD.ballRadius >= carBody.position.y + CAR_HALF_HEIGHT
    || ballBody.position.y + FIELD.ballRadius <= carBody.position.y - CAR_HALF_HEIGHT) return 0;

  const sine = Math.sin(car.yaw);
  const cosine = Math.cos(car.yaw);
  const dx = ballBody.position.x - carBody.position.x;
  const dz = ballBody.position.z - carBody.position.z;
  const localX = dx * cosine - dz * sine;
  const localZ = dx * sine + dz * cosine;
  const nearestX = Math.max(-CAR_HALF_WIDTH, Math.min(CAR_HALF_WIDTH, localX));
  const nearestZ = Math.max(-CAR_HALF_LENGTH, Math.min(CAR_HALF_LENGTH, localZ));
  let normalX = localX - nearestX;
  let normalZ = localZ - nearestZ;
  let distance = Math.hypot(normalX, normalZ);
  if (distance >= FIELD.ballRadius) return 0;

  if (distance < 1e-6) {
    const sideGap = CAR_HALF_WIDTH - Math.abs(localX);
    const endGap = CAR_HALF_LENGTH - Math.abs(localZ);
    if (sideGap < endGap) {
      normalX = Math.sign(localX || 1);
      normalZ = 0;
      distance = -sideGap;
    } else {
      normalX = 0;
      normalZ = Math.sign(localZ || 1);
      distance = -endGap;
    }
  } else {
    normalX /= distance;
    normalZ /= distance;
  }

  const worldX = normalX * cosine + normalZ * sine;
  const worldZ = -normalX * sine + normalZ * cosine;
  const overlap = FIELD.ballRadius - distance + 0.001;
  ballBody.position.x += worldX * overlap;
  ballBody.position.z += worldZ * overlap;
  ballBody.aabbNeedsUpdate = true;

  const relativeSpeed = (ballBody.velocity.x - carBody.velocity.x) * worldX
    + (ballBody.velocity.z - carBody.velocity.z) * worldZ;
  if (relativeSpeed < 0) {
    const impulse = -(1 + 0.58) * relativeSpeed / (ballBody.invMass + carBody.invMass);
    ballBody.applyImpulse(new CANNON.Vec3(worldX * impulse, 0, worldZ * impulse));
    carBody.applyImpulse(new CANNON.Vec3(-worldX * impulse, 0, -worldZ * impulse));
    const tangentX = -worldZ;
    const tangentZ = worldX;
    const slip = (carBody.velocity.x - ballBody.velocity.x) * tangentX
      + (carBody.velocity.z - ballBody.velocity.z) * tangentZ;
    const tangentialImpulse = Math.max(-2, Math.min(2, slip * 0.12));
    ballBody.applyImpulse(new CANNON.Vec3(tangentX * tangentialImpulse, 0, tangentZ * tangentialImpulse),
      new CANNON.Vec3(-worldX * FIELD.ballRadius, 0, -worldZ * FIELD.ballRadius));
  }
  return Math.max(0, -relativeSpeed);
}

function catchCarAtFloor(car) {
  const body = car.body;
  if (car.grounded && car.recoveryTime === 0 && body.velocity.y > -0.5) return false;
  const x = Math.abs(body.position.x);
  const z = Math.abs(body.position.z);
  const onFlatField = x < FIELD.halfWidth - FIELD.curveRadius - 0.5
    && z < FIELD.halfLength - FIELD.curveRadius - 0.5;
  const inGoalLane = x < FIELD.goalHalfWidth - 1 && z < FIELD.halfLength + FIELD.goalDepth;
  if (!onFlatField && !inGoalLane) return false;

  const right = body.quaternion.vmult(RIGHT);
  const up = body.quaternion.vmult(UP);
  const back = body.quaternion.vmult(new CANNON.Vec3(0, 0, 1));
  const bottom = body.position.y - 0.175 * up.y
    - 1.35 * Math.abs(right.y) - 0.875 * Math.abs(up.y) - 2.05 * Math.abs(back.y);
  const upright = up.y > 0.95 && Math.abs(right.y) < 0.2 && Math.abs(back.y) < 0.2;
  if (car.recoveryTime === 0 && upright) {
    if (bottom < -0.08) {
      body.position.y -= bottom;
      body.velocity.y = 0;
      body.aabbNeedsUpdate = true;
      return true;
    }
    return false;
  }
  if (bottom >= 0.02 && car.recoveryTime === 0) return false;
  if (car.recoveryTime === 0) car.recoveryTime = 0.16;
  body.position.y += 0.02 - bottom;
  body.velocity.y = 0;
  body.aabbNeedsUpdate = true;
  return true;
}

function upperWallSurface(car) {
  if (car.jumpsUsed > 0) return null;
  const position = car.body.position;
  const radius = FIELD.curveRadius;
  const flatX = FIELD.halfWidth - radius;
  const upperY = FIELD.roofHeight - radius;
  const absX = Math.abs(position.x);
  if (absX < flatX - 1 || absX > FIELD.halfWidth + 1
    || position.y < upperY - 1 || position.y > FIELD.roofHeight + 1) return null;
  const cosine = Math.max(0, Math.min(1, (position.y - upperY) / radius));
  const sine = Math.sqrt(1 - cosine * cosine);
  const centerX = flatX + (radius - CAR_HALF_HEIGHT) * sine;
  const centerY = upperY + (radius - CAR_HALF_HEIGHT) * cosine;
  if (Math.hypot(absX - centerX, position.y - centerY) > 3) return null;
  return new CANNON.Vec3(-Math.sign(position.x) * sine, -cosine, 0);
}

function syncBodyState(state, dt) {
  for (const car of state.cars) {
    if (car.demolished) continue;
    const body = car.body;
    const wasGrounded = car.grounded;
    const floorCatch = catchCarAtFloor(car);
    car.x = body.position.x;
    car.y = body.position.y - CAR_HALF_HEIGHT;
    car.z = body.position.z;
    car.vy = body.velocity.y;
    car.speed = body.velocity.dot(body.quaternion.vmult(FORWARD));
    let support = null;
    let bestWallFactor = -1;
    for (const contact of state.physicsWorld.contacts) {
      let normal = null;
      if (contact.bi === body && contact.bj.mass === 0) normal = contact.ni.negate();
      if (contact.bj === body && contact.bi.mass === 0) normal = contact.ni;
      if (!normal) continue;
      const wallFactor = Math.abs(normal.x) + Math.abs(normal.z);
      if (wallFactor > bestWallFactor) {
        support = normal;
        bestWallFactor = wallFactor;
      }
    }
    if (floorCatch) support = UP;
    const upperSurface = upperWallSurface(car);
    if (upperSurface) support = upperSurface;
    const landed = floorCatch || upperSurface || (support && body.velocity.dot(support) <= 0.7);
    if (landed) {
      car.grounded = true;
      car.normal.copy(support);
      car.surfaceHold = 0.18;
      car.jumpsUsed = 0;
      car.jumpFlame = 0;
      car.pulseTime = 0;
      car.pulseTriggered = false;
    } else {
      car.surfaceHold = Math.max(0, car.surfaceHold - dt);
      car.grounded = car.jumpsUsed === 0 && car.surfaceHold > 0;
      if (!car.grounded && wasGrounded && car.jumpsUsed === 0) car.airBase.copy(body.quaternion);
    }
    car.recoveryTime = Math.max(0, car.recoveryTime - dt);
    const horizontalSpeed = Math.hypot(body.velocity.x, body.velocity.z);
    const limit = car.boost < 99 ? 30 : 20;
    if (horizontalSpeed > limit) {
      body.velocity.x *= limit / horizontalSpeed;
      body.velocity.z *= limit / horizontalSpeed;
    }
  }
  const ballBody = state.ball.body;
  state.ball.x = ballBody.position.x;
  state.ball.y = ballBody.position.y;
  state.ball.z = ballBody.position.z;
  state.ball.vx = ballBody.velocity.x;
  state.ball.vy = ballBody.velocity.y;
  state.ball.vz = ballBody.velocity.z;
}

function tryDemolition(state, attacker, victim) {
  if (attacker.demolished || victim.demolished || attacker.team === victim.team
    || !attacker.boosting || victim.invulnerableTimer > 0) return false;
  const separation = victim.body.position.vsub(attacker.body.position);
  const distance = separation.length();
  if (distance < 0.01) return false;
  separation.scale(1 / distance, separation);
  const attackerForward = attacker.body.quaternion.vmult(FORWARD);
  const victimForward = victim.body.quaternion.vmult(FORWARD);
  const relativeVelocity = attacker.beforeStepVelocity.vsub(victim.beforeStepVelocity);
  if (attackerForward.dot(separation) < 0.7 || victimForward.dot(separation) < 0.6
    || relativeVelocity.dot(separation) < 9) return false;

  state.demolitionEvents.push({ x: victim.body.position.x, y: victim.body.position.y, z: victim.body.position.z });
  state.physicsWorld.removeBody(victim.body);
  victim.demolished = true;
  victim.respawnTimer = 3;
  victim.boosting = false;
  victim.drifting = false;
  victim.pulseTime = 0;
  if (attacker === state.blue) {
    state.playerDemolitions++;
    state.demolitionNoticeTimer = 1.1;
  }
  return true;
}

function detectDemolitions(state) {
  for (let i = 0; i < state.cars.length; i++) {
    const first = state.cars[i];
    if (first.demolished) continue;
    for (let j = i + 1; j < state.cars.length; j++) {
      const second = state.cars[j];
      if (second.demolished || first.team === second.team
        || first.body.position.distanceTo(second.body.position) > CAR_HALF_HEIGHT * 2 + 0.02) continue;
      tryDemolition(state, first, second) || tryDemolition(state, second, first);
    }
  }
}

function detectCarImpacts(state, dt) {
  for (const [pair, remaining] of state.collisionCooldowns) {
    if (remaining <= dt) state.collisionCooldowns.delete(pair);
    else state.collisionCooldowns.set(pair, remaining - dt);
  }
  for (let i = 0; i < state.cars.length; i++) {
    const first = state.cars[i];
    if (first.demolished) continue;
    for (let j = i + 1; j < state.cars.length; j++) {
      const second = state.cars[j];
      if (second.demolished) continue;
      const dx = second.body.position.x - first.body.position.x;
      const dy = second.body.position.y - first.body.position.y;
      const dz = second.body.position.z - first.body.position.z;
      const distance = Math.hypot(dx, dy, dz);
      if (distance > CAR_HALF_HEIGHT * 2 + 0.02 || distance < 0.01) continue;
      const closingSpeed = ((first.beforeStepVelocity.x - second.beforeStepVelocity.x) * dx
        + (first.beforeStepVelocity.y - second.beforeStepVelocity.y) * dy
        + (first.beforeStepVelocity.z - second.beforeStepVelocity.z) * dz) / distance;
      if (closingSpeed < 7) continue;
      const pair = `${i}:${j}`;
      if (state.collisionCooldowns.has(pair)) continue;
      state.collisionCooldowns.set(pair, 0.3);
      const strength = Math.min(1, (closingSpeed - 7) / 20);
      state.collisionEvents.push({ x: (first.body.position.x + second.body.position.x) / 2,
        y: (first.body.position.y + second.body.position.y) / 2,
        z: (first.body.position.z + second.body.position.z) / 2, strength });
      if (first === state.blue || second === state.blue) state.soundEvents.push({ type: 'crash', strength });
      if (first.team === second.team || closingSpeed < 12) continue;
      const firstApproach = (first.beforeStepVelocity.x * dx + first.beforeStepVelocity.y * dy
        + first.beforeStepVelocity.z * dz) / distance;
      const secondApproach = -(second.beforeStepVelocity.x * dx + second.beforeStepVelocity.y * dy
        + second.beforeStepVelocity.z * dz) / distance;
      const attacker = firstApproach >= secondApproach ? first : second;
      if (attacker !== state.blue) continue;
      state.awardEvents.push({ type: 'ram', points: 15 });
      if (attacker.boost >= 100) continue;
      const previousBoost = attacker.boost;
      attacker.boost = Math.min(100, attacker.boost + 6 + Math.round(strength * 8));
      state.pickupAmount = Math.round(attacker.boost - previousBoost);
      state.pickupLabel = 'TURBO · CHOQUE';
      state.pickupTimer = 0.85;
    }
  }
}

function awardSaveIfRedirected(state, previousVz) {
  if (state.defenseTraining || state.saveAwarded) return;
  const ball = state.ball.body;
  if (previousVz <= 5 || ball.velocity.z >= -2
    || ball.position.z < FIELD.halfLength - 42
    || Math.abs(ball.position.x) > FIELD.goalHalfWidth + 6) return;
  state.saveAwarded = true;
  state.awardEvents.push({ type: 'save', points: 35 });
}

function awardShotIfOnTarget(state) {
  if (state.defenseTraining || state.shotAwarded) return;
  const ball = state.ball.body;
  if (ball.position.z > -FIELD.halfLength / 2 || ball.velocity.z >= -8
    || ball.position.y > FIELD.goalHeight + 2) return;
  const timeToGoal = (-FIELD.halfLength - ball.position.z) / ball.velocity.z;
  if (timeToGoal < 0 || timeToGoal > 4) return;
  const targetX = ball.position.x + ball.velocity.x * timeToGoal;
  if (Math.abs(targetX) >= FIELD.goalHalfWidth - FIELD.ballRadius) return;
  state.shotAwarded = true;
  state.awardEvents.push({ type: 'shot', points: 10 });
}

function separateCollidingCars(state) {
  const minimumDistance = CAR_HALF_HEIGHT * 2;
  for (let i = 0; i < state.cars.length; i++) {
    const first = state.cars[i];
    if (first.demolished) continue;
    for (let j = i + 1; j < state.cars.length; j++) {
      const second = state.cars[j];
      if (second.demolished) continue;
      const a = first.body;
      const b = second.body;
      let dx = b.position.x - a.position.x;
      let dy = b.position.y - a.position.y;
      let dz = b.position.z - a.position.z;
      const onGround = first.grounded && second.grounded && Math.abs(dy) < 0.5;
      if (onGround) dy = 0;
      let distance = Math.hypot(dx, dy, dz);
      if (distance >= minimumDistance) continue;
      if (distance < 0.001) {
        dx = b.velocity.x - a.velocity.x;
        dy = onGround ? 0 : b.velocity.y - a.velocity.y;
        dz = b.velocity.z - a.velocity.z;
        distance = Math.hypot(dx, dy, dz);
        if (distance < 0.001) { dx = 1; dy = 0; dz = 0; distance = 1; }
      }
      const nx = dx / distance;
      const ny = dy / distance;
      const nz = dz / distance;
      const correction = (minimumDistance - Math.hypot(
        b.position.x - a.position.x, onGround ? 0 : b.position.y - a.position.y,
        b.position.z - a.position.z)) / 2;
      a.position.x -= nx * correction;
      a.position.y -= ny * correction;
      a.position.z -= nz * correction;
      b.position.x += nx * correction;
      b.position.y += ny * correction;
      b.position.z += nz * correction;
      a.aabbNeedsUpdate = true;
      b.aabbNeedsUpdate = true;
      const closingSpeed = (b.velocity.x - a.velocity.x) * nx
        + (b.velocity.y - a.velocity.y) * ny + (b.velocity.z - a.velocity.z) * nz;
      if (closingSpeed < 0) {
        const half = closingSpeed / 2;
        a.velocity.x += nx * half;
        a.velocity.y += ny * half;
        a.velocity.z += nz * half;
        b.velocity.x -= nx * half;
        b.velocity.y -= ny * half;
        b.velocity.z -= nz * half;
      }
    }
  }
}

function updateRespawns(state, dt) {
  state.demolitionNoticeTimer = Math.max(0, state.demolitionNoticeTimer - dt);
  for (const car of state.cars) {
    car.invulnerableTimer = Math.max(0, car.invulnerableTimer - dt);
    if (!car.demolished) continue;
    car.respawnTimer = Math.max(0, car.respawnTimer - dt);
    if (car.respawnTimer > 1e-6) continue;
    car.respawnTimer = 0;
    const x = car.spawnX;
    const z = (car.team === 'blue' ? 1 : -1) * (FIELD.halfLength - 12);
    resetBody(car.body, x, CAR_HALF_HEIGHT, z, car.spawnYaw);
    state.physicsWorld.addBody(car.body);
    Object.assign(car, { x, y: 0, z, yaw: car.spawnYaw, speed: 0, vy: 0, steerInput: 0, braking: false,
      normal: UP.clone(), grounded: true, surfaceHold: 0, recoveryTime: 0,
      airBase: car.body.quaternion.clone(), airPitch: 0, airYaw: 0, airRoll: 0,
      jumpsUsed: 0, jumpFlame: 0, pulseTime: 0, pulseTriggered: false,
      boost: 33, boosting: false, drifting: false,
      aiRole: 'support', demolished: false, invulnerableTimer: 1.5 });
    state.respawnEvents.push(car);
  }
}

export function checkRitualTarget(state, previousBall) {
  if (!state.ritualTraining || state.phase !== 'playing' || state.lastBallTouch !== state.blue) return false;
  const target = RITUAL_TARGETS[state.ritualTargetIndex];
  const ball = state.ball;
  if (previousBall.z <= target.z || ball.z > target.z || ball.vz >= -2) return false;
  const fraction = (target.z - previousBall.z) / (ball.z - previousBall.z);
  const x = previousBall.x + (ball.x - previousBall.x) * fraction;
  const y = previousBall.y + (ball.y - previousBall.y) * fraction;
  const opening = target.radius - FIELD.ballRadius - 0.2;
  if ((x - target.x) ** 2 + (y - target.y) ** 2 > opening * opening) return false;
  state.scoreBlue++;
  const award = { type: 'ritual', points: 35, coins: 80 };
  if (state.scoreBlue % 6 === 0) {
    award.points += 100;
    award.coins += 500;
    award.boxes = 2;
  } else if (state.scoreBlue % 3 === 0) {
    award.coins += 250;
    award.boxes = 1;
  }
  state.ritualCoins += award.coins;
  state.awardEvents.push(award);
  state.ritualEvents.push({ targetIndex: state.ritualTargetIndex, score: state.scoreBlue });
  state.soundEvents.push({ type: 'ring' });
  state.ritualTargetIndex = (state.ritualTargetIndex + 1) % RITUAL_TARGETS.length;
  resetRitualRound(state);
  return true;
}

export function checkResonanceRings(state, previousBall) {
  if (state.defenseTraining || state.ritualTraining || state.resonanceCooldown > 0) return false;
  const ball = state.ball;
  if (Math.abs(ball.vz) < 7) return false;
  for (const ring of RESONANCE_RINGS) {
    if (state.lastBallTouch?.team !== ring.team) continue;
    const before = ring.direction * (previousBall.z - ring.z);
    const after = ring.direction * (ball.z - ring.z);
    if (before >= 0 || after < 0) continue;
    const fraction = (ring.z - previousBall.z) / (ball.z - previousBall.z);
    const x = previousBall.x + (ball.x - previousBall.x) * fraction;
    const y = previousBall.y + (ball.y - previousBall.y) * fraction;
    const opening = RESONANCE_RING_RADIUS - FIELD.ballRadius - 0.25;
    if (x * x + (y - RESONANCE_RING_HEIGHT) ** 2 > opening * opening) continue;
    state.resonanceCooldown = 4;
    state.chargedBallTime = 6;
    state.chargedBallTeam = ring.team;
    state.chargedBallSource = 'ring';
    ball.body.velocity.z = Math.max(-45, Math.min(45, ball.body.velocity.z * 1.2));
    ball.vz = ball.body.velocity.z;
    state.resonanceEvents.push({ team: ring.team });
    state.soundEvents.push({ type: 'ring' });
    if (state.lastBallTouch === state.blue) state.awardEvents.push({ type: 'ring', points: 25 });
    return true;
  }
  return false;
}

function triggerCarPulse(state, car) {
  if (!car.pulseTriggered) return;
  const direction = car.pulseDirection;
  const offset = state.ball.body.position.vsub(car.body.position);
  const distance = offset.length();
  const inFront = distance > 0.01 && offset.dot(direction) / distance > 0.15;
  const hit = distance < PULSE_RADIUS && inFront;
  if (hit) {
    const previousVz = state.ball.body.velocity.z;
    const falloff = 1 - distance / PULSE_RADIUS;
    const strength = 24 * falloff;
    const mass = state.ball.body.mass;
    state.ball.body.applyImpulse(new CANNON.Vec3(direction.x * strength * mass,
      (direction.y * strength + 2 * falloff) * mass, direction.z * strength * mass));
    car.body.applyImpulse(new CANNON.Vec3(-direction.x * CAR_MASS * (3 + 2 * falloff),
      -direction.y * CAR_MASS * (3 + 2 * falloff),
      -direction.z * CAR_MASS * (3 + 2 * falloff)));
    state.lastBallTouch = car;
    state.chargedBallTime = 3.2;
    state.chargedBallTeam = car.team;
    state.chargedBallSource = 'pulse';
    if (car === state.blue) {
      if (state.defenseTraining) state.defenseTouched = true;
      awardSaveIfRedirected(state, previousVz);
      awardShotIfOnTarget(state);
    }
  }
  state.pulseEvents.push({ x: car.body.position.x, y: car.body.position.y, z: car.body.position.z,
    team: car.team, directionX: direction.x, directionY: direction.y, directionZ: direction.z,
    hit, ballX: state.ball.body.position.x, ballY: state.ball.body.position.y,
    ballZ: state.ball.body.position.z });
  state.soundEvents.push({ type: 'pulse', hit });
  car.pulseTriggered = false;
}

export function updateGame(state, input, delta, secondInput = null) {
  const dt = Math.max(0, Math.min(delta, 0.05));
  if (state.phase === 'finished') return;
  if (state.powerMode && state.phase === 'playing') {
    if (state.powerActive) {
      state.powerActiveTimer = Math.max(0, state.powerActiveTimer - dt);
      if (state.powerActiveTimer <= 1e-6) state.powerActive = null;
    } else if (state.powerReady) {
      state.powerReadyTimer = Math.max(0, state.powerReadyTimer - dt);
      if (state.powerReadyTimer <= 1e-6) {
        state.powerEvents.push({ type: 'expired', power: state.powerReady });
        state.powerReady = null;
        state.powerTimer = 10;
      }
    } else {
      state.powerTimer = Math.max(0, state.powerTimer - dt);
      if (state.powerTimer <= 1e-6) {
        const choices = POWERS.filter((power) => power.id !== state.powerLastGranted);
        const roll = Math.max(0, Math.min(0.999999, Number(state.powerRandom()) || 0));
        state.powerReady = choices[Math.floor(roll * choices.length)].id;
        state.powerLastGranted = state.powerReady;
        state.powerReadyTimer = 60;
        state.powerEvents.push({ type: 'ready', power: state.powerReady });
      }
    }
    if (state.powerActive === 'overdrive') state.blue.boost = 100;
    if (state.powerActive === 'shield') state.blue.invulnerableTimer = Math.max(state.blue.invulnerableTimer, dt + 0.05);
  }
  if (state.ritualTraining) {
    state.remaining = Math.max(0, state.remaining - dt);
    if (state.remaining <= 1e-6) {
      state.remaining = 0;
      state.phase = 'finished';
      return;
    }
  }
  if (state.phase === 'kickoff') {
    state.kickoffTimer = Math.max(0, state.kickoffTimer - dt);
    if (state.kickoffTimer <= 1e-6) {
      state.kickoffTimer = 0;
      state.phase = 'playing';
      if (state.overtime) state.overtimeNoticeTimer = 2.2;
    }
    return;
  }
  updateRespawns(state, dt);
  if (state.phase === 'goal') {
    updateBoostPads(state, dt);
    state.goalTimer -= dt;
    if (state.goalTimer <= 1e-6) {
      if (state.defenseTraining) serveDefenseShot(state);
      else if (state.training) resetTrainingBall(state);
      else if (state.overtime) state.phase = 'finished';
      else resetKickoff(state);
    }
    return;
  }
  if (state.phase === 'defense-result') {
    state.defenseResultTimer -= dt;
    if (state.defenseResultTimer <= 0) serveDefenseShot(state);
    return;
  }

  state.chargedBallTime = Math.max(0, state.chargedBallTime - dt);
  if (state.chargedBallTime === 0) {
    state.chargedBallTeam = null;
    state.chargedBallSource = null;
  }
  state.resonanceCooldown = Math.max(0, state.resonanceCooldown - dt);

  if (state.overtime) {
    state.overtimeElapsed += dt;
    state.overtimeNoticeTimer = Math.max(0, state.overtimeNoticeTimer - dt);
  } else if (!state.training) {
    state.remaining = Math.max(0, state.remaining - dt);
    if (state.remaining === 0) {
      if (state.scoreBlue === state.scoreOrange) {
        state.overtime = true;
        state.overtimeElapsed = 0;
        resetKickoff(state);
      } else state.phase = 'finished';
      return;
    }
  }

  if (!state.blue.demolished) {
    const jumpsBefore = state.blue.jumpsUsed;
    state.blue.powerLeap = state.powerActive === 'leap';
    driveCar(state.blue, input, dt);
    if (state.powerActive === 'overdrive') state.blue.boost = 100;
    if (jumpsBefore === 1 && state.blue.jumpsUsed === 2) state.playerDoubleJumps++;
    triggerCarPulse(state, state.blue);
  }
  if (state.powerActive === 'magnet') {
    const ball = state.ball.body;
    const pull = state.blue.body.position.vsub(ball.position);
    pull.y = 0;
    const distance = pull.length();
    if (distance > 2 && distance < 35) ball.applyForce(pull.scale(Math.min(48, distance * 1.8) * ball.mass / distance));
  }
  assignTeamRoles(state);
  for (const car of state.blueTeam.slice(1)) if (!car.demolished) driveCar(car, aiInput(state, car, -1), dt);
  for (const car of state.orangeTeam) {
    if (car.demolished) continue;
    const rivalInput = state.localMultiplayer && car === state.orange
      ? secondInput || NEUTRAL_INPUT : aiInput(state, car, 1);
    driveCar(car, state.powerActive === 'frost'
      ? { ...rivalInput, throttle: rivalInput.throttle * 0.5, boost: false } : rivalInput, dt);
    if (state.powerActive === 'frost') {
      car.body.velocity.x *= 0.985;
      car.body.velocity.z *= 0.985;
    }
    if (state.localMultiplayer && car === state.orange) triggerCarPulse(state, car);
  }
  const previousBall = { x: state.ball.x, y: state.ball.y, z: state.ball.z };
  for (const car of state.cars) if (!car.demolished) car.beforeStepVelocity.copy(car.body.velocity);
  state.physicsWorld.step(dt);
  detectDemolitions(state);
  detectCarImpacts(state, dt);
  separateCollidingCars(state);
  for (const car of state.cars) {
    if (car.demolished) continue;
    const previousVz = state.ball.body.velocity.z;
    const impact = hitBallFromSide(car, state.ball);
    if (impact > 3) state.soundEvents.push({ type: 'hit', strength: impact });
    if (impact > 0) {
      state.lastBallTouch = car;
      if (state.chargedBallTeam && car.team !== state.chargedBallTeam) {
        state.chargedBallTime = 0;
        state.chargedBallTeam = null;
        state.chargedBallSource = null;
      }
      if (car === state.blue) {
        if (state.powerActive === 'thunder') {
          state.ball.body.velocity.x = -state.ball.body.position.x * 0.15;
          state.ball.body.velocity.y = Math.max(state.ball.body.velocity.y, 8);
          state.ball.body.velocity.z = -Math.max(Math.abs(state.ball.body.velocity.z), 48);
          state.chargedBallTime = 4;
          state.chargedBallTeam = 'blue';
          state.chargedBallSource = 'power';
          state.soundEvents.push({ type: 'ring' });
        }
        awardSaveIfRedirected(state, previousVz);
        awardShotIfOnTarget(state);
      }
    }
    if (impact > 0 && state.defenseTraining && car === state.blue) {
      state.defenseTouched = true;
    }
  }
  for (const contact of state.physicsWorld.contacts) {
    const ballIsFirst = contact.bi === state.ball.body;
    const ballIsSecond = contact.bj === state.ball.body;
    if (!ballIsFirst && !ballIsSecond) continue;
    const other = ballIsFirst ? contact.bj : contact.bi;
    if (other.mass !== 0) continue;
    const speed = Math.abs(state.ball.body.velocity.dot(contact.ni));
    if (speed > 8) state.soundEvents.push({ type: 'hit', strength: speed * 0.6 });
  }
  syncBodyState(state, dt);
  if (checkRitualTarget(state, previousBall)) return;
  checkResonanceRings(state, previousBall);
  updateBoostPads(state, dt);
  if (state.ritualTraining && (Math.abs(state.ball.z) > FIELD.halfLength - 20)) {
    resetRitualRound(state);
    return;
  }
  if (state.ball.z < FIELD.halfLength - 55) state.saveAwarded = false;
  if (state.ball.z > -FIELD.halfLength / 3) state.shotAwarded = false;

  const ball = state.ball;
  const inGoalMouth = Math.abs(ball.x) < FIELD.goalHalfWidth - FIELD.ballRadius * 0.3
    && ball.y < FIELD.goalHeight - FIELD.ballRadius * 0.3;
  if (inGoalMouth && Math.abs(ball.z) > FIELD.halfLength + FIELD.goalDepth / 2) {
    if (state.ritualTraining) {
      resetRitualRound(state);
      return;
    }
    const blueScored = ball.z < 0;
    if (blueScored && state.defenseTraining) {
      state.defenseOutcome = state.defenseTouched ? 'saved' : 'missed';
      if (state.defenseTouched) {
        state.scoreBlue++;
        state.awardEvents.push({ type: 'save', points: 35 });
      }
      state.phase = 'defense-result';
      state.defenseResultTimer = 1.5;
      return;
    }
    if (blueScored) state.scoreBlue++;
    else if (!state.training || state.defenseTraining) state.scoreOrange++;
    state.lastScorer = blueScored ? 'blue' : 'orange';
    if (blueScored && state.lastBallTouch === state.blue) {
      state.awardEvents.push({ type: 'goal', points: 50 });
    }
    state.phase = 'goal';
    state.goalTimer = state.training ? 1.5 : 2;
    return;
  }
  if (state.defenseTraining) {
    state.defenseShotTimer -= dt;
    const saved = state.defenseTouched && (ball.vz < -3
      || (Math.abs(ball.x) > FIELD.goalHalfWidth + FIELD.ballRadius && ball.z > FIELD.halfLength - 35));
    if (saved || state.defenseShotTimer <= 0) {
      state.defenseOutcome = saved || state.defenseTouched ? 'saved' : 'missed';
      if (state.defenseOutcome === 'saved') {
        state.scoreBlue++;
        state.awardEvents.push({ type: 'save', points: 35 });
      }
      state.phase = 'defense-result';
      state.defenseResultTimer = 1.5;
    }
  }
}
