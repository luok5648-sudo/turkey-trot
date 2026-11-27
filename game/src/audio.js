// All sound is synthesised with WebAudio: no audio files, no network, and the
// game stays silent until the player first presses a key or clicks (browsers
// require a gesture before an AudioContext may start).
export function createSoundBank() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.22;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone({ from, to = from, seconds, type = 'sine', when = 0, volume = 1 }) {
    if (muted || !ensure()) return;
    const start = context.currentTime + when;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(Math.max(to, 1), start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  function thud() {
    if (muted || !ensure()) return;
    const start = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(140, start);
    oscillator.frequency.exponentialRampToValueAtTime(45, start + 0.22);
    gain.gain.setValueAtTime(0.9, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + 0.3);
  }

  return {
    unlock() {
      ensure();
    },
    isMuted() {
      return muted;
    },
    toggleMuted() {
      muted = !muted;
      return muted;
    },
    /** Two-note gobble when a run starts. */
    gobble() {
      tone({ from: 320, to: 180, seconds: 0.12, type: 'square', volume: 0.5 });
      tone({ from: 300, to: 150, seconds: 0.16, type: 'square', when: 0.13, volume: 0.5 });
    },
    jump() {
      tone({ from: 280, to: 620, seconds: 0.14, type: 'sine', volume: 0.7 });
    },
    corn() {
      tone({ from: 880, seconds: 0.09, volume: 0.6 });
      tone({ from: 1318, seconds: 0.12, when: 0.07, volume: 0.6 });
    },
    goldenCorn() {
      tone({ from: 880, seconds: 0.1, volume: 0.6 });
      tone({ from: 1108, seconds: 0.1, when: 0.08, volume: 0.6 });
      tone({ from: 1318, seconds: 0.16, when: 0.16, volume: 0.6 });
    },
    hit() {
      thud();
      tone({ from: 220, to: 90, seconds: 0.25, type: 'sawtooth', volume: 0.5 });
    },
    stageUp() {
      tone({ from: 523, seconds: 0.12, volume: 0.6 });
      tone({ from: 784, seconds: 0.18, when: 0.1, volume: 0.6 });
    },
    win() {
      [523, 659, 784, 1046].forEach((note, index) =>
        tone({ from: note, seconds: 0.22, when: index * 0.13, volume: 0.65 }),
      );
    },
    caught() {
      [392, 370, 349, 311].forEach((note, index) =>
        tone({ from: note, seconds: 0.28, when: index * 0.2, type: 'triangle', volume: 0.6 }),
      );
    },
  };
}
