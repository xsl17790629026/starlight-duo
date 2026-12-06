// 空灵奇幻《奥日》/吉卜力风格多声部 BGM + 清脆魔法音效（纯 WebAudio 低通滤波）

const AudioFX = {
  ctx: null,
  muted: false,
  bgmMuted: false,
  track: null,
  timer: null,
  step: 0,

  N: {
    D2: 73.4, E2: 82.4, F2: 87.3, G2: 98.0, A2: 110.0, B2: 123.5,
    C3: 130.8, D3: 146.8, E3: 164.8, F3: 174.6, G3: 196.0, A3: 220.0, B3: 246.9,
    C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, Fs4: 370.0, G4: 392.0, A4: 440.0, B4: 493.9,
    C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784.0, A5: 880.0,
  },

  tracks: {
    // 梦境森林（温柔治愈、空灵竖琴琶音）
    forest: {
      bpm: 100,
      lead: [
        'E5', 0, 'D5', 0, 'C5', 0, 'G4', 'A4', 'C5', 0, 'D5', 0, 'E5', 0, 0, 0,
        'G5', 0, 'E5', 0, 'D5', 0, 'C5', 'D5', 'E5', 0, 'C5', 0, 'A4', 0, 0, 0,
      ],
      arp: [
        'A3', 'E4', 'A4', 'C5', 'F3', 'C4', 'F4', 'A4', 'G3', 'D4', 'G4', 'B4', 'C4', 'G4', 'C5', 'E5',
        'F3', 'C4', 'F4', 'A4', 'G3', 'D4', 'G4', 'B4', 'E3', 'B3', 'E4', 'G4', 'A3', 'E4', 'A4', 'C5',
      ],
      bass: [
        'A2', 0, 0, 0, 'F2', 0, 0, 0, 'G2', 0, 0, 0, 'C3', 0, 0, 0,
        'F2', 0, 0, 0, 'G2', 0, 0, 0, 'E2', 0, 0, 0, 'A2', 0, 0, 0,
      ],
    },
    // 远古守卫 BOSS 战（宏大紧张但依然悦耳）
    boss: {
      bpm: 138,
      lead: [
        'A4', 0, 'C5', 'E5', 'D5', 0, 'C5', 'B4', 'A4', 0, 'G4', 'A4', 'E4', 0, 'G4', 0,
        'F4', 0, 'A4', 'C5', 'B4', 0, 'G4', 'B4', 'E5', 0, 'D5', 'C5', 'B4', 0, 0, 0,
      ],
      arp: [
        'A3', 'E4', 'A4', 'E4', 'G3', 'D4', 'G4', 'D4', 'F3', 'C4', 'F4', 'C4', 'E3', 'B3', 'E4', 'B3',
        'F3', 'C4', 'F4', 'C4', 'G3', 'D4', 'G4', 'D4', 'E3', 'B3', 'E4', 'B3', 'E3', 'B3', 'G4', 'E4',
      ],
      bass: [
        'A2', 'A2', 0, 'A2', 'G2', 'G2', 0, 'G2', 'F2', 'F2', 0, 'F2', 'E2', 'E2', 0, 'E2',
        'F2', 'F2', 0, 'F2', 'G2', 'G2', 0, 'G2', 'E2', 'E2', 0, 'E2', 'E2', 0, 'G2', 0,
      ],
    },
  },

  unlock() {
    if (this.ctx || typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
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
    const ms = (60 / tr.bpm / 4) * 1000;
    this.timer = setInterval(() => {
      if (!this.ctx || this.muted || this.bgmMuted || this.ctx.state === 'suspended') return;
      const s = this.step % tr.lead.length;
      this.step += 1;
      const t = this.ctx.currentTime;
      const ln = tr.lead[s];
      if (ln && this.N[ln]) this.softTone(this.N[ln], 0.34, 'triangle', 0.042, 2200, t);
      const an = tr.arp[s];
      if (an && this.N[an]) this.softTone(this.N[an], 0.22, 'sine', 0.025, 1900, t);
      const bn = tr.bass[s];
      if (bn && this.N[bn]) this.softTone(this.N[bn], 0.28, 'triangle', 0.045, 520, t);
    }, ms);
  },

  softTone(freq, dur, type, vol, cut, t) {
    if (!this.ctx) return;
    const c = this.ctx;
    const st = t || c.currentTime;
    const o = c.createOscillator();
    const flt = c.createBiquadFilter();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, st);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cut, st);
    g.gain.setValueAtTime(0.001, st);
    g.gain.linearRampToValueAtTime(vol, st + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, st + dur);
    o.connect(flt).connect(g).connect(c.destination);
    o.start(st);
    o.stop(st + dur + 0.03);
  },

  play(name) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    if (name === 'jump') this.softTone(440, 0.12, 'triangle', 0.07, 2200, t);
    else if (name === 'djump') { this.softTone(587, 0.1, 'sine', 0.07, 2600, t); this.softTone(880, 0.14, 'sine', 0.06, 2800, t + 0.04); }
    else if (name === 'slash') { this.softTone(320, 0.1, 'sawtooth', 0.06, 1400, t); this.softTone(160, 0.12, 'triangle', 0.07, 900, t + 0.03); }
    else if (name === 'orb') this.softTone(784, 0.12, 'sine', 0.06, 2800, t);
    else if (name === 'teleport') { this.softTone(523, 0.1, 'sine', 0.07, 2800, t); this.softTone(1046, 0.18, 'sine', 0.07, 3000, t + 0.06); }
    else if (name === 'star') { this.softTone(659, 0.12, 'triangle', 0.08, 2800, t); this.softTone(987, 0.18, 'triangle', 0.08, 3000, t + 0.08); }
    else if (name === 'switch') { this.softTone(523, 0.12, 'sine', 0.08, 2600, t); this.softTone(784, 0.18, 'sine', 0.08, 2800, t + 0.08); }
    else if (name === 'hit') this.softTone(190, 0.11, 'sawtooth', 0.08, 900, t);
    else if (name === 'hurt') this.softTone(140, 0.22, 'sawtooth', 0.09, 700, t);
    else if (name === 'clear') {
      [523, 659, 784, 1046].forEach((f, i) => this.softTone(f, 0.24, 'triangle', 0.08, 2800, t + i * 0.1));
    }
  },
};
