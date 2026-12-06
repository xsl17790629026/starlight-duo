// 双人键盘 + 鼠标点击 + 原生双人手柄支持（Gamepad API，即插即用）

const Input = {
  down: new Set(),
  pressed: new Set(),
  clicks: [],
  gpDown: new Set(),
  gpPrev: new Set(),
  connectedPads: 0,

  init(canvas) {
    const block = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Slash', 'Period'];
    window.addEventListener('keydown', (e) => {
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
      if (block.includes(e.code)) e.preventDefault();
      AudioFX.unlock();
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());

    if (canvas) {
      canvas.addEventListener('mousedown', (e) => {
        AudioFX.unlock();
        const rect = canvas.getBoundingClientRect();
        this.clicks.push({
          x: ((e.clientX - rect.left) / rect.width) * CFG.W,
          y: ((e.clientY - rect.top) / rect.height) * CFG.H,
        });
      });
    }
  },

  pollGamepads() {
    this.gpPrev = new Set(this.gpDown);
    this.gpDown.clear();
    this.connectedPads = 0;
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;

    const pads = navigator.getGamepads();
    if (!pads) return;

    const active = [];
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) active.push(pads[i]);
    }
    this.connectedPads = active.length;

    const mapPad = (gp, roleKeys) => {
      const btn = (idx) => !!(gp.buttons[idx] && gp.buttons[idx].pressed);
      const ax = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
      if (ax < -0.35 || btn(14)) this.gpDown.add(roleKeys.left);
      if (ax > 0.35 || btn(15)) this.gpDown.add(roleKeys.right);
      if (btn(0)) this.gpDown.add(roleKeys.jump);
      if (btn(2)) this.gpDown.add(roleKeys.action);
      if (btn(1) || btn(5)) this.gpDown.add(roleKeys.skill);
      if (btn(3)) this.gpDown.add(roleKeys.emote);
      if (btn(9)) this.gpDown.add('Escape');
    };

    if (active[0]) mapPad(active[0], CFG.KEYS.red);
    if (active[1]) mapPad(active[1], CFG.KEYS.blue);

    // 将手柄新按下的键并入 pressed
    for (const code of this.gpDown) {
      if (!this.gpPrev.has(code)) {
        this.pressed.add(code);
        AudioFX.unlock();
      }
    }
  },

  isDown(c) { return this.down.has(c) || this.gpDown.has(c); },
  wasPressed(c) { return this.pressed.has(c); },
  anyPressed(...cs) { return cs.some((c) => this.pressed.has(c)); },
  endFrame() { this.pressed.clear(); this.clicks.length = 0; },
};
