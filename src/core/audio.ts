export type ThemeId = 'hub' | 'kabob' | 'tornado' | 'sumo' | 'echo' | 'woolly';

interface ThemeConfig {
  bpm: number;
  steps: number;
  roots: number[];
  scale: number[];
  lead: number[];
  bass: number[];
  perc: string;
  leadWave: OscillatorType;
  leadDur: number;
  leadVol: number;
  leadOctave: number;
  bassWave: OscillatorType;
  bassDur: number;
  bassVol: number;
  percVol: number;
  leadHarmonic?: number;
  pad?: { semis: number[]; wave: OscillatorType; vol: number };
  bed?: 'sizzle' | 'wind' | 'night' | 'room';
  swing?: number;
}

const R = -1;
/* Patterns are 32 sixteenth-note steps (two bars). R = rest. */

const THEMES: Record<ThemeId, ThemeConfig> = {
  hub: {
    bpm: 104,
    steps: 32,
    roots: [60, 65],
    scale: [0, 2, 4, 7, 9],
    lead: [0, 2, 4, R, 2, R, 3, 4, 2, R, 3, 2, 1, 2, 0, R, 4, R, 3, 2, 4, R, 2, 1, 3, 2, 1, R, 2, 0, 2, R],
    bass: [0, R, R, R, 7, R, R, R, 0, R, R, R, 7, R, R, R, 0, R, R, R, 7, R, R, R, 0, R, R, R, 7, R, 7, R],
    perc: 'K-h-A-h-K-h-A-h-K-h-A-h-K-h-A-h-'.repeat(2),
    leadWave: 'triangle',
    leadOctave: 1,
    leadDur: 0.24,
    leadVol: 0.055,
    bassWave: 'sine',
    bassDur: 0.3,
    bassVol: 0.085,
    percVol: 0.8,
    bed: 'room',
  },
  kabob: {
    bpm: 124,
    steps: 32,
    roots: [50, 50],
    scale: [0, 1, 4, 5, 7, 8, 10],
    lead: [0, 1, 2, 1, 0, 1, 3, 2, 1, 0, 1, R, 2, 3, 4, 2, 3, 2, 1, 0, 1, 2, 0, 1, 3, 4, 5, 4, 3, 2, 1, 0],
    bass: [0, R, 0, R, R, 0, R, 7, 0, R, R, 0, 7, R, 0, R, 0, R, 0, R, R, 0, R, 7, 0, R, 7, R, 0, 0, 7, R],
    perc: 'T-hhR-h-T-AhR-h-T-hhR-h-T-AhR-Rh'.padEnd(32, '-').slice(0, 32),
    leadWave: 'triangle',
    leadOctave: 1,
    leadDur: 0.22,
    leadVol: 0.06,
    bassWave: 'sawtooth',
    bassDur: 0.2,
    bassVol: 0.075,
    percVol: 0.9,
    bed: 'sizzle',
    swing: 0.08,
  },
  tornado: {
    bpm: 112,
    steps: 32,
    roots: [65, 67],
    scale: [0, 2, 4, 7, 9],
    lead: [4, R, 3, 2, 4, R, 3, 2, 1, R, 2, 3, 2, R, 0, R, 4, R, 3, 2, 4, R, 3, 2, 1, 2, 3, R, 4, 3, 2, R],
    bass: [0, R, R, 7, R, R, 0, R, 0, R, R, 7, R, R, 12, R, 0, R, R, 7, R, R, 0, R, 0, R, 7, R, 12, R, 7, R],
    perc: 'K-h-A-h-K-h-A-h-K-h-A-h-K-h-A-hh'.repeat(2),
    leadWave: 'sine',
    leadOctave: 1,
    leadDur: 0.26,
    leadVol: 0.07,
    leadHarmonic: 2,
    bassWave: 'triangle',
    bassDur: 0.22,
    bassVol: 0.1,
    percVol: 0.72,
    bed: 'wind',
  },
  sumo: {
    bpm: 100,
    steps: 32,
    roots: [50, 48],
    scale: [0, 2, 3, 7, 8],
    lead: [0, R, R, 2, R, 3, R, R, 4, R, 3, 2, R, R, 0, R, 0, R, R, 2, R, 3, R, 4, R, 3, 2, R, 1, R, 0, R],
    bass: [0, R, R, R, R, 0, R, R, 7, R, R, R, R, 0, R, R, 0, R, R, R, R, 0, R, R, 7, R, R, R, 12, R, 7, R],
    perc: 'T-hhW-h-T-hhW-h-T-hhW-h-T-hTh-W-'.padEnd(32, '-').slice(0, 32),
    leadWave: 'sawtooth',
    leadOctave: 1,
    leadDur: 0.18,
    leadVol: 0.036,
    bassWave: 'triangle',
    bassDur: 0.3,
    bassVol: 0.11,
    percVol: 1,
    bed: 'room',
    pad: { semis: [0, 7], wave: 'sine', vol: 0.03 },
  },
  echo: {
    bpm: 72,
    steps: 32,
    roots: [49, 49],
    scale: [0, 2, 3, 5, 7, 8, 10],
    lead: [0, R, R, R, 4, R, R, R, 2, R, R, R, R, R, 3, R, 0, R, R, R, 5, R, R, R, 4, R, R, R, 2, R, R, R],
    bass: [0, R, R, R, R, R, R, R, R, R, R, R, 0, R, R, R, 0, R, R, R, R, R, R, R, R, R, R, R, -12, R, R, R],
    perc: 'h-------h-------h-------h---h---',
    leadWave: 'sine',
    leadOctave: 2,
    leadDur: 0.7,
    leadVol: 0.045,
    bassWave: 'sine',
    bassDur: 0.8,
    bassVol: 0.09,
    percVol: 0.5,
    bed: 'night',
    pad: { semis: [0, 7, 12], wave: 'sine', vol: 0.032 },
  },
  woolly: {
    bpm: 96,
    steps: 32,
    roots: [55, 60],
    scale: [0, 2, 4, 7, 9],
    lead: [0, R, 2, 4, R, 3, 2, R, 1, R, 2, 3, 4, R, 2, R, 0, R, 2, 4, R, 3, 4, R, 3, 2, 1, R, 2, R, 0, R],
    bass: [0, R, R, R, 7, R, R, R, 0, R, R, R, 7, R, R, R, 0, R, R, R, 7, R, R, R, 0, R, R, R, 7, R, 12, R],
    perc: 'B-hhA-h-B-hhA-h-B-hhA-h-B-hhA-hh'.repeat(2),
    leadWave: 'triangle',
    leadOctave: 1,
    leadDur: 0.24,
    leadVol: 0.065,
    bassWave: 'sine',
    bassDur: 0.32,
    bassVol: 0.095,
    percVol: 0.62,
    bed: 'room',
  },
};

interface BedNodes {
  src: AudioBufferSourceNode;
  gain: GainNode;
  lfo?: OscillatorNode;
}

const midiToFreq = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

export class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private sfx: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private muted = false;
  private themeId: ThemeId | null = null;
  private normalized = new Map<ThemeId, ThemeConfig>();
  private scheduler: number | null = null;
  private nextTime = 0;
  private step = 0;
  private bed: BedNodes | null = null;
  private bedGainTarget = 0.02;
  private paused = false;

  private buzzNodes: { osc: OscillatorNode; noise: AudioBufferSourceNode; gain: GainNode } | null = null;

  constructor() {
    for (const key of Object.keys(THEMES) as ThemeId[]) {
      const t = THEMES[key];
      this.normalized.set(key, {
        ...t,
        lead: Array.from({ length: t.steps }, (_, i) => t.lead[i] ?? R),
        bass: Array.from({ length: t.steps }, (_, i) => t.bass[i] ?? R),
        perc: (t.perc + '-'.repeat(t.steps)).slice(0, t.steps),
      });
    }
  }

  get isReady(): boolean {
    return this.ctx !== null;
  }

  isMuted(): boolean {
    return this.muted;
  }

  async ensure(): Promise<void> {
    if (!this.ctx) {
      try {
        const Ctor: typeof AudioContext | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        const ctx = new Ctor();
        this.ctx = ctx;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.knee.value = 22;
        comp.ratio.value = 5;
        comp.attack.value = 0.004;
        comp.release.value = 0.22;
        this.master = ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.9;
        this.music = ctx.createGain();
        this.music.gain.value = 0.95;
        this.sfx = ctx.createGain();
        this.sfx.gain.value = 1;
        this.master.connect(comp);
        comp.connect(ctx.destination);
        this.music.connect(this.master);
        this.sfx.connect(this.master);

        const len = Math.floor(ctx.sampleRate * 2);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;

        if (this.themeId) this.startTheme(this.themeId);
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        /* needs a user gesture */
      }
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.03);
  }

  // ── Theme management ───────────────────────────────────────────────────

  setTheme(id: ThemeId | null): void {
    if (this.themeId === id) return;
    this.themeId = id;
    if (!this.ctx) return;
    this.stopScheduler();
    this.stopBed();
    this.setBuzz(false);
    if (id) this.startTheme(id);
  }

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    if (!this.ctx) return;
    if (paused) {
      this.stopScheduler();
      this.setBedGain(0);
      this.setBuzz(false);
    } else {
      this.setBedGain(this.bedGainTarget);
      this.restartScheduler();
    }
  }

  private startTheme(id: ThemeId): void {
    const theme = this.normalized.get(id);
    if (!theme) return;
    this.step = 0;
    this.bedGainTarget = theme.bed === 'wind' ? 0.035 : theme.bed === 'sizzle' ? 0.024 : theme.bed === 'night' ? 0.03 : 0.014;
    if (theme.bed) this.startBed(theme.bed, this.bedGainTarget);
    if (!this.paused) this.restartScheduler();
  }

  private restartScheduler(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.nextTime = ctx.currentTime + 0.08;
    if (this.scheduler === null) this.scheduler = window.setInterval(() => this.scheduleTick(), 38);
  }

  private stopScheduler(): void {
    if (this.scheduler !== null) {
      window.clearInterval(this.scheduler);
      this.scheduler = null;
    }
  }

  private scheduleTick(): void {
    const ctx = this.ctx;
    const theme = this.themeId ? this.normalized.get(this.themeId) : null;
    if (!ctx || !theme || ctx.state !== 'running' || this.paused) return;
    if (this.nextTime < ctx.currentTime - 0.2) this.nextTime = ctx.currentTime + 0.05;
    const stepDur = 60 / theme.bpm / 4;
    while (this.nextTime < ctx.currentTime + 0.16) {
      this.scheduleStep(theme, this.step, this.nextTime, stepDur);
      this.step = (this.step + 1) % theme.steps;
      this.nextTime += stepDur;
    }
  }

  private scheduleStep(theme: ThemeConfig, step: number, time: number, stepDur: number): void {
    const bar = Math.floor(step / 16) % theme.roots.length;
    const root = theme.roots[bar];
    const swing = theme.swing && step % 2 === 1 ? stepDur * theme.swing : 0;
    const t = time + swing;

    if (step % 16 === 0 && theme.pad) {
      const barDur = stepDur * 16;
      for (const semi of theme.pad.semis) {
        const osc = this.ctx!.createOscillator();
        osc.type = theme.pad.wave;
        osc.frequency.value = midiToFreq(root + semi);
        const g = this.ctx!.createGain();
        g.gain.setValueAtTime(0.0001, time);
        g.gain.linearRampToValueAtTime(theme.pad.vol, time + barDur * 0.3);
        g.gain.setValueAtTime(theme.pad.vol, time + barDur * 0.75);
        g.gain.linearRampToValueAtTime(0.0001, time + barDur * 1.1);
        osc.connect(g);
        g.connect(this.music!);
        osc.start(time);
        osc.stop(time + barDur * 1.15);
      }
    }

    const bassOffset = theme.bass[step];
    if (bassOffset !== undefined && bassOffset >= 0) {
      this.triggerBass(midiToFreq(root - 12 + bassOffset), t, theme.bassDur, theme.bassVol, theme.bassWave);
    }

    const degree = theme.lead[step];
    if (degree !== undefined && degree >= 0) {
      const midi = root + theme.scale[degree % theme.scale.length] + theme.leadOctave * 12;
      this.triggerLead(midiToFreq(midi), t, theme.leadDur, theme.leadVol, theme.leadWave, theme.leadHarmonic);
    }

    const p = theme.perc[step];
    if (p && p !== '-') this.triggerPerc(p, t, theme.percVol);
  }

  private triggerLead(freq: number, time: number, dur: number, vol: number, wave: OscillatorType, harmonic?: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.music) return;
    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vol, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(this.music);
    osc.start(time);
    osc.stop(time + dur + 0.03);
    if (harmonic) {
      const h = ctx.createOscillator();
      h.type = 'sine';
      h.frequency.value = freq * harmonic;
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.0001, time);
      hg.gain.exponentialRampToValueAtTime(vol * 0.35, time + 0.006);
      hg.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.55);
      h.connect(hg);
      hg.connect(this.music);
      h.start(time);
      h.stop(time + dur * 0.6);
    }
  }

  private triggerBass(freq: number, time: number, dur: number, vol: number, wave: OscillatorType): void {
    const ctx = this.ctx;
    if (!ctx || !this.music) return;
    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.value = freq;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = wave === 'sine' ? 500 : 340;
    filter.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vol, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.music);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private triggerPerc(p: string, time: number, vol: number): void {
    const ctx = this.ctx;
    const dest = this.music;
    if (!ctx || !dest) return;
    const noise = (dur: number, type: BiquadFilterType, freq: number, gain: number, q = 0.8) => {
      if (!this.noiseBuf) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * vol), time + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      src.connect(f);
      f.connect(g);
      g.connect(dest);
      src.start(time, Math.random() * 0.3, dur + 0.04);
    };
    const tone = (freq: number, to: number, dur: number, gain: number, wave: OscillatorType = 'sine') => {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, time);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), time + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * vol), time + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(g);
      g.connect(dest);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    };
    switch (p) {
      case 'K':
        tone(140, 46, 0.16, 0.23);
        break;
      case 'T':
        tone(96, 38, 0.3, 0.32);
        noise(0.09, 'lowpass', 240, 0.09);
        break;
      case 'S':
        noise(0.12, 'bandpass', 1900, 0.1, 0.7);
        tone(200, 120, 0.08, 0.07, 'triangle');
        break;
      case 'H':
        noise(0.035, 'highpass', 6800, 0.035);
        break;
      case 'h':
        noise(0.028, 'highpass', 6200, 0.018);
        break;
      case 'A':
        noise(0.055, 'bandpass', 4800, 0.026, 0.9);
        break;
      case 'R':
        tone(1100, 820, 0.035, 0.055, 'triangle');
        noise(0.03, 'bandpass', 3200, 0.03, 1.2);
        break;
      case 'W':
        tone(920, 640, 0.06, 0.075, 'sine');
        break;
      case 'B':
        noise(0.13, 'bandpass', 2300, 0.032, 0.6);
        break;
      default:
        break;
    }
  }

  // ── Ambience beds & clipper ─────────────────────────────────────────────

  private startBed(type: NonNullable<ThemeConfig['bed']>, gainValue: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.music || !this.noiseBuf) return;
    this.stopBed();
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    if (type === 'sizzle') {
      filter.type = 'bandpass';
      filter.frequency.value = 3200;
      filter.Q.value = 0.45;
    } else if (type === 'wind') {
      filter.type = 'lowpass';
      filter.frequency.value = 460;
    } else if (type === 'night') {
      filter.type = 'bandpass';
      filter.frequency.value = 260;
      filter.Q.value = 0.4;
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 300;
    }
    const gain = ctx.createGain();
    gain.gain.value = gainValue;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.music);
    // subtle slow swell for wind / sizzle
    let lfo: OscillatorNode | undefined;
    if (type === 'wind' || type === 'sizzle') {
      lfo = ctx.createOscillator();
      lfo.frequency.value = type === 'wind' ? 0.18 : 2.6;
      const lg = ctx.createGain();
      lg.gain.value = gainValue * 0.35;
      lfo.connect(lg);
      lg.connect(gain.gain);
      lfo.start();
    }
    src.start();
    this.bed = { src, gain, lfo };
  }

  private stopBed(): void {
    if (!this.bed) return;
    try {
      this.bed.src.stop();
    } catch {
      /* already stopped */
    }
    try {
      this.bed.lfo?.stop();
    } catch {
      /* already stopped */
    }
    try {
      this.bed.src.disconnect();
    } catch {
      /* ignore */
    }
    this.bed = null;
  }

  private setBedGain(value: number): void {
    if (this.bed && this.ctx) {
      this.bed.gain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.bed.gain.gain.setTargetAtTime(value, this.ctx.currentTime, 0.06);
    }
  }

  setBuzz(on: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfx) return;
    if (on && !this.buzzNodes) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 118;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 31;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 14;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1300;
      filter.Q.value = 0.8;
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      gain.gain.setTargetAtTime(0.035, ctx.currentTime, 0.03);
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuf;
      noise.loop = true;
      const nGain = ctx.createGain();
      nGain.gain.value = 0.018;
      osc.connect(filter);
      filter.connect(gain);
      noise.connect(nGain);
      nGain.connect(filter);
      gain.connect(this.sfx);
      osc.start();
      lfo.start();
      noise.start();
      this.buzzNodes = { osc, noise, gain };
    } else if (!on && this.buzzNodes) {
      const nodes = this.buzzNodes;
      this.buzzNodes = null;
      try {
        nodes.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
        window.setTimeout(() => {
          try {
            nodes.osc.stop();
            nodes.noise.stop();
          } catch {
            /* ignore */
          }
        }, 120);
      } catch {
        /* ignore */
      }
    }
  }

  // ── Low level voices exposed to games ──────────────────────────────────

  tone(
    freq: number,
    dur: number,
    opts: { type?: OscillatorType; vol?: number; to?: number; delay?: number; attack?: number; filter?: number; dest?: 'sfx' | 'music' } = {},
  ): void {
    const ctx = this.ctx;
    const bus = opts.dest === 'music' ? this.music : this.sfx;
    if (!ctx || !bus) return;
    const t = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(Math.max(20, freq), t);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t + dur);
    const g = ctx.createGain();
    const peak = Math.max(0.0002, opts.vol ?? 0.08);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (opts.attack ?? 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (opts.filter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = opts.filter;
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  noise(
    dur: number,
    opts: { vol?: number; type?: BiquadFilterType; freq?: number; q?: number; toFreq?: number; delay?: number; attack?: number; dest?: 'sfx' | 'music' } = {},
  ): void {
    const ctx = this.ctx;
    const bus = opts.dest === 'music' ? this.music : this.sfx;
    if (!ctx || !bus || !this.noiseBuf) return;
    const t = ctx.currentTime + (opts.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = opts.type ?? 'bandpass';
    f.frequency.setValueAtTime(opts.freq ?? 1400, t);
    if (opts.toFreq) f.frequency.exponentialRampToValueAtTime(Math.max(30, opts.toFreq), t + dur);
    f.Q.value = opts.q ?? 0.8;
    const g = ctx.createGain();
    const peak = Math.max(0.0002, opts.vol ?? 0.08);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (opts.attack ?? 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(bus);
    src.start(t, Math.random() * 0.4, dur + 0.06);
  }

  // ── Reusable SFX vocabulary ────────────────────────────────────────────

  click(): void {
    this.tone(620, 0.05, { type: 'triangle', vol: 0.055, to: 860 });
  }

  pop(pitch = 1): void {
    this.tone(430 * pitch, 0.08, { type: 'sine', vol: 0.08, to: 860 * pitch });
    this.tone(1290 * pitch, 0.045, { type: 'sine', vol: 0.025, delay: 0.015 });
  }

  whoosh(): void {
    this.noise(0.2, { vol: 0.06, type: 'bandpass', freq: 420, toFreq: 2400, q: 0.9 });
  }

  thud(pitch = 1): void {
    this.tone(130 * pitch, 0.2, { type: 'sine', vol: 0.24, to: 46 * pitch });
    this.noise(0.08, { vol: 0.07, type: 'lowpass', freq: 320 });
  }

  bell(freq = 880, vol = 0.07, delay = 0): void {
    this.tone(freq, 0.55, { type: 'sine', vol, delay });
    this.tone(freq * 2.01, 0.32, { type: 'sine', vol: vol * 0.35, delay: delay + 0.01 });
  }

  success(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.34, { type: 'triangle', vol: 0.075, delay: i * 0.07 }));
    this.noise(0.5, { vol: 0.025, type: 'highpass', freq: 5200, delay: 0.05 });
  }

  fail(): void {
    [392, 329.63, 261.63, 196].forEach((f, i) => this.tone(f, 0.38, { type: 'triangle', vol: 0.07, delay: i * 0.11, to: f * 0.82 }));
  }

  error(): void {
    this.tone(190, 0.2, { type: 'sawtooth', vol: 0.06, to: 95 });
  }

  sizzle(): void {
    this.noise(0.16, { vol: 0.055, type: 'highpass', freq: 3200 });
    this.noise(0.1, { vol: 0.035, type: 'bandpass', freq: 5200, q: 0.7 });
  }

  baa(): void {
    this.tone(300, 0.26, { type: 'sawtooth', vol: 0.045, to: 235, filter: 900 });
    this.tone(255, 0.22, { type: 'sawtooth', vol: 0.035, to: 205, delay: 0.28, filter: 850 });
  }

  sonar(): void {
    this.tone(920, 0.28, { type: 'sine', vol: 0.075, to: 560 });
    this.tone(920, 0.22, { type: 'sine', vol: 0.028, to: 560, delay: 0.15 });
    this.tone(920, 0.16, { type: 'sine', vol: 0.012, to: 560, delay: 0.3 });
    this.noise(0.08, { vol: 0.025, type: 'highpass', freq: 4200 });
  }
}
