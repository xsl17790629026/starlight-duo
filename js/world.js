// 关卡世界管理：10大主线章节（含4种新机关、速通S评级）+ 无限随机「无尽星塔」肉鸽爬塔模式

const World = {
  mode: 'story', // 'story' | 'tower'
  chapterIdx: 0,
  towerFloor: 1,
  towerKills: 0,
  towerOver: false,
  buffs: {},
  buffChoices: [],
  pendingBuffSelect: false,

  level: null,
  red: null,
  blue: null,
  platforms: [],
  movingPlatforms: [],
  crumblePlatforms: [],
  mushrooms: [],
  lasers: [],
  spikes: [],
  thorns: [],
  boxes: [],
  plates: [],
  crystals: [],
  gates: [],
  enemies: [],
  enemyShots: [],
  boss: null,
  stars: [],
  orbs: [],
  particles: [],
  floats: [],
  fireflies: [],

  camX: 0,
  shake: 0,
  time: 0,
  ultimate: 0,
  ultWave: 0,
  elapsedFrames: 0,
  deaths: 0,
  lastRank: 'B',
  checkpointLit: false,
  bannerText: '',
  bannerTimer: 0,
  cleared: false,

  getBuff(id) {
    return this.buffs[id] || 0;
  },

  load(chapterIdx) {
    this.mode = 'story';
    this.chapterIdx = chapterIdx;
    this.buffs = {};
    this.buffChoices = [];
    this.pendingBuffSelect = false;
    this.towerOver = false;
    this.elapsedFrames = 0;
    this.deaths = 0;
    this.initFromLevelDef(LEVELS[chapterIdx]);
    if (typeof Story !== 'undefined') Story.start(chapterIdx);
  },

  startTower() {
    this.mode = 'tower';
    this.towerFloor = 1;
    this.towerKills = 0;
    this.towerOver = false;
    this.buffs = {};
    this.buffChoices = [];
    this.pendingBuffSelect = false;
    this.loadTowerFloor(1);
  },

  loadTowerFloor(floor) {
    this.towerFloor = floor;
    const isBossFloor = floor % 3 === 0;
    const layoutIdx = floor % 3;

    const platforms = [{ x: 0, y: 530, w: 1120, h: 120 }];
    const crumblePlatforms = [];
    const mushrooms = [];
    const lasers = [];
    const movingPlatforms = [];

    if (layoutIdx === 1) {
      platforms.push({ x: 140, y: 390, w: 190, h: 26 }, { x: 790, y: 390, w: 190, h: 26 }, { x: 450, y: 290, w: 220, h: 26 });
      mushrooms.push({ x: 380, y: 508, w: 48, h: 22 }, { x: 690, y: 508, w: 48, h: 22 });
    } else if (layoutIdx === 2) {
      platforms.push({ x: 240, y: 390, w: 180, h: 26 }, { x: 700, y: 390, w: 180, h: 26 });
      crumblePlatforms.push({ x: 495, y: 320, w: 130, h: 24 });
      movingPlatforms.push({ x: 80, y: 440, w: 110, h: 22, dx: 0, dy: -120, speed: 0.028 });
      if (floor >= 4) lasers.push({ x: 560, y: 340, h: 190, period: 140, offset: 0 });
    } else {
      platforms.push({ x: 180, y: 380, w: 160, h: 26 }, { x: 470, y: 310, w: 180, h: 26 }, { x: 780, y: 380, w: 160, h: 26 });
      mushrooms.push({ x: 536, y: 508, w: 48, h: 22 });
    }

    const hpMult = 1 + (floor - 1) * 0.22;
    const enemies = [];
    let boss = null;

    if (isBossFloor) {
      const kind = (floor / 3) % 2 === 1 ? 'golem' : 'eclipse';
      boss = { kind, x: 820, y: kind === 'eclipse' ? 250 : 365, maxHp: Math.round((kind === 'eclipse' ? 420 : 340) * hpMult) };
      // BOSS 层附带 2 只护卫暗影怪，提升高压紧张感
      enemies.push(
        { kind: 'wisp', x: 520, y: 240, minX: 200, maxX: 900 },
        { kind: 'shooter', x: 640, y: 492, minX: 380, maxX: 880 },
      );
    } else {
      const count = Math.min(7, 3 + Math.floor(floor * 0.7));
      const kinds = ['slime', 'wisp', 'shooter'];
      for (let i = 0; i < count; i++) {
        const k = kinds[(i + floor) % kinds.length];
        const ex = 360 + ((i * 130) % 660);
        const ey = k === 'wisp' ? 230 + (i % 2) * 80 : 492;
        enemies.push({ kind: k, x: ex, y: ey, minX: 140, maxX: 980 });
      }
    }

    const def = {
      name: `♾️ 无尽星塔 · 第 ${floor} 层`,
      subtitle: isBossFloor ? '⚠️ 强敌镇守层！击败 BOSS 领取三选一祝福！' : `清空本层全部暗影魔物即可领取三选一强化！（历史最高：第 ${Save.data.towerBestFloor} 层）`,
      width: 1120,
      isBossLevel: isBossFloor,
      spawnRed: { x: 90, y: 460 },
      spawnBlue: { x: 160, y: 460 },
      checkpoint: null,
      exit: null,
      platforms, movingPlatforms, crumblePlatforms, mushrooms, lasers,
      spikes: [], thorns: [], boxes: [], plates: [], crystals: [], gates: [],
      enemies, boss, stars: [],
    };

    const prevRedHp = this.red ? this.red.hp : 5;
    const prevBlueHp = this.blue ? this.blue.hp : 5;
    const prevRedSh = this.red ? this.red.shield : 0;
    const prevBlueSh = this.blue ? this.blue.shield : 0;

    this.initFromLevelDef(def, hpMult);
    if (floor > 1) {
      this.red.hp = Math.min(this.red.maxHp, prevRedHp + 1);
      this.blue.hp = Math.min(this.blue.maxHp, prevBlueHp + 1);
      this.red.downed = false; this.blue.downed = false;
      this.red.shield = prevRedSh;
      this.blue.shield = prevBlueSh;
    }
    Save.recordTowerFloor(floor);
  },

  initFromLevelDef(lv, enemyHpMult = 1) {
    this.level = lv;
    this.time = 0;
    this.shake = 0;
    this.cleared = false;
    this.checkpointLit = false;

    this.red = new Hero('red', lv.spawnRed.x, lv.spawnRed.y);
    this.blue = new Hero('blue', lv.spawnBlue.x, lv.spawnBlue.y);

    this.platforms = lv.platforms.map((p) => ({ ...p }));
    this.movingPlatforms = (lv.movingPlatforms || []).map((m) => ({ ...m, baseX: m.x, baseY: m.y, phase: 0, moveDx: 0, moveDy: 0 }));
    this.crumblePlatforms = (lv.crumblePlatforms || []).map((c) => ({ ...c, isCrumble: true, state: 'solid', timer: 0 }));
    this.mushrooms = (lv.mushrooms || []).map((m) => ({ ...m, bounceAnim: 0 }));
    this.lasers = (lv.lasers || []).map((l) => ({ ...l, active: false, warn: false }));
    this.spikes = (lv.spikes || []).map((s) => ({ ...s }));
    this.thorns = (lv.thorns || []).map((t) => ({ ...t, broken: false }));
    this.boxes = (lv.boxes || []).map((b) => ({ ...b, spawnX: b.x, spawnY: b.y, vy: 0 }));
    this.plates = (lv.plates || []).map((p) => ({ ...p, pressed: false }));
    this.crystals = (lv.crystals || []).map((c) => ({ ...c, lit: false }));
    this.gates = (lv.gates || []).map((g) => ({ ...g, open: false, openProg: 0 }));
    this.enemies = (lv.enemies || []).map((e) => new ShadowEnemy(e, enemyHpMult));
    this.enemyShots = [];
    this.boss = lv.boss ? (lv.boss.kind === 'eclipse' ? new EclipseLordBoss(lv.boss) : new ForestGolemBoss(lv.boss)) : null;
    this.stars = (lv.stars || []).map((s) => ({ ...s, collected: false }));
    this.orbs = [];
    this.particles = [];
    this.floats = [];
    this.camX = 0;

    this.fireflies = Array.from({ length: 36 }, (_, i) => ({
      x: Math.random() * lv.width,
      y: 70 + Math.random() * 440,
      phase: i * 0.8,
      r: 2 + (i % 3),
    }));

    this.showBanner(`${lv.name} — ${lv.subtitle}`, 180);
    AudioFX.setBgm(lv.isBossLevel ? 'boss' : 'forest');
  },

  openTowerBuffs() {
    const shuffled = [...TOWER_BUFFS].sort(() => Math.random() - 0.5);
    this.buffChoices = shuffled.slice(0, 3);
    this.pendingBuffSelect = true;
    AudioFX.play('clear');
  },

  chooseTowerBuff(idx) {
    const b = this.buffChoices[idx];
    if (!b) return false;
    this.buffs[b.id] = (this.buffs[b.id] || 0) + 1;
    if (b.id === 'vitality') {
      this.red.hp = this.red.maxHp; this.blue.hp = this.blue.maxHp;
      this.red.shield += 2; this.blue.shield += 2;
    }
    this.buffChoices = [];
    this.pendingBuffSelect = false;
    AudioFX.play('star');
    this.loadTowerFloor(this.towerFloor + 1);
    return true;
  },

  towerFail() {
    this.towerOver = true;
    Save.recordTowerFloor(this.towerFloor);
    AudioFX.play('hurt');
  },

  showBanner(text, frames = 120) { this.bannerText = text; this.bannerTimer = frames; },
  addFloat(x, y, text, color = '#ffffff') { this.floats.push({ x, y, text, color, life: 54, maxLife: 54 }); },

  addUltimate(val) {
    const prev = this.ultimate;
    this.ultimate = Math.min(100, this.ultimate + val);
    if (prev < 100 && this.ultimate >= 100) {
      this.showBanner('✨ 星光爆裂大招就绪！按 空格键 清除弹幕并重创全场！', 110);
    }
  },

  triggerUltimate() {
    if (this.ultimate < 100) return;
    if (this.red.downed && this.blue.downed) return;
    this.ultimate = 0;
    this.ultWave = 26;
    this.shake = 16;
    AudioFX.play('clear');

    const mx = (this.red.x + this.blue.x) / 2 + 18;
    const my = (this.red.y + this.blue.y) / 2 + 24;
    this.spawnParticles(mx, my, '#ffd43b', 36);
    this.showBanner('🌟 双人星光爆裂！清除全场弹幕！', 80);

    // 清空全屏敌弹
    this.enemyShots = [];

    // 对全场敌人与 BOSS 造成高额星光爆发（克制平衡：不回血，且不触发自身充能）
    const dmg = Math.round(85 * (1 + this.getBuff('atk') * 0.28));
    for (const e of this.enemies) {
      if (!e.dead) e.hit(dmg, 0, this);
    }
    if (this.boss && !this.boss.dead) {
      this.boss.hit(dmg, 'blue', this);
    }
    this.ultimate = 0;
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
    for (const c of this.crumblePlatforms) if (c.state !== 'broken') list.push(c);
    for (const th of this.thorns) if (!th.broken) list.push(th);
    for (const g of this.gates) if (!g.open) list.push(g);
    return list;
  },

  collidesSolid(rect) {
    for (const s of this.getSolids()) if (rectsOverlap(rect, s)) return true;
    return false;
  },

  respawnAtCheckpoint(msg) {
    const sp = this.checkpointLit && this.level.checkpoint ? this.level.checkpoint : this.level.spawnRed;
    this.red.x = sp.x; this.red.y = sp.y - 20; this.red.vx = 0; this.red.vy = 0; this.red.hp = this.red.maxHp; this.red.invuln = 60;
    this.blue.x = sp.x + 56; this.blue.y = sp.y - 20; this.blue.vx = 0; this.blue.vy = 0; this.blue.hp = this.blue.maxHp; this.blue.invuln = 60;
    this.showBanner(msg, 110);
  },

  collectedStarCount() { return this.stars.filter((s) => s.collected).length; },

  computeRank() {
    const sec = Math.round(this.elapsedFrames / 60);
    const st = this.collectedStarCount();
    const par = this.level.parSec || 70;
    if (st === 3 && this.deaths === 0 && sec <= par + 20) return 'S';
    if (st >= 2 || this.deaths <= 1) return 'A';
    return 'B';
  },

  update() {
    this.time += 1;
    this.elapsedFrames += 1;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.6);
    if (this.ultWave > 0) this.ultWave -= 1;
    if (this.bannerTimer > 0) this.bannerTimer -= 1;

    // 空格键触发满能量双人星光爆裂大招
    if (Input.wasPressed('Space') && this.ultimate >= 100) {
      this.triggerUltimate();
    }

    // 1. 移动浮空石台
    for (const m of this.movingPlatforms) {
      const oldX = m.x; const oldY = m.y;
      m.phase += m.speed;
      const s = (Math.sin(m.phase) + 1) / 2;
      m.x = m.baseX + m.dx * s;
      m.y = m.baseY + m.dy * s;
      m.moveDx = m.x - oldX; m.moveDy = m.y - oldY;
    }

    // 2. 脆裂古石台（抖动 48 帧碎裂，180 帧后重生）
    for (const c of this.crumblePlatforms) {
      if (c.state === 'shaking') {
        c.timer += 1;
        if (c.timer >= 48) {
          c.state = 'broken'; c.timer = 0;
          this.spawnParticles(c.x + c.w / 2, c.y + c.h / 2, '#adb5bd', 14);
          AudioFX.play('hit');
        }
      } else if (c.state === 'broken') {
        c.timer += 1;
        if (c.timer >= 180) { c.state = 'solid'; c.timer = 0; }
      }
    }

    for (const m of this.mushrooms) if (m.bounceAnim > 0) m.bounceAnim -= 1;

    // 3. 周期激光陷阱（前 55% 关，中间 18% 预警，后 27% 发射）
    for (const l of this.lasers) {
      const cyc = (this.time + (l.offset || 0)) % l.period;
      const ratio = cyc / l.period;
      l.warn = ratio >= 0.55 && ratio < 0.73;
      l.active = ratio >= 0.73;
      if (l.active) {
        const lRect = { x: l.x - 8, y: l.y, w: 16, h: l.h };
        for (const h of [this.red, this.blue]) if (rectsOverlap(h, lRect)) h.hurt(l.x, this);
      }
    }

    // 4. 更新双人主角 + 无尽星塔极限拉人复活（读条 2 秒，救人者受伤会被打断）
    this.red.update(this, this.blue);
    this.blue.update(this, this.red);

    if (this.mode === 'tower') {
      if (this.red.downed && this.blue.downed) {
        this.towerFail();
        return;
      }
      for (const [downedH, saver] of [[this.red, this.blue], [this.blue, this.red]]) {
        if (downedH.downed && !saver.downed) {
          const d = Math.hypot((downedH.x - saver.x), (downedH.y - saver.y));
          if (d <= 68) {
            downedH.reviveProgress += 1;
            if (downedH.reviveProgress >= 120) {
              downedH.downed = false;
              downedH.reviveProgress = 0;
              downedH.hp = Math.min(downedH.maxHp, 3);
              downedH.invuln = 75;
              AudioFX.play('clear');
              this.spawnParticles(downedH.x + 19, downedH.y + 28, '#63e6be', 22);
              this.addFloat(downedH.x + 19, downedH.y - 16, '💗 极限拉起复活！', '#63e6be');
            }
          } else {
            downedH.reviveProgress = Math.max(0, downedH.reviveProgress - 1);
          }
        }
      }
    }

    // 5. 尖刺检测
    for (const sp of this.spikes) {
      const hitBox = { x: sp.x + 4, y: sp.y + 4, w: sp.w - 8, h: sp.h - 4 };
      for (const h of [this.red, this.blue]) if (rectsOverlap(h, hitBox)) h.hurt(sp.x + sp.w / 2, this);
    }

    // 6. 石箱重力与防卡死重生
    for (const b of this.boxes) {
      b.vy = Math.min(b.vy + CFG.GRAVITY, CFG.MAX_FALL);
      b.y += b.vy;
      for (const s of this.getSolids()) if (rectsOverlap(b, s)) { b.y = s.y - b.h; b.vy = 0; }
      if (b.y > CFG.H + 60) {
        b.x = b.spawnX; b.y = b.spawnY; b.vy = 0;
        this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, '#ffd43b', 16);
        this.addFloat(b.x + b.w / 2, b.y - 14, '✨ 石块已归位', '#ffd43b');
      }
    }

    // 7. 压力板、水晶与门
    const activeIds = new Set();
    const syncGroups = {};
    for (const p of this.plates) {
      const check = { x: p.x, y: p.y - 6, w: p.w, h: p.h + 6 };
      p.pressed = rectsOverlap(this.red, check) || rectsOverlap(this.blue, check) || this.boxes.some((b) => rectsOverlap(b, check));
      if (p.syncGroup) {
        if (!syncGroups[p.syncGroup]) syncGroups[p.syncGroup] = [];
        syncGroups[p.syncGroup].push(p.pressed);
      } else if (p.pressed) activeIds.add(p.id);
    }
    for (const [gid, arr] of Object.entries(syncGroups)) if (arr.every(Boolean)) activeIds.add(gid);
    for (const c of this.crystals) if (c.lit) activeIds.add(c.id);
    for (const g of this.gates) {
      if (activeIds.has(g.id)) { if (!g.open) AudioFX.play('switch'); g.open = true; }
      if (g.open && g.openProg < 1) g.openProg = Math.min(1, g.openProg + 0.08);
    }

    // 8. 星光牵手丝带灼烧
    const rCx = this.red.x + this.red.w / 2; const rCy = this.red.y + this.red.h / 2;
    const bCx = this.blue.x + this.blue.w / 2; const bCy = this.blue.y + this.blue.h / 2;
    const tetherLv = this.getBuff('tether');
    const maxDist = CFG.TETHER_DIST + tetherLv * 70;
    if (Math.hypot(rCx - bCx, rCy - bCy) <= maxDist && this.time % 16 === 0) {
      const tDmg = 10 * (1 + tetherLv);
      for (const e of this.enemies) {
        if (e.dead) continue;
        const ex = e.x + 17; const ey = e.y + 17;
        const dx = bCx - rCx; const dy = bCy - rCy;
        const len2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((ex - rCx) * dx + (ey - rCy) * dy) / len2));
        if (Math.hypot(ex - (rCx + t * dx), ey - (rCy + t * dy)) < 26) e.hit(tDmg, 0, this);
      }
    }

    // 9. 检查点与星辰碎片
    if (!this.checkpointLit && this.level.checkpoint) {
      const cp = this.level.checkpoint;
      if (Math.abs(this.red.x - cp.x) < 48 || Math.abs(this.blue.x - cp.x) < 48) {
        this.checkpointLit = true;
        AudioFX.play('switch');
        this.spawnParticles(cp.x, cp.y, '#ffd43b', 20);
        this.addFloat(cp.x, cp.y - 30, '✨ 星光灯柱已点亮', '#ffd43b');
      }
    }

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

    // 10. 更新光球、敌弹、怪物、BOSS、粒子、飘字
    for (const o of this.orbs) o.update(this);
    this.orbs = this.orbs.filter((o) => !o.dead);

    for (let i = this.enemyShots.length - 1; i >= 0; i--) {
      const es = this.enemyShots[i];
      es.x += es.vx; es.y += es.vy; es.life -= 1;
      if (es.life <= 0) { this.enemyShots.splice(i, 1); continue; }
      for (const h of [this.red, this.blue]) {
        if (Math.hypot(es.x - (h.x + h.w / 2), es.y - (h.y + h.h / 2)) < es.r + 18) {
          h.hurt(es.x, this);
          this.enemyShots.splice(i, 1);
          break;
        }
      }
    }

    for (const e of this.enemies) e.update(this);
    this.enemies = this.enemies.filter((e) => !e.dead);

    if (this.boss) this.boss.update(this);

    for (const p of this.particles) { p.x += p.vx; p.y += p.vy; p.life -= 1; }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const f of this.floats) { f.y -= 0.7; f.life -= 1; }
    this.floats = this.floats.filter((f) => f.life > 0);

    // 镜头跟踪
    const midX = (this.red.x + this.blue.x) / 2;
    const targetCam = Math.max(0, Math.min(this.level.width - CFG.W, midX - CFG.W / 2));
    this.camX += (targetCam - this.camX) * 0.1;

    // 11. 过关判定：无尽星塔清怪弹祝福 / 主线进星门评级存档
    if (this.mode === 'tower') {
      const bossClear = !this.boss || this.boss.dead;
      if (this.enemies.length === 0 && bossClear && !this.pendingBuffSelect) {
        this.openTowerBuffs();
      }
    } else if (this.level.exit) {
      const ex = this.level.exit;
      const exitUnlocked = !ex.lockedUntilBossDead || (this.boss && this.boss.dead);
      if (exitUnlocked) {
        if (Math.hypot(rCx - ex.x, rCy - ex.y) < 76 && Math.hypot(bCx - ex.x, bCy - ex.y) < 76) {
          this.cleared = true;
          this.lastRank = this.computeRank();
          Save.recordClear(this.chapterIdx, this.collectedStarCount(), this.lastRank, Math.round(this.elapsedFrames / 60));
          AudioFX.play('clear');
        }
      }
    }
  },
};
