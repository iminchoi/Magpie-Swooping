import { GAME_CONFIG } from "../constants/game";
import type { SoundEvent } from "../types/game";

export function loadMutedPreference(): boolean {
  try {
    return localStorage.getItem(GAME_CONFIG.muteStorageKey) === "1";
  } catch {
    return false;
  }
}

export function saveMutedPreference(muted: boolean): void {
  try {
    localStorage.setItem(GAME_CONFIG.muteStorageKey, muted ? "1" : "0");
  } catch {
    // 스토리지 접근 불가 환경 무시
  }
}

function createDistortionCurve(amount = 42): Float32Array<ArrayBuffer> {
  const samples = 256;
  const buffer = new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT);
  const curve = new Float32Array(buffer);
  const deg = Math.PI / 180;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

export class MagpieSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private distortionCurve: Float32Array<ArrayBuffer> | null = null;
  private muted: boolean;
  private volume: number; // 0 ~ 1

  constructor(initialMuted = loadMutedPreference(), initialVolumePercent = 80) {
    this.muted = initialMuted;
    this.volume = Math.max(0, Math.min(1, initialVolumePercent / 100));
  }

  public isMuted(): boolean {
    return this.muted || this.volume <= 0;
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    saveMutedPreference(nextMuted);
    this.syncMasterGain();
  }

  public setVolume(volumePercent: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(volumePercent)));
    this.volume = clamped / 100;
    if (clamped === 0 && !this.muted) {
      this.muted = true;
      saveMutedPreference(true);
    } else if (clamped > 0 && this.muted) {
      this.muted = false;
      saveMutedPreference(false);
    }
    this.syncMasterGain();
  }

  public toggleMute(): boolean {
    if (this.muted && this.volume <= 0) {
      this.volume = 0.8;
    }
    this.setMuted(!this.muted);
    return this.muted;
  }

  private syncMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
  }

  private getOutputNode(): AudioNode | null {
    if (!this.ctx) return null;
    if (!this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    return this.masterGain;
  }

  public unlock(): void {
    if (this.isMuted() || typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.getOutputNode();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    this.syncMasterGain();
  }

  public play(event: SoundEvent, _combo = 0): void {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    // 게임 전자음(뿅뿅)은 모두 제거하고 거칠고 찢어지는 맥파이 울음소리만 재생
    switch (event) {
      case "CAW": {
        this.playHarshMagpieScreech(now, [
          { offset: 0, duration: 0.16, fStart: 1280, fPeak: 1750, fEnd: 640, gain: 0.18 },
          { offset: 0.19, duration: 0.2, fStart: 1380, fPeak: 1860, fEnd: 580, gain: 0.2 },
        ]);
        break;
      }
      case "FEINT": {
        // 도발하듯 찢어지며 치솟는 단발 괴성
        this.playHarshMagpieScreech(now, [
          { offset: 0, duration: 0.19, fStart: 1120, fPeak: 2350, fEnd: 820, gain: 0.19 },
        ]);
        break;
      }
      case "DOUBLE_SWOOP": {
        // 연속 공격 직전 날카롭게 긁히는 2연타 울음
        this.playHarshMagpieScreech(now, [
          { offset: 0, duration: 0.11, fStart: 1620, fPeak: 2240, fEnd: 940, gain: 0.19 },
          { offset: 0.13, duration: 0.14, fStart: 1780, fPeak: 2450, fEnd: 880, gain: 0.21 },
        ]);
        break;
      }
      case "PUNCH": {
        // 펀치를 휘두를 때 묵직한 바람 가르는 소리
        this.playPunchWhoosh(now);
        break;
      }
      case "PUNCH_HIT": {
        // 펀치 명중 시 묵직한 타격 임팩트 + 놀란 까치 비명
        this.playPunchImpact(now);
        this.playHarshMagpieScreech(now + 0.03, [
          { offset: 0, duration: 0.15, fStart: 2250, fPeak: 2600, fEnd: 740, gain: 0.2 },
        ]);
        break;
      }
      case "HIT": {
        // 플레이어 피격 시 맹렬하게 찢어지는 까치 공격음
        this.playHarshMagpieScreech(now, [
          { offset: 0, duration: 0.24, fStart: 1850, fPeak: 2550, fEnd: 520, gain: 0.24 },
        ]);
        break;
      }
      case "GAME_OVER": {
        // 게임 오버 시 길게 긁히며 떨어지는 3연발 까치 울음
        this.playHarshMagpieScreech(now, [
          { offset: 0, duration: 0.16, fStart: 1680, fPeak: 2100, fEnd: 760, gain: 0.2 },
          { offset: 0.19, duration: 0.17, fStart: 1520, fPeak: 1920, fEnd: 680, gain: 0.2 },
          { offset: 0.39, duration: 0.28, fStart: 1420, fPeak: 1700, fEnd: 420, gain: 0.22 },
        ]);
        break;
      }
      case "ARRIVED": {
        this.playArrivalFanfare(now);
        break;
      }
      case "WARN":
      case "DODGE_COMBO": {
        // 전자 효과음 없음
        break;
      }
    }
  }

  private playArrivalFanfare(startTime: number): void {
    const dest = this.getOutputNode();
    if (!this.ctx || !dest) return;
    const notes = [
      { freq: 523.25, offset: 0, duration: 0.14 },
      { freq: 659.25, offset: 0.11, duration: 0.14 },
      { freq: 783.99, offset: 0.22, duration: 0.16 },
      { freq: 1046.5, offset: 0.34, duration: 0.32 },
    ];
    for (const n of notes) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(n.freq, startTime + n.offset);
      gain.gain.setValueAtTime(0.0001, startTime + n.offset);
      gain.gain.linearRampToValueAtTime(0.16, startTime + n.offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + n.offset + n.duration);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(startTime + n.offset);
      osc.stop(startTime + n.offset + n.duration + 0.02);
    }
  }

  private playPunchWhoosh(startTime: number): void {
    const dest = this.getOutputNode();
    if (!this.ctx || !dest) return;
    const duration = 0.11;
    const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(720, startTime);
    filter.frequency.exponentialRampToValueAtTime(220, startTime + duration);
    filter.Q.setValueAtTime(1.4, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.18, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    noise.start(startTime);
    noise.stop(startTime + duration + 0.01);
  }

  private playPunchImpact(startTime: number): void {
    const dest = this.getOutputNode();
    if (!this.ctx || !dest) return;

    // 1) 묵직한 저음 타격감 (바디 펀치 덤프)
    const thudOsc = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thudOsc.type = "sine";
    thudOsc.frequency.setValueAtTime(175, startTime);
    thudOsc.frequency.exponentialRampToValueAtTime(46, startTime + 0.12);

    thudGain.gain.setValueAtTime(0.0001, startTime);
    thudGain.gain.linearRampToValueAtTime(0.32, startTime + 0.008);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.13);

    thudOsc.connect(thudGain);
    thudGain.connect(dest);
    thudOsc.start(startTime);
    thudOsc.stop(startTime + 0.14);

    // 2) 날카로운 타격 어택 스냅 (노이즈)
    const snapDur = 0.055;
    const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * snapDur));
    const buffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1900, startTime);
    filter.frequency.exponentialRampToValueAtTime(620, startTime + snapDur);
    filter.Q.setValueAtTime(1.2, startTime);

    const snapGain = this.ctx.createGain();
    snapGain.gain.setValueAtTime(0.24, startTime);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, startTime + snapDur);

    noise.connect(filter);
    filter.connect(snapGain);
    snapGain.connect(dest);
    noise.start(startTime);
    noise.stop(startTime + snapDur + 0.01);
  }

  private playHarshMagpieScreech(
    startTime: number,
    syllables: Array<{
      offset: number;
      duration: number;
      fStart: number;
      fPeak: number;
      fEnd: number;
      gain: number;
    }>
  ): void {
    const dest = this.getOutputNode();
    if (!this.ctx || !dest) return;
    if (!this.distortionCurve) {
      this.distortionCurve = createDistortionCurve(48);
    }

    for (const s of syllables) {
      const t0 = startTime + s.offset;
      const tMid = t0 + s.duration * 0.28;
      const t1 = t0 + s.duration;

      // 불협화음 쌍 톱니파 + 빠른 거친 FM 변조로 목이 쉰 듯 찢어지는 성대 질감 생성
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const fmOsc = this.ctx.createOscillator();
      const fmGain = this.ctx.createGain();

      oscA.type = "sawtooth";
      oscB.type = "sawtooth";
      oscA.frequency.setValueAtTime(s.fStart, t0);
      oscA.frequency.exponentialRampToValueAtTime(s.fPeak, tMid);
      oscA.frequency.exponentialRampToValueAtTime(Math.max(160, s.fEnd), t1);

      // 약간 어긋난 배음(1.06배)으로 거슬리고 센 마찰음 형성
      oscB.frequency.setValueAtTime(s.fStart * 1.06, t0);
      oscB.frequency.exponentialRampToValueAtTime(s.fPeak * 1.06, tMid);
      oscB.frequency.exponentialRampToValueAtTime(Math.max(170, s.fEnd * 1.06), t1);

      fmOsc.type = "square";
      fmOsc.frequency.setValueAtTime(108, t0);
      fmGain.gain.setValueAtTime(240, t0);
      fmOsc.connect(fmGain);
      fmGain.connect(oscA.frequency);
      fmGain.connect(oscB.frequency);

      // 찢어지는 쉰 소리용 밴드패스 노이즈 레이어
      const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * s.duration));
      const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = noiseBuf;
      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.45, t0);

      // 하드 클리핑 웨이브셰이퍼 + 날카로운 포먼트 밴드패스 필터
      const shaper = this.ctx.createWaveShaper();
      shaper.curve = this.distortionCurve;
      shaper.oversample = "2x";

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1950, t0);
      filter.frequency.exponentialRampToValueAtTime(1150, t1);
      filter.Q.setValueAtTime(2.1, t0);

      const masterGain = this.ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, t0);
      masterGain.gain.linearRampToValueAtTime(s.gain, t0 + 0.015);
      masterGain.gain.setValueAtTime(s.gain * 0.85, t0 + s.duration * 0.65);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, t1);

      oscA.connect(shaper);
      oscB.connect(shaper);
      noise.connect(noiseGain);
      noiseGain.connect(shaper);

      shaper.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(dest);

      oscA.start(t0);
      oscB.start(t0);
      fmOsc.start(t0);
      noise.start(t0);

      const stopAt = t1 + 0.02;
      oscA.stop(stopAt);
      oscB.stop(stopAt);
      fmOsc.stop(stopAt);
      noise.stop(stopAt);
    }
  }
}
