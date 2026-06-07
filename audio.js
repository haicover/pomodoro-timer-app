/* ==========================================================================
   ZENFOCUS AUDIO ENGINE (WEB AUDIO API SYNTHESIZER)
   ========================================================================= */

class ZenAudioEngine {
  constructor() {
    this.audioCtx = null;
    this.ambientNodes = {
      source: null,
      gain: null,
      filter: null,
      lfo: null,
      lfoGain: null
    };
    
    this.activeSound = null;
    this.isPlaying = false;
    this.volume = 0.5;
    
    // Sleep timer state
    this.sleepTimerId = null;
    this.sleepTimeLimit = 0; // minutes
    this.sleepTimeRemaining = 0; // seconds
    this.onSleepTimerTick = null;
    this.onSleepTimerEnd = null;
  }

  // Initialize Audio Context on first interaction
  init() {
    if (this.audioCtx) return;
    
    // Create audio context
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.audioCtx = new AudioContextClass();
    
    // Global output gain node
    this.globalGain = this.audioCtx.createGain();
    this.globalGain.gain.setValueAtTime(this.volume, this.audioCtx.currentTime);
    this.globalGain.connect(this.audioCtx.destination);
  }

  // Set master volume for ambient sound
  setVolume(val) {
    this.volume = parseFloat(val);
    if (this.globalGain && this.audioCtx) {
      this.globalGain.gain.linearRampToValueAtTime(this.volume, this.audioCtx.currentTime + 0.1);
    }
  }

  // Generate Noise Buffer (White Noise)
  createWhiteNoiseBuffer() {
    const bufferSize = 2 * this.audioCtx.sampleRate;
    const noiseBuffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  // Generate Pink Noise Buffer (Kellet approximation)
  createPinkNoiseBuffer() {
    const bufferSize = 2 * this.audioCtx.sampleRate;
    const noiseBuffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      output[i] = pink * 0.11; // scale to avoid clipping
    }
    return noiseBuffer;
  }

  // Generate Brown Noise Buffer
  createBrownNoiseBuffer() {
    const bufferSize = 2 * this.audioCtx.sampleRate;
    const noiseBuffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = output[i];
      output[i] *= 3.5; // scale to match white noise volume
    }
    return noiseBuffer;
  }

  // Stop active ambient synthesis
  stopAmbient() {
    if (!this.isPlaying) return;
    
    // Stop buffer source
    if (this.ambientNodes.source) {
      try {
        this.ambientNodes.source.stop();
      } catch (e) {
        // Source might have already stopped
      }
      this.ambientNodes.source.disconnect();
      this.ambientNodes.source = null;
    }
    
    // Disconnect LFO
    if (this.ambientNodes.lfo) {
      this.ambientNodes.lfo.stop();
      this.ambientNodes.lfo.disconnect();
      this.ambientNodes.lfo = null;
    }
    if (this.ambientNodes.lfoGain) {
      this.ambientNodes.lfoGain.disconnect();
      this.ambientNodes.lfoGain = null;
    }
    
    // Disconnect Filters and Gains
    if (this.ambientNodes.filter) {
      this.ambientNodes.filter.disconnect();
      this.ambientNodes.filter = null;
    }
    if (this.ambientNodes.gain) {
      this.ambientNodes.gain.disconnect();
      this.ambientNodes.gain = null;
    }
    
    this.isPlaying = false;
    this.activeSound = null;
  }

  // Play ambient synthesized sound
  playAmbient(type) {
    this.init();
    
    // Resume audio context if suspended (browser behavior)
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    
    // Stop any current ambient sound
    this.stopAmbient();
    
    let buffer;
    let setupChain = () => {};
    
    switch (type) {
      case 'whiteNoise':
        buffer = this.createWhiteNoiseBuffer();
        setupChain = (source) => {
          // Connect white noise through a gentle lowpass to make it less harsh
          const filter = this.audioCtx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(8000, this.audioCtx.currentTime);
          
          source.connect(filter);
          filter.connect(this.globalGain);
          
          this.ambientNodes.filter = filter;
        };
        break;
        
      case 'brownNoise':
        buffer = this.createBrownNoiseBuffer();
        setupChain = (source) => {
          // Brown noise is already very deep. Just route directly.
          source.connect(this.globalGain);
        };
        break;
        
      case 'rain':
        // Rain is simulated using pink noise + a bandpass filter + random amplitude flutter
        buffer = this.createPinkNoiseBuffer();
        setupChain = (source) => {
          const filter = this.audioCtx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1200, this.audioCtx.currentTime);
          
          // Rain flutter using an oscillator modulating amplitude
          const gainNode = this.audioCtx.createGain();
          gainNode.gain.setValueAtTime(0.8, this.audioCtx.currentTime);
          
          const lfo = this.audioCtx.createOscillator();
          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(8, this.audioCtx.currentTime); // 8 Hz flutter
          
          const lfoGain = this.audioCtx.createGain();
          lfoGain.gain.setValueAtTime(0.15, this.audioCtx.currentTime); // 15% volume swing
          
          // Connect nodes
          lfo.connect(lfoGain);
          lfoGain.connect(gainNode.gain);
          
          source.connect(filter);
          filter.connect(gainNode);
          gainNode.connect(this.globalGain);
          
          lfo.start();
          
          this.ambientNodes.filter = filter;
          this.ambientNodes.gain = gainNode;
          this.ambientNodes.lfo = lfo;
          this.ambientNodes.lfoGain = lfoGain;
        };
        break;
        
      case 'wind':
        // Wind is white noise passed through a sweeping bandpass filter with narrow Q
        buffer = this.createPinkNoiseBuffer();
        setupChain = (source) => {
          const filter = this.audioCtx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.Q.setValueAtTime(3.0, this.audioCtx.currentTime); // narrow bandwidth
          filter.frequency.setValueAtTime(400, this.audioCtx.currentTime); // base freq
          
          // Slowly modulate the filter cutoff frequency (LFO)
          const lfo = this.audioCtx.createOscillator();
          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(0.08, this.audioCtx.currentTime); // extremely slow sweep (12 seconds per cycle)
          
          const lfoGain = this.audioCtx.createGain();
          lfoGain.gain.setValueAtTime(250, this.audioCtx.currentTime); // sweep filter from 150Hz to 650Hz
          
          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);
          
          source.connect(filter);
          filter.connect(this.globalGain);
          
          lfo.start();
          
          this.ambientNodes.filter = filter;
          this.ambientNodes.lfo = lfo;
          this.ambientNodes.lfoGain = lfoGain;
        };
        break;
        
      default:
        return;
    }
    
    // Create source buffer node
    const bufferSource = this.audioCtx.createBufferSource();
    bufferSource.buffer = buffer;
    bufferSource.loop = true;
    
    setupChain(bufferSource);
    bufferSource.start();
    
    this.ambientNodes.source = bufferSource;
    this.isPlaying = true;
    this.activeSound = type;
  }

  // Synthesize a beautiful, rich resonant Bell/Chime notification (Tibetan Bowl style)
  playChimeNotification() {
    this.init();
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    const now = this.audioCtx.currentTime;
    
    // Bell fundamental frequency (A3 = 220Hz or A4 = 440Hz)
    const baseFreq = 220; 
    
    // Bell harmonic ratios
    const harmonics = [
      { ratio: 1.0, gain: 0.5, decay: 5.0 }, // Fundamental
      { ratio: 1.5, gain: 0.25, decay: 4.0 }, // Perfect fifth
      { ratio: 2.0, gain: 0.2, decay: 3.0 }, // First octave
      { ratio: 2.3, gain: 0.15, decay: 2.0 }, // Minor metallic tone
      { ratio: 3.0, gain: 0.1, decay: 1.5 }, // Perfect twelfth
      { ratio: 4.1, gain: 0.08, decay: 1.0 }  // High harmonic ring
    ];
    
    // Bell Master Gain
    const masterBellGain = this.audioCtx.createGain();
    masterBellGain.gain.setValueAtTime(0.5, now);
    masterBellGain.gain.exponentialRampToValueAtTime(0.0001, now + 6.0); // fade out bell over 6s
    masterBellGain.connect(this.audioCtx.destination);
    
    harmonics.forEach(harmonic => {
      const osc = this.audioCtx.createOscillator();
      const gainNode = this.audioCtx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * harmonic.ratio, now);
      
      // Detune slightly to create warmth & acoustic vibration
      osc.detune.setValueAtTime((Math.random() - 0.5) * 8, now);
      
      gainNode.gain.setValueAtTime(harmonic.gain, now);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + harmonic.decay);
      
      osc.connect(gainNode);
      gainNode.connect(masterBellGain);
      
      osc.start(now);
      osc.stop(now + harmonic.decay + 0.1);
    });
  }

  // Trigger browser device vibration (if supported)
  vibrateDevice(pattern = [200, 100, 200]) {
    if (navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  }

  // SLEEP TIMER METHODS
  setSleepTimer(minutes) {
    this.clearSleepTimer();
    
    this.sleepTimeLimit = parseInt(minutes);
    if (this.sleepTimeLimit <= 0) {
      if (this.onSleepTimerTick) this.onSleepTimerTick(0, false);
      return;
    }
    
    this.sleepTimeRemaining = this.sleepTimeLimit * 60; // convert to seconds
    
    if (this.onSleepTimerTick) {
      this.onSleepTimerTick(this.sleepTimeRemaining, true);
    }

    this.sleepTimerId = setInterval(() => {
      this.sleepTimeRemaining--;
      
      if (this.onSleepTimerTick) {
        this.onSleepTimerTick(this.sleepTimeRemaining, true);
      }
      
      if (this.sleepTimeRemaining <= 0) {
        this.clearSleepTimer();
        this.fadeAndStopAmbient();
      }
    }, 1000);
  }

  clearSleepTimer() {
    if (this.sleepTimerId) {
      clearInterval(this.sleepTimerId);
      this.sleepTimerId = null;
    }
    this.sleepTimeLimit = 0;
    this.sleepTimeRemaining = 0;
    if (this.onSleepTimerTick) {
      this.onSleepTimerTick(0, false);
    }
  }

  // Fade out ambient sound gradually before stopping (very premium experience)
  fadeAndStopAmbient() {
    if (!this.isPlaying || !this.audioCtx || !this.globalGain) return;
    
    const fadeDuration = 8; // seconds
    const now = this.audioCtx.currentTime;
    
    // Ramp volume gain down to 0
    this.globalGain.gain.setValueAtTime(this.volume, now);
    this.globalGain.gain.linearRampToValueAtTime(0.0001, now + fadeDuration);
    
    // Stop ambient after fade duration completes
    setTimeout(() => {
      this.stopAmbient();
      // Restore volume setting for future plays
      if (this.globalGain) {
        this.globalGain.gain.setValueAtTime(this.volume, this.audioCtx.currentTime);
      }
      if (this.onSleepTimerEnd) {
        this.onSleepTimerEnd();
      }
    }, fadeDuration * 1000);
  }
}

// Instantiate global audio object
window.zenAudio = new ZenAudioEngine();
