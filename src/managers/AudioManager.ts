import Phaser from 'phaser';

export class AudioManager {
  private scene: Phaser.Scene;
  private sounds: Map<string, Phaser.Sound.BaseSound> = new Map();
  private _musicVolume: number = 0.3;
  private sfxVolume: number = 0.5;
  private muted: boolean = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  init(): void {
    // Add sounds if they exist
    const soundKeys = ['eat', 'die', 'move', 'menu_select'];
    soundKeys.forEach(key => {
      if (this.scene.cache.audio.exists(key)) {
        this.sounds.set(key, this.scene.sound.add(key, { volume: this.sfxVolume }));
      }
    });
  }

  playSound(key: string): void {
    if (this.muted) return;
    const sound = this.sounds.get(key);
    if (sound) {
      sound.play({ volume: this.sfxVolume });
    }
  }

  setMusicVolume(volume: number): void {
    this._musicVolume = Math.max(0, Math.min(1, volume));
  }

  getMusicVolume(): number {
    return this._musicVolume;
  }

  setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    this.sounds.forEach(sound => {
      if ('setVolume' in sound) {
        (sound as Phaser.Sound.WebAudioSound).setVolume(this.sfxVolume);
      }
    });
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    this.scene.sound.mute = this.muted;
    return this.muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  // Generate simple sounds using Web Audio API
  static generateSounds(scene: Phaser.Scene): void {
    const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();

    // Generate eat sound (short high beep)
    AudioManager.createToneBuffer(audioContext, 'eat', scene, 880, 0.1, 'sine');

    // Generate die sound (descending tone)
    AudioManager.createDescendingTone(audioContext, 'die', scene);

    // Generate move sound (very short click)
    AudioManager.createToneBuffer(audioContext, 'move', scene, 220, 0.03, 'square');

    // Generate menu select sound
    AudioManager.createToneBuffer(audioContext, 'menu_select', scene, 660, 0.08, 'sine');
  }

  private static createToneBuffer(
    ctx: AudioContext,
    key: string,
    scene: Phaser.Scene,
    frequency: number,
    duration: number,
    type: OscillatorType
  ): void {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * duration;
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

    scene.cache.audio.add(key, {
      decodeAudio: false,
      data: buffer,
    } as unknown as HTMLAudioElement);

    // Use type assertion for WebAudioSoundManager
    const soundManager = scene.sound as Phaser.Sound.WebAudioSoundManager;
    if (soundManager.decodeAudio) {
      soundManager.decodeAudio(key, buffer as unknown as ArrayBuffer);
    }
  }

  private static createDescendingTone(
    ctx: AudioContext,
    key: string,
    scene: Phaser.Scene
  ): void {
    const sampleRate = ctx.sampleRate;
    const duration = 0.4;
    const length = sampleRate * duration;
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

    scene.cache.audio.add(key, {
      decodeAudio: false,
      data: buffer,
    } as unknown as HTMLAudioElement);

    // Use type assertion for WebAudioSoundManager
    const soundManager = scene.sound as Phaser.Sound.WebAudioSoundManager;
    if (soundManager.decodeAudio) {
      soundManager.decodeAudio(key, buffer as unknown as ArrayBuffer);
    }
  }
}
