export function createGameAudio(initiallyEnabled = true) {
  let enabled = initiallyEnabled;
  let context;
  let master;
  let engineGain;
  let engineLow;
  let engineHigh;
  let musicGain;
  let musicEnabled = true;
  let musicScene = 'off';
  let musicStep = 0;
  let nextMusicTime = 0;
  let lastHit = -1;

  function ensureContext() {
    if (context) return true;
    const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioContextClass) return false;
    try {
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = enabled ? 0.22 : 0;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0;
      musicGain.connect(master);
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      engineGain.connect(master);
      engineLow = context.createOscillator();
      engineLow.type = 'sawtooth';
      engineLow.frequency.value = 65;
      engineLow.connect(engineGain);
      engineHigh = context.createOscillator();
      engineHigh.type = 'triangle';
      engineHigh.frequency.value = 130;
      engineHigh.connect(engineGain);
      engineLow.start();
      engineHigh.start();
      return true;
    } catch {
      context = undefined;
      return false;
    }
  }

  function unlock() {
    if (!enabled || !ensureContext()) return;
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    if (enabled) unlock();
    if (context) master.gain.setTargetAtTime(enabled ? 0.22 : 0, context.currentTime, 0.04);
  }

  function setMusicEnabled(value) {
    musicEnabled = Boolean(value);
    if (context && !musicEnabled) musicGain.gain.setTargetAtTime(0, context.currentTime, 0.04);
  }

  const midiFrequency = (note) => 440 * 2 ** ((note - 69) / 12);
  const arrangements = {
    menu: {
      bpm: 94,
      bass: [45, 45, 48, 43],
      melody: [69, null, 72, null, 76, null, 72, null, 67, null, 69, null, 72, null, 64, null],
    },
    match: {
      bpm: 126,
      bass: [45, 48, 43, 50],
      melody: [69, 72, 76, null, 79, 76, 72, null, 67, 71, 74, null, 77, 74, 71, null],
    },
  };

  function musicTone(startFrequency, endFrequency, duration, volume, type, start) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFrequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(musicGain);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
    oscillator.addEventListener('ended', () => { oscillator.disconnect(); gain.disconnect(); }, { once: true });
  }

  function updateMusic(requestedScene) {
    if (!context) return;
    const scene = enabled && musicEnabled && arrangements[requestedScene] ? requestedScene : 'off';
    if (scene !== musicScene) {
      musicScene = scene;
      musicStep = 0;
      nextMusicTime = context.currentTime + 0.04;
      musicGain.gain.setTargetAtTime(scene === 'off' ? 0 : scene === 'menu' ? 0.28 : 0.36,
        context.currentTime, 0.12);
    }
    if (scene === 'off' || context.state !== 'running') return;
    const arrangement = arrangements[scene];
    const stepDuration = 60 / arrangement.bpm / 2;
    if (nextMusicTime < context.currentTime) nextMusicTime = context.currentTime + 0.02;
    while (nextMusicTime < context.currentTime + 0.18) {
      const position = musicStep % 16;
      const note = arrangement.melody[position];
      if (note != null) musicTone(midiFrequency(note), midiFrequency(note) * 0.997,
        scene === 'menu' ? 0.28 : 0.19, scene === 'menu' ? 0.075 : 0.095, 'triangle', nextMusicTime);
      if (position % 4 === 0) {
        const bass = midiFrequency(arrangement.bass[position / 4]);
        musicTone(bass, bass * 0.98, stepDuration * 2.3, 0.13, 'sine', nextMusicTime);
        if (scene === 'match') musicTone(115, 42, 0.17, 0.12, 'sine', nextMusicTime);
      }
      if (scene === 'match' && position % 4 === 2) musicTone(410, 160, 0.08, 0.035, 'triangle', nextMusicTime);
      musicStep++;
      nextMusicTime += stepDuration;
    }
  }

  function tone(startFrequency, endFrequency, duration, volume, type = 'sine', delay = 0) {
    if (!enabled || !context || context.state !== 'running') return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFrequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, volume), start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
    oscillator.addEventListener('ended', () => { oscillator.disconnect(); gain.disconnect(); }, { once: true });
  }

  function update(speed, boosting, drifting, active, scene = 'off') {
    if (!context) return;
    updateMusic(scene);
    const now = context.currentTime;
    const velocity = Math.min(40, Math.abs(speed));
    const base = 65 + velocity * 3.3 + (boosting ? 35 : 0);
    engineLow.frequency.setTargetAtTime(base, now, 0.06);
    engineHigh.frequency.setTargetAtTime(base * 2.02, now, 0.06);
    engineGain.gain.setTargetAtTime(enabled && active ? 0.035 + velocity * 0.0012 + (boosting ? 0.03 : 0) : 0,
      now, 0.06);
    if (enabled && active && drifting && velocity > 8 && now - lastHit > 0.25) {
      tone(760, 400, 0.16, 0.055, 'sawtooth');
      lastHit = now;
    }
  }

  function playHit(strength = 8) {
    if (!enabled || !context || context.currentTime - lastHit < 0.12) return;
    lastHit = context.currentTime;
    tone(190 + Math.min(100, strength * 4), 65, 0.18, Math.min(0.28, 0.08 + strength * 0.007), 'triangle');
  }

  function playPickup() {
    tone(420, 820, 0.18, 0.14, 'sine');
  }

  function playRing() {
    tone(290, 580, 0.3, 0.16, 'sine');
    tone(435, 870, 0.36, 0.11, 'triangle', 0.08);
  }

  function playGoal() {
    for (const [index, note] of [392, 523, 659, 784].entries()) {
      tone(note, note * 1.01, 0.3, 0.19, 'triangle', index * 0.1);
    }
  }

  function playSave() {
    tone(330, 500, 0.2, 0.17, 'triangle');
    tone(500, 740, 0.25, 0.14, 'sine', 0.13);
  }

  function playPulse(hit) {
    tone(180, 520, 0.3, 0.13, 'sawtooth');
    if (hit) tone(670, 280, 0.24, 0.14, 'triangle', 0.05);
  }

  function playCrash(strength = 0.5) {
    if (!enabled || !context || context.currentTime - lastHit < 0.18) return;
    lastHit = context.currentTime;
    tone(150 + strength * 60, 55, 0.16, 0.08 + strength * 0.12, 'sawtooth');
  }

  return { unlock, setEnabled, setMusicEnabled, update, playHit, playPickup, playRing, playGoal, playSave, playPulse, playCrash };
}
