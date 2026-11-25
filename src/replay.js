export function createReplayRecorder(maxFrames = 120) {
  const history = [];
  let frames = [];
  let time = 0;
  let playing = false;

  function capture(models, ball, playerVisible = false) {
    const cars = models.map((model, index) => ({
      visible: index === 0 && playerVisible ? true : model.group.visible,
      position: model.group.position.toArray(),
      quaternion: model.group.quaternion.toArray(),
    }));
    history.push({ cars, ballPosition: ball.position.toArray(), ballQuaternion: ball.quaternion.toArray() });
    if (history.length > maxFrames) history.shift();
  }

  function start() {
    if (history.length < 12) return false;
    frames = history.slice();
    time = 0;
    playing = true;
    return true;
  }

  function advance(dt) {
    if (!playing) return null;
    time += dt * 0.85;
    const index = Math.floor(time * 30);
    if (index >= frames.length) {
      playing = false;
      return null;
    }
    return frames[index];
  }

  function stop() {
    playing = false;
  }

  function clear() {
    stop();
    history.length = 0;
    frames = [];
    time = 0;
  }

  return { capture, start, advance, stop, clear, get playing() { return playing; } };
}
