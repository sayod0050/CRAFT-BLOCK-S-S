import { SoundMaterial } from '../world/Blocks';

/**
 * 100% procedural Web Audio API sound & ambient music engine (zero external audio files).
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private soundVolume = 0.75;
  private musicVolume = 0.4;
  private muted = false;
  private musicInterval: number | null = null;
  private chordStep = 0;

  ensureStarted() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.applyVolumes();
      this.noiseBuffer = this.createNoiseBuffer();
      this.startAmbientMusicLoop();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    const len = this.ctx.sampleRate * 1.0;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  setVolumes(soundVol: number, musicVol: number) {
    this.soundVolume = soundVol;
    this.musicVolume = musicVol;
    this.applyVolumes();
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.applyVolumes();
  }

  isMuted(): boolean {
    return this.muted;
  }

  private applyVolumes() {
    if (!this.ctx || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : this.soundVolume, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.muted ? 0 : this.musicVolume * 0.35, now, 0.08);
  }

  private playTone(freq: number, dur: number, type: OscillatorType, gainVal: number, slideTo?: number, dest?: AudioNode) {
    if (!this.ctx || !this.sfxGain || this.muted || this.soundVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(dest ?? this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private playFilteredNoise(freq: number, q: number, dur: number, gainVal: number, filterType: BiquadFilterType = 'bandpass') {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted || this.soundVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.setValueAtTime(q, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now, Math.random() * 0.4, dur);
  }

  playBlockBreak(mat: SoundMaterial) {
    this.ensureStarted();
    const jitter = 0.9 + Math.random() * 0.2;
    switch (mat) {
      case 'stone':
        this.playFilteredNoise(900 * jitter, 2.2, 0.14, 0.32);
        this.playTone(170 * jitter, 0.1, 'triangle', 0.22, 85);
        break;
      case 'wood':
        this.playTone(230 * jitter, 0.11, 'square', 0.14, 110);
        this.playFilteredNoise(550 * jitter, 1.5, 0.1, 0.22);
        break;
      case 'glass':
        this.playTone(1650 * jitter, 0.15, 'sine', 0.18, 920);
        this.playFilteredNoise(3200, 3.0, 0.16, 0.24, 'highpass');
        break;
      case 'sand':
      case 'snow':
      case 'foliage':
        this.playFilteredNoise(1400 * jitter, 0.9, 0.12, 0.24);
        break;
      default:
        this.playFilteredNoise(650 * jitter, 1.2, 0.12, 0.26);
        this.playTone(130 * jitter, 0.08, 'sine', 0.16, 70);
        break;
    }
  }

  playBlockHit(mat: SoundMaterial) {
    this.ensureStarted();
    const freq = mat === 'stone' ? 1100 : mat === 'wood' ? 320 : 520;
    this.playFilteredNoise(freq * (0.9 + Math.random() * 0.2), 2.5, 0.05, 0.11);
  }

  playBlockPlace(mat: SoundMaterial) {
    this.ensureStarted();
    const base = mat === 'stone' ? 200 : mat === 'wood' ? 150 : 120;
    this.playTone(base, 0.08, 'triangle', 0.2, base * 0.65);
    this.playFilteredNoise(base * 4, 1.8, 0.06, 0.14);
  }

  playFootstep(mat: SoundMaterial) {
    this.ensureStarted();
    const f = mat === 'stone' ? 750 : mat === 'sand' || mat === 'snow' ? 1500 : 520;
    this.playFilteredNoise(f * (0.85 + Math.random() * 0.3), 1.4, 0.055, 0.085);
  }

  playJump() {
    this.ensureStarted();
    this.playTone(190, 0.13, 'sine', 0.13, 340);
  }

  playSplash() {
    this.ensureStarted();
    this.playFilteredNoise(850, 0.7, 0.26, 0.28, 'lowpass');
  }

  playPickup() {
    this.ensureStarted();
    this.playTone(540 + Math.random() * 140, 0.09, 'sine', 0.14, 980);
  }

  playCraft() {
    this.ensureStarted();
    this.playTone(523.25, 0.12, 'triangle', 0.16);
    setTimeout(() => this.playTone(659.25, 0.14, 'triangle', 0.16), 70);
    setTimeout(() => this.playTone(783.99, 0.2, 'triangle', 0.16), 140);
  }

  playEat() {
    this.ensureStarted();
    this.playFilteredNoise(1100, 1.8, 0.08, 0.18);
    setTimeout(() => this.playFilteredNoise(900, 1.8, 0.08, 0.16), 95);
  }

  playHurt() {
    this.ensureStarted();
    this.playTone(180, 0.18, 'sawtooth', 0.2, 65);
    this.playFilteredNoise(450, 1.2, 0.12, 0.2);
  }

  playAnimalCall(kind: string) {
    this.ensureStarted();
    if (kind === 'cow') this.playTone(125, 0.38, 'sawtooth', 0.09, 98);
    else if (kind === 'sheep') this.playTone(290, 0.26, 'triangle', 0.09, 250);
    else if (kind === 'chicken') this.playTone(760, 0.09, 'sine', 0.08, 920);
    else if (kind === 'pig') this.playTone(185, 0.15, 'sawtooth', 0.08, 220);
    else this.playTone(340, 0.12, 'sine', 0.07, 420);
  }

  playHostileAlert() {
    this.ensureStarted();
    this.playTone(115, 0.28, 'sawtooth', 0.13, 62);
  }

  playThunder() {
    this.ensureStarted();
    this.playFilteredNoise(140, 0.6, 1.2, 0.45, 'lowpass');
  }

  playUiClick() {
    this.ensureStarted();
    this.playTone(620, 0.05, 'sine', 0.1, 780);
  }

  private startAmbientMusicLoop() {
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const chords = [
      [0, 2, 4],
      [3, 5, 7],
      [1, 3, 5],
      [2, 4, 6],
    ];
    this.musicInterval = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.musicVolume <= 0.01) return;
      if (this.ctx.state !== 'running') return;
      const chord = chords[this.chordStep % chords.length];
      this.chordStep++;
      const noteFreq = scale[chord[Math.floor(Math.random() * chord.length)]];
      this.playTone(noteFreq, 2.4, 'sine', 0.16, undefined, this.musicGain);
      if (Math.random() > 0.45) {
        setTimeout(() => {
          if (!this.ctx || !this.musicGain) return;
          const n2 = scale[chord[(chord.length - 1)]];
          this.playTone(n2 * 0.5, 2.8, 'triangle', 0.12, undefined, this.musicGain);
        }, 650);
      }
    }, 2600);
  }

  dispose() {
    if (this.musicInterval !== null) clearInterval(this.musicInterval);
    this.ctx?.close().catch(() => {});
  }
}
