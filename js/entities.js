// 核心实体：高清手绘双人主角（带弹性形变、表情气泡与强配合能力）、石箱、怪物、森林石像 BOSS 与微自瞄光球

const HERO_EMOTES = ['❤️ 贴贴！', '等等我~', '快瞬移过来!', '配合满分✨', '冲鸭！🔥', '接住我!'];

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

class Hero {
  constructor(role, x, y) {
    this.role = role; // 'red' | 'blue'
    this.x = x;
    this.y = y;
    this.w = 38;
    this.h = 56;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.onGround = false;
    this.standingOnPartner = false;

    this.hp = 5;
    this.maxHp = 5;
    this.invuln = 0;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.airJumps = role === 'blue' ? 1 : 0; // 小蓝拥有空中星光二段跳

    this.attackTimer = 0;
    this.attackCd = 0;
    this.attackHit = new Set();
    this.skillCd = 0;
    this.dashTimer = 0;

    // 视觉弹性形变与走路节奏（让高清立绘活起来）
    this.scaleX = 1;
    this.scaleY = 1;
    this.walkPhase = 0;
    this.trail = [];
    this.emoteText = '';
    this.emoteTimer = 0;
  }

  getSlashBox() {
    if (this.role !== 'red' || this.attackTimer <= 0) return null;
    const reach = 56;
    return {
      x: this.facing > 0 ? this.x + this.w - 6 : this.x - reach + 6,
      y: this.y - 4,
      w: reach,
      h: this.h + 4,
    };
  }

  hurt(fromX, world) {
    if (this.invuln > 0 || this.dashTimer > 0) return;
    // 温柔护航模式：仅轻微击退与闪光，不扣血
    if (Save.data && Save.data.assistMode) {
      this.invuln = 60;
      this.vy = -5.5;
      this.vx = this.x < fromX ? -4 : 4;
      world.addFloat(this.x + this.w / 2, this.y - 12, '🌸 护航守护', '#ffccd5');
      return;
    }
    this.hp -= 1;
    this.invuln = 75;
    this.vy = -7;
    this.vx = this.x < fromX ? -5 : 5;
    this.scaleX = 1.25;
    this.scaleY = 0.78;
    world.shake = Math.max(world.shake, 8);
    AudioFX.play('hurt');
    world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, this.role === 'red' ? '#ff6b81' : '#74c0fc', 12);

    if (this.hp <= 0) {
      world.respawnAtCheckpoint(`${this.role === 'red' ? '小红' : '小蓝'} 体力耗尽，回到星光灯柱重新出发！`);
    }
  }

  update(world, partner) {
    const k = CFG.KEYS[this.role];
    if (this.invuln > 0) this.invuln -= 1;
    if (this.attackTimer > 0) this.attackTimer -= 1;
    if (this.attackCd > 0) this.attackCd -= 1;
    if (this.skillCd > 0) this.skillCd -= 1;
    if (this.emoteTimer > 0) this.emoteTimer -= 1;

    if (k.emote && Input.wasPressed(k.emote)) {
      this.emoteText = HERO_EMOTES[Math.floor(Math.random() * HERO_EMOTES.length)];
      this.emoteTimer = 100;
      AudioFX.play('star');
    }

    // 弹性形变平滑恢复
    this.scaleX += (1 - this.scaleX) * 0.2;
    this.scaleY += (1 - this.scaleY) * 0.2;

    for (const tr of this.trail) tr.life -= 1;
    this.trail = this.trail.filter((t) => t.life > 0);

    let dir = 0;
    if (Input.isDown(k.left)) dir -= 1;
    if (Input.isDown(k.right)) dir += 1;
    if (dir !== 0) {
      this.facing = dir;
      this.walkPhase += 0.22;
    } else {
      this.walkPhase = 0;
    }

    // 跳跃缓冲 + 土狼时间 + 小蓝星光二段跳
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
        this.onGround = false;
        this.standingOnPartner = false;
        this.coyote = 0;
        this.jumpBuf = 0;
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

    // 攻击（小红烈焰剑气斩 / 小蓝星辰光球）
    if (Input.wasPressed(k.action) && this.attackCd <= 0) {
      if (this.role === 'red') {
        this.attackTimer = 12;
        this.attackCd = 20;
        this.attackHit.clear();
        this.scaleX = 1.2; this.scaleY = 0.88;
        AudioFX.play('slash');
      } else {
        this.attackCd = 20;
        const ox = this.facing > 0 ? this.x + this.w : this.x - 14;
        const oy = this.y + this.h * 0.44;
        world.orbs.push(new StarOrb(ox, oy, this.facing));
        AudioFX.play('orb');
      }
    }

    // 专属配合技能：小红 G 烈焰冲刺斩 / 小蓝 . 瞬移到小红身边（防卡关神技！）
    if (Input.wasPressed(k.skill) && this.skillCd <= 0) {
      if (this.role === 'red') {
        this.dashTimer = 12;
        this.attackTimer = 14;
        this.attackHit.clear();
        this.skillCd = 90;
        AudioFX.play('slash');
        world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ff922b', 12);
      } else if (partner) {
        this.skillCd = 110;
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

    // 水平移动
    const prevX = this.x;
    if (this.dashTimer > 0) {
      this.dashTimer -= 1;
      this.vx = this.facing * 9.5;
      if (this.dashTimer % 2 === 0) this.trail.push({ x: this.x, y: this.y, life: 10 });
    } else {
      const spd = this.role === 'red' ? 4.0 : 4.25;
      this.vx = dir * spd;
    }

    this.x += this.vx;
    this.x = Math.max(0, Math.min(world.level.width - this.w, this.x));
    // 防走丢保护：两人水平距离不超过 960px，保证始终同屏可见
    if (partner && Math.abs(this.x - partner.x) > 960) {
      this.x = partner.x + Math.sign(this.x - partner.x) * 960;
    }

    // 碰地形/关闭门/荆棘
    for (const s of world.getSolids()) {
      if (rectsOverlap(this, s)) {
        if (this.vx > 0) this.x = s.x - this.w;
        else if (this.vx < 0) this.x = s.x + s.w;
      }
    }

    // 推重石块（仅小红推得动）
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

    // 若小蓝正站在小红头上，小红移动时带着小蓝一起走
    const actualDx = this.x - prevX;
    if (this.role === 'red' && actualDx !== 0 && partner && partner.standingOnPartner) {
      const oldPx = partner.x;
      partner.x += actualDx;
      if (world.collidesSolid(partner)) partner.x = oldPx;
    }

    // 垂直重力与落地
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
        } else if (this.vy < 0) {
          this.y = s.y + s.h;
          this.vy = 0;
        }
      }
    }

    for (const box of world.boxes) {
      if (rectsOverlap(this, box) && this.vy >= 0 && prevBottom <= box.y + 14) {
        this.y = box.y - this.h;
        this.vy = 0;
        this.onGround = true;
      }
    }

    // 叠罗汉：小蓝踩在小红头顶
    if (this.role === 'blue' && partner && this.vy >= 0) {
      const horiz = this.x + this.w - 4 > partner.x && this.x + 4 < partner.x + partner.w;
      if (horiz && prevBottom <= partner.y + 14 && this.y + this.h >= partner.y) {
        this.y = partner.y - this.h;
        this.vy = 0;
        this.onGround = true;
        this.standingOnPartner = true;
      }
    }

    if (!wasOnGround && this.onGround) {
      this.scaleX = 1.18; this.scaleY = 0.84;
    }

    // 小红烈焰剑气判定（碎荆棘 + 打怪 + 打 BOSS）
    const slash = this.getSlashBox();
    if (slash) {
      for (const th of world.thorns) {
        if (!th.broken && rectsOverlap(slash, th)) {
          th.broken = true;
          world.shake = 6;
          AudioFX.play('hit');
          world.spawnParticles(th.x + th.w / 2, th.y + th.h / 2, '#ff6b81', 18);
          world.addFloat(th.x + th.w / 2, th.y, '🔥 斩碎荆棘！', '#ff922b');
        }
      }
      for (const e of world.enemies) {
        if (!e.dead && !this.attackHit.has(e) && rectsOverlap(slash, e)) {
          this.attackHit.add(e);
          e.hit(20, this.facing, world);
        }
      }
      if (world.boss && !world.boss.dead && !this.attackHit.has(world.boss) && rectsOverlap(slash, world.boss)) {
        this.attackHit.add(world.boss);
        world.boss.hit(22, 'red', world);
      }
    }

    // 掉进深谷自动回到检查点（不扣血直接温柔拉回）
    if (this.y > CFG.H + 80) {
      world.respawnAtCheckpoint('跌入星雾深谷，回到星光灯柱！');
    }
  }
}

class StarOrb {
  constructor(x, y, dir) {
    this.x = x; this.y = y; this.w = 14; this.h = 14;
    this.vx = dir * 9.5;
    this.vy = 0;
    this.life = 72;
    this.dead = false;
  }

  update(world) {
    // 轻微上下自动修正：瞄准前方 320px 内高度差 <= 70px 的水晶、怪物或 BOSS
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
        bestDx = dx;
        targetY = t.y;
      }
    }
    if (targetY !== null) {
      const dy = targetY - cy;
      this.vy = Math.max(-2.6, Math.min(2.6, dy * 0.14));
    } else {
      this.vy *= 0.85;
    }

    this.x += this.vx;
    this.y += this.vy;
    this.life -= 1;
    if (this.life <= 0) { this.dead = true; return; }

    // 点亮星光水晶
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

    for (const e of world.enemies) {
      if (!e.dead && rectsOverlap(this, e)) {
        e.hit(15, this.vx > 0 ? 1 : -1, world);
        this.dead = true;
        return;
      }
    }

    if (world.boss && !world.boss.dead && rectsOverlap(this, world.boss)) {
      world.boss.hit(16, 'blue', world);
      this.dead = true;
      return;
    }

    if (world.collidesSolid(this)) {
      world.spawnParticles(this.x + 7, this.y + 7, '#74c0fc', 6);
      this.dead = true;
    }
  }
}

class ShadowEnemy {
  constructor(def) {
    this.kind = def.kind;
    this.x = def.x; this.y = def.y;
    this.w = 34; this.h = 34;
    this.minX = def.minX; this.maxX = def.maxX;
    this.baseY = def.y;
    this.vx = def.kind === 'wisp' ? 2.0 : 1.5;
    this.hp = def.kind === 'wisp' ? 30 : 40;
    this.maxHp = this.hp;
    this.dead = false;
    this.hurtTimer = 0;
    this.t = Math.random() * 100;
  }

  hit(dmg, dir, world) {
    if (this.dead) return;
    this.hp -= dmg;
    this.hurtTimer = 10;
    this.x += dir * 10;
    AudioFX.play('hit');
    world.spawnParticles(this.x + 17, this.y + 17, '#da77f2', 8);
    if (this.hp <= 0) {
      this.dead = true;
      world.spawnParticles(this.x + 17, this.y + 17, '#ffd43b', 16);
    }
  }

  update(world) {
    if (this.dead) return;
    this.t += 1;
    if (this.hurtTimer > 0) this.hurtTimer -= 1;
    this.x += this.vx;
    if (this.x < this.minX || this.x > this.maxX) this.vx = -this.vx;
    if (this.kind === 'wisp') this.y = this.baseY + Math.sin(this.t * 0.08) * 18;

    for (const h of [world.red, world.blue]) {
      if (rectsOverlap(this, h)) h.hurt(this.x + 17, world);
    }
  }
}

class ForestGolemBoss {
  constructor(def) {
    this.x = def.x; this.y = def.y;
    this.w = 118; this.h = 145;
    this.hp = def.maxHp; this.maxHp = def.maxHp;
    this.dead = false;
    this.hurtTimer = 0;
    this.shielded = false;
    this.shieldHits = 0;
    this.t = 0;
    this.vx = -1.3;
    this.projectiles = [];
  }

  hit(dmg, byRole, world) {
    if (this.dead) return;
    if (this.shielded) {
      // 小蓝星光球破蓝盾，小红剑气也能磨盾
      this.shieldHits += byRole === 'blue' ? 2 : 1;
      AudioFX.play('switch');
      world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#74c0fc', 8);
      if (this.shieldHits >= 4) {
        this.shielded = false;
        this.shieldHits = 0;
        world.shake = 9;
        world.addFloat(this.x + this.w / 2, this.y - 16, '💥 符文护盾击破！快集火！', '#ffd43b');
      }
      return;
    }

    this.hp -= dmg;
    this.hurtTimer = 8;
    world.shake = Math.max(world.shake, 4);
    AudioFX.play('hit');
    world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#63e6be', 8);
    world.addFloat(this.x + this.w / 2 + (Math.random() - 0.5) * 30, this.y, `-${dmg}`, '#ffd43b');

    if (this.hp <= 0) {
      this.dead = true;
      world.shake = 16;
      AudioFX.play('clear');
      world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ffd43b', 45);
      world.addFloat(this.x + this.w / 2, this.y - 20, '🎉 远古森林守卫已被净化！星门开启！', '#ffd43b');
    }
  }

  update(world) {
    if (this.dead) return;
    this.t += 1;
    if (this.hurtTimer > 0) this.hurtTimer -= 1;

    const angry = this.hp < this.maxHp * 0.5;
    this.x += this.vx * (angry ? 1.35 : 1);
    if (this.x < 560 || this.x > 1040) this.vx = -this.vx;

    // 每隔一段时间开启符文护盾，需要配合破盾
    if (this.t % 360 === 180 && !this.shielded) {
      this.shielded = true;
      this.shieldHits = 0;
      world.addFloat(this.x + this.w / 2, this.y - 18, '🛡️ 守卫展开星盾！小蓝快用光球破盾！', '#74c0fc');
    }

    // 发射森林荧光石弹
    const fireCd = angry ? 72 : 105;
    if (this.t % fireCd === 0) {
      const target = Math.random() < 0.5 ? world.red : world.blue;
      const sx = this.x + 20; const sy = this.y + 54;
      const ang = Math.atan2(target.y + 20 - sy, target.x + 20 - sx);
      const shots = angry ? [-0.22, 0, 0.22] : [-0.12, 0.12];
      for (const off of shots) {
        this.projectiles.push({ x: sx, y: sy, vx: Math.cos(ang + off) * 5.2, vy: Math.sin(ang + off) * 5.2, r: 9, life: 160 });
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.x += pr.vx; pr.y += pr.vy; pr.life -= 1;
      if (pr.life <= 0) { this.projectiles.splice(i, 1); continue; }
      for (const h of [world.red, world.blue]) {
        if (Math.hypot(pr.x - (h.x + h.w / 2), pr.y - (h.y + h.h / 2)) < pr.r + 20) {
          h.hurt(pr.x, world);
          this.projectiles.splice(i, 1);
          break;
        }
      }
    }

    for (const h of [world.red, world.blue]) {
      if (rectsOverlap(this, h)) h.hurt(this.x + this.w / 2, world);
    }
  }
}
