// Blora Cup audio: small WebAudio effects, no files. The crowd cheer is a noise
// swell, the whistle is two tones, the kick is a low thump. Created on the
// first user gesture; silent in headless shot mode.
export function createAudio() {
  let ctx = null;

  function ensure() {
    if (ctx) return ctx;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
    return ctx;
  }

  function unlock() {
    const ac = ensure();
    if (ac && ac.state === 'suspended') ac.resume();
  }

  function thump() {
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(55, ac.currentTime + 0.12);
    gain.gain.setValueAtTime(0.5, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 0.15);
  }

  function whistle(long) {
    const ac = ensure();
    if (!ac) return;
    const total = long ? 0.7 : 0.35;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2350, ac.currentTime);
    osc.frequency.setValueAtTime(2350, ac.currentTime + total * 0.5);
    osc.frequency.setValueAtTime(2500, ac.currentTime + total * 0.5);
    gain.gain.setValueAtTime(0.12, ac.currentTime);
    gain.gain.setValueAtTime(0.12, ac.currentTime + total * 0.8);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + total);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + total);
  }

  function cheer() {
    const ac = ensure();
    if (!ac) return;
    const duration = 1.8;
    const buffer = ac.createBuffer(1, ac.sampleRate * duration, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.4, ac.currentTime + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start();
  }

  return { unlock, thump, whistle, cheer };
}
