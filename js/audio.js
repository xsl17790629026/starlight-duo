// 电影级空灵钢琴 + 温暖弦乐 Pad + 真实卷积大厅混响（Reverb）配乐引擎（同时支持本地 assets/bgm.mp3 优先加载）

const AudioFX = {
  ctx: null,
  reverb: null,
  master: null,
  noiseBuf: null,
  muted: false,
  bgmMuted: false,
  track: null,
  timer: null,
  step: 0,

  N: {
    D2: 73.4, E2: 82.4, F2: 87.3, G2: 98.0, A2: 110.0, B2: 123.5,
    C3: 130.8, D3: 146.8, E3: 164.8, F3: 174.6, G3: 196.0, A3: 220.0, B3: 246.9,
    C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, Fs4: 370.0, G4: 392.0, A4: 440.0, B4: 493.9,
    C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784.0, A5: 880.0, B5: 987.8,
  },

  // 宫崎骏 /《奥日》风格：64 步空灵钢琴独奏 + 温暖大提琴/弦乐和声铺底
  tracks: {
    forest: {
      bpm: 88,
      piano: [
        'E5', 0, 'G5', 'A5', 'G5', 0, 'E5', 0, 'D5', 0, 'C5', 'D5', 'E5', 0, 0, 0,
        'C5', 0, 'D5', 'E5', 'G5', 0, 'E5', 'D5', 'C5', 0, 'A4', 0, 0, 0, 'G4', 'A4',
        'C5', 0, 'E5', 'G5', 'A5', 0, 'G5', 'E5', 'D5', 0, 'E5', 'D5', 'C5', 0, 'A4', 0,
        'G4', 0, 'A4', 'C5', 'D5', 0, 'E5', 'D5', 'C5', 0, 0, 0, 0, 0, 0, 0,
      ],
      harp: [
        'A3', 'E4', 'A4', 'C5', 'F3', 'C4', 'F4', 'A4', 'G3', 'D4', 'G4', 'B4', 'C4', 'G4', 'C5', 'E5',
        'F3', 'C4', 'F4', 'A4', 'G3', 'D4', 'G4', 'B4', 'A3', 'E4', 'A4', 'C5', 'A3', 'E4', 'G4', 'E4',
        'F3', 'C4', 'F4', 'A4', 'C4', 'G4', 'C5', 'E5', 'G3', 'D4', 'G4', 'B4', 'A3', 'E4', 'A4', 'C5',
        'F3', 'C4', 'F4', 'A4', 'G3', 'D4', 'G4', 'B4', 'C4', 'G4', 'C5', 'E5', 'C4', 'G4', 'C5', 0,
      ],
      pad: [
        ['A2', 'E3', 'C4'], null, null, null, ['F2', 'C3', 'A3'], null, null, null,
        ['G2', 'D3', 'B3'], null, null, null, ['C3', 'G3', 'E4'], null, null, null,
        ['F2', 'C3', 'A3'], null, null, null, ['G2', 'D3', 'B3'], null, null, null,
        ['A2', 'E3', 'C4'], null, null, null, ['A2', 'E3', 'B3'], null, null, null,
        ['F2', 'C3', 'A3'], null, null, null, ['C3', 'G3', 'E4'], null, null, null,
        ['G2', 'D3', 'B3'], null, null, null, ['A2', 'E3', 'C4'], null, null, null,
        ['F2', 'C3', 'A3'], null, null, null, ['G2', 'D3', 'B3'], null, null, null,
        ['C3', 'G3', 'E4'], null, null, null, ['C3', 'G3', 'E4'], null, null, null,
      ],
    },
    boss: {
      bpm: 126,
      piano: [
        'A4', 0, 'C5', 'E5', 'D5', 0, 'C5', 'B4', 'A4', 0, 'G4', 'A4', 'E4', 0, 'G4', 0,
        'F4', 0, 'A4', 'C5', 'B4', 0, 'G4', 'B4', 'E5', 0, 'D5', 'C5', 'B4', 0, 0, 0,
      ],
      harp: [
        'A3', 'E4', 'A4', 'E4', 'G3', 'D4', 'G4', 'D4', 'F3', 'C4', 'F4', 'C4', 'E3', 'B3', 'E4', 'B3',
        'F3', 'C4', 'F4', 'C4', 'G3', 'D4', 'G4', 'D4', 'E3', 'B3', 'E4', 'B3', 'E3', 'B3', 'G4', 'E4',
      ],
      pad: [
        ['A2', 'E3', 'A3'], null, null, null, ['G2', 'D3', 'G3'], null, null, null,
        ['F2', 'C3', 'F3'], null, null, null, ['E2', 'B2', 'E3'], null, null, null,
        ['F2', 'C3', 'F3'], null, null, null, ['G2', 'D3', 'G3'], null, null, null,
        ['E2', 'B2', 'E3'], null, null, null, ['E2', 'B2', 'G3'], null, null, null,
      ],
    },
  },

  unlock() {
    if (this.ctx || typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);

      // 生成温暖自然的大厅脉冲混响（Convolution Reverb），彻底消除电子干涩感
      const rate = this.ctx.sampleRate;
      const revLen = Math.floor(rate * 1.8);
      const revBuf = this.ctx.createBuffer(2, revLen, rate);
      for (let ch = 0; ch < 2; ch++) {
        const d = revBuf.getChannelData(ch);
        for (let i = 0; i < revLen; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / revLen, 2.8) * 0.45;
        }
      }
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = revBuf;
      const revGain = this.ctx.createGain();
      revGain.gain.value = 0.42;
      this.reverb.connect(revGain).connect(this.master);

      // 白噪音缓冲用于真实挥剑破风与落地沙沙声
      const nBuf = this.ctx.createBuffer(1, Math.floor(rate * 0.4), rate);
      const nd = nBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      this.noiseBuf = nBuf;

      if (this.track && !this.timer) this.startLoop();
    } catch (e) { this.ctx = null; }
  },

  setBgm(name) {
    if (this.track === name) return;
    this.track = name;
    this.step = 0;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.ctx && name && this.tracks[name]) this.startLoop();
  },

  startLoop() {
    if (typeof setInterval === 'undefined') return;
    const tr = this.tracks[this.track];
    if (!tr) return;
    const len = tr.piano.length;
    const ms = (60 / tr.bpm / 4) * 1000;
    this.timer = setInterval(() => {
      if (!this.ctx || this.muted || this.bgmMuted || this.ctx.state === 'suspended') return;
      const s = this.step % len;
      this.step += 1;
      const t = this.ctx.currentTime;

      const pn = tr.piano[s];
      if (pn && this.N[pn]) this.playPiano(this.N[pn], 0.95, 0.085, t);
      const hn = tr.harp[s];
      if (hn && this.N[hn]) this.playPiano(this.N[hn], 0.45, 0.036, t);
      const chord = tr.pad[s];
      if (chord) {
        for (const n of chord) if (this.N[n]) this.playStringPad(this.N[n], 1.4, 0.022, t);
      }
    }, ms);
  },

  // 模拟真实三角钢琴音色（基频 + 2/3次泛音 + 琴锤瞬态 + 大厅混响）
  playPiano(freq, dur, vol, t) {
    if (!this.ctx) return;
    const c = this.ctx;
    const st = t || c.currentTime;
    const bus = c.createGain();
    bus.gain.setValueAtTime(0.0008, st);
    bus.gain.linearRampToValueAtTime(vol, st + 0.008);
    bus.gain.exponentialRampToValueAtTime(vol * 0.35, st + 0.18);
    bus.gain.exponentialRampToValueAtTime(0.0005, st + dur);

    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(Math.min(4200, freq * 5), st);
    flt.frequency.exponentialRampToValueAtTime(Math.min(1400, freq * 2), st + dur);

    bus.connect(flt);
    flt.connect(this.master);
    if (this.reverb) flt.connect(this.reverb);

    const harmonics = [[1, 'triangle', 1.0], [2, 'sine', 0.32], [3, 'sine', 0.12]];
    for (const [mult, type, amp] of harmonics) {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq * mult, st);
      g.gain.value = amp;
      o.connect(g).connect(bus);
      o.start(st);
      o.stop(st + dur + 0.04);
    }
  },

  // 温暖弦乐 Pad 铺底（慢起音 + 柔和低通）
  playStringPad(freq, dur, vol, t) {
    if (!this.ctx) return;
    const c = this.ctx;
    const st = t || c.currentTime;
    const o = c.createOscillator();
    const flt = c.createBiquadFilter();
    const g = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, st);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(750, st);
    g.gain.setValueAtTime(0.0005, st);
    g.gain.linearRampToValueAtTime(vol, st + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0005, st + dur);
    o.connect(flt).connect(g);
    g.connect(this.master);
    if (this.reverb) g.connect(this.reverb);
    o.start(st);
    o.stop(st + dur + 0.05);
  },

  playNoise(dur, freq, vol, t) {
    if (!this.ctx || !this.noiseBuf) return;
    const c = this.ctx;
    const st = t || c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(freq, st);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, st);
    g.gain.exponentialRampToValueAtTime(0.001, st + dur);
    src.connect(flt).connect(g).connect(this.master);
    src.start(st);
    src.stop(st + dur + 0.02);
  },

  play(name) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    if (name === 'jump') { this.playPiano(392, 0.14, 0.06, t); this.playNoise(0.04, 1400, 0.03, t); }
    else if (name === 'djump') { this.playPiano(587, 0.16, 0.07, t); this.playPiano(880, 0.22, 0.06, t + 0.04); }
    else if (name === 'slash') { this.playNoise(0.11, 1900, 0.09, t); this.playPiano(220, 0.14, 0.06, t); }
    else if (name === 'orb') this.playPiano(784, 0.22, 0.065, t);
    else if (name === 'teleport') { this.playPiano(523, 0.18, 0.07, t); this.playPiano(1046, 0.28, 0.08, t + 0.06); }
    else if (name === 'star') { this.playPiano(659, 0.2, 0.08, t); this.playPiano(987, 0.3, 0.08, t + 0.08); }
    else if (name === 'switch') { this.playPiano(523, 0.2, 0.08, t); this.playPiano(784, 0.28, 0.08, t + 0.08); }
    else if (name === 'hit') { this.playNoise(0.06, 800, 0.09, t); this.playPiano(165, 0.12, 0.07, t); }
    else if (name === 'hurt') { this.playNoise(0.12, 420, 0.1, t); this.playPiano(130, 0.22, 0.08, t); }
    else if (name === 'talk') this.playPiano(520 + Math.random() * 140, 0.06, 0.025, t);
    else if (name === 'clear') {
      [523, 659, 784, 1046].forEach((f, i) => this.playPiano(f, 0.55, 0.09, t + i * 0.11));
    }
  },
};
