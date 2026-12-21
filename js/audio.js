/**
 * Procedural Web Audio API Cosmic Soundscape
 * Synthesizes an evolving ambient score synchronized to the Big Bang timeline.
 */
export class CosmicAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
    this.subOsc = null;
    this.padOsc1 = null;
    this.padOsc2 = null;
    this.filter = null;
    this.bangTriggered = false;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.ctx.destination);

    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 260;
    this.filter.Q.value = 1.4;
    this.filter.connect(this.masterGain);

    // Deep sub-bass singularity drone
    this.subOsc = this.ctx.createOscillator();
    this.subOsc.type = 'sine';
    this.subOsc.frequency.value = 55; // A1
    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.35;
    this.subOsc.connect(subGain);
    subGain.connect(this.filter);

    // Warm harmonic fifth pad
    this.padOsc1 = this.ctx.createOscillator();
    this.padOsc1.type = 'triangle';
    this.padOsc1.frequency.value = 110; // A2
    const pad1Gain = this.ctx.createGain();
    pad1Gain.gain.value = 0.22;
    this.padOsc1.connect(pad1Gain);
    pad1Gain.connect(this.filter);

    this.padOsc2 = this.ctx.createOscillator();
    this.padOsc2.type = 'sine';
    this.padOsc2.frequency.value = 164.81; // E3
    const pad2Gain = this.ctx.createGain();
    pad2Gain.gain.value = 0.16;
    this.padOsc2.connect(pad2Gain);
    pad2Gain.connect(this.filter);

    this.subOsc.start();
    this.padOsc1.start();
    this.padOsc2.start();
  }

  toggle() {
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(this.enabled ? 0.32 : 0, now + 0.4);
    return this.enabled;
  }

  triggerBigBangBurst() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    // White noise burst through sweeping lowpass
    const bufferSize = this.ctx.sampleRate * 2.2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.7));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const burstFilter = this.ctx.createBiquadFilter();
    burstFilter.type = 'lowpass';
    burstFilter.frequency.setValueAtTime(1600, now);
    burstFilter.frequency.exponentialRampToValueAtTime(110, now + 2.0);

    const burstGain = this.ctx.createGain();
    burstGain.gain.setValueAtTime(0.45, now);
    burstGain.gain.exponentialRampToValueAtTime(0.001, now + 2.1);

    noise.connect(burstFilter);
    burstFilter.connect(burstGain);
    burstGain.connect(this.masterGain);
    noise.start(now);
  }

  update(timeSec, isPlaying) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    if (!isPlaying) {
      this.masterGain.gain.setTargetAtTime(0.08, now, 0.2);
      return;
    }
    this.masterGain.gain.setTargetAtTime(0.32, now, 0.2);

    // Big Bang ignition burst at t ~ 5.8s
    if (timeSec >= 5.6 && timeSec <= 6.4 && !this.bangTriggered) {
      this.bangTriggered = true;
      this.triggerBigBangBurst();
    } else if (timeSec < 5.0) {
      this.bangTriggered = false;
    }

    // Evolve filter & harmonic pitch across cosmic eras
    const progress = Math.min(1, Math.max(0, timeSec / 90));
    const cutoff = 180 + Math.sin(progress * Math.PI) * 520 + (progress > 0.75 ? 240 : 0);
    this.filter.frequency.setTargetAtTime(cutoff, now, 0.15);

    // Gentle pitch shift from tense A1/E3 to serene C2/G3 near Earth
    const earthBlend = Math.max(0, (progress - 0.75) / 0.25);
    const baseFreq = 55 + earthBlend * 10.4; // A1 -> C2
    this.subOsc.frequency.setTargetAtTime(baseFreq, now, 0.3);
    this.padOsc1.frequency.setTargetAtTime(baseFreq * 2, now, 0.3);
    this.padOsc2.frequency.setTargetAtTime(baseFreq * 3, now, 0.3);
  }
}
