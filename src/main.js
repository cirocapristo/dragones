import * as THREE from 'three';
import { activatePower, createGame, resetTrainingBall, serveTrainingPass, serveDefenseShot,
  updateGame, FIELD, POWERS, RITUAL_TARGETS } from './game.js';
import { BOOST_STYLES, CARS, COLOR_PAIRS, DECAL_STYLES, DEFAULT_BINDINGS, FINISH_STYLES, GOAL_STYLES, LEVEL_REWARDS, MISSIONS, SHOP_ITEMS, WHEEL_STYLES,
  addExperience, awardBoxes, availableBoxRewards, buyShopItem, claimHatTrickReward, isBindableCode, isBoostStyleUnlocked,
  isColorUnlocked, isDecalUnlocked, isGoalStyleUnlocked, isUnlocked, openBox,
  isWheelUnlocked, levelProgress, loadProfile, saveProfile } from './missions.js';
import { formatKey, readGamepad } from './controls.js';
import { createGameAudio } from './audio.js';
import { createReplayRecorder } from './replay.js';
import { createArena, createCar, createBall, createResonanceRings, triggerResonanceRing, updateResonanceRings,
  createRitualGate,
  createBoostTrail, updateBoostTrail,
  createDriftSparks, updateDriftSparks, createSkidMarks, updateSkidMarks, clearSkidMarks,
  createPulseEffect, triggerPulseEffect, updatePulseEffect,
  createChargedBallEffect, triggerChargedBallEffect, updateChargedBallEffect,
  createCollisionEffects, triggerCollisionEffect, updateCollisionEffects,
  createBoostPadVisuals, updateBoostPadVisuals, createDemolitionEffects,
  triggerDemolitionEffect, updateDemolitionEffects, createGoalCelebration,
  triggerGoalCelebration, updateGoalCelebration } from './scene.js';
import './style.css';

const container = document.querySelector('#game');
const arenaShell = document.querySelector('.arena-shell');
const main = document.querySelector('main');
const scoreboard = document.querySelector('.scoreboard');
const blueScore = document.querySelector('#blue-score');
const orangeScore = document.querySelector('#orange-score');
const timeLabel = document.querySelector('#time');
const status = document.querySelector('#status');
const chargedBallIndicator = document.querySelector('#charged-ball-indicator');
const unlockNotice = document.querySelector('#unlock-notice');
const xpNotice = document.querySelector('#xp-notice');
const hatTrickBadge = document.querySelector('#hat-trick-badge');
const ritualHud = document.querySelector('#ritual-hud');
const powerButton = document.querySelector('#power-button');
const powerActiveHud = document.querySelector('#power-active');
const ritualBestLabel = document.querySelector('#ritual-best');
const matchSummary = document.querySelector('#match-summary');
const levelHudName = document.querySelector('#level-hud-name');
const levelHudPoints = document.querySelector('#level-hud-points');
const levelHudFill = document.querySelector('#level-hud-fill');
const menuLevelName = document.querySelector('#menu-level-name');
const menuLevelPoints = document.querySelector('#menu-level-points');
const menuLevelFill = document.querySelector('#menu-level-fill');
const nextLevelReward = document.querySelector('#next-level-reward');
const boxPanel = document.querySelector('#box-panel');
const boxCount = document.querySelector('#box-count');
const openBoxButton = document.querySelector('#open-box-button');
const boxResult = document.querySelector('#box-result');
const coinBalance = document.querySelector('#coin-balance');
const shopItems = document.querySelector('#shop-items');
const shopResult = document.querySelector('#shop-result');
const boostFill = document.querySelector('#boost-fill');
const boostNumber = document.querySelector('#boost-number');
const boostPickup = document.querySelector('#boost-pickup');
const pulseIndicator = document.querySelector('#pulse-indicator');
const p2PulseIndicator = document.querySelector('#p2-pulse-indicator');
const p2BoostFill = document.querySelector('#p2-boost-fill');
const p2BoostNumber = document.querySelector('#p2-boost-number');
const cameraLabel = document.querySelector('#camera-mode');
const firstPersonButton = document.querySelector('#first-person-button');
const ballCameraButton = document.querySelector('#ball-camera-button');
const driftButton = document.querySelector('#drift-button');
const pauseButton = document.querySelector('#pause-button');
const menuButton = document.querySelector('#menu-button');
const audioToggleButton = document.querySelector('#audio-toggle-button');
const trainingPassButton = document.querySelector('#training-pass-button');
const replaySkipButton = document.querySelector('#replay-skip-button');
const finishedActions = document.querySelector('#finished-actions');
const playAgainButton = document.querySelector('#play-again-button');
const finishedMenuButton = document.querySelector('#finished-menu-button');
const startScreen = document.querySelector('#start-screen');
const garageScreen = document.querySelector('#garage-screen');
const garageButton = document.querySelector('#garage-button');
const garageCloseButton = document.querySelector('#garage-close-button');
const garageShowcase = document.querySelector('#garage-showcase');
const garageControls = document.querySelector('#garage-controls');
const startSide = document.querySelector('.start-side');
const startArt = document.querySelector('.start-art');
const progressPanel = document.querySelector('.progress-panel');
const playButton = document.querySelector('#play-button');
const startHint = document.querySelector('.start-hint');
const settingsOpenButton = document.querySelector('#settings-open-button');
const settingsCloseButton = document.querySelector('#settings-close-button');
const settingsPanel = document.querySelector('#settings-panel');
const bindingHint = document.querySelector('#binding-hint');
const previewContainer = document.querySelector('#car-preview');
const previewCarName = document.querySelector('#preview-car-name');
const rivalGoalColor = document.querySelector('#rival-goal-color');
const radar = document.querySelector('#radar');
const radarContext = radar.getContext('2d');
for (const car of CARS) {
  if (document.querySelector(`[data-car="${car.id}"]`)) continue;
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.car = car.id;
  button.setAttribute('aria-pressed', 'false');
  const icon = document.createElement('i');
  const name = document.createElement('strong');
  name.textContent = car.name;
  const hint = document.createElement('small');
  hint.textContent = car.boxOnly ? 'Solo en cajas' : car.shopOnly ? 'Solo en tienda' : 'Bloqueado';
  button.append(icon, name, hint);
  document.querySelector('.garage-picker').append(button);
}
for (const color of COLOR_PAIRS) {
  if (document.querySelector(`[data-color="${color.id}"]`)) continue;
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.color = color.id;
  button.style.background = `#${color.player.toString(16).padStart(6, '0')}`;
  button.setAttribute('aria-label', color.name);
  button.setAttribute('aria-pressed', 'false');
  document.querySelector('.color-picker').append(button);
}
for (const [items, attribute, group] of [
  [WHEEL_STYLES, 'wheel', 'Llantas del coche'],
  [BOOST_STYLES, 'boost-style', 'Efecto del turbo'],
]) {
  const picker = document.querySelector(`[aria-label="${group}"]`);
  for (const item of items) {
    if (document.querySelector(`[data-${attribute}="${item.id}"]`)) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset[attribute === 'wheel' ? 'wheel' : 'boostStyle'] = item.id;
    button.textContent = item.name;
    button.setAttribute('aria-pressed', 'false');
    picker.append(button);
  }
}
for (const decal of DECAL_STYLES) {
  if (document.querySelector(`[data-decal="${decal.id}"]`)) continue;
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.decal = decal.id;
  button.textContent = decal.name;
  button.setAttribute('aria-pressed', 'false');
  document.querySelector('[aria-label="Vinilo del coche"]').append(button);
}
for (const style of GOAL_STYLES) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.goalStyle = style.id;
  button.textContent = style.name;
  button.setAttribute('aria-pressed', 'false');
  document.querySelector('.goal-picker').append(button);
}
const modeButtons = [...document.querySelectorAll('[data-team-size]')];
const carButtons = [...document.querySelectorAll('[data-car]')];
const colorButtons = [...document.querySelectorAll('[data-color]')];
const wheelButtons = [...document.querySelectorAll('[data-wheel]')];
const boostStyleButtons = [...document.querySelectorAll('[data-boost-style]')];
const finishButtons = [...document.querySelectorAll('[data-finish]')];
const decalButtons = [...document.querySelectorAll('[data-decal]')];
const goalStyleButtons = [...document.querySelectorAll('[data-goal-style]')];
garageControls.prepend(...progressPanel.querySelectorAll('.garage-heading, .garage-picker, .color-picker, .cosmetic-options'));
const missionRows = [...document.querySelectorAll('[data-mission]')];
const settingInputs = [...document.querySelectorAll('[data-setting]')];
const bindButtons = [...document.querySelectorAll('[data-bind]')];
const profile = loadProfile();
const settings = profile.settings;
ritualBestLabel.textContent = `Mejor ritual: ${profile.ritualBest} aros`;
const audio = createGameAudio(settings.sound);
audio.setMusicEnabled(settings.music);
startScreen.addEventListener('pointerdown', () => audio.unlock());
let chosenColors = COLOR_PAIRS.find((pair) => pair.id === profile.selectedColor);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.1, 650);
const camera2 = new THREE.PerspectiveCamera(68, 8 / 9, 0.1, 650);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const skylight = new THREE.HemisphereLight(0xd7ecff, 0x29463f, 2);
scene.add(skylight);
const sunlight = new THREE.DirectionalLight(0xfff0d4, 2.8);
sunlight.position.set(-22, 42, 18);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(1024, 1024);
sunlight.shadow.camera.left = -220;
sunlight.shadow.camera.right = 220;
sunlight.shadow.camera.top = 280;
sunlight.shadow.camera.bottom = -280;
sunlight.shadow.camera.near = 1;
sunlight.shadow.camera.far = 360;
sunlight.shadow.normalBias = 0.02;
scene.add(sunlight);

const floodlights = [];
for (const x of [-FIELD.halfWidth * 0.78, FIELD.halfWidth * 0.78]) {
  for (const z of [-FIELD.halfLength * 0.7, FIELD.halfLength * 0.7]) {
    const color = z < 0 ? 0xffcf9d : 0xa8dcff;
    const light = new THREE.PointLight(color, 0, 170, 2);
    light.position.set(x, 33, z);
    const fixture = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8),
      new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    fixture.position.copy(light.position);
    fixture.visible = false;
    scene.add(light, fixture);
    floodlights.push({ light, fixture });
  }
}

const arenaAppearance = createArena(scene);
const playerModels = Object.fromEntries(CARS.map((car) => [car.id, createCar(scene, car.color, false, car.id)]));
let blueCar = playerModels[profile.selectedCar];
const orangeCar = createCar(scene, 0xf39436);
const blueModels = [blueCar, createCar(scene, 0x56b8ee), createCar(scene, 0x56b8ee)];
const orangeModels = [orangeCar, createCar(scene, 0xffaf5b), createCar(scene, 0xffaf5b)];
for (const model of [...blueModels.slice(1), ...orangeModels.slice(1)]) model.group.visible = false;
for (const car of CARS) if (car.id !== profile.selectedCar) playerModels[car.id].group.visible = false;

function applyLighting() {
  const night = settings.nightMode;
  skylight.color.setHex(night ? 0x98baf0 : 0xd7ecff);
  skylight.groundColor.setHex(night ? 0x142335 : 0x29463f);
  skylight.intensity = night ? 0.78 : 2;
  sunlight.color.setHex(night ? 0x8bb8ff : 0xfff0d4);
  sunlight.intensity = night ? 0.6 : 2.8;
  renderer.toneMappingExposure = night ? 1.2 : 1.35;
  arenaAppearance.setNightMode(night);
  arenaShell.classList.toggle('night-mode', night);
  for (const { light, fixture } of floodlights) {
    light.intensity = night ? 900 : 0;
    fixture.visible = night;
  }
  for (const model of [...Object.values(playerModels), ...blueModels.slice(1), ...orangeModels]) {
    model.headlightMaterial.emissiveIntensity = night ? 3 : 0.7;
    model.headlightBeams.visible = night;
  }
}
const previewScene = new THREE.Scene();
previewScene.add(new THREE.HemisphereLight(0xd9f4ff, 0x284252, 2.3));
const previewLight = new THREE.DirectionalLight(0xffffff, 3);
previewLight.position.set(-3, 8, -5);
previewScene.add(previewLight);
const previewRimLight = new THREE.PointLight(0x4bbdff, 16, 20);
previewRimLight.position.set(3, 3, 3);
previewScene.add(previewRimLight);
const previewPlatform = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.8, 0.14, 48),
  new THREE.MeshStandardMaterial({ color: 0x16384d, metalness: 0.65, roughness: 0.35 }));
previewPlatform.position.y = -0.14;
previewScene.add(previewPlatform);
const previewCamera = new THREE.PerspectiveCamera(42, 2, 0.1, 50);
previewCamera.position.set(4.8, 3.3, -5.8);
previewCamera.lookAt(0, 0.9, 0);
const previewRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1));
previewRenderer.outputColorSpace = THREE.SRGBColorSpace;
previewRenderer.toneMapping = THREE.ACESFilmicToneMapping;
previewRenderer.toneMappingExposure = 1.35;
previewContainer.appendChild(previewRenderer.domElement);
let previewCar;
function resizePreview() {
  const width = previewContainer.clientWidth;
  const height = previewContainer.clientHeight;
  if (!width || !height) return;
  previewCamera.aspect = width / height;
  previewCamera.updateProjectionMatrix();
  previewRenderer.setSize(width, height, false);
}
new ResizeObserver(resizePreview).observe(previewContainer);
resizePreview();
const ballMesh = createBall(scene);
const chargedBallEffect = createChargedBallEffect(scene);
const resonanceRings = createResonanceRings(scene);
const ritualGate = createRitualGate(scene);
const blueTrail = createBoostTrail(scene, 0x5cdcff);
const orangeTrail = createBoostTrail(scene, 0xffae66);
const driftSparks = createDriftSparks(scene);
const skidMarks = createSkidMarks(scene);
const pulseEffect = createPulseEffect(scene);
const p2PulseEffect = createPulseEffect(scene);
const collisionEffects = createCollisionEffects(scene);
let selectedTeamSize = 1;
let game = createGame(selectedTeamSize, settings);
let paused = false;
let menuOpen = true;
let garageOpen = false;
let menuBackdropDirty = true;
const padVisuals = createBoostPadVisuals(scene, game.pads);
const demolitionEffects = createDemolitionEffects(scene);
const goalCelebration = createGoalCelebration(scene);
const replayRecorder = createReplayRecorder();
const replayCameraPosition = new THREE.Vector3();
const replayCameraQuaternion = new THREE.Quaternion();
let replayCaptureAccumulator = 0;
let goalReplayStarted = false;
let heardBoostCount = 0;
let handledDefenseOutcome = false;
let goalCelebrated = false;
let ballCamera = false;
let firstPerson = false;
let queuedJumps = 0;
let queuedJumpsP2 = 0;
let recordedGoals = 0;
let recordedBoost = 0;
let recordedDoubleJumps = 0;
let recordedDemolitions = 0;
let recordedResult = false;
let unlockNoticeTimer = 0;
let xpNoticeTimer = 0;
let hatTrickBadgeTimer = 0;
let matchStats = { goals: 0, shots: 0, saves: 0, rams: 0, xp: 0 };
let settingsOpen = false;
let pendingBinding = null;
let gamepadPrevious = readGamepad(null);
let gamepadPreviousP2 = readGamepad(null);
camera.position.set(0, 5.5, FIELD.halfLength / 2 + 9);
camera.lookAt(0, 1.3, FIELD.halfLength / 2 - 6);

const keys = new Set();
const secondPlayerKeys = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Enter', 'ShiftRight', 'ControlRight']);
const playerOneBinding = (action) => game.localMultiplayer && secondPlayerKeys.has(settings.bindings[action])
  ? DEFAULT_BINDINGS[action] : settings.bindings[action];
let driftHeld = false;
driftButton.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  driftHeld = true;
  driftButton.setPointerCapture(event.pointerId);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  driftButton.addEventListener(type, () => { driftHeld = false; });
}
window.addEventListener('keydown', (event) => {
  const code = event.code;
  if (pendingBinding) {
    event.preventDefault();
    if (code === 'Escape') {
      pendingBinding = null;
      bindingHint.textContent = 'Cambio cancelado.';
    } else if (isBindableCode(code)) {
      const previous = settings.bindings[pendingBinding];
      const duplicate = Object.keys(settings.bindings).find((action) => action !== pendingBinding && settings.bindings[action] === code);
      if (duplicate) settings.bindings[duplicate] = previous;
      settings.bindings[pendingBinding] = code;
      pendingBinding = null;
      bindingHint.textContent = 'Tecla guardada.';
      saveProfile(profile);
    } else bindingHint.textContent = 'Usa letras, números, flechas, espacio, Mayús o Ctrl.';
    refreshBindingButtons();
    return;
  }
  if (settingsOpen) {
    if (code === 'Escape') { event.preventDefault(); closeSettings(); }
    return;
  }
  if (garageOpen) {
    if (code === 'Escape') { event.preventDefault(); closeGarage(); }
    return;
  }
  if (menuOpen) return;
  if (replayRecorder.playing) {
    if (code === 'Escape' || code === 'Space') { event.preventDefault(); stopReplay(); }
    return;
  }
  if ([...Object.values(settings.bindings), 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape', 'KeyM', 'Enter'].includes(code)) event.preventDefault();
  if ((code === playerOneBinding('pause') || code === 'Escape') && !event.repeat) togglePause();
  if (code === playerOneBinding('jump') && !event.repeat) queuedJumps = Math.min(2, queuedJumps + 1);
  if (game.localMultiplayer && code === 'Enter' && !event.repeat) queuedJumpsP2 = Math.min(2, queuedJumpsP2 + 1);
  if (code === playerOneBinding('ballCamera') && !event.repeat) {
    setCameraMode(ballCamera ? 'chase' : 'ball');
  }
  if (code === playerOneBinding('firstPerson') && !event.repeat) setCameraMode(firstPerson ? 'chase' : 'first');
  if (code === playerOneBinding('restart') && !event.repeat) {
    restartMatch();
  }
  if (code === playerOneBinding('trainingReset') && !event.repeat && game.training && !game.defenseTraining && !paused) resetTrainingBall(game);
  if (code === playerOneBinding('trainingServe') && !event.repeat) launchTrainingPass();
  if (code === 'KeyQ' && !event.repeat && !paused) { event.preventDefault(); activatePower(game); }
  if (code === 'KeyM' && !event.repeat) toggleSound();
  keys.add(code);
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => { keys.clear(); queuedJumps = 0; queuedJumpsP2 = 0; driftHeld = false; });
pauseButton.addEventListener('click', togglePause);
menuButton.addEventListener('click', showMenu);
audioToggleButton.addEventListener('click', toggleSound);
trainingPassButton.addEventListener('click', launchTrainingPass);
powerButton.addEventListener('click', () => { if (!paused && !menuOpen && !replayRecorder.playing) activatePower(game); });
replaySkipButton.addEventListener('click', stopReplay);
finishedMenuButton.addEventListener('click', showMenu);
playButton.addEventListener('click', startMatch);
playAgainButton.addEventListener('click', restartMatch);
firstPersonButton.addEventListener('click', () => setCameraMode(firstPerson ? 'chase' : 'first'));
ballCameraButton.addEventListener('click', () => setCameraMode(ballCamera ? 'chase' : 'ball'));
settingsOpenButton.addEventListener('click', openSettings);
settingsCloseButton.addEventListener('click', closeSettings);
garageButton.addEventListener('click', openGarage);
garageCloseButton.addEventListener('click', closeGarage);

function refreshBindingButtons() {
  for (const button of bindButtons) {
    button.textContent = pendingBinding === button.dataset.bind ? '…' : formatKey(settings.bindings[button.dataset.bind]);
    button.setAttribute('aria-pressed', String(pendingBinding === button.dataset.bind));
  }
  for (const [button, action] of [[firstPersonButton, 'firstPerson'], [ballCameraButton, 'ballCamera'],
    [driftButton, 'drift'], [pauseButton, 'pause']]) {
    const key = button.querySelector('kbd');
    if (key) key.textContent = formatKey(settings.bindings[action]);
  }
  startHint.textContent = selectedTeamSize === -2
    ? '2 minutos · aros grandes · sin rivales · 80 ◈ por acierto y cajas extra cada 3 aros'
    : selectedTeamSize === -3
    ? '1 vs 1 · 6 poderes al azar · duran 30 s · el siguiente llega 10 s después de terminar'
    : selectedTeamSize === 'local'
    ? 'J1: tus teclas (WASD por defecto) · J2: flechas, Intro y Mayús derecha · También puedes usar dos mandos'
    : `${formatKey(settings.bindings.forward)}/${formatKey(settings.bindings.reverse)} para conducir · ${formatKey(settings.bindings.jump)} para saltar · ${formatKey(settings.bindings.boost)} para turbo`;
}

function refreshSettingsUi() {
  for (const input of settingInputs) {
    const value = settings[input.dataset.setting];
    if (input.type === 'checkbox') input.checked = value;
    else input.value = value;
    const output = settingsPanel.querySelector(`[data-setting-output="${input.dataset.setting}"]`);
    if (output) output.textContent = input.dataset.setting === 'cameraFov' ? value + '°'
      : Number(value).toLocaleString('es-ES', { maximumFractionDigits: 2 });
  }
  refreshBindingButtons();
  audioToggleButton.textContent = settings.sound ? 'Sonido' : 'Silencio';
  audioToggleButton.setAttribute('aria-pressed', String(!settings.sound));
  audioToggleButton.setAttribute('aria-label', settings.sound ? 'Silenciar sonido' : 'Activar sonido');
}

function openSettings() {
  settingsOpen = true;
  settingsPanel.hidden = false;
  refreshSettingsUi();
  settingsCloseButton.focus();
}

function closeSettings() {
  settingsOpen = false;
  pendingBinding = null;
  settingsPanel.hidden = true;
  refreshBindingButtons();
  settingsOpenButton.focus();
}

function toggleSound() {
  settings.sound = !settings.sound;
  audio.setEnabled(settings.sound);
  refreshSettingsUi();
  saveProfile(profile);
}

for (const input of settingInputs) {
  input.addEventListener('input', () => {
    settings[input.dataset.setting] = input.type === 'checkbox' ? input.checked
      : input.type === 'range' ? Number(input.value) : input.value;
    if (input.dataset.setting === 'sound') audio.setEnabled(settings.sound);
    if (input.dataset.setting === 'music') audio.setMusicEnabled(settings.music);
    if (input.dataset.setting === 'nightMode') applyLighting();
    refreshSettingsUi();
    saveProfile(profile);
  });
}
for (const button of bindButtons) {
  button.addEventListener('click', () => {
    pendingBinding = button.dataset.bind;
    bindingHint.textContent = 'Pulsa la nueva tecla para ' + button.parentElement.textContent.trim() + '. Escape cancela.';
    refreshBindingButtons();
  });
}
refreshSettingsUi();

function openGarage() {
  if (!menuOpen || garageOpen || settingsOpen) return;
  garageOpen = true;
  garageScreen.hidden = false;
  garageShowcase.append(startArt);
  startScreen.hidden = true;
  resizePreview();
  garageCloseButton.focus();
}

function closeGarage() {
  if (!garageOpen) return;
  garageOpen = false;
  startSide.insertBefore(startArt, progressPanel);
  garageScreen.hidden = true;
  startScreen.hidden = false;
  resizePreview();
  garageButton.focus();
}

function showMenu() {
  closeGarage();
  stopReplay();
  recordExperience();
  recordMissionProgress();
  menuOpen = true;
  menuBackdropDirty = true;
  keys.clear();
  queuedJumps = 0;
  queuedJumpsP2 = 0;
  driftHeld = false;
  startScreen.hidden = false;
  main.inert = true;
  document.body.classList.add('menu-open');
  finishedActions.hidden = true;
  unlockNotice.hidden = true;
  playButton.focus();
}

function startMatch() {
  closeGarage();
  audio.unlock();
  restartMatch();
  menuOpen = false;
  startScreen.hidden = true;
  main.inert = false;
  document.body.classList.remove('menu-open');
  container.focus({ preventScroll: true });
}

function launchTrainingPass() {
  if (menuOpen || paused || !game.training) return;
  if (game.defenseTraining) serveDefenseShot(game);
  else serveTrainingPass(game);
  goalCelebrated = false;
  camera.position.set(0, 5.5, game.blue.z + 9);
  cameraLook.set(0, 1.3, game.blue.z - 6);
  wallCameraBlend = 0;
  container.focus({ preventScroll: true });
}

function startReplay() {
  goalReplayStarted = true;
  if (!replayRecorder.start()) return false;
  replayCameraPosition.copy(camera.position);
  replayCameraQuaternion.copy(camera.quaternion);
  replaySkipButton.hidden = false;
  arenaShell.classList.add('replay-playing');
  return true;
}

function stopReplay() {
  if (!replayRecorder.playing && replaySkipButton.hidden) return;
  replayRecorder.stop();
  replaySkipButton.hidden = true;
  arenaShell.classList.remove('replay-playing');
  camera.position.copy(replayCameraPosition);
  camera.quaternion.copy(replayCameraQuaternion);
}

function handleGamepad(pad) {
  const pressed = (name) => pad[name] && !gamepadPrevious[name];
  if (menuOpen) {
    if (settingsOpen) {
      if (pressed('boost')) closeSettings();
    } else if (garageOpen) {
      if (pressed('boost') || pressed('pause')) closeGarage();
      else if (pressed('confirm')) document.activeElement?.click();
      else if (pressed('left') || pressed('right') || pressed('up') || pressed('down')) {
        const items = [...garageScreen.querySelectorAll('button:not(:disabled)')];
        const current = items.indexOf(document.activeElement);
        const step = pressed('left') ? -1 : pressed('right') ? 1 : pressed('up') ? -4 : 4;
        items[(current + step + items.length) % items.length]?.focus();
      }
    } else if (pressed('pause')) startMatch();
    else if (pressed('confirm')) {
      const focused = document.activeElement;
      if (focused?.matches('button:not(:disabled)')) focused.click();
      else playButton.click();
    } else if (pressed('left') || pressed('right') || pressed('up') || pressed('down')) {
      const items = [...startScreen.querySelectorAll('[data-team-size], #open-box-button:not(:disabled), #garage-button, #settings-open-button, #play-button')];
      const current = items.indexOf(document.activeElement);
      const step = pressed('left') ? -1 : pressed('right') ? 1 : pressed('up') ? -4 : 4;
      items[(current + step + items.length) % items.length]?.focus();
    }
  } else if (replayRecorder.playing) {
    if (pressed('pause') || pressed('confirm')) stopReplay();
  } else {
    if (pressed('jump')) queuedJumps = Math.min(2, queuedJumps + 1);
    if (pressed('ballCamera')) setCameraMode(ballCamera ? 'chase' : 'ball');
    if (pressed('firstPerson')) setCameraMode(firstPerson ? 'chase' : 'first');
    if (pressed('pause')) togglePause();
    if (pressed('trainingServe')) launchTrainingPass();
    if (pressed('power') && !paused) activatePower(game);
    if (pressed('trainingReset') && game.training && !game.defenseTraining && !paused) resetTrainingBall(game);
  }
  gamepadPrevious = pad;
}

function handleSecondGamepad(pad) {
  if (game.localMultiplayer && !menuOpen && !replayRecorder.playing) {
    if (pad.jump && !gamepadPreviousP2.jump) queuedJumpsP2 = Math.min(2, queuedJumpsP2 + 1);
    if (pad.pause && !gamepadPreviousP2.pause) togglePause();
  }
  gamepadPreviousP2 = pad;
}

function showReplayFrame(frame) {
  const models = [...blueModels, ...orangeModels];
  frame.cars.forEach((recorded, index) => {
    const model = models[index];
    model.group.visible = recorded.visible;
    model.group.position.fromArray(recorded.position);
    model.group.quaternion.fromArray(recorded.quaternion);
  });
  ballMesh.position.fromArray(frame.ballPosition);
  ballMesh.quaternion.fromArray(frame.ballQuaternion);
  const side = game.lastScorer === 'blue' ? 1 : -1;
  camera.position.set(frame.ballPosition[0] + 9, Math.max(7, frame.ballPosition[1] + 7), frame.ballPosition[2] + side * 18);
  camera.lookAt(frame.ballPosition[0], frame.ballPosition[1], frame.ballPosition[2]);
}

function refreshMissionUi() {
  for (const row of missionRows) {
    const mission = MISSIONS.find((item) => item.id === row.dataset.mission);
    const count = Math.min(profile[mission.metric], mission.target);
    row.querySelector('.mission-progress').textContent = count + '/' + mission.target;
    row.querySelector('.mission-track i').style.width = count / mission.target * 100 + '%';
    row.classList.toggle('complete', count === mission.target);
  }
  for (const button of carButtons) {
    const unlocked = isUnlocked(profile, button.dataset.car);
    const car = CARS.find((item) => item.id === button.dataset.car);
    button.disabled = !unlocked;
    button.setAttribute('aria-pressed', String(button.dataset.car === profile.selectedCar));
    button.querySelector('small').textContent = unlocked
      ? button.dataset.car === profile.selectedCar ? 'Elegido' : 'Disponible'
      : car.shopOnly ? 'Solo en tienda' : car.boxOnly ? 'Solo en cajas' : 'Bloqueado';
  }
  for (const button of colorButtons) {
    const color = COLOR_PAIRS.find((item) => item.id === button.dataset.color);
    const unlocked = isColorUnlocked(profile, button.dataset.color);
    button.disabled = !unlocked;
    button.setAttribute('aria-label', `${color.name}, portería rival ${color.rivalName.toLowerCase()}`
      + (unlocked ? '' : color.shopOnly ? ', exclusivo de tienda' : color.boxOnly ? ', exclusivo de cajas' : `, disponible en el nivel ${color.unlockLevel}`));
    button.setAttribute('aria-pressed', String(button.dataset.color === profile.selectedColor));
  }
  for (const button of wheelButtons) {
    const wheel = WHEEL_STYLES.find((item) => item.id === button.dataset.wheel);
    const unlocked = isWheelUnlocked(profile, button.dataset.wheel);
    button.disabled = !unlocked;
    button.title = unlocked ? wheel.name : wheel.shopOnly ? 'Solo en tienda' : wheel.boxOnly ? 'Solo en cajas' : `Disponible en el nivel ${wheel.unlockLevel}`;
    button.setAttribute('aria-pressed', String(button.dataset.wheel === profile.selectedWheel));
  }
  for (const button of boostStyleButtons) {
    const style = BOOST_STYLES.find((item) => item.id === button.dataset.boostStyle);
    const unlocked = isBoostStyleUnlocked(profile, button.dataset.boostStyle);
    button.disabled = !unlocked;
    button.title = unlocked ? style.name : style.shopOnly ? 'Solo en tienda' : style.boxOnly ? 'Solo en cajas' : `Disponible en el nivel ${style.unlockLevel}`;
    button.setAttribute('aria-pressed', String(button.dataset.boostStyle === profile.selectedBoostStyle));
  }
  for (const button of finishButtons) button.setAttribute('aria-pressed', String(button.dataset.finish === profile.selectedFinish));
  for (const button of decalButtons) {
    button.disabled = !isDecalUnlocked(profile, button.dataset.decal);
    button.title = button.disabled ? 'Solo en tienda' : '';
    button.setAttribute('aria-pressed', String(button.dataset.decal === profile.selectedDecal));
  }
  for (const button of goalStyleButtons) {
    button.disabled = !isGoalStyleUnlocked(profile, button.dataset.goalStyle);
    button.title = button.disabled ? 'Solo en tienda' : '';
    button.setAttribute('aria-pressed', String(button.dataset.goalStyle === profile.selectedGoalStyle));
  }
}

function refreshLevelUi() {
  const progress = levelProgress(profile.xp);
  const name = 'NIVEL ' + progress.level;
  const points = progress.current + '/' + progress.required + ' PX';
  const width = progress.current / progress.required * 100 + '%';
  levelHudName.textContent = menuLevelName.textContent = name;
  levelHudPoints.textContent = menuLevelPoints.textContent = points;
  levelHudFill.style.width = menuLevelFill.style.width = width;
  const nextReward = LEVEL_REWARDS.find((item) => item.level > progress.level);
  nextLevelReward.textContent = nextReward
    ? `Nivel ${nextReward.level}: ${nextReward.label.toLowerCase()}` : 'Todos los premios de nivel desbloqueados';
}

function refreshBoxUi() {
  const remaining = availableBoxRewards(profile).reduce((count, group) => count + group.items.length, 0);
  boxCount.textContent = remaining === 0 ? `${profile.boxes} cajas · solo monedas pendientes`
    : `${profile.boxes} ${profile.boxes === 1 ? 'caja' : 'cajas'} · ${remaining} premios pendientes`;
  openBoxButton.disabled = profile.boxes === 0;
}

const shopCatalog = { cars: CARS, colors: COLOR_PAIRS, wheels: WHEEL_STYLES, boosts: BOOST_STYLES,
  decals: DECAL_STYLES, goals: GOAL_STYLES };
const shopButtons = new Map();
for (const item of SHOP_ITEMS) {
  const row = document.createElement('div');
  row.className = 'shop-item';
  if (item.featured) row.classList.add('shop-featured');
  const details = document.createElement('div');
  const name = document.createElement('strong');
  name.textContent = shopCatalog[item.category].find((entry) => entry.id === item.id).name;
  const description = document.createElement('small');
  description.textContent = item.description;
  details.append(name, description);
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = `${item.price.toLocaleString('es-ES')} ◈`;
  button.addEventListener('click', () => {
    if (!buyShopItem(profile, item.category, item.id)) return;
    saveProfile(profile);
    refreshMissionUi();
    refreshShopUi();
    shopResult.textContent = `¡${name.textContent} comprado! Ya puedes elegirlo en el garaje.`;
  });
  row.append(details, button);
  shopItems.append(row);
  shopButtons.set(`${item.category}:${item.id}`, button);
}

function refreshShopUi() {
  coinBalance.textContent = `${profile.coins.toLocaleString('es-ES')} ◈`;
  for (const item of SHOP_ITEMS) {
    const owned = profile.shopUnlocks[item.category].includes(item.id);
    const button = shopButtons.get(`${item.category}:${item.id}`);
    button.disabled = owned || profile.coins < item.price;
    button.textContent = owned ? 'COMPRADO' : `${item.price.toLocaleString('es-ES')} ◈`;
  }
}

function recordExperience() {
  const awards = game.awardEvents.splice(0);
  if (!awards.length) return;
  let leveledUp = false;
  let earnedBoxes = 0;
  let coinsEarned = 0;
  for (const award of awards) {
    const result = addExperience(profile, award.points);
    leveledUp ||= result.leveledUp;
    earnedBoxes += result.boxesEarned;
    if (award.boxes) earnedBoxes += awardBoxes(profile, award.boxes);
    matchStats.xp += award.points;
    if (award.coins) {
      profile.coins = Math.min(Number.MAX_SAFE_INTEGER, profile.coins + award.coins);
      coinsEarned += award.coins;
    }
    const stat = { goal: 'goals', shot: 'shots', save: 'saves', ram: 'rams' }[award.type];
    if (stat) matchStats[stat]++;
  }
  if (game.ritualTraining) {
    profile.ritualBest = Math.max(profile.ritualBest, game.scoreBlue);
    ritualBestLabel.textContent = `Mejor ritual: ${profile.ritualBest} aros`;
  }
  const newLevel = levelProgress(profile.xp).level;
  saveProfile(profile);
  refreshLevelUi();
  refreshBoxUi();
  if (coinsEarned) refreshShopUi();
  if (leveledUp) refreshMissionUi();
  const latest = awards.at(-1);
  const reward = LEVEL_REWARDS.find((item) => item.level === newLevel);
  xpNotice.textContent = leveledUp ? '¡NIVEL ' + newLevel + '!' + (reward ? ' · ' + reward.label.toUpperCase() : '')
    + (earnedBoxes ? ` · +${earnedBoxes} CAJA${earnedBoxes === 1 ? '' : 'S'}` : '')
    : '+' + latest.points + ' PX' + (latest.coins ? ` · +${latest.coins} ◈` : '')
      + (latest.boxes ? ` · +${latest.boxes} CAJA${latest.boxes === 1 ? '' : 'S'}` : '') + ' · '
      + ({ ram: 'EMBESTIDA', save: 'PARADA', goal: 'GOL', shot: 'TIRO A PUERTA', ring: 'ARO DE RESONANCIA', ritual: 'RITUAL' }[latest.type]);
  xpNotice.classList.toggle('level-up', leveledUp);
  xpNoticeTimer = leveledUp ? 3 : 1.6;
}

function selectCar(carId) {
  if (!isUnlocked(profile, carId)) return;
  profile.selectedCar = carId;
  blueCar.group.visible = false;
  blueCar = playerModels[carId];
  blueModels[0] = blueCar;
  updatePreviewCar();
  saveProfile(profile);
  refreshMissionUi();
}

function applyCosmeticSelection() {
  const wheel = WHEEL_STYLES.find((item) => item.id === profile.selectedWheel);
  const boostStyle = BOOST_STYLES.find((item) => item.id === profile.selectedBoostStyle);
  const finish = FINISH_STYLES.find((item) => item.id === profile.selectedFinish);
  const decal = DECAL_STYLES.find((item) => item.id === profile.selectedDecal);
  const paintColor = new THREE.Color(chosenColors.player);
  const decalColor = paintColor.r * 0.2126 + paintColor.g * 0.7152 + paintColor.b * 0.0722 > 0.55 ? 0x152e43 : 0xf5fbff;
  for (const model of Object.values(playerModels)) {
    model.rimMaterial.color.setHex(wheel.color);
    model.rimMaterial.emissive.setHex(wheel.glow ? wheel.color : 0x000000);
    model.rimMaterial.emissiveIntensity = wheel.glow || 0;
    model.boostMaterial.color.setHex(boostStyle.color || chosenColors.player);
    model.boostCoreMaterial.color.setHex(boostStyle.coreColor || 0xe6fbff);
    model.paint.metalness = finish.metalness;
    model.paint.roughness = finish.roughness;
    model.paint.clearcoat = finish.clearcoat;
    model.paint.needsUpdate = true;
    model.decalMaterial.color.setHex(decalColor);
    model.decalStripes.visible = decal.id === 'stripes';
    model.decalBolt.visible = decal.id === 'bolt';
    model.decalScales.visible = decal.id === 'scales';
    model.decalAstral.visible = decal.id === 'astral';
  }
  blueTrail.mesh.material.color.setHex(boostStyle.color || chosenColors.player);
  for (const button of wheelButtons) button.setAttribute('aria-pressed', String(button.dataset.wheel === profile.selectedWheel));
  for (const button of boostStyleButtons) button.setAttribute('aria-pressed', String(button.dataset.boostStyle === profile.selectedBoostStyle));
  for (const button of finishButtons) button.setAttribute('aria-pressed', String(button.dataset.finish === profile.selectedFinish));
  for (const button of decalButtons) button.setAttribute('aria-pressed', String(button.dataset.decal === profile.selectedDecal));
  menuBackdropDirty = true;
}

function applyColorSelection() {
  chosenColors = COLOR_PAIRS.find((pair) => pair.id === profile.selectedColor);
  const { player, rival } = chosenColors;
  for (const model of Object.values(playerModels)) {
    model.paint.color.setHex(player);
    model.boostMaterial.color.setHex(player);
  }
  for (const model of blueModels.slice(1)) {
    model.paint.color.setHex(player);
    model.boostMaterial.color.setHex(player);
  }
  for (const model of orangeModels) {
    model.paint.color.setHex(rival);
    model.boostMaterial.color.setHex(rival);
  }
  blueTrail.mesh.material.color.setHex(player);
  orangeTrail.mesh.material.color.setHex(rival);
  previewRimLight.color.setHex(player);
  arenaAppearance.setColors(player, rival);
  resonanceRings.setColors(player, rival);
  const cssColor = (hex) => '#' + hex.toString(16).padStart(6, '0');
  arenaShell.style.setProperty('--player-color', cssColor(player));
  arenaShell.style.setProperty('--rival-color', cssColor(rival));
  startScreen.style.setProperty('--player-color', cssColor(player));
  previewContainer.parentElement.style.setProperty('--preview-color', cssColor(player));
  rivalGoalColor.textContent = 'Portería rival: ' + chosenColors.rivalName.toLowerCase();
  for (const button of colorButtons) button.setAttribute('aria-pressed', String(button.dataset.color === profile.selectedColor));
  applyCosmeticSelection();
  menuBackdropDirty = true;
}

function updatePreviewCar() {
  if (previewCar) previewScene.remove(previewCar);
  previewCar = playerModels[profile.selectedCar].group.clone(true);
  previewCar.visible = true;
  previewCar.position.set(0, 0, 0);
  previewCar.quaternion.identity();
  const previewBeams = previewCar.getObjectByName('headlight-beams');
  if (previewBeams) previewBeams.visible = false;
  previewScene.add(previewCar);
  const chosen = CARS.find((car) => car.id === profile.selectedCar);
  previewCarName.textContent = chosen.name;
  previewContainer.parentElement.style.setProperty('--preview-color', '#' + chosenColors.player.toString(16).padStart(6, '0'));
}

function recordMissionProgress() {
  const lockedBefore = MISSIONS.filter((mission) => !isUnlocked(profile, mission.car));
  const goals = game.defenseTraining || game.ritualTraining ? 0 : Math.max(0, game.scoreBlue - recordedGoals);
  const boost = Math.max(0, game.playerBoostPickups - recordedBoost);
  const doubleJumps = Math.max(0, game.playerDoubleJumps - recordedDoubleJumps);
  const demolitions = Math.max(0, game.playerDemolitions - recordedDemolitions);
  recordedGoals = game.scoreBlue;
  recordedBoost = game.playerBoostPickups;
  recordedDoubleJumps = game.playerDoubleJumps;
  recordedDemolitions = game.playerDemolitions;
  let wins = 0;
  if (!recordedResult && game.phase === 'finished') {
    recordedResult = true;
    wins = !game.training && game.scoreBlue > game.scoreOrange ? 1 : 0;
  }
  if (!goals && !boost && !wins && !doubleJumps && !demolitions) return;
  profile.goals += goals;
  profile.boost += boost;
  profile.wins += wins;
  profile.doubleJumps += doubleJumps;
  profile.demolitions += demolitions;
  const hatTrick = claimHatTrickReward(profile, game);
  if (wins) awardBoxes(profile, wins * 2);
  saveProfile(profile);
  refreshMissionUi();
  refreshBoxUi();
  if (hatTrick) {
    refreshShopUi();
    hatTrickBadgeTimer = 4.5;
  }
  const unlocked = lockedBefore.find((mission) => isUnlocked(profile, mission.car));
  if (unlocked) {
    unlockNotice.textContent = '¡COCHE DESBLOQUEADO: ' + CARS.find((car) => car.id === unlocked.car).name.toUpperCase() + '!';
    unlockNoticeTimer = 4;
  } else if (wins) {
    unlockNotice.textContent = '¡VICTORIA! +2 CAJAS DE RECOMPENSA';
    unlockNoticeTimer = 4;
  }
}

function setCameraMode(mode) {
  const leavingFirstPerson = firstPerson && mode !== 'first';
  ballCamera = mode === 'ball';
  firstPerson = mode === 'first';
  cameraLabel.textContent = 'Cámara: ' + (firstPerson ? 'primera persona' : ballCamera ? 'balón' : 'coche');
  firstPersonButton.setAttribute('aria-pressed', String(firstPerson));
  ballCameraButton.setAttribute('aria-pressed', String(ballCamera));
  if (leavingFirstPerson) {
    const car = game.blue;
    camera.position.set(car.x + Math.sin(car.yaw) * settings.cameraDistance, car.body.position.y + 4.5,
      car.z + Math.cos(car.yaw) * settings.cameraDistance);
    cameraLook.set(car.x - Math.sin(car.yaw) * 6, car.body.position.y + 0.25,
      car.z - Math.cos(car.yaw) * 6);
  }
}

function togglePause() {
  if (menuOpen || game.phase === 'finished') return;
  if (replayRecorder.playing) { stopReplay(); return; }
  paused = !paused;
  queuedJumps = 0;
  queuedJumpsP2 = 0;
  pauseButton.innerHTML = paused ? `Reanudar <kbd>${formatKey(settings.bindings.pause)}</kbd>`
    : `Pausa <kbd>${formatKey(settings.bindings.pause)}</kbd>`;
  pauseButton.setAttribute('aria-label', paused ? 'Reanudar partido' : 'Pausar partido');
  pauseButton.setAttribute('aria-pressed', String(paused));
}

function resize() {
  const width = container.clientWidth;
  const height = container.clientHeight;
  if (!width || !height) return;
  camera.aspect = game.localMultiplayer && !replayRecorder.playing ? width / 2 / height : width / height;
  camera.updateProjectionMatrix();
  camera2.aspect = width / 2 / height;
  camera2.updateProjectionMatrix();
  renderer.setSize(width, height);
}
new ResizeObserver(resize).observe(container);
resize();

function syncCar(model, carState, dt) {
  const teleported = model.group.position.distanceToSquared(carState.body.position) > 100;
  model.group.quaternion.set(carState.body.quaternion.x, carState.body.quaternion.y, carState.body.quaternion.z, carState.body.quaternion.w);
  carUp.set(0, 1, 0).applyQuaternion(model.group.quaternion);
  model.group.position.set(carState.body.position.x, carState.body.position.y, carState.body.position.z).addScaledVector(carUp, -FIELD.carBodyRadius);
  const lateralSpeed = carState.body.velocity.x * Math.cos(carState.yaw)
    - carState.body.velocity.z * Math.sin(carState.yaw);
  if (teleported) {
    model.previousSpeed = carState.speed;
    model.bodyGroup.rotation.set(0, 0, 0);
    for (const pivot of model.wheelPivots) pivot.rotation.y = 0;
  }
  const acceleration = dt > 0 ? (carState.speed - model.previousSpeed) / dt : 0;
  const targetRoll = Math.max(-0.11, Math.min(0.11, lateralSpeed * 0.009));
  const targetPitch = Math.max(-0.055, Math.min(0.055, acceleration * 0.002));
  const bodyEase = 1 - Math.exp(-7 * dt);
  model.bodyGroup.rotation.z += (targetRoll - model.bodyGroup.rotation.z) * bodyEase;
  model.bodyGroup.rotation.x += (targetPitch - model.bodyGroup.rotation.x) * bodyEase;
  model.previousSpeed = carState.speed;
  model.boostFlame.visible = carState.boosting && game.phase === 'playing';
  model.jumpFlames.visible = carState.jumpFlame > 0 && !carState.grounded && game.phase === 'playing';
  model.flamePhase += dt * 34;
  model.boostFlame.scale.setScalar(1 + Math.sin(model.flamePhase * 1.7) * 0.12);
  model.jumpFlames.scale.y = 1 + (carState.jumpsUsed === 2 ? 0.35 : 0) + Math.sin(model.flamePhase) * 0.16;
  for (const wheel of model.wheels) wheel.rotation.x += carState.speed * dt * 0.6;
  const wheelAngle = carState.grounded ? carState.steerInput * 0.43 : 0;
  const wheelEase = 1 - Math.exp(-12 * dt);
  for (const index of [0, 2]) {
    const pivot = model.wheelPivots[index];
    pivot.rotation.y += (wheelAngle - pivot.rotation.y) * wheelEase;
  }
  model.rearLampMaterial.emissiveIntensity = carState.braking ? 2.7 : 0.45;
}

function updateHud() {
  scoreboard.classList.toggle('overtime', game.overtime && !game.training);
  blueScore.textContent = game.ritualTraining ? 'AROS ' + game.scoreBlue
    : game.defenseTraining ? 'PARADAS ' + game.scoreBlue
    : game.training ? 'GOLES ' + game.scoreBlue : String(game.scoreBlue);
  orangeScore.textContent = game.defenseTraining ? 'ENCAJADOS ' + game.scoreOrange : String(game.scoreOrange);
  if (game.defenseTraining) timeLabel.textContent = 'PORTERO';
  else if (game.ritualTraining) {
    const seconds = Math.ceil(game.remaining);
    timeLabel.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }
  else if (game.training) timeLabel.textContent = 'LIBRE';
  else if (game.overtime) {
    const elapsed = Math.floor(game.overtimeElapsed);
    timeLabel.textContent = '+' + Math.floor(elapsed / 60) + ':' + String(elapsed % 60).padStart(2, '0');
  }
  else {
    const totalSeconds = Math.ceil(game.remaining);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    timeLabel.textContent = minutes + ':' + String(seconds).padStart(2, '0');
  }
  boostFill.style.width = game.blue.boost + '%';
  boostNumber.textContent = String(Math.round(game.blue.boost));
  if (game.localMultiplayer) {
    p2BoostFill.style.width = game.orange.boost + '%';
    p2BoostNumber.textContent = String(Math.round(game.orange.boost));
  }
  boostPickup.textContent = game.pickupTimer > 0 ? '+' + game.pickupAmount + ' ' + game.pickupLabel : '';
  ritualHud.hidden = menuOpen || !game.ritualTraining || game.phase === 'finished';
  if (!ritualHud.hidden) ritualHud.textContent = `RITUAL · ARO ${game.ritualTargetIndex + 1} DE ${RITUAL_TARGETS.length} · +80 ◈ · BONO CADA 3 AROS`;
  powerButton.hidden = menuOpen || !game.powerMode || game.phase === 'finished';
  powerActiveHud.hidden = powerButton.hidden || !game.powerActive;
  if (!powerActiveHud.hidden) powerActiveHud.textContent = `${POWERS.find((power) => power.id === game.powerActive)?.name} ACTIVO · ${Math.ceil(game.powerActiveTimer)} S`;
  if (!powerButton.hidden) {
    powerButton.disabled = paused || game.phase !== 'playing' || !game.powerReady || Boolean(game.powerActive);
    const powerName = POWERS.find((power) => power.id === game.powerReady)?.name;
    powerButton.innerHTML = powerName ? `${powerName} · CADUCA EN ${Math.ceil(game.powerReadyTimer)} S · ACTIVAR <kbd>Q</kbd>`
      : game.powerActive ? 'SIGUIENTE PODER AL TERMINAR EL ACTUAL'
      : `PODER EN ${Math.ceil(game.powerTimer)} S <kbd>Q</kbd>`;
    powerButton.classList.toggle('ready', Boolean(powerName));
  }
  const pulsing = game.blue.pulseTime > 0;
  const pulseReady = game.blue.jumpsUsed === 1 && !game.blue.grounded;
  pulseIndicator.hidden = menuOpen || game.phase !== 'playing' || !pulsing && !pulseReady;
  const pulseText = pulsing ? '¡PULSO!' : 'PULSO LISTO';
  if (pulseIndicator.textContent !== pulseText) pulseIndicator.textContent = pulseText;
  pulseIndicator.classList.toggle('active', pulsing);
  p2PulseIndicator.hidden = !game.localMultiplayer || menuOpen || game.phase !== 'playing'
    || game.orange.pulseTime <= 0 && (game.orange.jumpsUsed !== 1 || game.orange.grounded);
  if (!p2PulseIndicator.hidden) p2PulseIndicator.textContent = game.orange.pulseTime > 0 ? '¡PULSO!' : 'PULSO LISTO';
  p2PulseIndicator.classList.toggle('active', game.localMultiplayer && game.orange.pulseTime > 0);
  if (game.training) trainingPassButton.innerHTML = game.ritualTraining
    ? `NUEVO INTENTO <kbd>${formatKey(settings.bindings.trainingServe)}</kbd>`
    : game.defenseTraining
    ? `${game.trainingShotName || 'NUEVO TIRO'} · otro <kbd>${formatKey(settings.bindings.trainingServe)}</kbd>`
    : `${game.trainingShotName || 'PASE DE PRÁCTICA'} · otro <kbd>${formatKey(settings.bindings.trainingServe)}</kbd>`;
  status.classList.toggle('goal', (game.phase === 'goal' || game.phase === 'defense-result' && game.defenseOutcome === 'saved') && !paused);
  status.dataset.team = game.phase === 'defense-result' && game.defenseOutcome === 'saved' ? 'blue' : game.lastScorer || '';
  const orbitalGoal = game.phase === 'goal' && game.chargedBallTime > 0
    && game.chargedBallTeam === game.lastScorer && !game.training;
  status.dataset.orbital = String(orbitalGoal);
  if (paused) status.textContent = 'PAUSA';
  else if (game.phase === 'kickoff') status.textContent = game.ritualTraining
    ? 'SIGUIENTE ARO EN ' + Math.ceil(game.kickoffTimer) : game.overtime
    ? 'PRÓRROGA EN ' + Math.ceil(game.kickoffTimer) : String(Math.ceil(game.kickoffTimer));
  else if (game.phase === 'goal') status.textContent = game.defenseTraining ? '¡GOL ENCAJADO!' : game.training
    ? game.lastScorer === 'blue' ? '¡GOL!' : 'BALÓN REINICIADO'
    : game.overtime ? game.lastScorer === 'blue' ? '¡GOL DE ORO TUYO!' : '¡GOL DE ORO RIVAL!'
    : game.lastScorer === 'blue' ? '¡GOL TUYO!' : '¡GOL RIVAL!';
  else if (game.phase === 'defense-result') status.textContent = game.defenseOutcome === 'saved' ? '¡PARADA!' : 'FUERA';
  else if (game.phase === 'finished') {
    const result = game.scoreBlue === game.scoreOrange ? 'EMPATE' : game.scoreBlue > game.scoreOrange ? '¡HAS GANADO!' : '¡GANA EL RIVAL!';
    status.textContent = game.ritualTraining ? '¡RITUAL TERMINADO!' : result;
  }
  else if (game.blue.demolished) status.textContent = 'REAPARECES EN ' + Math.ceil(game.blue.respawnTimer);
  else if (game.demolitionNoticeTimer > 0) status.textContent = '¡DEMOLICIÓN!';
  else if (game.overtimeNoticeTimer > 0) status.textContent = '¡GOL DE ORO!';
  else status.textContent = '';
  if (orbitalGoal && !paused) status.textContent = game.lastScorer === 'blue'
    ? game.overtime ? '¡ÓRBITA DE ORO!' : '¡GOL DE ÓRBITA!'
    : '¡ÓRBITA RIVAL!';
  finishedActions.hidden = menuOpen || game.phase !== 'finished';
  matchSummary.hidden = menuOpen || game.phase !== 'finished';
  if (!matchSummary.hidden) matchSummary.textContent = game.ritualTraining
    ? `AROS ${game.scoreBlue} · MEJOR ${profile.ritualBest} · +${matchStats.xp} PX · +${game.ritualCoins} ◈`
    : `GOLES ${matchStats.goals} · TIROS ${matchStats.shots} · PARADAS ${matchStats.saves} · EMBESTIDAS ${matchStats.rams} · +${matchStats.xp} PX`;
  unlockNotice.hidden = menuOpen || unlockNoticeTimer <= 0;
}

function updateRadar() {
  const ctx = radarContext;
  const width = radar.width;
  const height = radar.height;
  const pad = 9;
  const fieldWidth = width - pad * 2;
  const fieldHeight = height - pad * 2;
  const xOnRadar = (x) => pad + (x + FIELD.halfWidth) / (FIELD.halfWidth * 2) * fieldWidth;
  const yOnRadar = (z) => pad + (z + FIELD.halfLength) / (FIELD.halfLength * 2) * fieldHeight;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#102d3a';
  ctx.fillRect(pad, pad, fieldWidth, fieldHeight);
  ctx.strokeStyle = '#8db3bc99';
  ctx.lineWidth = 1;
  ctx.strokeRect(pad + 0.5, pad + 0.5, fieldWidth - 1, fieldHeight - 1);
  ctx.beginPath();
  ctx.moveTo(pad, height / 2);
  ctx.lineTo(width - pad, height / 2);
  ctx.moveTo(width / 2 + 9, pad);
  ctx.lineTo(width / 2 - 9, pad);
  ctx.moveTo(width / 2 + 9, height - pad);
  ctx.lineTo(width / 2 - 9, height - pad);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, 10, 0, Math.PI * 2);
  ctx.stroke();
  for (const car of game.cars) {
    if (car.demolished) continue;
    const x = xOnRadar(car.x);
    const y = yOnRadar(car.z);
    ctx.fillStyle = '#' + (car.team === 'blue' ? chosenColors.player : chosenColors.rival).toString(16).padStart(6, '0');
    ctx.beginPath();
    ctx.arc(x, y, car === game.blue ? 4.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (car === game.blue) {
      ctx.strokeStyle = '#eafaff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - Math.sin(car.yaw) * 8, y - Math.cos(car.yaw) * 8);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.arc(xOnRadar(game.ball.x), yOnRadar(game.ball.z), 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

const clock = new THREE.Clock();
const cameraDesired = new THREE.Vector3();
const cameraTarget = new THREE.Vector3();
const cameraLook = new THREE.Vector3(0, 1.3, FIELD.halfLength / 2 - 6);
const flatCameraPosition = new THREE.Vector3();
const wallCameraPosition = new THREE.Vector3();
const flatCameraTarget = new THREE.Vector3();
const wallCameraTarget = new THREE.Vector3();
const carForward = new THREE.Vector3();
const surfaceNormal = new THREE.Vector3();
const carUp = new THREE.Vector3();
const physicalCarQuaternion = new THREE.Quaternion();
let accumulator = 0;
let slowFrames = 0;
let wallCameraBlend = 0;
const fixedStep = 1 / 60;

function restartMatch() {
  recordExperience();
  recordMissionProgress();
  stopReplay();
  replayRecorder.clear();
  replayCaptureAccumulator = 0;
  goalReplayStarted = false;
  heardBoostCount = 0;
  handledDefenseOutcome = false;
  game = createGame(selectedTeamSize === 'local' ? 1 : selectedTeamSize,
    { ...settings, localMultiplayer: selectedTeamSize === 'local' });
  updateChargedBallEffect(chargedBallEffect, game.ball, 0, 0);
  chargedBallIndicator.hidden = true;
  arenaShell.classList.toggle('local-mode', game.localMultiplayer);
  matchStats = { goals: 0, shots: 0, saves: 0, rams: 0, xp: 0 };
  hatTrickBadgeTimer = 0;
  hatTrickBadge.hidden = true;
  clearSkidMarks(skidMarks);
  updateDriftSparks(driftSparks, blueCar, false, 2);
  updateBoostTrail(blueTrail, blueCar, false, 2);
  updateBoostTrail(orangeTrail, orangeCar, false, 2);
  updateDemolitionEffects(demolitionEffects, 2);
  updatePulseEffect(pulseEffect, 2);
  updatePulseEffect(p2PulseEffect, 2);
  updateCollisionEffects(collisionEffects, 2);
  arenaAppearance.resetCrowdWave();
  ritualGate.group.visible = game.ritualTraining;
  ritualGate.setTarget(RITUAL_TARGETS[game.ritualTargetIndex]);
  for (const ring of resonanceRings.rings) ring.group.visible = !game.ritualTraining;
  for (const ring of resonanceRings.rings) ring.flash = 0;
  updateGoalCelebration(goalCelebration, 2);
  recordedGoals = 0;
  recordedBoost = 0;
  recordedDoubleJumps = 0;
  recordedDemolitions = 0;
  recordedResult = false;
  goalCelebrated = false;
  keys.clear();
  scoreboard.classList.toggle('training', game.training && !game.defenseTraining);
  scoreboard.classList.toggle('defense', game.defenseTraining);
  scoreboard.classList.remove('overtime');
  blueScore.setAttribute('aria-label', game.ritualTraining ? 'Aros acertados' : game.defenseTraining ? 'Paradas' : 'Goles de tu equipo');
  orangeScore.setAttribute('aria-label', game.defenseTraining ? 'Goles encajados' : 'Goles del rival');
  trainingPassButton.hidden = !game.training;
  trainingPassButton.innerHTML = game.ritualTraining ? 'Nuevo intento <kbd>T</kbd>' : game.defenseTraining ? 'Nuevo tiro <kbd>T</kbd>' : 'Pase de práctica <kbd>T</kbd>';
  paused = false;
  pauseButton.innerHTML = `Pausa <kbd>${formatKey(settings.bindings.pause)}</kbd>`;
  pauseButton.setAttribute('aria-label', 'Pausar partido');
  pauseButton.setAttribute('aria-pressed', 'false');
  queuedJumps = 0;
  queuedJumpsP2 = 0;
  accumulator = 0;
  wallCameraBlend = 0;
  camera.position.set(0, 5.5, game.blue.z + 9);
  cameraLook.set(0, 1.3, game.blue.z - 6);
  camera2.position.set(0, 5.5, game.orange?.z - 9 || 0);
  resize();
}

for (const button of modeButtons) {
  button.addEventListener('click', () => {
    selectedTeamSize = button.dataset.teamSize === 'local' ? 'local' : Number(button.dataset.teamSize);
    for (const choice of modeButtons) choice.setAttribute('aria-pressed', String(choice === button));
    refreshBindingButtons();
  });
}

for (const button of carButtons) {
  button.addEventListener('click', () => selectCar(button.dataset.car));
}
for (const button of colorButtons) {
  button.addEventListener('click', () => {
    if (!isColorUnlocked(profile, button.dataset.color)) return;
    profile.selectedColor = button.dataset.color;
    applyColorSelection();
    saveProfile(profile);
  });
}
for (const button of wheelButtons) {
  button.addEventListener('click', () => {
    if (!isWheelUnlocked(profile, button.dataset.wheel)) return;
    profile.selectedWheel = button.dataset.wheel;
    applyCosmeticSelection();
    saveProfile(profile);
  });
}
for (const button of boostStyleButtons) {
  button.addEventListener('click', () => {
    if (!isBoostStyleUnlocked(profile, button.dataset.boostStyle)) return;
    profile.selectedBoostStyle = button.dataset.boostStyle;
    applyCosmeticSelection();
    saveProfile(profile);
  });
}
for (const button of finishButtons) {
  button.addEventListener('click', () => {
    profile.selectedFinish = button.dataset.finish;
    applyCosmeticSelection();
    saveProfile(profile);
  });
}
for (const button of decalButtons) {
  button.addEventListener('click', () => {
    if (!isDecalUnlocked(profile, button.dataset.decal)) return;
    profile.selectedDecal = button.dataset.decal;
    applyCosmeticSelection();
    updatePreviewCar();
    saveProfile(profile);
  });
}
for (const button of goalStyleButtons) {
  button.addEventListener('click', () => {
    if (!isGoalStyleUnlocked(profile, button.dataset.goalStyle)) return;
    profile.selectedGoalStyle = button.dataset.goalStyle;
    for (const choice of goalStyleButtons) choice.setAttribute('aria-pressed', String(choice === button));
    saveProfile(profile);
  });
}
openBoxButton.addEventListener('click', () => {
  const reward = openBox(profile);
  if (!reward) return;
  saveProfile(profile);
  refreshMissionUi();
  refreshBoxUi();
  refreshShopUi();
  if (reward.category === 'coins') {
    boxResult.textContent = `¡${reward.amount} MONEDAS! Saldo: ${profile.coins.toLocaleString('es-ES')} ◈. Úsalas en la tienda del garaje.`;
  } else {
  const category = { cars: 'COCHE NUEVO', colors: 'COLOR NUEVO', wheels: 'LLANTAS NUEVAS', boosts: 'TURBO NUEVO' }[reward.category];
  boxResult.textContent = `¡${category}: ${reward.name.toUpperCase()}! Elígelo en el garaje.`;
  }
  boxResult.hidden = false;
  boxPanel.classList.remove('opened');
  void boxPanel.offsetWidth;
  boxPanel.classList.add('opened');
});
refreshMissionUi();
refreshLevelUi();
refreshBoxUi();
refreshShopUi();
applyColorSelection();
applyLighting();
updatePreviewCar();

renderer.setAnimationLoop(() => {
  const frameDelta = Math.min(clock.getDelta(), 0.1);
  const connectedPads = Array.from(navigator.getGamepads?.() || []).filter((pad) => pad?.connected);
  const firstPad = !menuOpen && game.localMultiplayer && connectedPads.length === 1 ? null : connectedPads[0];
  const secondPad = game.localMultiplayer && !menuOpen
    ? connectedPads.length === 1 ? connectedPads[0] : connectedPads[1] : null;
  const gamepad = readGamepad(firstPad, settings.gamepadDeadzone);
  const gamepad2 = readGamepad(secondPad, settings.gamepadDeadzone);
  handleGamepad(gamepad);
  handleSecondGamepad(gamepad2);
  if (menuOpen) {
    previewCar.rotation.y += frameDelta * 0.45;
    previewRenderer.render(previewScene, previewCamera);
  }
  unlockNoticeTimer = Math.max(0, unlockNoticeTimer - frameDelta);
  slowFrames = frameDelta > 1 / 42 ? slowFrames + frameDelta : Math.max(0, slowFrames - frameDelta * 0.5);
  if (slowFrames > 0.8 && renderer.getPixelRatio() > 0.75) {
    renderer.setPixelRatio(0.75);
    resize();
    slowFrames = 0;
  }
  if (!paused && !menuOpen && !replayRecorder.playing) accumulator += frameDelta;
  const boundCodes = Object.values(settings.bindings);
  const held = (action, fallback) => keys.has(playerOneBinding(action))
    || !game.localMultiplayer && fallback && !boundCodes.includes(fallback) && keys.has(fallback);
  const keyboardThrottle = Number(held('forward', 'ArrowUp')) - Number(held('reverse', 'ArrowDown'));
  const keyboardSteer = Number(held('left', 'ArrowLeft')) - Number(held('right', 'ArrowRight'));
  const input = {
    throttle: keyboardThrottle || gamepad.throttle,
    steer: Math.max(-1, Math.min(1, (keyboardSteer || -gamepad.steer) * settings.steeringSensitivity)),
    boost: held('boost', 'ShiftRight') || gamepad.boost,
    drift: held('drift', 'ControlLeft') || !game.localMultiplayer && !boundCodes.includes('ControlRight') && keys.has('ControlRight') || driftHeld || gamepad.drift,
    jump: false,
  };
  const secondInput = game.localMultiplayer ? {
    throttle: Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown')) || gamepad2.throttle,
    steer: Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight')) || -gamepad2.steer,
    boost: keys.has('ShiftRight') || gamepad2.boost,
    drift: keys.has('ControlRight') || gamepad2.drift,
    jump: false,
  } : null;
  driftButton.classList.toggle('active', input.drift);
  let steps = 0;
  while (!paused && !menuOpen && !replayRecorder.playing && accumulator >= fixedStep && steps < 4) {
    input.jump = queuedJumps > 0;
    if (secondInput) secondInput.jump = queuedJumpsP2 > 0;
    updateGame(game, input, fixedStep, secondInput);
    accumulator -= fixedStep;
    if (input.jump) queuedJumps--;
    if (secondInput?.jump) queuedJumpsP2--;
    steps++;
  }
  accumulator = Math.min(accumulator, fixedStep);
  recordExperience();
  recordMissionProgress();
  for (const event of game.soundEvents.splice(0)) {
    if (event.type === 'hit') audio.playHit(event.strength);
    else if (event.type === 'pulse') audio.playPulse(event.hit);
    else if (event.type === 'crash') audio.playCrash(event.strength);
    else if (event.type === 'ring') audio.playRing();
  }
  if (game.playerBoostPickups > heardBoostCount) audio.playPickup();
  heardBoostCount = game.playerBoostPickups;
  if (game.phase === 'defense-result' && !handledDefenseOutcome) {
    if (game.defenseOutcome === 'saved') audio.playSave();
    handledDefenseOutcome = true;
  } else if (game.phase !== 'defense-result') handledDefenseOutcome = false;
  audio.update(game.blue.speed, game.blue.boosting, game.blue.drifting,
    !menuOpen && !paused && !replayRecorder.playing && game.phase === 'playing',
    menuOpen ? 'menu' : paused || game.phase === 'finished' ? 'off' : 'match');
  updateGoalCelebration(goalCelebration, paused || replayRecorder.playing ? 0 : frameDelta);
  arenaAppearance.updateCrowdWave(menuOpen || paused || replayRecorder.playing ? 0 : frameDelta);

  for (const event of game.demolitionEvents.splice(0)) triggerDemolitionEffect(demolitionEffects, event);
  for (const car of game.respawnEvents.splice(0)) {
    if (car !== game.blue) continue;
    camera.position.set(car.x + Math.sin(car.yaw) * 9, car.body.position.y + 4.5,
      car.z + Math.cos(car.yaw) * 9);
    cameraLook.set(car.x - Math.sin(car.yaw) * 6, car.body.position.y + 0.25,
      car.z - Math.cos(car.yaw) * 6);
    wallCameraBlend = 0;
  }
  updateDemolitionEffects(demolitionEffects, frameDelta);
  for (const event of game.collisionEvents.splice(0)) triggerCollisionEffect(collisionEffects, event);
  updateCollisionEffects(collisionEffects, frameDelta);
  for (const event of game.pulseEvents.splice(0)) {
    const color = event.team === 'orange' ? chosenColors.rival : chosenColors.player;
    triggerPulseEffect(event.team === 'orange' ? p2PulseEffect : pulseEffect, event, color);
    if (event.hit) triggerChargedBallEffect(chargedBallEffect, color);
  }
  for (const event of game.resonanceEvents.splice(0)) {
    triggerResonanceRing(resonanceRings, event.team);
    triggerChargedBallEffect(chargedBallEffect,
      event.team === 'orange' ? chosenColors.rival : chosenColors.player);
  }
  for (const event of game.ritualEvents.splice(0)) {
    ritualGate.setTarget(RITUAL_TARGETS[game.ritualTargetIndex]);
    ritualGate.trigger();
    arenaAppearance.triggerCrowdWave('blue', chosenColors.player);
  }
  for (const event of game.powerEvents.splice(0)) {
    if (event.type !== 'used') continue;
    triggerPulseEffect(pulseEffect, { x: game.blue.x, y: game.blue.y, z: game.blue.z, hit: false },
      event.power === 'thunder' ? 0xffd76a : event.power === 'leap' ? 0x92e7ff
        : event.power === 'magnet' ? 0x66eacb : event.power === 'shield' ? 0xffe5a0
        : event.power === 'frost' ? 0x9ad9ff : 0xb695ff);
  }
  updatePulseEffect(pulseEffect, frameDelta);
  updatePulseEffect(p2PulseEffect, frameDelta);
  updateResonanceRings(resonanceRings, paused || replayRecorder.playing ? 0 : frameDelta);
  ritualGate.update(paused || menuOpen ? 0 : frameDelta);

  for (let i = 0; i < blueModels.length; i++) {
    const blueState = game.blueTeam[i];
    const orangeState = game.orangeTeam[i];
    blueModels[i].group.visible = Boolean(blueState && !blueState.demolished);
    orangeModels[i].group.visible = Boolean(orangeState && !orangeState.demolished);
    if (blueState) syncCar(blueModels[i], blueState, frameDelta);
    if (orangeState) syncCar(orangeModels[i], orangeState, frameDelta);
  }
  blueCar.group.visible = !game.blue.demolished && !firstPerson;
  updateBoostTrail(blueTrail, blueCar, game.blue.boosting && game.phase === 'playing', frameDelta);
  updateBoostTrail(orangeTrail, orangeCar, Boolean(game.orange?.boosting && game.phase === 'playing'), frameDelta);
  const lateralSpeed = Math.abs(game.blue.body.velocity.x * Math.cos(game.blue.yaw)
    - game.blue.body.velocity.z * Math.sin(game.blue.yaw));
  updateDriftSparks(driftSparks, blueCar, !menuOpen && !paused && game.phase === 'playing'
    && game.blue.drifting && Math.abs(game.blue.speed) > 8 && lateralSpeed > 1.5, frameDelta);
  updateSkidMarks(skidMarks, blueCar, game.blue, !menuOpen && !paused && game.phase === 'playing'
    && game.blue.drifting && game.blue.normal.y > 0.9 && Math.abs(game.blue.speed) > 8
    && lateralSpeed > 1.5, paused || menuOpen ? 0 : frameDelta);
  updateBoostPadVisuals(padVisuals, game.pads, clock.elapsedTime);
  ballMesh.position.set(game.ball.x, game.ball.y, game.ball.z);
  ballMesh.quaternion.set(game.ball.body.quaternion.x, game.ball.body.quaternion.y, game.ball.body.quaternion.z, game.ball.body.quaternion.w);
  const showCharge = !menuOpen && !replayRecorder.playing && game.chargedBallTime > 0;
  updateChargedBallEffect(chargedBallEffect, game.ball, showCharge ? game.chargedBallTime : 0,
    paused ? 0 : frameDelta);
  chargedBallIndicator.hidden = !showCharge || game.phase !== 'playing';
  if (!chargedBallIndicator.hidden) {
    chargedBallIndicator.dataset.team = game.chargedBallTeam;
    chargedBallIndicator.textContent = game.chargedBallSource === 'ring'
      ? game.chargedBallTeam === 'blue' ? 'RESONANCIA DRAGÓN' : 'RESONANCIA RIVAL'
      : game.chargedBallTeam === 'blue' ? 'ÓRBITA DRAGÓN' : 'ÓRBITA RIVAL';
  }

  if (!menuOpen && !paused && !replayRecorder.playing
    && (game.phase === 'playing' || game.phase === 'goal' && !goalReplayStarted)) {
    replayCaptureAccumulator += frameDelta;
    if (replayCaptureAccumulator >= 1 / 30 || game.phase === 'goal') {
      replayRecorder.capture([...blueModels, ...orangeModels], ballMesh, !game.blue.demolished);
      replayCaptureAccumulator = 0;
    }
  }
  if (game.phase === 'goal' && !goalReplayStarted && !goalCelebrated) {
    audio.playGoal();
    arenaAppearance.triggerCrowdWave(game.lastScorer,
      game.lastScorer === 'blue' ? chosenColors.player : chosenColors.rival);
    if (!game.training && settings.autoReplay && startReplay()) {
      // The goal effect plays when the replay ends.
    } else {
      goalReplayStarted = true;
      triggerGoalCelebration(goalCelebration, game.lastScorer,
        game.lastScorer === 'blue' ? chosenColors.player : chosenColors.rival,
        game.chargedBallTime > 0 && game.chargedBallTeam === game.lastScorer,
        game.lastScorer === 'blue' ? profile.selectedGoalStyle : 'standard');
      goalCelebrated = true;
    }
  } else if (game.phase === 'goal' && !replayRecorder.playing && !goalCelebrated) {
    triggerGoalCelebration(goalCelebration, game.lastScorer,
      game.lastScorer === 'blue' ? chosenColors.player : chosenColors.rival,
      game.chargedBallTime > 0 && game.chargedBallTeam === game.lastScorer,
      game.lastScorer === 'blue' ? profile.selectedGoalStyle : 'standard');
    goalCelebrated = true;
  } else if (game.phase !== 'goal' && (goalReplayStarted || goalCelebrated)) {
    replayRecorder.clear();
    goalReplayStarted = false;
    goalCelebrated = false;
  }
  if (replayRecorder.playing) {
    const frame = replayRecorder.advance(frameDelta);
    if (frame) showReplayFrame(frame);
    else stopReplay();
  }
  blueTrail.mesh.visible = !replayRecorder.playing;
  orangeTrail.mesh.visible = !replayRecorder.playing;
  driftSparks.mesh.visible = !replayRecorder.playing;
  skidMarks.mesh.visible = !replayRecorder.playing;
  if (replayRecorder.playing) {
    pulseEffect.sphere.visible = false;
    pulseEffect.beam.visible = false;
    p2PulseEffect.sphere.visible = false;
    p2PulseEffect.beam.visible = false;
  }

  const car = game.blue;
  if (!replayRecorder.playing) {
    const desiredFov = (firstPerson ? settings.cameraFov + 10 : settings.cameraFov)
      + Math.min(12, Math.abs(car.speed) * 0.25 + (car.boosting ? 5 : 0));
    if (Math.abs(desiredFov - camera.fov) > 0.02) {
      camera.fov += (desiredFov - camera.fov) * (1 - Math.exp(-5 * frameDelta));
      camera.updateProjectionMatrix();
    }
  }
  if (replayRecorder.playing) {
    // The replay camera is positioned by showReplayFrame.
  } else if (firstPerson) {
    camera.quaternion.set(game.blue.body.quaternion.x, game.blue.body.quaternion.y,
      game.blue.body.quaternion.z, game.blue.body.quaternion.w);
    camera.position.set(0, 1.73, -1).applyQuaternion(camera.quaternion).add(blueCar.group.position);
    camera.rotateX(-0.04);
  } else {
    const wallBlendTarget = car.grounded ? Math.max(0, Math.min(1, (1 - car.normal.y) / 0.7)) : 0;
    wallCameraBlend += (wallBlendTarget - wallCameraBlend) * (1 - Math.exp(-6 * frameDelta));
    physicalCarQuaternion.set(car.body.quaternion.x, car.body.quaternion.y,
      car.body.quaternion.z, car.body.quaternion.w);
    carForward.set(0, 0, -1).applyQuaternion(physicalCarQuaternion);
    surfaceNormal.set(car.normal.x, car.normal.y, car.normal.z);
    flatCameraPosition.set(car.x + Math.sin(car.yaw) * settings.cameraDistance, car.body.position.y + 4.5,
      car.z + Math.cos(car.yaw) * settings.cameraDistance);
    wallCameraPosition.set(car.x, car.body.position.y, car.z)
      .addScaledVector(surfaceNormal, 5.5).addScaledVector(carForward, -settings.cameraDistance * 0.67);
    wallCameraPosition.y = Math.max(2.2, wallCameraPosition.y);
    cameraDesired.copy(flatCameraPosition).lerp(wallCameraPosition, wallCameraBlend);
    camera.position.lerp(cameraDesired, 1 - Math.exp(-settings.cameraSmoothing * frameDelta));
    if (ballCamera) cameraTarget.set(game.ball.x, game.ball.y, game.ball.z);
    else {
      flatCameraTarget.set(car.x - Math.sin(car.yaw) * 6, car.body.position.y + 0.25, car.z - Math.cos(car.yaw) * 6);
      wallCameraTarget.set(car.x, car.body.position.y, car.z)
        .addScaledVector(surfaceNormal, 1.2).addScaledVector(carForward, 6);
      cameraTarget.copy(flatCameraTarget).lerp(wallCameraTarget, wallCameraBlend);
    }
    if (ballCamera) cameraLook.copy(cameraTarget);
    else cameraLook.lerp(cameraTarget, 1 - Math.exp(-settings.cameraSmoothing * 2 * frameDelta));
    camera.lookAt(cameraLook);
  }
  if (game.localMultiplayer && !replayRecorder.playing && game.orange) {
    const rival = game.orange;
    const followDistance = settings.cameraDistance + 2;
    camera2.position.lerp(new THREE.Vector3(
      rival.x + Math.sin(rival.yaw) * followDistance,
      rival.body.position.y + 5,
      rival.z + Math.cos(rival.yaw) * followDistance), 1 - Math.exp(-settings.cameraSmoothing * frameDelta));
    camera2.lookAt(rival.x - Math.sin(rival.yaw) * 7,
      rival.body.position.y + 0.2, rival.z - Math.cos(rival.yaw) * 7);
    const desiredFov = settings.cameraFov + Math.min(12, Math.abs(rival.speed) * 0.25);
    if (Math.abs(camera2.fov - desiredFov) > 0.02) {
      camera2.fov += (desiredFov - camera2.fov) * (1 - Math.exp(-5 * frameDelta));
      camera2.updateProjectionMatrix();
    }
  }

  xpNoticeTimer = Math.max(0, xpNoticeTimer - frameDelta);
  xpNotice.hidden = menuOpen || xpNoticeTimer <= 0;
  hatTrickBadgeTimer = Math.max(0, hatTrickBadgeTimer - frameDelta);
  hatTrickBadge.hidden = menuOpen || hatTrickBadgeTimer <= 0;
  updateHud();
  updateRadar();
  if (!menuOpen || menuBackdropDirty) {
    const width = container.clientWidth;
    const height = container.clientHeight;
    const split = game.localMultiplayer && !replayRecorder.playing;
    const desiredAspect = split ? width / 2 / height : width / height;
    if (Math.abs(camera.aspect - desiredAspect) > 0.001) {
      camera.aspect = desiredAspect;
      camera.updateProjectionMatrix();
    }
    if (split) {
      const half = Math.floor(width / 2);
      renderer.setScissorTest(true);
      renderer.setViewport(0, 0, half, height);
      renderer.setScissor(0, 0, half, height);
      renderer.render(scene, camera);
      const blueVisible = blueCar.group.visible;
      blueCar.group.visible = !game.blue.demolished;
      renderer.setViewport(half, 0, width - half, height);
      renderer.setScissor(half, 0, width - half, height);
      renderer.render(scene, camera2);
      blueCar.group.visible = blueVisible;
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, width, height);
    } else renderer.render(scene, camera);
    menuBackdropDirty = false;
  }
});
