/**
 * Procedural Web Audio API Cosmic Sound & Effects Engine
 *
 * Synthesizes:
 * 1. Studio FX Rack: Convolution Cosmic Reverb, Stereo Space Delay, Dynamic Filter, Compressor
 * 2. Evolving Multi-Voice Ambient Score across all 8 epochs
 * 3. Synchronized Sound Effects (SFX):
 *    - Gravitational compression riser before t=5.75s
 *    - Multi-layered Big Bang detonation (sub-bass drop + shockwave thunder + plasma burst)
 *    - First Light (CMB) crystalline shimmer chord
 *    - Population III twinkling star-ignition chimes (stereo panned)
 *    - Galactic & planetary flyby Doppler whooshes
 *    - Protosun ignition swell
 *    - Earth arrival chime + LFO-modulated ocean/atmosphere breeze
 * 4. Subtle futuristic UI micro-sounds (chapter jump, play/pause, controls)
 */

const EPOCH_ORDER = [
  'singularity',
  'inflation',
  'cmb',
  'first-stars',
  'milky-way',
  'solar-nebula',
  'solar-system',
  'earth',
];

export class CosmicAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true; // Desired state: Sound & FX ON by default
    this.unlocked = false;
    this.volume = 0.75;

    // Master bus & FX nodes
    this.masterGain = null;
    this.compressor = null;
    this.dryBus = null;
    this.reverbSend = null;
    this.delaySend = null;
    this.convolver = null;
    this.delayNode = null;
    this.delayFeedback = null;

    // Continuous score & texture nodes
    this.scoreFilter = null;
    this.subOsc = null;
    this.subTensionOsc = null;
    this.padOsc1 = null;
    this.padOsc2 = null;
    this.padOsc3 = null;
    this.padOsc4 = null;
    this.pad3Gain = null;
    this.pad4Gain = null;

    // Continuous noise texture (plasma / nebula / Earth ocean wind)
    this.noiseSource = null;
    this.noiseFilter = null;
    this.noiseGain = null;
    this.oceanLfo = null;
    this.oceanLfoGain = null;

    // Timeline event tracking
    this.lastTime = 0;
    this.riserTriggered = false;
    this.bangTriggered = false;
    this.lastEpochId = null;
    this.starSparkTimer = 0;
    this.flybyFlags = { p1: false, p2: false, p3: false };
    this.onStateChange = null;
  }

  /**
   * Create AudioContext and wire up FX rack + continuous generators.
   */
  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();

    // Master Compressor -> Master Gain -> Destination
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 4;
    this.compressor.attack.value = 0.005;
    this.compressor.release.value = 0.25;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;

    this.compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Dry Bus
    this.dryBus = this.ctx.createGain();
    this.dryBus.gain.value = 0.85;
    this.dryBus.connect(this.compressor);

    // Cosmic Hall Convolution Reverb Send
    this.reverbSend = this.ctx.createGain();
    this.reverbSend.gain.value = 0.48;
    this.convolver = this.ctx.createConvolver();
    this.convolver.buffer = this._createReverbImpulse(3.6, 2.6);
    const reverbTone = this.ctx.createBiquadFilter();
    reverbTone.type = 'lowpass';
    reverbTone.frequency.value = 3800;
    this.reverbSend.connect(this.convolver);
    this.convolver.connect(reverbTone);
    reverbTone.connect(this.compressor);

    // Stereo Space Delay Send
    this.delaySend = this.ctx.createGain();
    this.delaySend.gain.value = 0.3;
    this.delayNode = this.ctx.createDelay(2.0);
    this.delayNode.delayTime.value = 0.38;
    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.value = 0.42;
    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 2400;

    this.delaySend.connect(this.delayNode);
    this.delayNode.connect(delayFilter);
    delayFilter.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    delayFilter.connect(this.compressor);
    delayFilter.connect(this.reverbSend);

    // Build continuous harmonic pad + noise texture
    this._initContinuousScore();
    this._initNoiseTexture();

    this.ctx.onstatechange = () => {
      const running = this.ctx && this.ctx.state === 'running';
      if (running && !this.unlocked) {
        this.unlocked = true;
        this._syncMasterVolume();
        if (this.onStateChange) this.onStateChange();
      }
    };

    if (this.ctx.state === 'running') {
      this.unlocked = true;
      this._syncMasterVolume();
    }
  }

  _createReverbImpulse(duration = 3.5, decay = 2.5) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = Math.random() * 2 - 1;
        // Soften highs over time for deep warm space hall
        lp = lp * 0.65 + white * 0.35;
        data[i] = lp * env;
      }
    }
    return impulse;
  }

  _createNoiseBuffer(seconds = 4.0, pink = true) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const buffer = this.ctx.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (!pink) {
        data[i] = white;
      } else {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  _initContinuousScore() {
    this.scoreFilter = this.ctx.createBiquadFilter();
    this.scoreFilter.type = 'lowpass';
    this.scoreFilter.frequency.value = 240;
    this.scoreFilter.Q.value = 1.6;
    this.scoreFilter.connect(this.dryBus);
    this.scoreFilter.connect(this.reverbSend);

    // Sub-bass drone
    this.subOsc = this.ctx.createOscillator();
    this.subOsc.type = 'sine';
    this.subOsc.frequency.value = 55;
    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.32;
    this.subOsc.connect(subGain);
    subGain.connect(this.scoreFilter);

    // Slight detuned beat oscillator for Singularity tension
    this.subTensionOsc = this.ctx.createOscillator();
    this.subTensionOsc.type = 'sine';
    this.subTensionOsc.frequency.value = 56.2;
    const tensionGain = this.ctx.createGain();
    tensionGain.gain.value = 0.14;
    this.subTensionOsc.connect(tensionGain);
    tensionGain.connect(this.scoreFilter);

    // Warm harmonic chord voices
    this.padOsc1 = this.ctx.createOscillator();
    this.padOsc1.type = 'triangle';
    this.padOsc1.frequency.value = 110;
    const g1 = this.ctx.createGain();
    g1.gain.value = 0.16;
    this.padOsc1.connect(g1);
    g1.connect(this.scoreFilter);

    this.padOsc2 = this.ctx.createOscillator();
    this.padOsc2.type = 'sine';
    this.padOsc2.frequency.value = 164.81;
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.13;
    this.padOsc2.connect(g2);
    g2.connect(this.scoreFilter);

    this.padOsc3 = this.ctx.createOscillator();
    this.padOsc3.type = 'sine';
    this.padOsc3.frequency.value = 220;
    this.pad3Gain = this.ctx.createGain();
    this.pad3Gain.gain.value = 0.0;
    this.padOsc3.connect(this.pad3Gain);
    this.pad3Gain.connect(this.scoreFilter);

    this.padOsc4 = this.ctx.createOscillator();
    this.padOsc4.type = 'triangle';
    this.padOsc4.frequency.value = 277.18;
    this.pad4Gain = this.ctx.createGain();
    this.pad4Gain.gain.value = 0.0;
    this.padOsc4.connect(this.pad4Gain);
    this.pad4Gain.connect(this.scoreFilter);

    this.subOsc.start();
    this.subTensionOsc.start();
    this.padOsc1.start();
    this.padOsc2.start();
    this.padOsc3.start();
    this.padOsc4.start();
  }

  _initNoiseTexture() {
    const pinkBuf = this._createNoiseBuffer(4.0, true);
    this.noiseSource = this.ctx.createBufferSource();
    this.noiseSource.buffer = pinkBuf;
    this.noiseSource.loop = true;

    this.noiseFilter = this.ctx.createBiquadFilter();
    this.noiseFilter.type = 'bandpass';
    this.noiseFilter.frequency.value = 420;
    this.noiseFilter.Q.value = 0.85;

    this.noiseGain = this.ctx.createGain();
    this.noiseGain.gain.value = 0.0;

    // Slow LFO for Earth ocean waves / solar wind modulation
    this.oceanLfo = this.ctx.createOscillator();
    this.oceanLfo.type = 'sine';
    this.oceanLfo.frequency.value = 0.18;
    this.oceanLfoGain = this.ctx.createGain();
    this.oceanLfoGain.gain.value = 0.0;
    this.oceanLfo.connect(this.oceanLfoGain);
    this.oceanLfoGain.connect(this.noiseGain.gain);

    this.noiseSource.connect(this.noiseFilter);
    this.noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.dryBus);
    this.noiseGain.connect(this.reverbSend);

    this.noiseSource.start();
    this.oceanLfo.start();
  }

  /**
   * Attempt to unlock and resume Web Audio on user interaction or load.
   */
  async unlock() {
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // Blocked until real user gesture
      }
    }
    this.unlocked = this.ctx.state === 'running';
    this._syncMasterVolume();
    if (this.onStateChange) this.onStateChange();
    return this.unlocked;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.volume > 0 && !this.enabled) {
      this.enabled = true;
    }
    this._syncMasterVolume();
    if (this.onStateChange) this.onStateChange();
  }

  toggle() {
    this.init();
    if (!this.ctx) return false;
    this.enabled = !this.enabled;
    const finish = () => {
      this.unlocked = this.ctx.state === 'running';
      this._syncMasterVolume();
      if (this.enabled) {
        this.playUiClick(660);
      }
      if (this.onStateChange) this.onStateChange();
    };

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(finish);
    } else {
      finish();
    }
    return this.enabled;
  }

  isAudible() {
    return this.enabled && this.unlocked && this.volume > 0;
  }

  _syncMasterVolume(isPlaying = true) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this.enabled ? this.volume * (isPlaying ? 0.55 : 0.16) : 0;
    this.masterGain.gain.setTargetAtTime(target, now, 0.12);
  }

  // ---------------------------------------------------------------------------
  // Sound Effects (SFX) Generators
  // ---------------------------------------------------------------------------

  playUiClick(freq = 520) {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + 0.055);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(g);
    g.connect(this.dryBus);
    g.connect(this.reverbSend);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playSingularityRiser() {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Rising gravitational pitch sweep
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 1.55);

    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(120, now);
    flt.frequency.exponentialRampToValueAtTime(2200, now + 1.55);
    flt.Q.value = 4.5;

    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.22, now + 1.45);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

    osc.connect(flt);
    flt.connect(g);
    g.connect(this.dryBus);
    g.connect(this.reverbSend);
    osc.start(now);
    osc.stop(now + 1.62);
  }

  triggerBigBangBurst() {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Layer 1: Massive Sub-Bass Impact Drop (150 Hz -> 26 Hz)
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(150, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 1.8);
    subG.gain.setValueAtTime(0.85, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
    sub.connect(subG);
    subG.connect(this.dryBus);
    subG.connect(this.reverbSend);
    sub.start(now);
    sub.stop(now + 2.55);

    // Layer 2: Shockwave Thunder Noise Blast
    const noiseBuf = this._createNoiseBuffer(3.2, false);
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuf;

    const burstFilter = this.ctx.createBiquadFilter();
    burstFilter.type = 'lowpass';
    burstFilter.frequency.setValueAtTime(4200, now);
    burstFilter.frequency.exponentialRampToValueAtTime(85, now + 2.9);
    burstFilter.Q.value = 1.8;

    const burstGain = this.ctx.createGain();
    burstGain.gain.setValueAtTime(0.75, now);
    burstGain.gain.exponentialRampToValueAtTime(0.001, now + 3.0);

    noise.connect(burstFilter);
    burstFilter.connect(burstGain);
    burstGain.connect(this.dryBus);
    burstGain.connect(this.reverbSend);
    noise.start(now);
    noise.stop(now + 3.1);

    // Layer 3: High-energy Plasma Shimmer Burst echoed in stereo delay
    const shimmer = this.ctx.createOscillator();
    const shimmerG = this.ctx.createGain();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(880, now);
    shimmer.frequency.exponentialRampToValueAtTime(220, now + 1.4);
    shimmerG.gain.setValueAtTime(0.24, now);
    shimmerG.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    shimmer.connect(shimmerG);
    shimmerG.connect(this.delaySend);
    shimmerG.connect(this.reverbSend);
    shimmer.start(now);
    shimmer.stop(now + 1.55);
  }

  playShimmerChord(freqs = [293.66, 440, 554.37, 659.25], duration = 2.6, gainLevel = 0.08) {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = (idx / Math.max(1, freqs.length - 1)) * 1.2 - 0.6;

      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);

      g.gain.setValueAtTime(0.0001, now + idx * 0.06);
      g.gain.linearRampToValueAtTime(gainLevel, now + idx * 0.06 + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + duration);

      osc.connect(g);
      g.connect(pan);
      pan.connect(this.reverbSend);
      pan.connect(this.delaySend);

      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + duration + 0.1);
    });
  }

  playStarIgnitionSpark() {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const pentatonic = [587.33, 739.99, 880, 987.77, 1174.66, 1318.51];
    const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)];

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const pan = this.ctx.createStereoPanner();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    pan.pan.value = Math.random() * 1.6 - 0.8;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.065, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);

    osc.connect(g);
    g.connect(pan);
    pan.connect(this.delaySend);
    pan.connect(this.reverbSend);
    osc.start(now);
    osc.stop(now + 1.15);
  }

  playWhooshSweep(startFreq = 180, peakFreq = 1400, duration = 1.6, panDir = -0.6) {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const buf = this._createNoiseBuffer(duration + 0.2, true);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.value = 2.4;
    flt.frequency.setValueAtTime(startFreq, now);
    flt.frequency.exponentialRampToValueAtTime(peakFreq, now + duration * 0.45);
    flt.frequency.exponentialRampToValueAtTime(startFreq * 0.8, now + duration);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + duration * 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    const pan = this.ctx.createStereoPanner();
    pan.pan.setValueAtTime(panDir, now);
    pan.pan.linearRampToValueAtTime(-panDir, now + duration);

    src.connect(flt);
    flt.connect(g);
    g.connect(pan);
    pan.connect(this.dryBus);
    pan.connect(this.reverbSend);
    src.start(now);
    src.stop(now + duration + 0.05);
  }

  // ---------------------------------------------------------------------------
  // Epoch Transition Dispatcher
  // ---------------------------------------------------------------------------

  onEpochEnter(epochId, jumpedManually = false) {
    this.lastEpochId = epochId;
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;

    if (jumpedManually) {
      this.playUiClick(440 + EPOCH_ORDER.indexOf(epochId) * 55);
    }

    switch (epochId) {
      case 'inflation':
        if (jumpedManually) {
          this.triggerBigBangBurst();
        }
        break;
      case 'cmb':
        this.playShimmerChord([293.66, 440, 554.37, 659.25], 2.8, 0.075);
        break;
      case 'first-stars':
        this.playStarIgnitionSpark();
        break;
      case 'milky-way':
        this.playWhooshSweep(160, 1200, 1.9, -0.75);
        this.playShimmerChord([146.83, 220, 329.63, 369.99], 3.2, 0.07);
        break;
      case 'solar-nebula':
        this.playWhooshSweep(130, 920, 1.7, 0.65);
        break;
      case 'solar-system':
        this.playShimmerChord([196.0, 293.66, 392.0, 493.88], 3.0, 0.08);
        break;
      case 'earth':
        this.playWhooshSweep(240, 1650, 1.35, -0.5);
        this.playShimmerChord([261.63, 329.63, 392.0, 523.25], 3.6, 0.085);
        break;
      default:
        break;
    }
  }

  // ---------------------------------------------------------------------------
  // Frame-by-Frame Update (synced with 90s timeline)
  // ---------------------------------------------------------------------------

  update(timeSec, isPlaying, currentEpochId, dt = 0.016) {
    if (!this.ctx) return;
    if (this.ctx.state === 'running' && !this.unlocked) {
      this.unlocked = true;
      if (this.onStateChange) this.onStateChange();
    }
    if (!this.enabled || this.ctx.state !== 'running') {
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }

    const now = this.ctx.currentTime;
    this._syncMasterVolume(isPlaying);

    if (!isPlaying) {
      this.lastTime = timeSec;
      return;
    }

    // Detect seeks / jumps to reset one-shot triggers cleanly
    if (Math.abs(timeSec - this.lastTime) > 1.2) {
      this.riserTriggered = timeSec >= 4.2;
      this.bangTriggered = timeSec >= 5.75;
      this.flybyFlags.p1 = timeSec >= 66.5;
      this.flybyFlags.p2 = timeSec >= 70.5;
      this.flybyFlags.p3 = timeSec >= 74.5;
    }
    this.lastTime = timeSec;

    // Epoch entry SFX
    if (currentEpochId && currentEpochId !== this.lastEpochId) {
      this.lastEpochId = currentEpochId;
      this.onEpochEnter(currentEpochId, false);
    }

    // 1. Pre-Big-Bang compression riser (t ~ 4.2s)
    if (timeSec >= 4.15 && timeSec <= 5.1 && !this.riserTriggered) {
      this.riserTriggered = true;
      this.playSingularityRiser();
    } else if (timeSec < 4.0) {
      this.riserTriggered = false;
    }

    // 2. Big Bang detonation SFX (t ~ 5.75s)
    if (timeSec >= 5.65 && timeSec <= 6.5 && !this.bangTriggered) {
      this.bangTriggered = true;
      this.triggerBigBangBurst();
    } else if (timeSec < 5.0) {
      this.bangTriggered = false;
    }

    // 3. First Stars stochastic ignition chimes (t = 26 .. 38s)
    if (timeSec >= 26 && timeSec <= 38) {
      this.starSparkTimer -= dt;
      if (this.starSparkTimer <= 0) {
        this.playStarIgnitionSpark();
        this.starSparkTimer = 0.85 + Math.random() * 1.1;
      }
    }

    // 4. Solar System planetary flyby Doppler whooshes
    if (timeSec >= 66.5 && timeSec < 67.5 && !this.flybyFlags.p1) {
      this.flybyFlags.p1 = true;
      this.playWhooshSweep(220, 1100, 1.1, -0.7);
    }
    if (timeSec >= 70.5 && timeSec < 71.5 && !this.flybyFlags.p2) {
      this.flybyFlags.p2 = true;
      this.playWhooshSweep(260, 1300, 1.0, 0.7);
    }
    if (timeSec >= 74.5 && timeSec < 75.5 && !this.flybyFlags.p3) {
      this.flybyFlags.p3 = true;
      this.playWhooshSweep(280, 1500, 1.2, -0.6);
    }

    // 5. Evolving Harmonic Score & Filter across 90s
    const progress = Math.min(1, Math.max(0, timeSec / 90));
    const cutoff = 180 + Math.sin(progress * Math.PI) * 580 + (progress > 0.78 ? 320 : 0);
    this.scoreFilter.frequency.setTargetAtTime(cutoff, now, 0.15);

    // Shift smoothly from tense A1/E3 (Singularity) -> warm D2/A2 (Cosmos) -> serene C2/G2/E3/C4 (Earth)
    const earthBlend = Math.max(0, (progress - 0.72) / 0.28);
    const cosmosBlend = Math.min(1, Math.max(0, (progress - 0.25) / 0.35));

    const baseFreq = 55 + cosmosBlend * 18.4 - earthBlend * 8.0; // A1 -> D2 -> C2
    this.subOsc.frequency.setTargetAtTime(baseFreq, now, 0.3);
    this.subTensionOsc.frequency.setTargetAtTime(
      baseFreq + (timeSec < 6 ? 1.4 : 0.2),
      now,
      0.3
    );
    this.padOsc1.frequency.setTargetAtTime(baseFreq * 2, now, 0.3);
    this.padOsc2.frequency.setTargetAtTime(baseFreq * 3, now, 0.3);
    this.padOsc3.frequency.setTargetAtTime(baseFreq * 4, now, 0.3);
    this.padOsc4.frequency.setTargetAtTime(baseFreq * 5, now, 0.3); // Sweet Major 3rd harmonic

    this.pad3Gain.gain.setTargetAtTime(cosmosBlend * 0.08, now, 0.35);
    this.pad4Gain.gain.setTargetAtTime(earthBlend * 0.065, now, 0.45);

    // 6. Evolving Ambient Noise Texture (Plasma Roar -> Solar Wind -> Earth Ocean Breeze)
    let targetNoiseGain = 0.015;
    let targetNoiseFreq = 360;
    let targetLfoAmp = 0.0;

    if (timeSec >= 5.75 && timeSec < 18) {
      // Cooling plasma wind
      const cool = (timeSec - 5.75) / 12.25;
      targetNoiseGain = 0.14 * (1 - cool * 0.65);
      targetNoiseFreq = 950 - cool * 550;
    } else if (timeSec >= 50 && timeSec < 65) {
      // Swirling solar nebula dust
      targetNoiseGain = 0.07;
      targetNoiseFreq = 520;
    } else if (timeSec >= 78) {
      // Serene Earth atmospheric ocean breeze
      targetNoiseGain = 0.085;
      targetNoiseFreq = 440;
      targetLfoAmp = 0.045;
    }

    this.noiseGain.gain.setTargetAtTime(targetNoiseGain, now, 0.35);
    this.noiseFilter.frequency.setTargetAtTime(targetNoiseFreq, now, 0.35);
    this.oceanLfoGain.gain.setTargetAtTime(targetLfoAmp, now, 0.4);
  }
}
