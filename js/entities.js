// 核心实体：双人主角（含肉鸽祝福与月牙剑气）、暗影射手、森林石像守卫 & 终极三阶段BOSS「星蚀魔君」

const HERO_EMOTES = ['❤️ 贴贴！', '等等我~', '快瞬移过来!', '配合满分✨', '冲鸭！🔥', '接住我!'];

const TOWER_BUFFS = [
  { id: 'atk', icon: '🔥', name: '星火之力', color: '#ff922b', desc: '双人全攻击伤害 +28%' },
  { id: 'tripleOrb', icon: '🌟', name: '多重星球', color: '#74c0fc', desc: '小蓝每次额外 +1 发星辰光球' },
  { id: 'crescent', icon: '⚔️', name: '月牙剑气', color: '#ff6b81', desc: '小红挥剑同步射出穿透月牙剑气' },
  { id: 'haste', icon: '⚡', name: '疾风韵律', color: '#ffd43b', desc: '冲刺/瞬移冷却 -35%，移速 +10%' },
  { id: 'tether', icon: '💞', name: '灼热星带', color: '#da77f2', desc: '星光牵手丝带伤害翻倍、范围扩大' },
  { id: 'vitality', icon: '🛡️', name: '星光庇佑', color: '#63e6be', desc: '双人回满血并获得 +2 层星光护盾' },
];

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

class Hero {
  constructor(role, x, y) {
    this.role = role;
    this.x = x; this.y = y;
    this.w = 38; this.h = 56;
    this.vx = 0; this.vy = 0;
    this.facing = 1;
    this.onGround = false;
    this.standingOnPartner = false;

    this.maxHp = Save.isNightmare() ? 3 : 5;
    this.hp = this.maxHp;
    this.shield = 0;
    this.downed = false;
    this.reviveProgress = 0;
    this.invuln = 0;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.airJumps = role === 'blue' ? 1 : 0;

    this.attackTimer = 0;
    this.attackCd = 0;
    this.attackHit = new Set();
    this.skillCd = 0;
    this.dashTimer = 0;

    this.scaleX = 1; this.scaleY = 1;
    this.walkPhase = 0;
    this.castTimer = 0;
    this.trail = [];
    this.emoteText = '';
    this.emoteTimer = 0;
  }

  getSlashBox() {
    if (this.role !== 'red' || this.attackTimer <= 0) return null;
    const reach = 58;
    return {
      x: this.facing > 0 ? this.x + this.w - 6 : this.x - reach + 6,
      y: this.y - 4,
      w: reach,
      h: this.h + 4,
    };
  }

  hurt(fromX, world) {
    if (this.downed || this.invuln > 0 || this.dashTimer > 0) return;
    if (Save.isAssist()) {
      this.invuln = 60;
      this.vy = -5.5;
      this.vx = this.x < fromX ? -4 : 4;
      world.addFloat(this.x + this.w / 2, this.y - 12, '🌸 护航守护', '#ffccd5');
      return;
    }
    if (this.shield > 0) {
      this.shield -= 1;
      this.invuln = 55;
      AudioFX.play('switch');
      world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#63e6be', 14);
      world.addFloat(this.x + this.w / 2, this.y - 14, '🛡️ 护盾抵挡', '#63e6be');
      return;
    }

    this.hp -= 1;
    this.invuln = 75;
    this.vy = -7;
    this.vx = this.x < fromX ? -5 : 5;
    this.scaleX = 1.25; this.scaleY = 0.78;
    world.shake = Math.max(world.shake, 8);
    AudioFX.play('hurt');
    world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, this.role === 'red' ? '#ff6b81' : '#74c0fc', 12);

    // 救人被打断：如果正在拉倒地队友，受伤清空队友复活进度
    const partner = this.role === 'red' ? world.blue : world.red;
    if (partner && partner.downed && partner.reviveProgress > 0) {
      partner.reviveProgress = 0;
      world.addFloat(partner.x + partner.w / 2, partner.y - 24, '⚠️ 救援被打断！', '#ff6b6b');
    }

    if (this.hp <= 0) {
      if (world.mode === 'tower') {
        this.hp = 0;
        this.downed = true;
        this.reviveProgress = 0;
        world.addFloat(this.x + this.w / 2, this.y - 26, '倒地啦！贴近拉我 2 秒！', '#ffd43b');
      } else {
        world.deaths += 1;
        world.respawnAtCheckpoint(`${this.role === 'red' ? '小红' : '小蓝'} 体力耗尽，回到星光灯柱！`);
      }
    }
  }

  update(world, partner) {
    const k = CFG.KEYS[this.role];
    if (this.invuln > 0) this.invuln -= 1;
    if (this.attackTimer > 0) this.attackTimer -= 1;
    if (this.castTimer > 0) this.castTimer -= 1;
    if (this.attackCd > 0) this.attackCd -= 1;
    if (this.skillCd > 0) this.skillCd -= 1;
    if (this.emoteTimer > 0) this.emoteTimer -= 1;

    if (k.emote && Input.wasPressed(k.emote)) {
      this.emoteText = HERO_EMOTES[Math.floor(Math.random() * HERO_EMOTES.length)];
      this.emoteTimer = 100;
      AudioFX.play('star');
    }

    this.scaleX += (1 - this.scaleX) * 0.2;
    this.scaleY += (1 - this.scaleY) * 0.2;

    for (const tr of this.trail) tr.life -= 1;
    this.trail = this.trail.filter((t) => t.life > 0);

    // 倒地状态仅受重力落地，无法操作
    if (this.downed) {
      this.vy = Math.min(this.vy + CFG.GRAVITY, CFG.MAX_FALL);
      this.y += this.vy;
      for (const s of world.getSolids()) {
        if (rectsOverlap(this, s) && this.vy >= 0) { this.y = s.y - this.h; this.vy = 0; }
      }
      return;
    }

    let dir = 0;
    if (Input.isDown(k.left)) dir -= 1;
    if (Input.isDown(k.right)) dir += 1;
    if (dir !== 0) {
      this.facing = dir;
      this.walkPhase += 0.25;
      // 奔跑脚底扬尘与披风星光拖尾
      if (this.onGround && world.time % 8 === 0) {
        world.spawnParticles(this.x + this.w / 2 - dir * 10, this.y + this.h - 2, this.role === 'red' ? 'rgba(255,212,163,0.75)' : 'rgba(165,216,255,0.75)', 2);
      }
      if (world.time % 3 === 0) {
        this.trail.push({ x: this.x, y: this.y, life: 7, soft: true });
      }
    } else this.walkPhase = 0;

    if (Input.wasPressed(k.jump)) this.jumpBuf = 8;
    else if (this.jumpBuf > 0) this.jumpBuf -= 1;

    if (this.onGround) {
      this.coyote = 7;
      this.airJumps = this.role === 'blue' ? 1 : 0;
    } else if (this.coyote > 0) {
      this.coyote -= 1;
    }

    if (this.jumpBuf > 0) {
      if (this.coyote > 0) {
        this.vy = this.role === 'red' ? -11.4 : -11.0;
        this.onGround = false; this.standingOnPartner = false;
        this.coyote = 0; this.jumpBuf = 0;
        this.scaleX = 0.82; this.scaleY = 1.22;
        AudioFX.play('jump');
        world.spawnParticles(this.x + this.w / 2, this.y + this.h, '#fff3bf', 6);
      } else if (this.airJumps > 0) {
        this.airJumps -= 1;
        this.vy = -10.6;
        this.jumpBuf = 0;
        this.scaleX = 0.8; this.scaleY = 1.24;
        AudioFX.play('djump');
        world.spawnParticles(this.x + this.w / 2, this.y + this.h, '#74c0fc', 10);
      }
    }

    const atkMult = 1 + world.getBuff('atk') * 0.28;
    const hasteLv = world.getBuff('haste');
    const cdScale = Math.pow(0.65, hasteLv);

    if (Input.wasPressed(k.action) && this.attackCd <= 0) {
      if (this.role === 'red') {
        this.attackTimer = 12;
        this.attackCd = Math.max(10, Math.round(20 * cdScale));
        this.attackHit.clear();
        this.scaleX = 1.2; this.scaleY = 0.88;
        AudioFX.play('slash');
        // 月牙剑气祝福：挥剑同步发射穿透月牙
        if (world.getBuff('crescent') > 0) {
          const cx = this.facing > 0 ? this.x + this.w : this.x - 18;
          world.orbs.push(new StarOrb(cx, this.y + 12, this.facing, 0, Math.round(20 * atkMult), true));
        }
      } else {
        this.attackCd = Math.max(10, Math.round(20 * cdScale));
        this.castTimer = 14;
        this.scaleX = 0.88; this.scaleY = 1.14;
        const ox = this.facing > 0 ? this.x + this.w : this.x - 14;
        const oy = this.y + this.h * 0.44;
        const extra = world.getBuff('tripleOrb');
        const count = 1 + extra;
        for (let i = 0; i < count; i++) {
          const vyOff = count === 1 ? 0 : (-1.6 + (3.2 / (count - 1)) * i);
          world.orbs.push(new StarOrb(ox, oy, this.facing, vyOff, Math.round(16 * atkMult), false));
        }
        AudioFX.play('orb');
      }
    }

    if (Input.wasPressed(k.skill) && this.skillCd <= 0) {
      if (this.role === 'red') {
        this.dashTimer = 12;
        this.attackTimer = 14;
        this.attackHit.clear();
        this.skillCd = Math.max(32, Math.round(90 * cdScale));
        AudioFX.play('slash');
        world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ff922b', 12);
      } else if (partner) {
        this.skillCd = Math.max(40, Math.round(110 * cdScale));
        world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#74c0fc', 16);
        this.x = partner.x + (partner.facing > 0 ? -36 : 36);
        this.y = partner.y - 10;
        this.vx = 0; this.vy = -3;
        this.invuln = 30;
        AudioFX.play('teleport');
        world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#fff3bf', 18);
        world.addFloat(this.x + this.w / 2, this.y - 10, '✨ 星光瞬移！', '#74c0fc');
      }
    }

    const prevX = this.x;
    const spdBonus = 1 + hasteLv * 0.1;
    if (this.dashTimer > 0) {
      this.dashTimer -= 1;
      this.vx = this.facing * 9.5;
      if (this.dashTimer % 2 === 0) this.trail.push({ x: this.x, y: this.y, life: 10 });
    } else {
      const spd = (this.role === 'red' ? 4.0 : 4.25) * spdBonus;
      this.vx = dir * spd;
    }

    this.x += this.vx;
    this.x = Math.max(0, Math.min(world.level.width - this.w, this.x));
    if (partner && Math.abs(this.x - partner.x) > 960) {
      this.x = partner.x + Math.sign(this.x - partner.x) * 960;
    }

    for (const s of world.getSolids()) {
      if (rectsOverlap(this, s)) {
        if (this.vx > 0) this.x = s.x - this.w;
        else if (this.vx < 0) this.x = s.x + s.w;
      }
    }

    for (const box of world.boxes) {
      if (rectsOverlap(this, box)) {
        if (this.role === 'red' && dir !== 0 && this.onGround) {
          const pushDx = dir * 2.1;
          const oldBx = box.x;
          box.x += pushDx;
          if (world.collidesSolid(box)) box.x = oldBx;
          this.x = dir > 0 ? box.x - this.w : box.x + box.w;
        } else {
          if (this.vx > 0) this.x = box.x - this.w;
          else if (this.vx < 0) this.x = box.x + box.w;
          else this.x = prevX;
        }
      }
    }

    const actualDx = this.x - prevX;
    if (this.role === 'red' && actualDx !== 0 && partner && partner.standingOnPartner) {
      const oldPx = partner.x;
      partner.x += actualDx;
      if (world.collidesSolid(partner)) partner.x = oldPx;
    }

    const wasOnGround = this.onGround;
    const prevBottom = this.y + this.h;
    this.vy = Math.min(this.vy + CFG.GRAVITY, CFG.MAX_FALL);
    this.y += this.vy;
    this.onGround = false;
    this.standingOnPartner = false;

    for (const s of world.getSolids()) {
      if (rectsOverlap(this, s)) {
        if (this.vy >= 0 && prevBottom <= s.y + 16) {
          this.y = s.y - this.h;
          this.vy = 0;
          this.onGround = true;
          if (s.moveDx) this.x += s.moveDx;
          if (s.moveDy) this.y += s.moveDy;
          // 踩到脆裂古石台开始倒计时碎裂
          if (s.isCrumble && s.state === 'solid') s.state = 'shaking';
        } else if (this.vy < 0) {
          this.y = s.y + s.h;
          this.vy = 0;
        }
      }
    }

    // 弹跳星光蘑菇
    for (const m of world.mushrooms) {
      if (this.vy >= 0 && rectsOverlap(this, m)) {
        this.y = m.y - this.h;
        this.vy = -16.2;
        this.onGround = false;
        this.airJumps = this.role === 'blue' ? 1 : 0;
        this.scaleX = 0.74; this.scaleY = 1.32;
        m.bounceAnim = 14;
        AudioFX.play('djump');
        world.spawnParticles(m.x + m.w / 2, m.y, '#63e6be', 14);
      }
    }

    for (const box of world.boxes) {
      if (rectsOverlap(this, box) && this.vy >= 0 && prevBottom <= box.y + 14) {
        this.y = box.y - this.h;
        this.vy = 0;
        this.onGround = true;
      }
    }

    if (this.role === 'blue' && partner && this.vy >= 0) {
      const horiz = this.x + this.w - 4 > partner.x && this.x + 4 < partner.x + partner.w;
      if (horiz && prevBottom <= partner.y + 14 && this.y + this.h >= partner.y) {
        this.y = partner.y - this.h;
        this.vy = 0;
        this.onGround = true;
        this.standingOnPartner = true;
      }
    }

    if (!wasOnGround && this.onGround) { this.scaleX = 1.18; this.scaleY = 0.84; }

    // 小红剑气判定（碎荆棘 + 劈碎敌方子弹 + 打怪 + 打BOSS）
    const slash = this.getSlashBox();
    if (slash) {
      const dmg = Math.round(22 * atkMult);
      for (const th of world.thorns) {
        if (!th.broken && rectsOverlap(slash, th)) {
          th.broken = true;
          world.shake = 6;
          AudioFX.play('hit');
          world.spawnParticles(th.x + th.w / 2, th.y + th.h / 2, '#ff6b81', 18);
          world.addFloat(th.x + th.w / 2, th.y, '🔥 斩碎荆棘！', '#ff922b');
        }
      }
      // 剑气劈碎敌方子弹！
      for (let i = world.enemyShots.length - 1; i >= 0; i--) {
        const es = world.enemyShots[i];
        if (rectsOverlap(slash, { x: es.x - es.r, y: es.y - es.r, w: es.r * 2, h: es.r * 2 })) {
          world.spawnParticles(es.x, es.y, '#ffd43b', 6);
          world.enemyShots.splice(i, 1);
        }
      }
      for (const e of world.enemies) {
        if (!e.dead && !this.attackHit.has(e) && rectsOverlap(slash, e)) {
          this.attackHit.add(e);
          e.hit(dmg, this.facing, world);
        }
      }
      if (world.boss && !world.boss.dead && !this.attackHit.has(world.boss) && rectsOverlap(slash, world.boss)) {
        this.attackHit.add(world.boss);
        world.boss.hit(dmg, 'red', world);
      }
    }

    if (this.y > CFG.H + 80) {
      if (world.mode === 'tower') {
        this.y = 200; this.x = CFG.W / 2; this.vy = 0;
        this.hurt(this.x, world);
      } else {
        world.deaths += 1;
        world.respawnAtCheckpoint('跌入星雾深谷，回到星光灯柱！');
      }
    }
  }
}

class StarOrb {
  constructor(x, y, dir, vyInit = 0, dmg = 16, isCrescent = false) {
    this.x = x; this.y = y;
    this.w = isCrescent ? 24 : 14;
    this.h = isCrescent ? 34 : 14;
    this.vx = dir * (isCrescent ? 10.5 : 9.5);
    this.vy = vyInit;
    this.dmg = dmg;
    this.isCrescent = isCrescent;
    this.hitSet = new Set();
    this.life = isCrescent ? 44 : 72;
    this.dead = false;
  }

  update(world) {
    if (!this.isCrescent && Math.abs(this.vy) < 0.8) {
      let targetY = null;
      let bestDx = 320;
      const cx = this.x + 7; const cy = this.y + 7;
      const dir = this.vx >= 0 ? 1 : -1;
      const candidates = [
        ...world.crystals.filter((c) => !c.lit).map((c) => ({ x: c.x, y: c.y })),
        ...world.enemies.filter((e) => !e.dead).map((e) => ({ x: e.x + 17, y: e.y + 17 })),
      ];
      if (world.boss && !world.boss.dead) {
        candidates.push({ x: world.boss.x + world.boss.w / 2, y: world.boss.y + world.boss.h / 2 });
      }
      for (const t of candidates) {
        const dx = (t.x - cx) * dir;
        if (dx > 0 && dx < bestDx && Math.abs(t.y - cy) <= 72) {
          bestDx = dx; targetY = t.y;
        }
      }
      if (targetY !== null) {
        const dy = targetY - cy;
        this.vy = Math.max(-2.6, Math.min(2.6, dy * 0.14));
      } else {
        this.vy *= 0.85;
      }
    }

    this.x += this.vx;
    this.y += this.vy;
    this.life -= 1;
    if (this.life <= 0) { this.dead = true; return; }

    if (!this.isCrescent) {
      for (const c of world.crystals) {
        const cx = this.x + 7; const cy = this.y + 7;
        if (Math.hypot(cx - c.x, cy - c.y) < c.r + 12) {
          if (!c.lit) {
            c.lit = true;
            AudioFX.play('switch');
            world.spawnParticles(c.x, c.y, c.color, 18);
            world.addFloat(c.x, c.y - 24, '✨ 星光水晶已点亮！', '#74c0fc');
          }
          this.dead = true;
          return;
        }
      }
    }

    for (const e of world.enemies) {
      if (!e.dead && !this.hitSet.has(e) && rectsOverlap(this, e)) {
        e.hit(this.dmg, this.vx > 0 ? 1 : -1, world);
        if (this.isCrescent) this.hitSet.add(e);
        else { this.dead = true; return; }
      }
    }

    if (world.boss && !world.boss.dead && !this.hitSet.has(world.boss) && rectsOverlap(this, world.boss)) {
      world.boss.hit(this.dmg, this.isCrescent ? 'red' : 'blue', world);
      if (this.isCrescent) this.hitSet.add(world.boss);
      else { this.dead = true; return; }
    }

    if (!this.isCrescent && world.collidesSolid(this)) {
      world.spawnParticles(this.x + 7, this.y + 7, '#74c0fc', 6);
      this.dead = true;
    }
  }
}

class ShadowEnemy {
  constructor(def, hpMult = 1) {
    this.kind = def.kind; // 'slime' | 'wisp' | 'shooter'
    this.x = def.x; this.y = def.y;
    this.w = 34; this.h = 34;
    this.minX = def.minX; this.maxX = def.maxX;
    this.baseY = def.y;
    const nmSpd = Save.isNightmare() ? 1.25 : 1.0;
    this.vx = (def.kind === 'wisp' ? 2.1 : (def.kind === 'shooter' ? 1.0 : 1.6)) * nmSpd;
    const baseHp = def.kind === 'wisp' ? 32 : (def.kind === 'shooter' ? 38 : 44);
    this.hp = Math.round(baseHp * hpMult);
    this.maxHp = this.hp;
    this.dead = false;
    this.hurtTimer = 0;
    this.t = Math.floor(Math.random() * 90);
  }

  hit(dmg, dir, world) {
    if (this.dead) return;
    this.hp -= dmg;
    this.hurtTimer = 10;
    this.x += dir * 9;
    AudioFX.play('hit');
    world.addUltimate(4);
    world.spawnParticles(this.x + 17, this.y + 17, '#da77f2', 8);
    if (this.hp <= 0) {
      this.dead = true;
      world.towerKills += 1;
      world.spawnParticles(this.x + 17, this.y + 17, '#ffd43b', 16);
    }
  }

  update(world) {
    if (this.dead) return;
    this.t += 1;
    if (this.hurtTimer > 0) this.hurtTimer -= 1;
    this.x += this.vx;
    if (this.x < this.minX || this.x > this.maxX) this.vx = -this.vx;
    if (this.kind === 'wisp') this.y = this.baseY + Math.sin(this.t * 0.08) * 20;

    // 暗影射手远程吐弹
    if (this.kind === 'shooter' && this.t % (Save.isNightmare() ? 78 : 98) === 0) {
      const target = Math.hypot(world.red.x - this.x, world.red.y - this.y) < Math.hypot(world.blue.x - this.x, world.blue.y - this.y) ? world.red : world.blue;
      if (Math.hypot(target.x - this.x, target.y - this.y) < 520) {
        const ang = Math.atan2(target.y + 20 - (this.y + 17), target.x + 18 - (this.x + 17));
        const spd = 4.6 * (Save.isNightmare() ? 1.25 : 1) * (world.mode === 'tower' ? 1 + (world.towerFloor - 1) * 0.04 : 1);
        world.enemyShots.push({ x: this.x + 17, y: this.y + 17, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 8, color: '#da77f2', life: 150 });
      }
    }

    for (const h of [world.red, world.blue]) {
      if (rectsOverlap(this, h)) h.hurt(this.x + 17, world);
    }
  }
}

class ForestGolemBoss {
  constructor(def) {
    this.kind = 'golem';
    this.name = '远古森林石像守卫';
    this.x = def.x; this.y = def.y;
    this.w = 118; this.h = 145;
    this.hp = def.maxHp; this.maxHp = def.maxHp;
    this.dead = false;
    this.hurtTimer = 0;
    this.shielded = false;
    this.shieldHits = 0;
    this.t = 0;
    this.vx = -1.4;
  }

  hit(dmg, byRole, world) {
    if (this.dead) return;
    if (this.shielded) {
      this.shieldHits += byRole === 'blue' ? 2 : 1;
      AudioFX.play('switch');
      world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#74c0fc', 8);
      if (this.shieldHits >= 4) {
        this.shielded = false; this.shieldHits = 0;
        world.shake = 9;
        world.addFloat(this.x + this.w / 2, this.y - 16, '💥 符文护盾击破！快集火！', '#ffd43b');
      }
      return;
    }

    this.hp -= dmg;
    this.hurtTimer = 8;
    world.shake = Math.max(world.shake, 4);
    AudioFX.play('hit');
    world.addUltimate(4);
    world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#63e6be', 8);
    world.addFloat(this.x + this.w / 2 + (Math.random() - 0.5) * 30, this.y, `-${dmg}`, '#ffd43b');

    if (this.hp <= 0) {
      this.dead = true;
      world.shake = 16;
      AudioFX.play('clear');
      world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ffd43b', 45);
      world.addFloat(this.x + this.w / 2, this.y - 20, '🎉 远古森林守卫已被净化！', '#ffd43b');
    }
  }

  update(world) {
    if (this.dead) return;
    this.t += 1;
    if (this.hurtTimer > 0) this.hurtTimer -= 1;

    const angry = this.hp < this.maxHp * 0.5;
    this.x += this.vx * (angry ? 1.4 : 1);
    if (this.x < 520 || this.x > 1020) this.vx = -this.vx;

    if (this.t % 340 === 170 && !this.shielded) {
      this.shielded = true; this.shieldHits = 0;
      world.addFloat(this.x + this.w / 2, this.y - 18, '🛡️ 守卫展开星盾！小蓝光球破盾！', '#74c0fc');
    }

    const fireCd = angry ? 68 : 98;
    if (this.t % fireCd === 0) {
      const target = Math.random() < 0.5 ? world.red : world.blue;
      const sx = this.x + 20; const sy = this.y + 54;
      const ang = Math.atan2(target.y + 20 - sy, target.x + 20 - sx);
      const shots = angry ? [-0.26, 0, 0.26] : [-0.14, 0.14];
      for (const off of shots) {
        world.enemyShots.push({ x: sx, y: sy, vx: Math.cos(ang + off) * 5.4, vy: Math.sin(ang + off) * 5.4, r: 9, color: '#63e6be', life: 165 });
      }
    }

    for (const h of [world.red, world.blue]) {
      if (rectsOverlap(this, h)) h.hurt(this.x + this.w / 2, world);
    }
  }
}

// 第 10 章终极三阶段真 BOSS：星蚀魔君
class EclipseLordBoss {
  constructor(def) {
    this.kind = 'eclipse';
    this.name = '👑 终极 BOSS · 星蚀魔君';
    this.x = def.x; this.y = def.y;
    this.baseY = def.y;
    this.w = 112; this.h = 132;
    this.hp = def.maxHp; this.maxHp = def.maxHp;
    this.dead = false;
    this.hurtTimer = 0;
    this.shielded = false;
    this.shieldHits = 0;
    this.phase = 1;
    this.t = 0;
    this.vx = -2.2;
    this.beamState = 'idle'; // 'idle' | 'warn' | 'fire'
    this.beamTimer = 0;
    this.beamY = 470;
  }

  hit(dmg, byRole, world) {
    if (this.dead) return;
    if (this.shielded) {
      this.shieldHits += byRole === 'blue' ? 2 : 1;
      AudioFX.play('switch');
      world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#da77f2', 8);
      if (this.shieldHits >= 5) {
        this.shielded = false; this.shieldHits = 0;
        world.shake = 10;
        world.addFloat(this.x + this.w / 2, this.y - 16, '💥 星蚀护盾击破！全力输出！', '#ffd43b');
      }
      return;
    }

    this.hp -= dmg;
    this.hurtTimer = 8;
    world.shake = Math.max(world.shake, 4);
    AudioFX.play('hit');
    world.addUltimate(4);
    world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#f06595', 9);
    world.addFloat(this.x + this.w / 2 + (Math.random() - 0.5) * 30, this.y, `-${dmg}`, '#ffd43b');

    const ratio = this.hp / this.maxHp;
    if (this.phase === 1 && ratio <= 0.66 && this.hp > 0) {
      this.phase = 2;
      world.shake = 12;
      world.showBanner('🔥 星蚀魔君进入二阶段：蓄力星蚀激光扫射！', 110);
    } else if (this.phase === 2 && ratio <= 0.33 && this.hp > 0) {
      this.phase = 3;
      this.shielded = true; this.shieldHits = 0;
      world.shake = 14;
      world.showBanner('⚡ 星蚀魔君最终三阶段狂暴！先破星盾！', 120);
    }

    if (this.hp <= 0) {
      this.dead = true;
      world.shake = 20;
      AudioFX.play('clear');
      world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ffd43b', 60);
      world.addFloat(this.x + this.w / 2, this.y - 20, '🎉 星蚀魔君彻底溃散！森林重归星光！', '#ffd43b');
    }
  }

  update(world) {
    if (this.dead) return;
    this.t += 1;
    if (this.hurtTimer > 0) this.hurtTimer -= 1;

    // 浮空游走
    this.x += this.vx * (1 + (this.phase - 1) * 0.28);
    if (this.x < 160 || this.x > world.level.width - 260) this.vx = -this.vx;
    this.y = this.baseY + Math.sin(this.t * 0.045) * 65;

    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;

    // 阶段 1+：扇形星蚀弹
    const shotCd = this.phase === 3 ? 58 : (this.phase === 2 ? 78 : 95);
    if (this.t % shotCd === 0) {
      const target = Math.random() < 0.5 ? world.red : world.blue;
      const ang = Math.atan2(target.y + 20 - cy, target.x + 18 - cx);
      const offs = this.phase === 3 ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.2, 0, 0.2];
      for (const off of offs) {
        world.enemyShots.push({ x: cx, y: cy, vx: Math.cos(ang + off) * 5.6, vy: Math.sin(ang + off) * 5.6, r: 9, color: '#f06595', life: 170 });
      }
    }

    // 阶段 2+：全屏横向预警激光扫射
    if (this.phase >= 2) {
      if (this.beamState === 'idle' && this.t % 240 === 120) {
        this.beamState = 'warn';
        this.beamTimer = 55;
        this.beamY = Math.random() < 0.5 ? 470 : 340;
      } else if (this.beamState === 'warn') {
        this.beamTimer -= 1;
        if (this.beamTimer <= 0) {
          this.beamState = 'fire';
          this.beamTimer = 38;
          world.shake = 10;
          AudioFX.play('hit');
        }
      } else if (this.beamState === 'fire') {
        this.beamTimer -= 1;
        const beamRect = { x: 0, y: this.beamY - 14, w: world.level.width, h: 28 };
        for (const h of [world.red, world.blue]) {
          if (rectsOverlap(h, beamRect)) h.hurt(cx, world);
        }
        if (this.beamTimer <= 0) this.beamState = 'idle';
      }
    }

    // 阶段 3：环形星蚀弹雨
    if (this.phase === 3 && this.t % 150 === 0) {
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * 2 / 10) * i + this.t * 0.05;
        world.enemyShots.push({ x: cx, y: cy, vx: Math.cos(a) * 4.4, vy: Math.sin(a) * 4.4, r: 8, color: '#ffd43b', life: 160 });
      }
    }

    // 定期召唤暗影小怪（上限控制）
    if (this.t % 300 === 200 && world.enemies.length < 3) {
      world.enemies.push(new ShadowEnemy({ kind: 'wisp', x: cx, y: cy, minX: 120, maxX: world.level.width - 140 }, 0.8));
    }

    for (const h of [world.red, world.blue]) {
      if (rectsOverlap(this, h)) h.hurt(cx, world);
    }
  }
}
