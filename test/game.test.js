import test from 'node:test';
import assert from 'node:assert/strict';
import { activatePower, checkResonanceRings, checkRitualTarget, createGame, FIELD, goalBackDepthAt, goalBackPanels, goalCornerCaps,
  RESONANCE_RING_HEIGHT, RITUAL_TARGETS, resetTrainingBall, updateGame } from '../src/game.js';

const idle = { throttle: 0, steer: 0, boost: false, drift: false, jump: false };

test('goal sides are sealed and the curved back contains the ball', () => {
  assert.equal(goalBackDepthAt(0), FIELD.goalDepth);
  assert.ok(goalBackDepthAt(FIELD.goalHalfWidth) < goalBackDepthAt(0));
  assert.equal(goalBackPanels(1).length, goalBackPanels(-1).length);
  const game = createGame(1);
  const flankX = (FIELD.halfWidth - FIELD.curveRadius + FIELD.goalHalfWidth) / 2;
  assert.ok(game.physicsWorld.bodies.some((body) => body.mass === 0
    && Math.abs(body.position.x - flankX) < 0.01
    && Math.abs(body.position.y - FIELD.curveRadius / 2) < 0.01
    && Math.abs(body.position.z - FIELD.halfLength - 0.35) < 0.01));
  game.ball.body.position.set(0, FIELD.ballRadius, FIELD.halfLength + 6.5);
  game.ball.body.velocity.set(0, 0, 24);
  let furthest = game.ball.body.position.z;
  for (let frame = 0; frame < 30; frame++) {
    game.physicsWorld.step(1 / 60);
    furthest = Math.max(furthest, game.ball.body.position.z);
  }
  assert.ok(furthest < FIELD.halfLength + FIELD.goalDepth - FIELD.ballRadius + 0.3);
});

test('the joins beside both goals stop a ball entering the corner gap', () => {
  assert.equal(goalCornerCaps().length, 8);
  for (const side of [-1, 1]) {
    for (const flank of [-1, 1]) {
      const game = createGame(1);
      game.ball.body.position.set(flank * 17.1, FIELD.ballRadius, side * 160);
      game.ball.body.velocity.set(flank * 20, 0, 0);
      let furthest = 17.1;
      for (let frame = 0; frame < 30; frame++) {
        game.physicsWorld.step(1 / 60);
        furthest = Math.max(furthest, flank * game.ball.body.position.x);
      }
      assert.ok(furthest < FIELD.goalHalfWidth, `hueco en lado ${side}, esquina ${flank}`);
    }
  }
});

test('an aerial pass through the attacking ring charges and accelerates the ball once', () => {
  const game = createGame(1);
  game.lastBallTouch = game.blue;
  game.ball.body.position.set(0, RESONANCE_RING_HEIGHT, -49);
  game.ball.body.velocity.set(0, 0, -20);
  Object.assign(game.ball, { x: 0, y: RESONANCE_RING_HEIGHT, z: -49, vz: -20 });
  assert.equal(checkResonanceRings(game, { x: 0, y: RESONANCE_RING_HEIGHT, z: -47 }), true);
  assert.equal(game.chargedBallTeam, 'blue');
  assert.equal(game.chargedBallSource, 'ring');
  assert.equal(game.chargedBallTime, 6);
  assert.equal(game.ball.body.velocity.z, -24);
  assert.deepEqual(game.resonanceEvents, [{ team: 'blue' }]);
  assert.deepEqual(game.awardEvents, [{ type: 'ring', points: 25 }]);
  assert.equal(checkResonanceRings(game, { x: 0, y: RESONANCE_RING_HEIGHT, z: -47 }), false);
});

test('a simulated shot through the blue ring activates resonance during play', () => {
  const game = createGame(1);
  game.phase = 'playing';
  game.lastBallTouch = game.blue;
  game.ball.body.position.set(0, RESONANCE_RING_HEIGHT, -47.7);
  game.ball.body.velocity.set(0, 0, -30);
  Object.assign(game.ball, { x: 0, y: RESONANCE_RING_HEIGHT, z: -47.7, vz: -30 });
  updateGame(game, idle, 1 / 60);
  assert.equal(game.chargedBallSource, 'ring');
  assert.deepEqual(game.resonanceEvents, [{ team: 'blue' }]);
});

test('the rival ring works in the opposite attack direction', () => {
  const game = createGame(1);
  game.lastBallTouch = game.orange;
  game.ball.body.velocity.set(0, 0, 20);
  Object.assign(game.ball, { x: 0, y: RESONANCE_RING_HEIGHT, z: 49, vz: 20 });
  assert.equal(checkResonanceRings(game, { x: 0, y: RESONANCE_RING_HEIGHT, z: 47 }), true);
  assert.equal(game.chargedBallTeam, 'orange');
  assert.equal(game.ball.vz, 24);
  assert.deepEqual(game.awardEvents, []);
});

test('the ring rejects ground passes, reverse passes and passes without a team touch', () => {
  for (const [y, before, touched] of [[FIELD.ballRadius, -47, true],
    [RESONANCE_RING_HEIGHT, -49, true], [RESONANCE_RING_HEIGHT, -47, false]]) {
    const game = createGame(1);
    game.lastBallTouch = touched ? game.blue : null;
    Object.assign(game.ball, { x: 0, y, z: before === -49 ? -47 : -49, vz: -20 });
    assert.equal(checkResonanceRings(game, { x: 0, y, z: before }), false);
    assert.equal(game.chargedBallTime, 0);
  }
});

test('all modes simulate without invalid positions or scores', () => {
  for (const mode of [-3, -2, -1, 0, 1, 2, 3]) {
    const game = createGame(mode);
    assert.equal(game.orangeTeam.length, mode === -3 ? 1 : mode > 0 ? mode : 0);
    for (let frame = 0; frame < 180; frame++) {
      updateGame(game, { ...idle, throttle: 1, steer: Math.sin(frame / 20), boost: frame < 45 }, 1 / 60);
      for (const car of game.cars) {
        assert.ok([car.x, car.z, car.speed, car.boost].every(Number.isFinite));
      }
      assert.ok([game.ball.x, game.ball.y, game.ball.z].every(Number.isFinite));
      assert.ok(game.scoreBlue >= 0 && game.scoreOrange >= 0);
    }
  }
});

test('the easy ritual mode moves the target, rewards a hit and ends when time runs out', () => {
  const game = createGame(-2);
  assert.equal(game.training, true);
  assert.equal(game.orangeTeam.length, 0);
  assert.equal(game.remaining, 120);
  assert.equal(game.blue.z, 18);
  game.lastBallTouch = game.blue;
  Object.assign(game.ball, { x: 0, y: FIELD.ballRadius, z: -28.2, vz: -20 });
  assert.equal(checkRitualTarget(game, { x: 0, y: FIELD.ballRadius, z: -27.8 }), true);
  assert.equal(game.scoreBlue, 1);
  assert.equal(game.ritualTargetIndex, 1);
  assert.deepEqual(game.awardEvents, [{ type: 'ritual', points: 35, coins: 80 }]);
  assert.equal(game.phase, 'kickoff');
  assert.equal(game.ball.z, 0);
  assert.equal(game.blue.z, 18);
  game.remaining = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.phase, 'finished');
  assert.equal(game.remaining, 0);
});

test('missing the ritual ring does not remove points or move the target', () => {
  const game = createGame(-2);
  game.lastBallTouch = game.blue;
  Object.assign(game.ball, { x: 30, y: FIELD.ballRadius, z: -28.2, vz: -20 });
  assert.equal(checkRitualTarget(game, { x: 30, y: FIELD.ballRadius, z: -27.8 }), false);
  assert.equal(game.scoreBlue, 0);
  assert.equal(game.ritualTargetIndex, 0);
  assert.equal(game.phase, 'playing');
});

test('power duel waits for the active power to end before starting the next cooldown', () => {
  const rolls = [0, 0, 0.25];
  const game = createGame(-3, { random: () => rolls.shift() });
  assert.equal(game.powerMode, true);
  assert.equal(game.orangeTeam.length, 1);
  assert.equal(activatePower(game), false);
  game.phase = 'playing';
  game.powerTimer = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerReady, 'overdrive');
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerReady, 'overdrive');
  assert.equal(game.powerTimer, 0);
  assert.ok(game.powerReadyTimer < 60);
  assert.equal(activatePower(game), true);
  assert.equal(game.powerReady, null);
  assert.equal(game.powerTimer, 10);
  assert.equal(game.powerActive, 'overdrive');
  assert.equal(game.powerActiveTimer, 30);
  assert.equal(game.blue.boost, 100);
  game.powerTimer = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerReady, null);
  assert.equal(game.powerTimer, 1 / 60);
  game.powerActiveTimer = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerActive, null);
  assert.equal(game.powerReady, null);
  assert.equal(game.powerTimer, 1 / 60);
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerReady, 'thunder');
  assert.equal(activatePower(game), true);
  assert.equal(game.powerActive, 'thunder');
  assert.equal(game.powerActiveTimer, 30);
  assert.equal(game.ball.body.velocity.z, -48);
  assert.equal(game.chargedBallSource, 'power');
  game.powerTimer = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerReady, null);
  game.powerActiveTimer = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerReady, null);
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerReady, 'leap');
  assert.equal(activatePower(game), true);
  assert.equal(game.powerActive, 'leap');
  assert.equal(game.powerActiveTimer, 30);
  assert.ok(game.blue.body.velocity.y >= 16);
  assert.equal(game.blue.jumpsUsed, 0);
});

test('an unused power expires after one minute and an active power lasts thirty seconds', () => {
  const game = createGame(-3, { random: () => 0 });
  game.phase = 'playing';
  game.powerTimer = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerReady, 'overdrive');
  game.powerReadyTimer = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerReady, null);
  assert.equal(game.powerTimer, 10);
  assert.equal(activatePower(game), false);
  game.powerTimer = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerReady, 'thunder');
  assert.equal(activatePower(game), true);
  game.powerActiveTimer = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerActive, null);
  assert.equal(game.powerActiveTimer, 0);
  assert.equal(game.powerReady, null);
  assert.equal(game.powerTimer, 10);
});

test('random powers do not repeat immediately and new effects can be activated', () => {
  const game = createGame(-3, { random: () => 0 });
  game.phase = 'playing';
  game.powerTimer = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerReady, 'overdrive');
  game.powerReadyTimer = 1 / 60;
  updateGame(game, idle, 1 / 60);
  game.powerTimer = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.powerReady, 'thunder');
  for (const power of ['magnet', 'shield', 'frost']) {
    game.powerActive = null;
    game.powerActiveTimer = 0;
    game.powerReady = power;
    assert.equal(activatePower(game), true);
    assert.equal(game.powerActive, power);
    assert.equal(game.powerActiveTimer, 30);
    if (power === 'shield') assert.ok(game.blue.invulnerableTimer >= 30);
  }
});

test('the third and sixth ritual targets grant milestone bonuses', () => {
  const game = createGame(-2);
  for (const target of RITUAL_TARGETS) {
    game.phase = 'playing';
    game.lastBallTouch = game.blue;
    Object.assign(game.ball, { x: target.x, y: target.y, z: target.z - 0.2, vz: -20 });
    assert.equal(checkRitualTarget(game, { x: target.x, y: target.y, z: target.z + 0.2 }), true);
  }
  assert.equal(game.scoreBlue, RITUAL_TARGETS.length);
  assert.deepEqual(game.awardEvents[2], { type: 'ritual', points: 35, coins: 330, boxes: 1 });
  assert.equal(game.awardEvents.filter((event) => event.boxes === 1).length, 1);
  assert.deepEqual(game.awardEvents.at(-1), { type: 'ritual', points: 135, coins: 580, boxes: 2 });
  assert.equal(game.ritualCoins, 1230);
});

test('steering and braking state follow player controls', () => {
  const game = createGame(0);
  game.phase = 'playing';
  game.ball.body.position.set(40, FIELD.ballRadius, 40);
  for (let frame = 0; frame < 45; frame++) updateGame(game, { ...idle, throttle: 1 }, 1 / 60);
  updateGame(game, { ...idle, throttle: -1, steer: 0.6 }, 1 / 60);
  assert.equal(game.blue.steerInput, 0.6);
  assert.equal(game.blue.braking, true);
  updateGame(game, idle, 1 / 60);
  assert.equal(game.blue.braking, false);
});

test('an off-center car hit adds ball spin in the direction of the glancing motion', () => {
  const spinAfterHit = (sideSpeed) => {
    const game = createGame(0);
    game.phase = 'playing';
    game.blue.body.position.set(0, FIELD.carBodyRadius, 2.5);
    game.blue.body.velocity.set(sideSpeed, 0, -20);
    game.ball.body.position.set(0, FIELD.ballRadius, 0);
    updateGame(game, idle, 1 / 60);
    return game.ball.body.angularVelocity.y;
  };
  assert.ok(Math.abs(spinAfterHit(0)) < 0.05);
  assert.ok(spinAfterHit(5) > 0.2);
  assert.ok(spinAfterHit(-5) < -0.2);
});

test('2 vs 2 and 3 vs 3 start separated and assign attacking and defensive roles', () => {
  for (const size of [2, 3]) {
    const game = createGame(size);
    assert.equal(game.blueTeam.length, size);
    assert.equal(game.orangeTeam.length, size);
    for (const team of [game.blueTeam, game.orangeTeam]) {
      for (let i = 0; i < team.length; i++) {
        for (let j = i + 1; j < team.length; j++) {
          assert.ok(Math.hypot(team[i].x - team[j].x, team[i].z - team[j].z) > FIELD.carRadius * 2);
        }
      }
    }
    game.phase = 'playing';
    updateGame(game, idle, 1 / 60);
    assert.equal(game.orangeTeam.filter((car) => car.aiRole === 'attack').length, 1);
    assert.equal(game.orangeTeam.filter((car) => car.aiRole === 'defend').length, 1);
    assert.equal(game.blueTeam.slice(1).filter((car) => car.aiRole === 'defend').length, 1);
  }
});

test('local mode gives the second player control of the orange car and its pulse', () => {
  const waiting = createGame(1, { localMultiplayer: true });
  waiting.phase = 'playing';
  waiting.ball.body.position.set(40, FIELD.ballRadius, 40);
  for (let frame = 0; frame < 60; frame++) updateGame(waiting, idle, 1 / 60);
  assert.ok(Math.abs(waiting.orange.z - waiting.orange.spawnZ) < 1);

  const game = createGame(1, { localMultiplayer: true });
  game.phase = 'playing';
  game.ball.body.position.set(40, FIELD.ballRadius, 40);
  const startZ = game.orange.z;
  for (let frame = 0; frame < 45; frame++) {
    updateGame(game, idle, 1 / 60, { ...idle, throttle: 1 });
  }
  assert.equal(game.localMultiplayer, true);
  assert.ok(game.orange.z > startZ + 1);
  assert.ok(Math.abs(game.blue.z - game.blue.spawnZ) < 1);

  game.orange.body.position.set(0, FIELD.carBodyRadius, -80);
  game.orange.body.velocity.set(0, 0, 0);
  game.ball.body.position.set(0, FIELD.ballRadius, -73);
  game.ball.body.velocity.set(0, 0, 0);
  updateGame(game, idle, 1 / 60, { ...idle, jump: true });
  for (let frame = 0; frame < 8; frame++) updateGame(game, idle, 1 / 60, idle);
  updateGame(game, idle, 1 / 60, { ...idle, throttle: 1, jump: true });
  assert.equal(game.orange.jumpsUsed, 2);
  assert.equal(game.pulseEvents.at(-1).team, 'orange');
  assert.equal(game.pulseEvents.at(-1).hit, true);
  assert.ok(game.chargedBallTime > 3);
  assert.equal(game.chargedBallTeam, 'orange');
});

test('a charged ball expires and resets with a new training ball', () => {
  const game = createGame(0);
  game.phase = 'playing';
  game.chargedBallTime = 1 / 60;
  game.chargedBallTeam = 'blue';
  updateGame(game, idle, 1 / 60);
  assert.equal(game.chargedBallTime, 0);
  assert.equal(game.chargedBallTeam, null);
  game.chargedBallTime = 2;
  game.chargedBallTeam = 'orange';
  resetTrainingBall(game);
  assert.equal(game.chargedBallTime, 0);
  assert.equal(game.chargedBallTeam, null);
});

test('cars separate cleanly after head-on and overlapping collisions', () => {
  for (const gap of [0, 0.5, 4]) {
    const game = createGame(1);
    game.phase = 'playing';
    game.blue.body.position.set(0, FIELD.carBodyRadius, 0);
    game.orange.body.position.set(0, FIELD.carBodyRadius, gap);
    game.blue.body.velocity.set(0, 0, 15);
    game.orange.body.velocity.set(0, 0, -15);
    for (let frame = 0; frame < 60; frame++) {
      updateGame(game, idle, 1 / 60);
      const distance = game.blue.body.position.distanceTo(game.orange.body.position);
      assert.ok(distance >= FIELD.carBodyRadius * 2 - 0.01, `cars overlapped at gap ${gap}, frame ${frame}`);
      for (const car of game.cars) {
        assert.ok([car.body.position.x, car.body.position.y, car.body.position.z,
          car.body.velocity.x, car.body.velocity.y, car.body.velocity.z].every(Number.isFinite));
        assert.ok(car.body.velocity.length() < 35);
      }
    }
  }
});

test('a strong car crash emits one impact, while a gentle contact stays quiet', () => {
  const collide = (blueSpeed, orangeSpeed = blueSpeed) => {
    const game = createGame(1);
    game.phase = 'playing';
    game.ball.body.position.set(40, FIELD.ballRadius, 40);
    game.blue.body.position.set(0, FIELD.carBodyRadius, -4);
    game.orange.body.position.set(0, FIELD.carBodyRadius, 4);
    game.blue.body.velocity.set(0, 0, blueSpeed);
    game.orange.body.velocity.set(0, 0, -orangeSpeed);
    game.blue.boost = 30;
    for (let frame = 0; frame < 120; frame++) updateGame(game, idle, 1 / 60);
    return game;
  };
  const strong = collide(15);
  assert.equal(strong.collisionEvents.length, 1);
  assert.equal(strong.soundEvents.filter((event) => event.type === 'crash').length, 1);
  assert.ok(strong.collisionEvents[0].strength > 0);
  assert.ok(strong.blue.boost > 30);
  assert.deepEqual(strong.awardEvents, [{ type: 'ram', points: 15 }]);
  assert.equal(strong.pickupLabel, 'TURBO · CHOQUE');
  const gentle = collide(3);
  assert.equal(gentle.collisionEvents.length, 0);
  assert.equal(gentle.blue.boost, 30);
  assert.equal(collide(0, 15).blue.boost, 30);
  assert.equal(collide(0, 15).awardEvents.length, 0);
});

test('a player goal earns points once, and an untouched goal does not', () => {
  for (const touched of [false, true]) {
    const game = createGame(0);
    game.lastBallTouch = touched ? game.blue : null;
    game.ball.body.position.set(0, FIELD.ballRadius, -FIELD.halfLength - FIELD.goalDepth / 2 - 1);
    game.ball.body.velocity.set(0, 0, -5);
    updateGame(game, idle, 1 / 60);
    assert.equal(game.phase, 'goal');
    assert.deepEqual(game.awardEvents, touched ? [{ type: 'goal', points: 50 }] : []);
    updateGame(game, idle, 1 / 60);
    assert.equal(game.awardEvents.length, touched ? 1 : 0);
  }
});

test('a successful goalkeeper drill awards one save', () => {
  const game = createGame(-1);
  game.defenseTouched = true;
  game.defenseShotTimer = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.defenseOutcome, 'saved');
  assert.deepEqual(game.awardEvents, [{ type: 'save', points: 35 }]);
  updateGame(game, idle, 1 / 60);
  assert.equal(game.awardEvents.length, 1);
});

test('redirecting an incoming shot near the goal awards one match save', () => {
  const game = createGame(1);
  game.phase = 'playing';
  game.blue.body.position.set(0, FIELD.carBodyRadius, FIELD.halfLength - 17);
  game.ball.body.position.set(0, FIELD.ballRadius, FIELD.halfLength - 24);
  game.ball.body.velocity.set(0, 0, 10);
  updateGame(game, { ...idle, jump: true }, 1 / 60);
  for (let frame = 0; frame < 8; frame++) updateGame(game, idle, 1 / 60);
  updateGame(game, { ...idle, throttle: 1, jump: true }, 1 / 60);
  assert.deepEqual(game.awardEvents, [{ type: 'save', points: 35 }]);
  for (let frame = 0; frame < 30; frame++) updateGame(game, idle, 1 / 60);
  assert.equal(game.awardEvents.filter((award) => award.type === 'save').length, 1);
});

test('an aimed pulse shot awards points once, while a wide shot does not', () => {
  for (const x of [0, 30]) {
    const game = createGame(0);
    game.blue.body.position.set(x, FIELD.carBodyRadius, -120);
    game.ball.body.position.set(x, FIELD.ballRadius, -127);
    updateGame(game, { ...idle, jump: true }, 1 / 60);
    for (let frame = 0; frame < 8; frame++) updateGame(game, idle, 1 / 60);
    updateGame(game, { ...idle, throttle: 1, jump: true }, 1 / 60);
    assert.equal(game.pulseEvents.at(-1).hit, true);
    assert.deepEqual(game.awardEvents, x === 0 ? [{ type: 'shot', points: 10 }] : []);
    for (let frame = 0; frame < 30; frame++) updateGame(game, idle, 1 / 60);
    assert.equal(game.awardEvents.filter((event) => event.type === 'shot').length, x === 0 ? 1 : 0);
  }
});

test('a fast boosted rear impact still demolishes the opposing car', () => {
  const game = createGame(1);
  game.phase = 'playing';
  game.ball.body.position.set(40, FIELD.ballRadius, 40);
  game.blue.body.position.set(0, FIELD.carBodyRadius, 5);
  game.orange.body.position.set(0, FIELD.carBodyRadius, 0);
  game.orange.yaw = 0;
  game.orange.body.quaternion.setFromAxisAngle({ x: 0, y: 1, z: 0 }, 0);
  game.blue.body.velocity.set(0, 0, -25);
  game.orange.body.velocity.set(0, 0, -2);
  for (let frame = 0; frame < 30 && !game.orange.demolished; frame++) {
    updateGame(game, { ...idle, throttle: 1, boost: true }, 1 / 60);
  }
  assert.equal(game.orange.demolished, true);
  assert.equal(game.playerDemolitions, 1);
  assert.equal(game.demolitionEvents.length, 1);
});

test('goalkeeper drill resolves a shot and serves the next one automatically', () => {
  const game = createGame(-1);
  const firstShot = game.defenseShotIndex;
  let frames = 0;
  while (game.defenseShotIndex === firstShot && frames++ < 750) updateGame(game, idle, 1 / 60);
  assert.equal(game.defenseShotIndex, firstShot + 1);
  assert.equal(game.phase, 'playing');
  assert.equal(game.scoreBlue + game.scoreOrange, 1);
});

test('a goal against the goalkeeper counts, while attack training keeps its own score', () => {
  for (const mode of [0, -1, 1]) {
    const game = createGame(mode);
    game.phase = 'playing';
    game.ball.body.position.set(0, FIELD.ballRadius, FIELD.halfLength + FIELD.goalDepth / 2 + 1);
    game.ball.body.velocity.set(0, 0, 5);
    game.ball.body.aabbNeedsUpdate = true;
    updateGame(game, idle, 1 / 60);
    assert.equal(game.scoreOrange, mode === 0 ? 0 : 1);
    assert.equal(game.phase, 'goal');
  }
});

test('a directional second jump pulses the nearby ball while a neutral second jump stays vertical', () => {
  const makeAirborne = () => {
    const game = createGame(0);
    updateGame(game, { ...idle, jump: true }, 1 / 60);
    for (let i = 0; i < 8; i++) updateGame(game, idle, 1 / 60);
    assert.equal(game.blue.jumpsUsed, 1);
    return game;
  };
  const forward = makeAirborne();
  forward.ball.body.position.set(forward.blue.body.position.x, forward.blue.body.position.y, forward.blue.body.position.z - 6);
  forward.ball.body.velocity.set(0, 0, 0);
  updateGame(forward, { ...idle, throttle: 1, jump: true }, 1 / 60);
  assert.equal(forward.blue.jumpsUsed, 2);
  assert.ok(forward.blue.pulseTime > 0);
  assert.equal(forward.pulseEvents.at(-1).hit, true);
  assert.ok(forward.ball.body.velocity.z < -1);
  assert.ok(forward.blue.body.velocity.z > 0);
  assert.ok(forward.soundEvents.some((event) => event.type === 'pulse' && event.hit));

  const behind = makeAirborne();
  behind.ball.body.position.set(behind.blue.body.position.x, behind.blue.body.position.y, behind.blue.body.position.z + 6);
  behind.ball.body.velocity.set(0, 0, 0);
  updateGame(behind, { ...idle, throttle: 1, jump: true }, 1 / 60);
  assert.equal(behind.pulseEvents.at(-1).hit, false);
  assert.ok(Math.abs(behind.ball.body.velocity.z) < 1);

  const neutral = makeAirborne();
  updateGame(neutral, { ...idle, jump: true }, 1 / 60);
  assert.equal(neutral.blue.pulseTime, 0);
  assert.equal(neutral.pulseEvents.length, 0);
  assert.ok(Math.abs(neutral.blue.body.velocity.z) < 1);

  for (let i = 0; i < 180; i++) updateGame(forward, idle, 1 / 60);
  assert.equal(forward.blue.jumpsUsed, 0);
  assert.equal(forward.blue.pulseTime, 0);
});

test('a tied match enters overtime, keeps the pulse, and ends after the golden goal', () => {
  const game = createGame(1);
  game.phase = 'playing';
  game.remaining = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.overtime, true);
  assert.equal(game.phase, 'kickoff');
  for (let i = 0; i < 180; i++) updateGame(game, idle, 1 / 60);
  assert.equal(game.phase, 'playing');
  updateGame(game, { ...idle, jump: true }, 1 / 60);
  for (let i = 0; i < 8; i++) updateGame(game, idle, 1 / 60);
  updateGame(game, { ...idle, throttle: 1, jump: true }, 1 / 60);
  assert.ok(game.blue.pulseTime > 0);
  game.ball.body.position.set(0, FIELD.ballRadius, -FIELD.halfLength - FIELD.goalDepth / 2 - 1);
  game.ball.body.velocity.set(0, 0, -5);
  game.ball.body.aabbNeedsUpdate = true;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.scoreBlue, 1);
  assert.equal(game.phase, 'goal');
  for (let i = 0; i < 130; i++) updateGame(game, idle, 1 / 60);
  assert.equal(game.phase, 'finished');
});

test('a match with a leader ends at full time without overtime', () => {
  const game = createGame(1);
  game.phase = 'playing';
  game.scoreOrange = 1;
  game.remaining = 1 / 60;
  updateGame(game, idle, 1 / 60);
  assert.equal(game.phase, 'finished');
  assert.equal(game.overtime, false);
});

