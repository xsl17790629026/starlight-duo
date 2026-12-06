// 关卡世界管理：平滑双人跟随镜头、星光牵手丝带、检查点、机关与通关判定

const World = {
  chapterIdx: 0,
  level: null,
  red: null,
  blue: null,
  platforms: [],
  movingPlatforms: [],
  thorns: [],
  boxes: [],
  plates: [],
  crystals: [],
  gates: [],
  enemies: [],
  boss: null,
  stars: [],
  orbs: [],
  particles: [],
  floats: [],
  fireflies: [],

  camX: 0,
  shake: 0,
  time: 0,
  checkpointLit: false,
  bannerText: '',
  bannerTimer: 0,
  cleared: false,

  load(chapterIdx) {
    this.chapterIdx = chapterIdx;
    const lv = LEVELS[chapterIdx];
    this.level = lv;
    this.time = 0;
    this.shake = 0;
    this.cleared = false;
    this.checkpointLit = false;

    this.red = new Hero('red', lv.spawnRed.x, lv.spawnRed.y);
    this.blue = new Hero('blue', lv.spawnBlue.x, lv.spawnBlue.y);

    this.platforms = lv.platforms.map((p) => ({ ...p }));
    this.movingPlatforms = lv.movingPlatforms.map((m) => ({
      ...m, baseX: m.x, baseY: m.y, phase: 0, moveDx: 0, moveDy: 0,
    }));
    this.thorns = lv.thorns.map((t) => ({ ...t, broken: false }));
    this.boxes = lv.boxes.map((b) => ({ ...b, spawnX: b.x, spawnY: b.y, vy: 0 }));
    this.plates = lv.plates.map((p) => ({ ...p, pressed: false }));
    this.crystals = lv.crystals.map((c) => ({ ...c, lit: false }));
    this.gates = lv.gates.map((g) => ({ ...g, open: false, openProg: 0 }));
    this.enemies = lv.enemies.map((e) => new ShadowEnemy(e));
    this.boss = lv.boss ? new ForestGolemBoss(lv.boss) : null;
    this.stars = lv.stars.map((s) => ({ ...s, collected: false }));
    this.orbs = [];
    this.particles = [];
    this.floats = [];
    this.camX = 0;

    // 氛围萤火虫
    this.fireflies = Array.from({ length: 36 }, (_, i) => ({
      x: Math.random() * lv.width,
      y: 70 + Math.random() * 440,
      phase: i * 0.8,
      r: 2 + (i % 3),
    }));

    this.showBanner(`${lv.name} — ${lv.subtitle}`, 180);
    AudioFX.setBgm(lv.isBossLevel ? 'boss' : 'forest');
  },

  showBanner(text, frames = 120) {
    this.bannerText = text;
    this.bannerTimer = frames;
  },

  addFloat(x, y, text, color = '#ffffff') {
    this.floats.push({ x, y, text, color, life: 54, maxLife: 54 });
  },

  spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 1 + Math.random() * 3.2;
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.8, color, life: 26, maxLife: 26, r: 2.5 + Math.random() * 2.5 });
    }
  },

  getSolids() {
    const list = [...this.platforms, ...this.movingPlatforms];
    for (const th of this.thorns) if (!th.broken) list.push(th);
    for (const g of this.gates) if (!g.open) list.push(g);
    return list;
  },

  collidesSolid(rect) {
    for (const s of this.getSolids()) {
      if (rectsOverlap(rect, s)) return true;
    }
    return false;
  },

  respawnAtCheckpoint(msg) {
    const sp = this.checkpointLit ? this.level.checkpoint : this.level.spawnRed;
    this.red.x = sp.x; this.red.y = sp.y - 20; this.red.vx = 0; this.red.vy = 0; this.red.hp = this.red.maxHp; this.red.invuln = 60;
    this.blue.x = sp.x + 56; this.blue.y = sp.y - 20; this.blue.vx = 0; this.blue.vy = 0; this.blue.hp = this.blue.maxHp; this.blue.invuln = 60;
    this.showBanner(msg, 110);
  },

  collectedStarCount() {
    return this.stars.filter((s) => s.collected).length;
  },

  update() {
    this.time += 1;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.6);
    if (this.bannerTimer > 0) this.bannerTimer -= 1;

    // 1. 移动浮空石台更新
    for (const m of this.movingPlatforms) {
      const oldX = m.x; const oldY = m.y;
      m.phase += m.speed;
      const s = (Math.sin(m.phase) + 1) / 2;
      m.x = m.baseX + m.dx * s;
      m.y = m.baseY + m.dy * s;
      m.moveDx = m.x - oldX;
      m.moveDy = m.y - oldY;
    }

    // 2. 更新双人主角（先红后蓝，保证叠罗汉顺滑）
    this.red.update(this, this.blue);
    this.blue.update(this, this.red);

    // 3. 石箱重力 + 掉崖自动原位重生防卡死
    for (const b of this.boxes) {
      b.vy = Math.min(b.vy + CFG.GRAVITY, CFG.MAX_FALL);
      b.y += b.vy;
      for (const s of this.getSolids()) {
        if (rectsOverlap(b, s)) { b.y = s.y - b.h; b.vy = 0; }
      }
      if (b.y > CFG.H + 60) {
        b.x = b.spawnX; b.y = b.spawnY; b.vy = 0;
        this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, '#ffd43b', 16);
        this.addFloat(b.x + b.w / 2, b.y - 14, '✨ 石块已归位', '#ffd43b');
      }
    }

    // 4. 压力板、共鸣石与机关门联动
    const activeIds = new Set();
    const syncGroups = {};
    for (const p of this.plates) {
      const check = { x: p.x, y: p.y - 6, w: p.w, h: p.h + 6 };
      p.pressed = rectsOverlap(this.red, check) || rectsOverlap(this.blue, check) || this.boxes.some((b) => rectsOverlap(b, check));
      if (p.syncGroup) {
        if (!syncGroups[p.syncGroup]) syncGroups[p.syncGroup] = [];
        syncGroups[p.syncGroup].push(p.pressed);
      } else if (p.pressed) {
        activeIds.add(p.id);
      }
    }
    for (const [gid, arr] of Object.entries(syncGroups)) {
      if (arr.every(Boolean)) activeIds.add(gid);
    }
    for (const c of this.crystals) {
      if (c.lit) activeIds.add(c.id);
    }
    for (const g of this.gates) {
      if (activeIds.has(g.id)) {
        if (!g.open) { AudioFX.play('switch'); }
        g.open = true; // 打开后永久保持，避免繁琐反复踩
      }
      if (g.open && g.openProg < 1) g.openProg = Math.min(1, g.openProg + 0.08);
    }

    // 5. 星光牵手丝带：两人距离近时灼烧碰到的暗影怪
    const rCx = this.red.x + this.red.w / 2; const rCy = this.red.y + this.red.h / 2;
    const bCx = this.blue.x + this.blue.w / 2; const bCy = this.blue.y + this.blue.h / 2;
    if (Math.hypot(rCx - bCx, rCy - bCy) <= CFG.TETHER_DIST && this.time % 18 === 0) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        const ex = e.x + 17; const ey = e.y + 17;
        const dx = bCx - rCx; const dy = bCy - rCy;
        const len2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((ex - rCx) * dx + (ey - rCy) * dy) / len2));
        if (Math.hypot(ex - (rCx + t * dx), ey - (rCy + t * dy)) < 24) {
          e.hit(10, 0, this);
        }
      }
    }

    // 6. 检查点点亮
    if (!this.checkpointLit && this.level.checkpoint) {
      const cp = this.level.checkpoint;
      if (Math.abs(this.red.x - cp.x) < 48 || Math.abs(this.blue.x - cp.x) < 48) {
        this.checkpointLit = true;
        AudioFX.play('switch');
        this.spawnParticles(cp.x, cp.y, '#ffd43b', 20);
        this.addFloat(cp.x, cp.y - 30, '✨ 星光灯柱已点亮（存档点）', '#ffd43b');
      }
    }

    // 7. 收集星辰碎片
    for (const st of this.stars) {
      if (st.collected) continue;
      for (const h of [this.red, this.blue]) {
        if (Math.hypot(h.x + h.w / 2 - st.x, h.y + h.h / 2 - st.y) < 38) {
          st.collected = true;
          AudioFX.play('star');
          this.spawnParticles(st.x, st.y, '#ffd43b', 18);
          this.addFloat(st.x, st.y - 20, `⭐ 星辰碎片 ${this.collectedStarCount()}/3`, '#ffd43b');
          break;
        }
      }
    }

    // 8. 更新光球、怪物、BOSS、粒子、飘字
    for (const o of this.orbs) o.update(this);
    this.orbs = this.orbs.filter((o) => !o.dead);

    for (const e of this.enemies) e.update(this);
    this.enemies = this.enemies.filter((e) => !e.dead);

    if (this.boss) this.boss.update(this);

    for (const p of this.particles) { p.x += p.vx; p.y += p.vy; p.life -= 1; }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const f of this.floats) { f.y -= 0.7; f.life -= 1; }
    this.floats = this.floats.filter((f) => f.life > 0);

    // 9. 平滑镜头跟踪双人中点
    const midX = (this.red.x + this.blue.x) / 2;
    const targetCam = Math.max(0, Math.min(this.level.width - CFG.W, midX - CFG.W / 2));
    this.camX += (targetCam - this.camX) * 0.1;

    // 10. 终点星门过关判定（BOSS 关需先击败 BOSS，且两人共同到达星门）
    const ex = this.level.exit;
    const exitUnlocked = !ex.lockedUntilBossDead || (this.boss && this.boss.dead);
    if (exitUnlocked) {
      const rIn = Math.hypot(rCx - ex.x, rCy - ex.y) < 76;
      const bIn = Math.hypot(bCx - ex.x, bCy - ex.y) < 76;
      if (rIn && bIn) {
        this.cleared = true;
        Save.recordClear(this.chapterIdx, this.collectedStarCount());
        AudioFX.play('clear');
      }
    }
  },
};
