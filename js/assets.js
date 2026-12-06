// 全局参数与高清手绘素材加载器

const CFG = {
  W: 1120,
  H: 630,
  GRAVITY: 0.56,
  MAX_FALL: 13,
  TETHER_DIST: 240, // 星光牵手丝带最大有效距离
  KEYS: {
    red: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', action: 'KeyF', skill: 'KeyG', emote: 'KeyQ' },
    blue: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', action: 'Slash', skill: 'Period', emote: 'Quote' },
  },
};

const Assets = {
  imgs: {},
  ready: false,

  load(onDone) {
    const list = {
      cover: 'assets/title_keyart.jpg',
      forest: 'assets/bg_forest.jpg',
      red: 'assets/red_knight.png',
      blue: 'assets/blue_mage.png',
      boss: 'assets/boss_golem.png',
      slime: 'assets/enemy_slime.png',
      wisp: 'assets/enemy_wisp.png',
    };
    const keys = Object.keys(list);
    let loaded = 0;
    if (typeof Image === 'undefined') {
      this.ready = true;
      if (onDone) onDone();
      return;
    }
    for (const k of keys) {
      const img = new Image();
      img.onload = img.onerror = () => {
        loaded += 1;
        if (loaded >= keys.length) {
          this.ready = true;
          if (onDone) onDone();
        }
      };
      img.src = list[k];
      this.imgs[k] = img;
    }
  },
};
