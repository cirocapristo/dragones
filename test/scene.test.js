import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { clearSkidMarks, createCar, createChargedBallEffect, createCollisionEffects, createGoalCelebration, createPulseEffect, createResonanceRings, createRitualGate, createSkidMarks,
  triggerResonanceRing, updateResonanceRings,
  triggerChargedBallEffect, triggerGoalCelebration, updateChargedBallEffect, updateGoalCelebration,
  triggerCollisionEffect, triggerPulseEffect, updateCollisionEffects, updatePulseEffect,
  updateSkidMarks } from '../src/scene.js';

test('skid marks are left by both rear wheels and removed on restart', () => {
  const scene = new THREE.Scene();
  const car = createCar(scene, 0x1fa8d9);
  const marks = createSkidMarks(scene);
  const state = { x: 0, z: 0, yaw: 0, body: { velocity: { x: 0, z: -12 } } };
  updateSkidMarks(marks, car, state, false, 1 / 60);
  car.group.position.z = -1.6;
  state.z = -1.6;
  updateSkidMarks(marks, car, state, true, 1 / 60);
  assert.equal(marks.marks.filter((mark) => mark.life > 0).length, 2);
  clearSkidMarks(marks);
  assert.ok(marks.marks.every((mark) => mark.life === 0));
  assert.equal(marks.hasLiveMarks, false);
});

test('the magnetic pulse draws a beam on hit and clears after its animation', () => {
  const effect = createPulseEffect(new THREE.Scene());
  triggerPulseEffect(effect, { x: 0, y: 2, z: 0, ballX: 0, ballY: 2, ballZ: -6, hit: true }, 0xff5a32);
  assert.equal(effect.sphere.visible, true);
  assert.equal(effect.beam.visible, true);
  assert.equal(effect.sphere.material.color.getHex(), 0xff5a32);
  updatePulseEffect(effect, 0.5);
  assert.equal(effect.sphere.visible, false);
  assert.equal(effect.beam.visible, false);
});

test('charged ball rings and trail follow the ball and disappear when charge ends', () => {
  const effect = createChargedBallEffect(new THREE.Scene());
  triggerChargedBallEffect(effect, 0xff7844);
  const ball = { x: 5, y: 2, z: -8, vx: 10, vz: -12 };
  updateChargedBallEffect(effect, ball, 3, 1 / 30);
  assert.equal(effect.group.visible, true);
  assert.equal(effect.trail.visible, true);
  assert.equal(effect.group.position.x, 5);
  assert.ok(effect.particles.some((particle) => particle.life > 0));
  updateChargedBallEffect(effect, ball, 0, 1 / 30);
  assert.equal(effect.group.visible, false);
  assert.equal(effect.trail.visible, false);
});

test('resonance rings have team colors and flash when crossed', () => {
  const visuals = createResonanceRings(new THREE.Scene());
  assert.equal(visuals.rings.length, 2);
  visuals.setColors(0x24bfff, 0xff8844);
  assert.equal(visuals.rings[0].outer.material.color.getHex(), 0x24bfff);
  assert.equal(visuals.rings[1].outer.material.color.getHex(), 0xff8844);
  triggerResonanceRing(visuals, 'blue');
  updateResonanceRings(visuals, 0.1);
  assert.ok(visuals.rings[0].flash > 0);
  assert.equal(visuals.rings[1].flash, 0);
});

test('ritual gate follows its target and stays separate from match rings', () => {
  const gate = createRitualGate(new THREE.Scene());
  assert.equal(gate.group.visible, false);
  gate.setTarget({ x: 6, y: 5, z: -42 });
  gate.group.visible = true;
  gate.trigger();
  gate.update(0.1);
  assert.deepEqual(gate.group.position.toArray(), [6, 5, -42]);
  assert.ok(gate.group.children[0].scale.x > 1);
});

test('an orbital goal creates a larger celebration than a regular goal', () => {
  const normal = createGoalCelebration(new THREE.Scene());
  const orbital = createGoalCelebration(new THREE.Scene());
  triggerGoalCelebration(normal, 'blue', 0x55bbff);
  triggerGoalCelebration(orbital, 'blue', 0x55bbff, true);
  assert.ok(orbital.ringDuration > normal.ringDuration);
  assert.ok(orbital.particles[0].velocity.length() > normal.particles[0].velocity.length());
});

test('purchased goal celebrations use distinct animations', () => {
  const scene = new THREE.Scene();
  const effect = createGoalCelebration(scene);
  const colors = [];
  for (const style of ['crown', 'portal', 'firestorm', 'supernova']) {
    triggerGoalCelebration(effect, 'blue', 0x55bbff, false, style);
    assert.equal(effect.style, style);
    assert.equal(effect.secondaryRing.visible, true);
    colors.push(effect.ring.material.color.getHex());
    updateGoalCelebration(effect, 1 / 30);
    assert.ok(effect.mesh.visible);
  }
  assert.equal(new Set(colors).size, 4);
  triggerGoalCelebration(effect, 'blue', 0x55bbff, true, 'portal');
  assert.equal(effect.orbital, true);
  assert.equal(effect.style, 'portal');
});

test('car collision sparks fade out after a brief impact', () => {
  const effect = createCollisionEffects(new THREE.Scene());
  triggerCollisionEffect(effect, { x: 1, y: 2, z: 3, strength: 0.8 });
  assert.equal(effect.mesh.visible, true);
  assert.equal(effect.particles.filter((particle) => particle.life > 0).length, 10);
  updateCollisionEffects(effect, 0.5);
  assert.equal(effect.mesh.visible, false);
});

test('wheel hubs have their own customizable material', () => {
  const car = createCar(new THREE.Scene(), 0x1fa8d9, false, 'sport');
  assert.equal(car.wheels[0].children[0].material, car.rimMaterial);
  assert.equal(car.wheelPivots.length, 4);
  assert.equal(car.wheelPivots[0].children[0], car.wheels[0]);
  assert.ok(car.wheelPivots[0].position.z < 0);
  assert.ok(car.wheelPivots[1].position.z > 0);
  assert.ok(car.rearLampMaterial.emissiveIntensity > 0);
  car.rimMaterial.color.setHex(0x5eeaff);
  assert.equal(car.wheels[3].children[0].material.color.getHex(), 0x5eeaff);
});

test('cars include headlights that can be lit for night matches', () => {
  const car = createCar(new THREE.Scene(), 0x1fa8d9);
  assert.equal(car.headlightBeams.children.length, 2);
  assert.equal(car.headlightBeams.visible, false);
  assert.equal(car.group.getObjectByName('headlight-beams'), car.headlightBeams);
  car.headlightBeams.visible = true;
  car.headlightMaterial.emissiveIntensity = 3;
  assert.equal(car.headlightBeams.visible, true);
  assert.equal(car.headlightMaterial.emissiveIntensity, 3);
});

test('exclusive scales and the two-tone boost have visible car geometry', () => {
  const car = createCar(new THREE.Scene(), 0x1fa8d9, false, 'sport');
  assert.equal(car.decalScales.children.length, 15);
  car.decalScales.visible = true;
  assert.equal(car.decalScales.visible, true);
  car.boostMaterial.color.setHex(0xff572e);
  car.boostCoreMaterial.color.setHex(0x79e9ff);
  assert.notEqual(car.boostMaterial.color.getHex(), car.boostCoreMaterial.color.getHex());
});

test('the astral seal has distinct hood geometry', () => {
  const car = createCar(new THREE.Scene(), 0x1fa8d9, false, 'sport');
  assert.equal(car.decalAstral.children.length, 8);
  car.decalAstral.visible = true;
  assert.equal(car.decalAstral.visible, true);
});

test('the Dragon Imperial has a distinct winged body and keeps full wheel details', () => {
  const scene = new THREE.Scene();
  const sport = createCar(scene, 0xc52832, false, 'sport');
  const dragon = createCar(scene, 0xc52832, false, 'dragon');
  const bodyWidth = (car) => {
    const bounds = new THREE.Box3().setFromObject(car.bodyGroup);
    return bounds.max.x - bounds.min.x;
  };
  assert.ok(bodyWidth(dragon) > bodyWidth(sport) + 0.5);
  assert.ok(dragon.bodyGroup.children.filter((mesh) => mesh.geometry?.type === 'ConeGeometry').length >= 5);
  assert.equal(dragon.wheels.length, 4);
  assert.ok(dragon.wheels.every((wheel) => wheel.children[0]?.material === dragon.rimMaterial));
});

test('the Leviathan box car has its own fins and crest', () => {
  const car = createCar(new THREE.Scene(), 0x277c91, false, 'leviathan');
  assert.ok(car.bodyGroup.children.filter((part) => part.geometry?.type === 'ConeGeometry').length >= 3);
  assert.equal(car.wheels.length, 4);
});
