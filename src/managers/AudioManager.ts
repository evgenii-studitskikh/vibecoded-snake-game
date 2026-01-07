export class AudioManager {
  private static audioContext: AudioContext | null = null;
  private static audioBuffers: Map<string, AudioBuffer> = new Map();
  private static initialized: boolean = false;
  private sfxVolume: number = 0.5;
  private muted: boolean = false;

  constructor() {
    // Initialize audio context on first user interaction if needed
  }

  init(): void {
    // Sounds are already generated statically
  }

  private static getAudioContext(): AudioContext | null {
    if (!AudioManager.audioContext) {
      try {
        AudioManager.audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      } catch (e) {
        console.warn('Web Audio API not supported:', e);
        return null;
      }
    }
    return AudioManager.audioContext;
  }

  playSound(key: string): void {
    if (this.muted) return;

    const ctx = AudioManager.getAudioContext();
    if (!ctx) return;

    // Resume context if suspended (required after user gesture)
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const buffer = AudioManager.audioBuffers.get(key);
    if (buffer) {
      const source = ctx.createBufferSource();
      const gainNode = ctx.createGain();

      source.buffer = buffer;
      gainNode.gain.value = this.sfxVolume;

      source.connect(gainNode);
      gainNode.connect(ctx.destination);
      source.start(0);
    }
  }

  setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  // Generate simple sounds using Web Audio API
  static generateSounds(): void {
    if (AudioManager.initialized) return;

    const ctx = AudioManager.getAudioContext();
    if (!ctx) return;

    // Generate eat sound (short high beep)
    AudioManager.createToneBuffer(ctx, 'eat', 880, 0.1, 'sine');

    // Generate die sound (descending tone)
    AudioManager.createDescendingTone(ctx, 'die');

    // Generate move sound (very short click)
    AudioManager.createToneBuffer(ctx, 'move', 220, 0.03, 'square');

    // Generate menu select sound
    AudioManager.createToneBuffer(ctx, 'menu_select', 660, 0.08, 'sine');

    AudioManager.initialized = true;
  }

  private static createToneBuffer(
    ctx: AudioContext,
    key: string,
    frequency: number,
    duration: number,
    type: OscillatorType
  ): void {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-5 * t / duration);
      let sample = 0;

      switch (type) {
        case 'sine':
          sample = Math.sin(2 * Math.PI * frequency * t);
          break;
        case 'square':
          sample = Math.sin(2 * Math.PI * frequency * t) > 0 ? 1 : -1;
          break;
        case 'sawtooth':
          sample = 2 * (t * frequency - Math.floor(0.5 + t * frequency));
          break;
        default:
          sample = Math.sin(2 * Math.PI * frequency * t);
      }

      data[i] = sample * envelope * 0.3;
    }

    AudioManager.audioBuffers.set(key, buffer);
  }

  private static createDescendingTone(
    ctx: AudioContext,
    key: string
  ): void {
    const sampleRate = ctx.sampleRate;
    const duration = 0.4;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    const startFreq = 440;
    const endFreq = 110;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const progress = t / duration;
      const frequency = startFreq + (endFreq - startFreq) * progress;
      const envelope = Math.exp(-3 * progress);
      data[i] = Math.sin(2 * Math.PI * frequency * t) * envelope * 0.3;
    }

    AudioManager.audioBuffers.set(key, buffer);
  }
}
