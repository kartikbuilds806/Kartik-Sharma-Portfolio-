export class AudioManager {
  constructor() {
    this.ctx = null;
    this.isEnabled = false;
    this.audioBtn = document.getElementById('audio-btn');
    this.audioLabel = this.audioBtn ? this.audioBtn.querySelector('.audio-label') : null;
    
    // Ambient sound variables
    this.ambientOsc1 = null;
    this.ambientOsc2 = null;
    this.ambientGain = null;
    this.lfo = null;

    this.setupListeners();
  }

  setupListeners() {
    if (!this.audioBtn) return;

    // Toggle button handler
    this.audioBtn.addEventListener('click', () => {
      this.toggleAudio();
    });

    // Global custom event subscriptions (decoupled architecture)
    window.addEventListener('ui-hover', () => {
      if (this.isEnabled) this.playHoverSound();
    });

    window.addEventListener('ui-click', () => {
      if (this.isEnabled) this.playClickSound();
    });

    window.addEventListener('core-click', () => {
      if (this.isEnabled) this.playBurstSound();
    });
  }

  // ==========================================================================
  // AUDIO CONTEXT MANAGER
  // ==========================================================================
  initAudioContext() {
    if (this.ctx) return;
    
    // Create audio context
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
  }

  toggleAudio() {
    this.initAudioContext();

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.isEnabled = !this.isEnabled;

    if (this.isEnabled) {
      this.audioBtn.classList.add('playing');
      if (this.audioLabel) this.audioLabel.innerText = 'SOUND: ON';
      this.startAmbientHum();
      // Play a diagnostic system chirp
      this.playChirpSound();
    } else {
      this.audioBtn.classList.remove('playing');
      if (this.audioLabel) this.audioLabel.innerText = 'SOUND: OFF';
      this.stopAmbientHum();
    }
  }

  // ==========================================================================
  // SYNTHESIZER SOUND GENERATORS (OSCILLATORS)
  // ==========================================================================

  /**
   * Hover Sound: Ultra-fast high-frequency pluck with rapid decay
   */
  playHoverSound() {
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'sine';
    // Small random offset to sound organic
    const freq = 1400 + Math.random() * 200;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gainNode.gain.setValueAtTime(0.015, this.ctx.currentTime);
    // Linear decay to 0 over 0.06 seconds
    gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.06);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.08);
  }

  /**
   * Click Sound: Downward sweeping clean frequency pulse
   */
  playClickSound() {
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1100, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(120, this.ctx.currentTime + 0.18);

    gainNode.gain.setValueAtTime(0.06, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.2);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.22);
  }

  /**
   * Core Click Burst: A deep resonant upward-sweeping sound
   */
  playBurstSound() {
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(680, this.ctx.currentTime + 0.45);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(160, this.ctx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(340, this.ctx.currentTime + 0.45);

    // Filter to sweep resonances (make it squelchy and space-like)
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(8, this.ctx.currentTime);
    filter.frequency.setValueAtTime(180, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(900, this.ctx.currentTime + 0.45);

    gainNode.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.6);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    osc.start();
    osc2.start();
    osc.stop(this.ctx.currentTime + 0.65);
    osc2.stop(this.ctx.currentTime + 0.65);
  }

  /**
   * Chirp Sound: Double quick chirp for system startup notification
   */
  playChirpSound() {
    if (!this.ctx) return;

    const time = this.ctx.currentTime;
    
    // First chirp
    this.createPing(time, 650, 0.08);
    // Second chirp slightly delayed and higher pitch
    this.createPing(time + 0.08, 900, 0.12);
  }

  createPing(startTime, frequency, duration) {
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, startTime);
    osc.frequency.exponentialRampToValueAtTime(frequency * 1.5, startTime + duration);

    gainNode.gain.setValueAtTime(0.025, startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  // ==========================================================================
  // BACKGROUND AMBIENT HUM SYNCING
  // ==========================================================================
  startAmbientHum() {
    if (!this.ctx) return;

    // Node wrapper
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    // Fade in ambient hum slowly over 1.5 seconds
    this.ambientGain.gain.linearRampToValueAtTime(0.008, this.ctx.currentTime + 1.5);
    
    // Oscillator 1 (Low Fundamental Hum)
    this.ambientOsc1 = this.ctx.createOscillator();
    this.ambientOsc1.type = 'sine';
    this.ambientOsc1.frequency.value = 65.41; // C2 pitch
    
    // Oscillator 2 (Slightly detuned octave hum for rich resonance)
    this.ambientOsc2 = this.ctx.createOscillator();
    this.ambientOsc2.type = 'triangle';
    this.ambientOsc2.frequency.value = 131.5; // Slightly above C3

    // Low Pass Filter to remove harsh frequencies
    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 150;

    // LFO to slowly modulate volume (creates a breathing sensation)
    this.lfo = this.ctx.createOscillator();
    this.lfo.frequency.value = 0.25; // 4 seconds cycle
    
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.003; // Modulation depth

    // Node connections
    this.lfo.connect(lfoGain);
    lfoGain.connect(this.ambientGain.gain); // Modulate final gain

    this.ambientOsc1.connect(lowpass);
    this.ambientOsc2.connect(lowpass);
    lowpass.connect(this.ambientGain);
    this.ambientGain.connect(this.ctx.destination);

    this.lfo.start();
    this.ambientOsc1.start();
    this.ambientOsc2.start();
  }

  stopAmbientHum() {
    if (!this.ambientGain) return;

    const currentGain = this.ambientGain.gain.value;
    this.ambientGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.ambientGain.gain.setValueAtTime(currentGain, this.ctx.currentTime);
    // Fade out ambient hum over 0.6 seconds
    this.ambientGain.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.6);

    const osc1 = this.ambientOsc1;
    const osc2 = this.ambientOsc2;
    const lfo = this.lfo;

    setTimeout(() => {
      try {
        osc1.stop();
        osc2.stop();
        lfo.stop();
      } catch (e) {
        // Safe check for double stops
      }
    }, 700);

    this.ambientOsc1 = null;
    this.ambientOsc2 = null;
    this.lfo = null;
    this.ambientGain = null;
  }
}
