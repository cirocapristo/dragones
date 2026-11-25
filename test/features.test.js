import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createGame, serveTrainingPass, serveDefenseShot, updateGame } from '../src/game.js';
import { readGamepad, formatKey } from '../src/controls.js';
import { createReplayRecorder } from '../src/replay.js';
import { BOOST_STYLES, CARS, COIN_BOX_CHANCE, COLOR_PAIRS, GOAL_STYLES, LEVEL_REWARDS, SHOP_ITEMS, WHEEL_STYLES,
  addExperience, awardBoxes, availableBoxRewards, buyShopItem, claimHatTrickReward, isBoostStyleUnlocked,
  isColorUnlocked, isDecalUnlocked, isGoalStyleUnlocked, isUnlocked, isWheelUnlocked, openBox,
  levelProgress, loadProfile, saveProfile } from '../src/missions.js';
import { createGameAudio } from '../src/audio.js';

test('training difficulty changes speed and practice cycles through three passes', () => {
  const easy = createGame(0, { trainingDifficulty: 'easy' });
  const hard = createGame(0, { trainingDifficulty: 'hard' });
  const names = [];
  for (let i = 0; i < 3; i++) {
    serveTrainingPass(easy);
    names.push(easy.trainingShotName);
  }
  serveTrainingPass(hard);
  assert.equal(new Set(names).size, 3);
  assert.ok(hard.ball.vz > easy.ball.vz);
});

test('aerial drills reach the player above ground level', () => {
  const idle = { throttle: 0, steer: 0, boost: false, drift: false, jump: false };
  const attack = createGame(0, { trainingDifficulty: 'easy' });
  serveTrainingPass(attack);
  serveTrainingPass(attack);
  for (let i = 0; i < 150 && attack.ball.z < -71; i++) updateGame(attack, idle, 1 / 60);
  assert.ok(attack.ball.y > 1.3);
  const defense = createGame(-1, { trainingDifficulty: 'normal' });
  serveDefenseShot(defense);
  serveDefenseShot(defense);
  for (let i = 0; i < 150 && defense.ball.z < 142; i++) updateGame(defense, idle, 1 / 60);
  assert.ok(defense.ball.y > 1.3);
});

test('gamepad applies deadzone and trigger controls', () => {
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
  buttons[7].value = 0.8;
  buttons[0].pressed = true;
  const pad = { connected: true, axes: [0.1, 0], buttons };
  const input = readGamepad(pad, 0.18);
  assert.equal(input.steer, 0);
  assert.equal(input.throttle, 0.8);
  assert.equal(input.jump, true);
  assert.equal(formatKey('Digit3'), '3');
});

test('replay captures positions and finishes without changing the live objects', () => {
  const replay = createReplayRecorder(30);
  const car = { group: new THREE.Group() };
  const ball = new THREE.Group();
  for (let i = 0; i < 15; i++) {
    car.group.position.x = i;
    ball.position.z = -i;
    replay.capture([car], ball, true);
  }
  assert.equal(replay.start(), true);
  assert.deepEqual(replay.advance(0).cars[0].position, [0, 0, 0]);
  replay.advance(1);
  assert.equal(replay.playing, false);
  assert.equal(car.group.position.x, 14);
});

test('settings survive storage and reject invalid saved values', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const profile = loadProfile();
  profile.settings.cameraFov = 80;
  profile.settings.bindings.jump = 'KeyJ';
  profile.settings.trainingDifficulty = 'hard';
  profile.settings.nightMode = true;
  profile.settings.music = false;
  profile.ritualBest = 7;
  saveProfile(profile);
  const restored = loadProfile();
  assert.equal(restored.settings.cameraFov, 80);
  assert.equal(restored.settings.bindings.jump, 'KeyJ');
  assert.equal(restored.settings.trainingDifficulty, 'hard');
  assert.equal(restored.settings.nightMode, true);
  assert.equal(restored.settings.music, false);
  assert.equal(restored.ritualBest, 7);
  data.set('turbo-arena-progress-v3', JSON.stringify({ ritualBest: -4, settings: { cameraFov: 500, nightMode: 'yes', music: 'no', bindings: { jump: 'F5' } } }));
  const invalid = loadProfile();
  assert.equal(invalid.settings.cameraFov, 68);
  assert.equal(invalid.settings.bindings.jump, 'Space');
  assert.equal(invalid.settings.nightMode, false);
  assert.equal(invalid.settings.music, true);
  assert.equal(invalid.ritualBest, 0);
});

test('the new game starts fresh without importing the previous profile', () => {
  const data = new Map([['turbo-arena-progress-v1', JSON.stringify({ xp: 4000, coins: 9000, boxes: 0 })],
    ['turbo-arena-progress-v2', JSON.stringify({ xp: 5000, coins: 12000, boxes: 0 })]]);
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const profile = loadProfile();
  assert.equal(profile.xp, 0);
  assert.equal(profile.coins, 0);
  assert.equal(profile.boxes, 3);
});

test('experience persists and crosses level thresholds', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const profile = loadProfile();
  assert.deepEqual(levelProgress(profile.xp), { level: 1, current: 0, required: 100, total: 0 });
  addExperience(profile, 85);
  const result = addExperience(profile, 35);
  assert.equal(result.level, 2);
  assert.equal(result.current, 20);
  assert.equal(result.leveledUp, true);
  assert.equal(result.boxesEarned, 1);
  assert.equal(profile.boxes, 4);
  saveProfile(profile);
  assert.equal(loadProfile().xp, 120);
  data.set('turbo-arena-progress-v3', JSON.stringify({ xp: -20 }));
  assert.equal(loadProfile().xp, 0);
});

test('a competitive hat trick awards coins and one box only once per match', () => {
  const profile = { coins: 0, boxes: 0 };
  const match = { training: false, scoreBlue: 2 };
  assert.equal(claimHatTrickReward(profile, match), false);
  match.scoreBlue = 3;
  assert.equal(claimHatTrickReward(profile, match), true);
  assert.deepEqual({ coins: profile.coins, boxes: profile.boxes }, { coins: 300, boxes: 1 });
  match.scoreBlue = 4;
  assert.equal(claimHatTrickReward(profile, match), false);
  const training = { training: true, scoreBlue: 3 };
  assert.equal(claimHatTrickReward(profile, training), false);
  assert.deepEqual({ coins: profile.coins, boxes: profile.boxes }, { coins: 300, boxes: 1 });
});

test('boxes give new cars, colors, wheels and boosts and keep those rewards after reload', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const profile = loadProfile();
  assert.equal(profile.boxes, 3);
  awardBoxes(profile, 1);
  const rewardAt = (group) => {
    const rolls = [0.99, group, 0];
    return openBox(profile, () => rolls.shift());
  };
  const car = rewardAt(0);
  const color = rewardAt(0.2);
  const wheels = rewardAt(0.55);
  const boost = rewardAt(0.85);
  assert.deepEqual([car.category, color.category, wheels.category, boost.category],
    ['cars', 'colors', 'wheels', 'boosts']);
  assert.equal(profile.boxes, 0);
  assert.equal(isUnlocked(profile, car.id), true);
  assert.equal(isColorUnlocked(profile, color.id), true);
  assert.equal(isWheelUnlocked(profile, wheels.id), true);
  assert.equal(isBoostStyleUnlocked(profile, boost.id), true);
  const remaining = availableBoxRewards(profile);
  for (const reward of [car, color, wheels, boost]) {
    assert.equal(remaining.find((group) => group.category === reward.category)?.items
      .some((item) => item.id === reward.id) ?? false, false);
  }
  assert.equal(openBox(profile, () => 0), null);
  profile.selectedCar = car.id;
  profile.selectedColor = color.id;
  profile.selectedWheel = wheels.id;
  profile.selectedBoostStyle = boost.id;
  saveProfile(profile);
  const restored = loadProfile();
  assert.equal(restored.selectedCar, car.id);
  assert.equal(restored.selectedColor, color.id);
  assert.equal(restored.selectedWheel, wheels.id);
  assert.equal(restored.selectedBoostStyle, boost.id);
  assert.equal(restored.boxes, 0);
});

test('exclusive rewards remain in boxes after all levels and missions are complete', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const profile = loadProfile();
  profile.xp = 900;
  profile.goals = 10;
  profile.boost = 10;
  profile.wins = 1;
  profile.doubleJumps = 8;
  profile.demolitions = 1;
  assert.equal(isUnlocked(profile, 'nova'), false);
  assert.equal(isColorUnlocked(profile, 'nebula'), false);
  assert.equal(isWheelUnlocked(profile, 'prism'), false);
  assert.equal(isBoostStyleUnlocked(profile, 'frost'), false);
  const exclusive = availableBoxRewards(profile);
  assert.deepEqual(exclusive.map((group) => group.items.length), [12, 21, 18, 16]);
  profile.boxes = 67;
  for (let i = 0; i < 67; i++) {
    const rolls = [0.99, 0, 0];
    assert.ok(openBox(profile, () => rolls.shift()));
  }
  assert.deepEqual(availableBoxRewards(profile), []);
  assert.equal(isUnlocked(profile, 'nova'), true);
  assert.equal(isColorUnlocked(profile, 'nebula'), true);
  assert.equal(isWheelUnlocked(profile, 'prism'), true);
  assert.equal(isBoostStyleUnlocked(profile, 'frost'), true);
  assert.equal(isUnlocked(profile, 'aurora'), true);
  assert.equal(isColorUnlocked(profile, 'amethyst'), true);
  assert.equal(isWheelUnlocked(profile, 'ruby'), true);
  assert.equal(isBoostStyleUnlocked(profile, 'electric'), true);
  profile.selectedCar = 'nova';
  profile.selectedColor = 'nebula';
  profile.selectedWheel = 'prism';
  profile.selectedBoostStyle = 'frost';
  saveProfile(profile);
  const restored = loadProfile();
  assert.equal(restored.selectedCar, 'nova');
  assert.equal(restored.selectedColor, 'nebula');
  assert.equal(restored.selectedWheel, 'prism');
  assert.equal(restored.selectedBoostStyle, 'frost');
});

test('a complete box collection still pays coins and ignores invalid saved rewards', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const cars = CARS.filter((item) => item.boxOnly).map((item) => item.id);
  const colors = COLOR_PAIRS.filter((item) => item.boxOnly).map((item) => item.id);
  const wheels = WHEEL_STYLES.filter((item) => item.boxOnly).map((item) => item.id);
  const boosts = BOOST_STYLES.filter((item) => item.boxOnly).map((item) => item.id);
  data.set('turbo-arena-progress-v3', JSON.stringify({ xp: 900, goals: 10, boost: 10,
    wins: 1, doubleJumps: 8, demolitions: 1, boxes: 2,
    boxUnlocks: { cars: ['unknown', ...cars, 'nova'], colors: ['bad', ...colors],
      wheels: ['bad', ...wheels], boosts: ['bad', ...boosts] } }));
  const profile = loadProfile();
  assert.deepEqual(profile.boxUnlocks, { cars, colors, wheels, boosts });
  assert.deepEqual(availableBoxRewards(profile), []);
  assert.deepEqual(openBox(profile, () => 0), { category: 'coins', amount: 80, name: '80 monedas' });
  assert.equal(profile.boxes, 1);
  assert.equal(profile.coins, 80);
  saveProfile(profile);
  assert.equal(loadProfile().coins, 80);
});

test('a box can award coins before the collection is complete', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const profile = loadProfile();
  const rolls = [0.2, 0.99];
  assert.deepEqual(openBox(profile, () => rolls.shift()),
    { category: 'coins', amount: 220, name: '220 monedas' });
  assert.equal(profile.boxes, 2);
  assert.equal(profile.coins, 220);
  assert.ok(availableBoxRewards(profile).length > 0);
});

test('coins occupy most of the box roll and cars are rarer than other items', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const profile = loadProfile();
  assert.equal(COIN_BOX_CHANCE, 0.85);
  const coinRolls = [0.8499, 0];
  assert.equal(openBox(profile, () => coinRolls.shift()).category, 'coins');
  const carRolls = [0.85, 0.05, 0];
  assert.equal(openBox(profile, () => carRolls.shift()).category, 'cars');
  const colorRolls = [0.99, 0.2, 0];
  assert.equal(openBox(profile, () => colorRolls.shift()).category, 'colors');
  assert.equal(profile.boxes, 0);
});

test('shop items cost coins, stay exclusive to the shop and survive reload', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const profile = loadProfile();
  assert.equal(profile.coins, 0);
  assert.ok(SHOP_ITEMS.every((item) => item.price >= 9000));
  assert.equal(SHOP_ITEMS.find((item) => item.id === 'dragon').price, 45000);
  assert.ok(availableBoxRewards(profile).every((group) => group.items.every((item) => !item.shopOnly)));
  assert.equal(isUnlocked(profile, 'dragon'), false);
  profile.coins = 44999;
  assert.equal(buyShopItem(profile, 'cars', 'dragon'), false);
  profile.coins = 45000;
  assert.equal(buyShopItem(profile, 'cars', 'dragon'), true);
  assert.equal(profile.coins, 0);
  profile.selectedCar = 'dragon';
  saveProfile(profile);
  assert.equal(loadProfile().selectedCar, 'dragon');
  assert.equal(isUnlocked(profile, 'sovereign'), false);
  assert.equal(buyShopItem(profile, 'cars', 'sovereign'), false);
  profile.coins = 24000;
  assert.equal(buyShopItem(profile, 'cars', 'sovereign'), true);
  assert.equal(profile.coins, 0);
  assert.equal(buyShopItem(profile, 'cars', 'sovereign'), false);
  assert.equal(isUnlocked(profile, 'sovereign'), true);
  profile.selectedCar = 'sovereign';
  saveProfile(profile);
  const restored = loadProfile();
  assert.equal(restored.selectedCar, 'sovereign');
  assert.deepEqual(restored.shopUnlocks.cars, ['dragon', 'sovereign']);
  assert.equal(restored.coins, 0);
  data.set('turbo-arena-progress-v3', JSON.stringify({ coins: -1,
    shopUnlocks: { cars: ['unknown', 'sovereign', 'sovereign'], colors: ['royal'] } }));
  const validated = loadProfile();
  assert.equal(validated.coins, 0);
  assert.deepEqual(validated.shopUnlocks.cars, ['sovereign']);
  assert.equal(isColorUnlocked(validated, 'royal'), true);
});

test('the exclusive decal and dragon boost can only be equipped after purchase', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const profile = loadProfile();
  assert.equal(isDecalUnlocked(profile, 'scales'), false);
  assert.equal(isBoostStyleUnlocked(profile, 'dragonfire'), false);
  assert.equal(buyShopItem(profile, 'decals', 'scales'), false);
  profile.coins = 34500;
  assert.equal(buyShopItem(profile, 'decals', 'scales'), true);
  assert.equal(buyShopItem(profile, 'boosts', 'dragonfire'), true);
  assert.equal(profile.coins, 0);
  profile.selectedDecal = 'scales';
  profile.selectedBoostStyle = 'dragonfire';
  saveProfile(profile);
  const restored = loadProfile();
  assert.equal(restored.selectedDecal, 'scales');
  assert.equal(restored.selectedBoostStyle, 'dragonfire');
  assert.equal(restored.shopUnlocks.decals.includes('scales'), true);
  data.set('turbo-arena-progress-v3', JSON.stringify({ selectedDecal: 'scales' }));
  assert.equal(loadProfile().selectedDecal, 'none');
});

test('shop goal animations require purchase and the equipped choice survives reload', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const profile = loadProfile();
  assert.deepEqual(GOAL_STYLES.map((style) => style.id), ['standard', 'crown', 'portal', 'firestorm', 'supernova']);
  assert.equal(isGoalStyleUnlocked(profile, 'standard'), true);
  assert.equal(isGoalStyleUnlocked(profile, 'portal'), false);
  assert.equal(buyShopItem(profile, 'goals', 'portal'), false);
  assert.ok(availableBoxRewards(profile).every((group) => group.category !== 'goals'));
  profile.coins = 27500;
  assert.equal(buyShopItem(profile, 'goals', 'portal'), true);
  assert.equal(profile.coins, 0);
  assert.equal(buyShopItem(profile, 'goals', 'portal'), false);
  profile.selectedGoalStyle = 'portal';
  saveProfile(profile);
  const restored = loadProfile();
  assert.equal(restored.selectedGoalStyle, 'portal');
  assert.deepEqual(restored.shopUnlocks.goals, ['portal']);
  data.set('turbo-arena-progress-v3', JSON.stringify({ selectedGoalStyle: 'firestorm',
    shopUnlocks: { goals: ['invalid', 'portal', 'portal'] } }));
  const validated = loadProfile();
  assert.equal(validated.selectedGoalStyle, 'standard');
  assert.deepEqual(validated.shopUnlocks.goals, ['portal']);
});

test('new exclusive cosmetics and Supernova require purchase and persist when equipped', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  const profile = loadProfile();
  const additions = [['decals', 'astral'], ['boosts', 'eclipse-boost'], ['wheels', 'orbit'], ['goals', 'supernova']];
  for (const [category, id] of additions) {
    const item = SHOP_ITEMS.find((entry) => entry.category === category && entry.id === id);
    assert.ok(item.price >= 28500);
    profile.coins = item.price - 1;
    assert.equal(buyShopItem(profile, category, id), false);
    profile.coins++;
    assert.equal(buyShopItem(profile, category, id), true);
    assert.equal(profile.coins, 0);
  }
  profile.selectedDecal = 'astral';
  profile.selectedBoostStyle = 'eclipse-boost';
  profile.selectedWheel = 'orbit';
  profile.selectedGoalStyle = 'supernova';
  saveProfile(profile);
  const restored = loadProfile();
  assert.equal(restored.selectedDecal, 'astral');
  assert.equal(restored.selectedBoostStyle, 'eclipse-boost');
  assert.equal(restored.selectedWheel, 'orbit');
  assert.equal(restored.selectedGoalStyle, 'supernova');
});

test('level cosmetics unlock at their levels and locked saved choices are rejected', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  data.set('turbo-arena-progress-v3', JSON.stringify({ xp: 0, selectedColor: 'gold',
    selectedWheel: 'neon', selectedBoostStyle: 'violet' }));
  const locked = loadProfile();
  assert.equal(locked.selectedColor, 'blue');
  assert.equal(locked.selectedWheel, 'standard');
  assert.equal(locked.selectedBoostStyle, 'standard');
  assert.equal(isColorUnlocked({ xp: 100 }, 'gold'), true);
  assert.equal(isWheelUnlocked({ xp: 199 }, 'neon'), false);
  assert.equal(isWheelUnlocked({ xp: 200 }, 'neon'), true);
  assert.equal(isBoostStyleUnlocked({ xp: 300 }, 'violet'), true);
  data.set('turbo-arena-progress-v3', JSON.stringify({ xp: 300, selectedColor: 'gold',
    selectedWheel: 'neon', selectedBoostStyle: 'violet' }));
  const unlocked = loadProfile();
  assert.equal(unlocked.selectedColor, 'gold');
  assert.equal(unlocked.selectedWheel, 'neon');
  assert.equal(unlocked.selectedBoostStyle, 'violet');
  assert.deepEqual(LEVEL_REWARDS.map((reward) => reward.level), [2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(isColorUnlocked({ xp: 399 }, 'graphite'), false);
  assert.equal(isColorUnlocked({ xp: 400 }, 'graphite'), true);
  assert.equal(isWheelUnlocked({ xp: 499 }, 'gold'), false);
  assert.equal(isWheelUnlocked({ xp: 500 }, 'gold'), true);
  assert.equal(isBoostStyleUnlocked({ xp: 599 }, 'ember'), false);
  assert.equal(isBoostStyleUnlocked({ xp: 600 }, 'ember'), true);
  assert.equal(isColorUnlocked({ xp: 699 }, 'ice'), false);
  assert.equal(isColorUnlocked({ xp: 700 }, 'ice'), true);
  assert.equal(isWheelUnlocked({ xp: 799 }, 'magenta'), false);
  assert.equal(isWheelUnlocked({ xp: 800 }, 'magenta'), true);
  assert.equal(isBoostStyleUnlocked({ xp: 899 }, 'emerald'), false);
  assert.equal(isBoostStyleUnlocked({ xp: 900 }, 'emerald'), true);
  data.set('turbo-arena-progress-v3', JSON.stringify({ xp: 900, selectedColor: 'ice',
    selectedWheel: 'magenta', selectedBoostStyle: 'emerald' }));
  const topLevel = loadProfile();
  assert.equal(levelProgress(topLevel.xp).level, 10);
  assert.equal(topLevel.selectedColor, 'ice');
  assert.equal(topLevel.selectedWheel, 'magenta');
  assert.equal(topLevel.selectedBoostStyle, 'emerald');
});

test('sound functions remain safe when audio is unavailable', () => {
  const audio = createGameAudio(true);
  audio.unlock();
  audio.update(20, true, false, true);
  audio.playGoal();
  audio.playHit();
  audio.setEnabled(false);
});

test('sound starts an engine and schedules goal tones after activation', () => {
  let started = 0;
  const parameter = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ gain: parameter(), frequency: parameter(), connect() {}, disconnect() {},
    start() { started++; }, stop() {}, addEventListener() {} });
  globalThis.AudioContext = class {
    state = 'running';
    currentTime = 1;
    destination = {};
    createGain() { return node(); }
    createOscillator() { return node(); }
  };
  try {
    const audio = createGameAudio(true);
    audio.unlock();
    audio.update(20, true, false, true);
    audio.playGoal();
    assert.equal(started, 6);
    audio.playPulse(true);
    assert.equal(started, 8);
    audio.update(0, false, false, false, 'menu');
    assert.ok(started > 8);
    const withMusic = started;
    audio.setMusicEnabled(false);
    audio.update(0, false, false, false, 'match');
    assert.equal(started, withMusic);
    audio.setMusicEnabled(true);
    audio.update(0, false, false, false, 'match');
    assert.ok(started > withMusic);
  } finally {
    delete globalThis.AudioContext;
  }
});
