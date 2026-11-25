export const CARS = [
  { id: 'classic', name: 'Clásico', color: 0x2299e8 },
  { id: 'sport', name: 'Deportivo', color: 0x1fa8d9 },
  { id: 'comet', name: 'Cometa', color: 0x64d9ed },
  { id: 'phoenix', name: 'Fénix', color: 0x3667be },
  { id: 'titan', name: 'Titán', color: 0x243b76 },
  { id: 'ray', name: 'Rayo', color: 0x278ad1 },
  { id: 'fury', name: 'Furia', color: 0x245398 },
  { id: 'idol', name: 'Ídolo', color: 0xb1e5f4 },
  { id: 'nova', name: 'Nova', color: 0x7357d9, boxOnly: true },
  { id: 'meteor', name: 'Meteoro', color: 0xe26739, boxOnly: true },
  { id: 'vortex', name: 'Vórtice', color: 0x42b6ab, boxOnly: true },
  { id: 'eclipse', name: 'Eclipse', color: 0x636682, boxOnly: true },
  { id: 'spectra', name: 'Espectro', color: 0xc76bd6, boxOnly: true },
  { id: 'aurora', name: 'Aurora', color: 0x54d4dc, boxOnly: true },
  { id: 'inferno', name: 'Infierno', color: 0xd94b3b, boxOnly: true },
  { id: 'storm', name: 'Tormenta', color: 0x568de2, boxOnly: true },
  { id: 'colossus', name: 'Coloso', color: 0x9e774c, boxOnly: true },
  { id: 'chimera', name: 'Quimera', color: 0xa869b8, boxOnly: true },
  { id: 'arrow', name: 'Flecha', color: 0x59cdd4, boxOnly: true },
  { id: 'leviathan', name: 'Leviatán', color: 0x277c91, boxOnly: true },
  { id: 'sovereign', name: 'Soberano', color: 0xf4d28a, shopOnly: true },
  { id: 'phantom', name: 'Fantasma', color: 0x99e8fa, shopOnly: true },
  { id: 'dragon', name: 'Dragón Imperial', color: 0xc52832, shopOnly: true },
];

export const COLOR_PAIRS = [
  { id: 'blue', name: 'Azul', rivalName: 'Naranja', player: 0x1fa8d9, rival: 0xffa24a },
  { id: 'orange', name: 'Naranja', rivalName: 'Azul', player: 0xff8a38, rival: 0x38a7ef },
  { id: 'green', name: 'Verde', rivalName: 'Morado', player: 0x4ad88c, rival: 0xb875ff },
  { id: 'purple', name: 'Morado', rivalName: 'Verde', player: 0xa374f5, rival: 0x77de6d },
  { id: 'red', name: 'Rojo', rivalName: 'Cian', player: 0xef5962, rival: 0x5ad7e8 },
  { id: 'yellow', name: 'Amarillo', rivalName: 'Índigo', player: 0xeac75b, rival: 0x7164e8 },
  { id: 'gold', name: 'Dorado', rivalName: 'Azul oscuro', player: 0xffca58, rival: 0x3161b6, unlockLevel: 2 },
  { id: 'graphite', name: 'Grafito', rivalName: 'Naranja', player: 0x71849b, rival: 0xff9d45, unlockLevel: 5 },
  { id: 'ice', name: 'Hielo', rivalName: 'Coral', player: 0xb7f4ff, rival: 0xf47d5d, unlockLevel: 8 },
  { id: 'nebula', name: 'Nebulosa', rivalName: 'Lima', player: 0x8458db, rival: 0xb5f05a, boxOnly: true },
  { id: 'lava', name: 'Lava', rivalName: 'Turquesa', player: 0xec6033, rival: 0x42d9d0, boxOnly: true },
  { id: 'mint', name: 'Menta', rivalName: 'Fucsia', player: 0x70e7ba, rival: 0xd65caa, boxOnly: true },
  { id: 'rose', name: 'Rosa', rivalName: 'Azul profundo', player: 0xf082bc, rival: 0x3677c5, boxOnly: true },
  { id: 'ocean', name: 'Océano', rivalName: 'Ámbar', player: 0x2c9ebf, rival: 0xf5b044, boxOnly: true },
  { id: 'sunset', name: 'Atardecer', rivalName: 'Índigo', player: 0xf6a267, rival: 0x6268c3, boxOnly: true },
  { id: 'pearl', name: 'Perla', rivalName: 'Borgoña', player: 0xe6edf2, rival: 0x8a3559, boxOnly: true },
  { id: 'amethyst', name: 'Amatista', rivalName: 'Lima', player: 0xb38cff, rival: 0x9dd93c, boxOnly: true },
  { id: 'cobalt', name: 'Cobalto', rivalName: 'Cobre', player: 0x3c63e8, rival: 0xe18a52, boxOnly: true },
  { id: 'coral', name: 'Coral', rivalName: 'Turquesa', player: 0xff8777, rival: 0x29bdb9, boxOnly: true },
  { id: 'ember-paint', name: 'Brasa', rivalName: 'Azul hielo', player: 0xdb5439, rival: 0x65c7ed, boxOnly: true },
  { id: 'emerald-paint', name: 'Esmeralda', rivalName: 'Magenta', player: 0x38ba78, rival: 0xd45aad, boxOnly: true },
  { id: 'sky', name: 'Cielo', rivalName: 'Granate', player: 0x73ccfa, rival: 0x9f3545, boxOnly: true },
  { id: 'wine', name: 'Vino', rivalName: 'Crema', player: 0x872f5d, rival: 0xe7d2a7, boxOnly: true },
  { id: 'watermelon', name: 'Sandía', rivalName: 'Azul noche', player: 0xf25f77, rival: 0x334e9c, boxOnly: true },
  { id: 'steel', name: 'Acero', rivalName: 'Cobre', player: 0x8da5b8, rival: 0xc97943, boxOnly: true },
  { id: 'copper-paint', name: 'Cobre', rivalName: 'Petróleo', player: 0xc87c52, rival: 0x317f87, boxOnly: true },
  { id: 'ultraviolet', name: 'Ultravioleta', rivalName: 'Amarillo', player: 0x713dc8, rival: 0xe9cc4d, boxOnly: true },
  { id: 'moonstone', name: 'Piedra lunar', rivalName: 'Cobre', player: 0x9bcde2, rival: 0xca7953, boxOnly: true },
  { id: 'moss', name: 'Musgo', rivalName: 'Coral', player: 0x6da982, rival: 0xe87e6b, boxOnly: true },
  { id: 'saffron', name: 'Azafrán', rivalName: 'Azul noche', player: 0xe2a844, rival: 0x344c9d, boxOnly: true },
  { id: 'royal', name: 'Realeza', rivalName: 'Plata', player: 0x6835b6, rival: 0xcbd4db, shopOnly: true },
];

export const WHEEL_STYLES = [
  { id: 'standard', name: 'Serie', color: 0x778a91 },
  { id: 'neon', name: 'Neón', color: 0x5eeaff, glow: 0.8, unlockLevel: 3 },
  { id: 'gold', name: 'Oro', color: 0xffc453, glow: 0.35, unlockLevel: 6 },
  { id: 'magenta', name: 'Plasma', color: 0xff65d6, glow: 0.8, unlockLevel: 9 },
  { id: 'prism', name: 'Prisma', color: 0xe4f8ff, glow: 1.2, boxOnly: true },
  { id: 'copper', name: 'Cobre', color: 0xd37a4a, glow: 0.2, boxOnly: true },
  { id: 'glacier', name: 'Glaciar', color: 0x9cecff, glow: 0.9, boxOnly: true },
  { id: 'venom', name: 'Veneno', color: 0x94ef54, glow: 0.85, boxOnly: true },
  { id: 'solar', name: 'Solar', color: 0xffd162, glow: 1, boxOnly: true },
  { id: 'midnight', name: 'Medianoche', color: 0x475ad2, glow: 0.55, boxOnly: true },
  { id: 'aurora', name: 'Aurora', color: 0x7bf5d9, glow: 1.05, boxOnly: true },
  { id: 'ruby', name: 'Rubí', color: 0xff476d, glow: 0.95, boxOnly: true },
  { id: 'sapphire', name: 'Zafiro', color: 0x4b8cff, glow: 1.05, boxOnly: true },
  { id: 'amber', name: 'Ámbar', color: 0xffa746, glow: 0.8, boxOnly: true },
  { id: 'jade', name: 'Jade', color: 0x61e2b0, glow: 0.9, boxOnly: true },
  { id: 'opal', name: 'Ópalo', color: 0xbab5ff, glow: 0.85, boxOnly: true },
  { id: 'carmine', name: 'Carmín', color: 0xe74757, glow: 0.85, boxOnly: true },
  { id: 'chrome-wheel', name: 'Cromo', color: 0xdce8ec, glow: 0.35, boxOnly: true },
  { id: 'turbine', name: 'Turbina', color: 0x54d4dd, glow: 1, boxOnly: true },
  { id: 'eclipse-wheel', name: 'Eclipse', color: 0x7f7ac9, glow: 0.95, boxOnly: true },
  { id: 'moon-wheel', name: 'Luna', color: 0xb9dcf3, glow: 1.1, boxOnly: true },
  { id: 'ember-wheel', name: 'Ascua', color: 0xf7a65d, glow: 1.1, boxOnly: true },
  { id: 'diamond', name: 'Diamante', color: 0xd9ffff, glow: 1.5, shopOnly: true },
  { id: 'orbit', name: 'Órbita', color: 0xffcf70, glow: 1.7, shopOnly: true },
];

export const BOOST_STYLES = [
  { id: 'standard', name: 'Original' },
  { id: 'violet', name: 'Violeta', color: 0xb06cff, unlockLevel: 4 },
  { id: 'ember', name: 'Fuego', color: 0xff6338, unlockLevel: 7 },
  { id: 'emerald', name: 'Esmeralda', color: 0x43f4a4, unlockLevel: 10 },
  { id: 'frost', name: 'Escarcha', color: 0xa8edff, boxOnly: true },
  { id: 'crimson', name: 'Carmesí', color: 0xf04b68, boxOnly: true },
  { id: 'solar', name: 'Solar', color: 0xffd452, boxOnly: true },
  { id: 'toxic', name: 'Tóxico', color: 0xa7f05e, boxOnly: true },
  { id: 'electric', name: 'Eléctrico', color: 0x5fbdff, boxOnly: true },
  { id: 'pink', name: 'Rosa neón', color: 0xff6ad8, boxOnly: true },
  { id: 'lightning', name: 'Relámpago', color: 0xd9f7ff, boxOnly: true },
  { id: 'comet-boost', name: 'Cometa', color: 0x9ae4f6, boxOnly: true },
  { id: 'igneous', name: 'Ígneo', color: 0xff803d, boxOnly: true },
  { id: 'boreal', name: 'Boreal', color: 0x74e9bc, boxOnly: true },
  { id: 'rainbow', name: 'Iris', color: 0xc383ff, boxOnly: true },
  { id: 'diamond-boost', name: 'Diamante', color: 0xd2ffff, boxOnly: true },
  { id: 'ultra-boost', name: 'Ultravioleta', color: 0x9a63ff, boxOnly: true },
  { id: 'turquoise', name: 'Turquesa', color: 0x52e6dd, boxOnly: true },
  { id: 'moonmist', name: 'Niebla lunar', color: 0x9dc9ff, coreColor: 0xebf7ff, boxOnly: true },
  { id: 'verdant', name: 'Brote', color: 0x43c99d, coreColor: 0xd1ff9b, boxOnly: true },
  { id: 'starlight', name: 'Luz estelar', color: 0xffe7a3, shopOnly: true },
  { id: 'dragonfire', name: 'Fuego de dragón', color: 0xff572e, coreColor: 0x79e9ff, shopOnly: true },
  { id: 'eclipse-boost', name: 'Eclipse dorado', color: 0x6e43d7, coreColor: 0xffdf76, shopOnly: true },
];

export const SHOP_ITEMS = [
  { category: 'cars', id: 'dragon', price: 45000, description: 'Alas, cresta y cuernos de dragón · pieza legendaria', featured: true },
  { category: 'cars', id: 'sovereign', price: 24000, description: 'Coche de lujo con corona aerodinámica' },
  { category: 'cars', id: 'phantom', price: 21000, description: 'Coche espectral con aletas luminosas' },
  { category: 'colors', id: 'royal', price: 13000, description: 'Pintura violeta de edición exclusiva' },
  { category: 'wheels', id: 'diamond', price: 11000, description: 'Llantas de brillo diamante' },
  { category: 'boosts', id: 'starlight', price: 9000, description: 'Estela dorada de luz estelar' },
  { category: 'decals', id: 'scales', price: 16000, description: 'Escamas luminosas sobre el capó' },
  { category: 'boosts', id: 'dragonfire', price: 18500, description: 'Llama naranja con núcleo azul hielo' },
  { category: 'goals', id: 'crown', price: 22500, description: 'Corona dorada y lluvia de chispas' },
  { category: 'goals', id: 'portal', price: 27500, description: 'Portal violeta y partículas en espiral' },
  { category: 'goals', id: 'firestorm', price: 32500, description: 'Explosión de fuego y onda de choque' },
  { category: 'decals', id: 'astral', price: 28500, description: 'Sello geométrico brillante grabado en el capó' },
  { category: 'boosts', id: 'eclipse-boost', price: 31000, description: 'Llama violeta con núcleo de luz dorada' },
  { category: 'wheels', id: 'orbit', price: 34000, description: 'Aros dorados con brillo intenso' },
  { category: 'goals', id: 'supernova', price: 55000, description: 'Estallido estelar con doble onda de luz', featured: true },
];

export const GOAL_STYLES = [
  { id: 'standard', name: 'Clásica' },
  { id: 'crown', name: 'Corona Real', shopOnly: true },
  { id: 'portal', name: 'Portal Cósmico', shopOnly: true },
  { id: 'firestorm', name: 'Tormenta Ígnea', shopOnly: true },
  { id: 'supernova', name: 'Supernova', shopOnly: true },
];

export const FINISH_STYLES = [
  { id: 'gloss', name: 'Brillo', metalness: 0.48, roughness: 0.29, clearcoat: 0.85 },
  { id: 'matte', name: 'Mate', metalness: 0.1, roughness: 0.85, clearcoat: 0.08 },
  { id: 'chrome', name: 'Cromo', metalness: 0.9, roughness: 0.14, clearcoat: 0.9 },
];

export const DECAL_STYLES = [
  { id: 'none', name: 'Sin vinilo' },
  { id: 'stripes', name: 'Rayas' },
  { id: 'bolt', name: 'Rayo' },
  { id: 'scales', name: 'Escamas de dragón', shopOnly: true },
  { id: 'astral', name: 'Sello astral', shopOnly: true },
];

export const LEVEL_REWARDS = [
  { level: 2, label: 'Pintura dorada' },
  { level: 3, label: 'Llantas de neón' },
  { level: 4, label: 'Turbo violeta' },
  { level: 5, label: 'Pintura grafito' },
  { level: 6, label: 'Llantas de oro' },
  { level: 7, label: 'Turbo de fuego' },
  { level: 8, label: 'Pintura hielo' },
  { level: 9, label: 'Llantas plasma' },
  { level: 10, label: 'Turbo esmeralda' },
];

export const MISSIONS = [
  { id: 'goals', metric: 'goals', target: 3, car: 'comet' },
  { id: 'boost', metric: 'boost', target: 10, car: 'phoenix' },
  { id: 'wins', metric: 'wins', target: 1, car: 'titan' },
  { id: 'double-jumps', metric: 'doubleJumps', target: 8, car: 'ray' },
  { id: 'demolitions', metric: 'demolitions', target: 1, car: 'fury' },
  { id: 'goals-expert', metric: 'goals', target: 10, car: 'idol' },
];

const STORAGE_KEY = 'turbo-arena-progress-v3';
export const COIN_BOX_CHANCE = 0.85;
const BOX_CATEGORY_WEIGHTS = { cars: 1, colors: 3, wheels: 3, boosts: 3 };
export const XP_PER_LEVEL = 100;

export function levelProgress(totalXp) {
  const xp = Number.isSafeInteger(totalXp) && totalXp >= 0 ? totalXp : 0;
  return { level: Math.floor(xp / XP_PER_LEVEL) + 1,
    current: xp % XP_PER_LEVEL, required: XP_PER_LEVEL, total: xp };
}

export function isColorUnlocked(profile, colorId) {
  const color = COLOR_PAIRS.find((item) => item.id === colorId);
  return Boolean(color && (!color.boxOnly && !color.shopOnly && levelProgress(profile.xp).level >= (color.unlockLevel || 1)
    || profile.boxUnlocks?.colors?.includes(colorId) || profile.shopUnlocks?.colors?.includes(colorId)));
}

export function isWheelUnlocked(profile, wheelId) {
  const wheel = WHEEL_STYLES.find((item) => item.id === wheelId);
  return Boolean(wheel && (!wheel.boxOnly && !wheel.shopOnly && levelProgress(profile.xp).level >= (wheel.unlockLevel || 1)
    || profile.boxUnlocks?.wheels?.includes(wheelId) || profile.shopUnlocks?.wheels?.includes(wheelId)));
}

export function isBoostStyleUnlocked(profile, styleId) {
  const style = BOOST_STYLES.find((item) => item.id === styleId);
  return Boolean(style && (!style.boxOnly && !style.shopOnly && levelProgress(profile.xp).level >= (style.unlockLevel || 1)
    || profile.boxUnlocks?.boosts?.includes(styleId) || profile.shopUnlocks?.boosts?.includes(styleId)));
}

export function isDecalUnlocked(profile, decalId) {
  const decal = DECAL_STYLES.find((item) => item.id === decalId);
  return Boolean(decal && (!decal.shopOnly || profile.shopUnlocks?.decals?.includes(decalId)));
}

export function isGoalStyleUnlocked(profile, styleId) {
  const style = GOAL_STYLES.find((item) => item.id === styleId);
  return Boolean(style && (!style.shopOnly || profile.shopUnlocks?.goals?.includes(styleId)));
}

export function addExperience(profile, points) {
  const before = levelProgress(profile.xp);
  if (Number.isSafeInteger(points) && points > 0) {
    profile.xp = Math.min(Number.MAX_SAFE_INTEGER, before.total + points);
  }
  const after = levelProgress(profile.xp);
  return { ...after, leveledUp: after.level > before.level,
    boxesEarned: awardBoxes(profile, after.level - before.level) };
}

export function isUnlocked(profile, carId) {
  if (!CARS.some((car) => car.id === carId)) return false;
  if (carId === 'classic' || carId === 'sport') return true;
  const mission = MISSIONS.find((item) => item.car === carId);
  return Boolean(profile.boxUnlocks?.cars?.includes(carId) || profile.shopUnlocks?.cars?.includes(carId)
    || mission && profile[mission.metric] >= mission.target);
}

export function availableBoxRewards(profile) {
  return [
    { category: 'cars', items: CARS.filter((item) => !item.shopOnly && !isUnlocked(profile, item.id)) },
    { category: 'colors', items: COLOR_PAIRS.filter((item) => !item.shopOnly && !isColorUnlocked(profile, item.id)) },
    { category: 'wheels', items: WHEEL_STYLES.filter((item) => !item.shopOnly && !isWheelUnlocked(profile, item.id)) },
    { category: 'boosts', items: BOOST_STYLES.filter((item) => !item.shopOnly && !isBoostStyleUnlocked(profile, item.id)) },
  ].filter((group) => group.items.length > 0);
}

export function awardBoxes(profile, count) {
  if (!Number.isSafeInteger(count) || count <= 0) return 0;
  const previous = Number.isSafeInteger(profile.boxes) && profile.boxes >= 0 ? profile.boxes : 0;
  profile.boxes = Math.min(Number.MAX_SAFE_INTEGER, previous + count);
  return profile.boxes - previous;
}

export function claimHatTrickReward(profile, game) {
  if (game.training || game.hatTrickAwarded || game.scoreBlue < 3) return false;
  game.hatTrickAwarded = true;
  profile.coins = Math.min(Number.MAX_SAFE_INTEGER, profile.coins + 300);
  awardBoxes(profile, 1);
  return true;
}

export function openBox(profile, random = Math.random) {
  if (!profile.boxes) return null;
  const groups = availableBoxRewards(profile);
  const roll = () => Math.min(0.999999, Math.max(0, Number(random()) || 0));
  const pick = (length) => Math.floor(roll() * length);
  if (!groups.length || roll() < COIN_BOX_CHANCE) {
    const amount = [80, 140, 220][pick(3)];
    profile.coins = Math.min(Number.MAX_SAFE_INTEGER, (profile.coins || 0) + amount);
    profile.boxes--;
    return { category: 'coins', amount, name: `${amount} monedas` };
  }
  const totalWeight = groups.reduce((total, group) => total + BOX_CATEGORY_WEIGHTS[group.category], 0);
  let categoryRoll = roll() * totalWeight;
  const group = groups.find((candidate) => {
    categoryRoll -= BOX_CATEGORY_WEIGHTS[candidate.category];
    return categoryRoll < 0;
  }) || groups.at(-1);
  const item = group.items[pick(group.items.length)];
  profile.boxUnlocks[group.category].push(item.id);
  profile.boxes--;
  return { category: group.category, id: item.id, name: item.name };
}

export function buyShopItem(profile, category, id) {
  const item = SHOP_ITEMS.find((entry) => entry.category === category && entry.id === id);
  if (!item) return false;
  const unlocks = profile.shopUnlocks?.[category];
  if (!Array.isArray(unlocks) || unlocks.includes(id) || !Number.isSafeInteger(profile.coins)
    || profile.coins < item.price) return false;
  profile.coins -= item.price;
  unlocks.push(id);
  return true;
}

export const DEFAULT_BINDINGS = {
  forward: 'KeyW', reverse: 'KeyS', left: 'KeyA', right: 'KeyD',
  boost: 'ShiftLeft', jump: 'Space', drift: 'KeyE',
  ballCamera: 'KeyC', firstPerson: 'KeyV', pause: 'KeyP',
  restart: 'KeyR', trainingReset: 'KeyB', trainingServe: 'KeyT',
};

export const DEFAULT_SETTINGS = {
  sound: true,
  music: true,
  autoReplay: true,
  nightMode: false,
  cameraFov: 68,
  cameraDistance: 9,
  cameraSmoothing: 5,
  steeringSensitivity: 1,
  gamepadDeadzone: 0.18,
  trainingDifficulty: 'normal',
  bindings: DEFAULT_BINDINGS,
};

const SETTING_RANGES = {
  cameraFov: [55, 95], cameraDistance: [6, 15], cameraSmoothing: [2, 12],
  steeringSensitivity: [0.5, 1.5], gamepadDeadzone: [0.05, 0.35],
};

export function isBindableCode(code) {
  return code !== 'KeyM' && typeof code === 'string'
    && /^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Control(Left|Right)|Space)$/.test(code);
}

function loadSettings(saved) {
  const source = saved && typeof saved === 'object' ? saved : {};
  const settings = { ...DEFAULT_SETTINGS, bindings: { ...DEFAULT_BINDINGS } };
  if (typeof source.sound === 'boolean') settings.sound = source.sound;
  if (typeof source.music === 'boolean') settings.music = source.music;
  if (typeof source.autoReplay === 'boolean') settings.autoReplay = source.autoReplay;
  if (typeof source.nightMode === 'boolean') settings.nightMode = source.nightMode;
  if (['easy', 'normal', 'hard'].includes(source.trainingDifficulty)) {
    settings.trainingDifficulty = source.trainingDifficulty;
  }
  for (const [key, [min, max]] of Object.entries(SETTING_RANGES)) {
    if (Number.isFinite(source[key]) && source[key] >= min && source[key] <= max) settings[key] = source[key];
  }
  if (source.bindings && typeof source.bindings === 'object') {
    for (const action of Object.keys(DEFAULT_BINDINGS)) {
      const code = source.bindings[action];
      if (isBindableCode(code)) {
        settings.bindings[action] = code;
      }
    }
  }
  return settings;
}

export function loadProfile() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch { /* Storage may be unavailable. */ }
  const profile = { goals: 0, boost: 0, wins: 0, doubleJumps: 0, demolitions: 0,
    ritualBest: 0, xp: 0,
    boxes: 3, coins: 0, boxUnlocks: { cars: [], colors: [], wheels: [], boosts: [] },
    shopUnlocks: { cars: [], colors: [], wheels: [], boosts: [], decals: [], goals: [] },
    selectedCar: 'sport', selectedColor: 'blue', selectedWheel: 'standard',
    selectedBoostStyle: 'standard', selectedFinish: 'gloss', selectedDecal: 'none',
    selectedGoalStyle: 'standard',
    settings: loadSettings(saved.settings) };
  for (const metric of ['goals', 'boost', 'wins', 'doubleJumps', 'demolitions']) {
    if (Number.isSafeInteger(saved[metric]) && saved[metric] >= 0) profile[metric] = saved[metric];
  }
  if (Number.isSafeInteger(saved.xp) && saved.xp >= 0) profile.xp = saved.xp;
  if (Number.isSafeInteger(saved.boxes) && saved.boxes >= 0) profile.boxes = saved.boxes;
  if (Number.isSafeInteger(saved.coins) && saved.coins >= 0) profile.coins = saved.coins;
  if (Number.isSafeInteger(saved.ritualBest) && saved.ritualBest >= 0) profile.ritualBest = saved.ritualBest;
  for (const [category, items] of [['cars', CARS], ['colors', COLOR_PAIRS],
    ['wheels', WHEEL_STYLES], ['boosts', BOOST_STYLES]]) {
    const savedIds = saved.boxUnlocks?.[category];
    if (Array.isArray(savedIds)) profile.boxUnlocks[category] = [...new Set(savedIds.filter((id) =>
      typeof id === 'string' && items.some((item) => item.id === id && !item.shopOnly)))];
    const shopIds = saved.shopUnlocks?.[category];
    if (Array.isArray(shopIds)) profile.shopUnlocks[category] = [...new Set(shopIds.filter((id) =>
      typeof id === 'string' && SHOP_ITEMS.some((item) => item.category === category && item.id === id)))];
  }
  if (Array.isArray(saved.shopUnlocks?.decals)) profile.shopUnlocks.decals = [...new Set(saved.shopUnlocks.decals.filter((id) =>
    typeof id === 'string' && SHOP_ITEMS.some((item) => item.category === 'decals' && item.id === id)))];
  if (Array.isArray(saved.shopUnlocks?.goals)) profile.shopUnlocks.goals = [...new Set(saved.shopUnlocks.goals.filter((id) =>
    typeof id === 'string' && GOAL_STYLES.some((item) => item.id === id && item.shopOnly)))];
  if (CARS.some((car) => car.id === saved.selectedCar) && isUnlocked(profile, saved.selectedCar)) {
    profile.selectedCar = saved.selectedCar;
  }
  if (isColorUnlocked(profile, saved.selectedColor)) profile.selectedColor = saved.selectedColor;
  if (isWheelUnlocked(profile, saved.selectedWheel)) profile.selectedWheel = saved.selectedWheel;
  if (isBoostStyleUnlocked(profile, saved.selectedBoostStyle)) profile.selectedBoostStyle = saved.selectedBoostStyle;
  if (FINISH_STYLES.some((style) => style.id === saved.selectedFinish)) profile.selectedFinish = saved.selectedFinish;
  if (isDecalUnlocked(profile, saved.selectedDecal)) profile.selectedDecal = saved.selectedDecal;
  if (isGoalStyleUnlocked(profile, saved.selectedGoalStyle)) profile.selectedGoalStyle = saved.selectedGoalStyle;
  return profile;
}

export function saveProfile(profile) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch { /* Keep progress for this session. */ }
}
