// 电影级手绘奇幻渲染器：10章5×2封面、S/A/B徽章、新机关(脆裂台/弹跳菇/激光/尖刺)、星蚀魔君与无尽星塔UI

const Render = {
  titleButtons: [],
  clearButtons: [],
  pauseButtons: [],
  buffButtons: [],

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  },

  drawStarShape(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a1 = (Math.PI * 2 / 5) * i - Math.PI / 2;
      const a2 = a1 + Math.PI / 5;
      if (i === 0) ctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r);
      else ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
      ctx.lineTo(Math.cos(a2) * r * 0.45, Math.sin(a2) * r * 0.45);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  drawTitle(ctx, time) {
    this.titleButtons = [];
    const W = CFG.W; const H = CFG.H;

    const cover = Assets.imgs.cover;
    if (cover && cover.complete && cover.naturalWidth > 0) {
      const zoom = 1.03 + Math.sin(time * 0.008) * 0.025;
      const dw = W * zoom; const dh = H * zoom;
      ctx.drawImage(cover, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#141b2d'; ctx.fillRect(0, 0, W, H);
    }

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(10, 14, 26, 0.56)');
    grad.addColorStop(0.36, 'rgba(10, 14, 26, 0.14)');
    grad.addColorStop(0.66, 'rgba(10, 14, 26, 0.58)');
    grad.addColorStop(1, 'rgba(10, 14, 26, 0.92)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 26; i++) {
      const fx = ((i * 97 + Math.sin(time * 0.015 + i) * 32) % W + W) % W;
      const fy = ((i * 61 - time * (0.28 + (i % 3) * 0.12)) % H + H) % H;
      const a = 0.4 + 0.5 * Math.sin(time * 0.08 + i);
      ctx.fillStyle = `rgba(255, 232, 163, ${a})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2 + (i % 2.5), 0, Math.PI * 2); ctx.fill();
    }

    // 标题
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 60px "Microsoft YaHei", serif';
    ctx.fillStyle = 'rgba(8, 12, 22, 0.65)'; ctx.fillText('星 光 森 语', W / 2 + 3, 92);
    const tg = ctx.createLinearGradient(0, 56, 0, 124);
    tg.addColorStop(0, '#fff9db'); tg.addColorStop(0.55, '#ffd43b'); tg.addColorStop(1, '#ff922b');
    ctx.fillStyle = tg; ctx.fillText('星 光 森 语', W / 2, 88);

    ctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.font = 'bold 14px "Microsoft YaHei", sans-serif';
    ctx.fillText('STARLIGHT DUO · 10大进阶章节 · 双BOSS试炼 · 无限肉鸽星塔', W / 2, 134);

    // 10 章节 5×2 精致卡片网格
    const cardW = 194; const cardH = 54; const gapX = 12; const gapY = 12;
    const startX = (W - (cardW * 5 + gapX * 4)) / 2;
    const startY = 352;
    LEVELS.forEach((lv, idx) => {
      const col = idx % 5;
      const row = Math.floor(idx / 5);
      const unlocked = idx <= Save.data.unlockedChapter;
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      this.roundRect(ctx, x, y, cardW, cardH, 11);
      ctx.fillStyle = unlocked ? 'rgba(20, 30, 48, 0.86)' : 'rgba(15, 20, 32, 0.64)'; ctx.fill();
      ctx.strokeStyle = unlocked ? (lv.isBossLevel ? '#ff6b81' : 'rgba(255, 212, 59, 0.65)') : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2; ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = unlocked ? '#fff3bf' : '#868e96';
      ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
      ctx.fillText(unlocked ? lv.name : `🔒 第${idx + 1}章`, x + cardW / 2, y + 19);

      const st = Save.data.stars[idx] || 0;
      const rk = Save.data.ranks[idx] || '';
      ctx.fillStyle = unlocked ? '#ffd43b' : '#495057';
      ctx.font = '12px "Microsoft YaHei", sans-serif';
      const rkTag = rk ? ` [${rk}]` : '';
      ctx.fillText(unlocked ? ('⭐'.repeat(st) + '☆'.repeat(3 - st) + rkTag) : '通关解锁', x + cardW / 2, y + 39);

      if (unlocked) this.titleButtons.push({ id: 'chapter', index: idx, x, y, w: cardW, h: cardH });
    });

    // 底部 3 个主按钮并排：继续主线 | ♾️ 无尽星塔 | 💌 定制通关寄语
    const by = 492;
    const nextCh = Save.data.unlockedChapter;

    const b1x = W / 2 - 425;
    this.roundRect(ctx, b1x, by, 275, 50, 25);
    const bg1 = ctx.createLinearGradient(b1x, by, b1x + 275, by);
    bg1.addColorStop(0, '#ff6b81'); bg1.addColorStop(1, '#ff922b');
    ctx.fillStyle = bg1; ctx.fill();
    ctx.strokeStyle = '#fff3bf'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px "Microsoft YaHei", sans-serif';
    ctx.fillText(nextCh > 0 ? `▶ 继续第 ${nextCh + 1} 章冒险` : '✨ 开始双人星光之旅', b1x + 137, by + 25);
    this.titleButtons.push({ id: 'start', index: nextCh, x: b1x, y: by, w: 275, h: 50 });

    const b2x = W / 2 - 130;
    this.roundRect(ctx, b2x, by, 300, 50, 25);
    const bg2 = ctx.createLinearGradient(b2x, by, b2x + 300, by);
    bg2.addColorStop(0, '#7950f2'); bg2.addColorStop(1, '#1c7ed6');
    ctx.fillStyle = bg2; ctx.fill();
    ctx.strokeStyle = '#a5d8ff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
    const bestT = Save.data.towerBestFloor;
    ctx.fillText(bestT > 0 ? `♾️ 无尽星塔（最高 ${bestT} 层）` : '♾️ 无尽星塔（肉鸽爬塔）', b2x + 150, by + 25);
    this.titleButtons.push({ id: 'tower', x: b2x, y: by, w: 300, h: 50 });

    const b3x = W / 2 + 190;
    this.roundRect(ctx, b3x, by, 235, 50, 25);
    ctx.fillStyle = 'rgba(28, 38, 62, 0.9)'; ctx.fill();
    ctx.strokeStyle = '#ff9ebb'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffccd5'; ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
    ctx.fillText('💌 定制昵称与通关情书', b3x + 117, by + 25);
    this.titleButtons.push({ id: 'editMsg', x: b3x, y: by, w: 235, h: 50 });

    ctx.fillStyle = 'rgba(233, 236, 239, 0.8)';
    ctx.font = '13px "Microsoft YaHei", sans-serif';
    const padHint = Input.connectedPads > 0 ? `  |  🎮 已连接 ${Input.connectedPads} 个手柄` : '  |  🎮 支持手柄即插即用';
    ctx.fillText(`🔴 小红：A/D·W跳·F斩·G冲刺   |   🔵 小蓝：←/→·↑二段跳·/光球·.瞬移${padHint}`, W / 2, 584);
  },

  drawWorld(ctx, world) {
    const W = CFG.W; const H = CFG.H;
    ctx.save();
    if (world.shake > 0) ctx.translate((Math.random() - 0.5) * world.shake * 1.5, (Math.random() - 0.5) * world.shake * 1.5);

    const forest = Assets.imgs.forest;
    if (forest && forest.complete && forest.naturalWidth > 0) {
      const parallax = -(world.camX * 0.25) % W;
      ctx.drawImage(forest, parallax, 0, W, H);
      ctx.drawImage(forest, parallax + W, 0, W, H);
    } else {
      ctx.fillStyle = '#132030'; ctx.fillRect(0, 0, W, H);
    }

    ctx.fillStyle = world.mode === 'tower' ? 'rgba(22, 12, 38, 0.4)' : 'rgba(10, 18, 28, 0.28)';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    const rayG = ctx.createLinearGradient(180, 0, 480, H);
    rayG.addColorStop(0, 'rgba(255, 224, 150, 0.14)');
    rayG.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = rayG;
    ctx.beginPath(); ctx.moveTo(120, 0); ctx.lineTo(320, 0); ctx.lineTo(580, H); ctx.lineTo(310, H); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(-Math.round(world.camX), 0);

    for (const f of world.fireflies) {
      const fx = f.x + Math.sin(world.time * 0.02 + f.phase) * 18;
      const fy = f.y + Math.cos(world.time * 0.025 + f.phase) * 12;
      ctx.fillStyle = `rgba(180, 245, 235, ${0.35 + 0.5 * Math.sin(world.time * 0.07 + f.phase)})`;
      ctx.beginPath(); ctx.arc(fx, fy, f.r, 0, Math.PI * 2); ctx.fill();
    }

    for (const p of world.platforms) this.drawMossPlatform(ctx, p, false);
    for (const m of world.movingPlatforms) this.drawMossPlatform(ctx, m, true);

    // 脆裂古石台
    for (const c of world.crumblePlatforms) {
      if (c.state === 'broken') continue;
      const jitter = c.state === 'shaking' ? (Math.random() - 0.5) * 5 : 0;
      ctx.save();
      this.roundRect(ctx, c.x + jitter, c.y, c.w, c.h, 8);
      ctx.fillStyle = c.state === 'shaking' ? '#a61e4d' : '#5c4d42'; ctx.fill();
      ctx.strokeStyle = c.state === 'shaking' ? '#ff8787' : '#d4a373'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(c.x + c.w * 0.3, c.y + 4); ctx.lineTo(c.x + c.w * 0.45, c.y + c.h - 4);
      ctx.moveTo(c.x + c.w * 0.65, c.y + 4); ctx.lineTo(c.x + c.w * 0.55, c.y + c.h - 4); ctx.stroke();
      ctx.restore();
    }

    // 弹跳星光蘑菇
    for (const m of world.mushrooms) {
      ctx.save();
      const squash = m.bounceAnim > 0 ? Math.sin(m.bounceAnim * 0.6) * 5 : 0;
      ctx.fillStyle = '#ffe3c8';
      ctx.fillRect(m.x + m.w / 2 - 8, m.y + 10, 16, 12);
      ctx.beginPath();
      ctx.ellipse(m.x + m.w / 2, m.y + 10 + squash * 0.5, m.w / 2 + squash, 12 - squash * 0.4, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = '#3bc9db'; ctx.fill();
      ctx.strokeStyle = '#fff3bf'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }

    // 尖刺
    for (const sp of world.spikes) {
      ctx.fillStyle = '#e03131';
      const count = Math.max(2, Math.floor(sp.w / 16));
      const sw = sp.w / count;
      for (let i = 0; i < count; i++) {
        ctx.beginPath();
        ctx.moveTo(sp.x + i * sw, sp.y + sp.h);
        ctx.lineTo(sp.x + (i + 0.5) * sw, sp.y);
        ctx.lineTo(sp.x + (i + 1) * sw, sp.y + sp.h);
        ctx.closePath(); ctx.fill();
      }
    }

    // 周期激光陷阱
    for (const l of world.lasers) {
      ctx.save();
      ctx.fillStyle = '#495057';
      ctx.fillRect(l.x - 10, l.y - 8, 20, 10);
      if (l.warn) {
        ctx.strokeStyle = 'rgba(255, 80, 100, 0.75)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x, l.y + l.h); ctx.stroke();
        ctx.setLineDash([]);
      } else if (l.active) {
        ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x, l.y + l.h); ctx.stroke();
        ctx.strokeStyle = '#fff5f7'; ctx.lineWidth = 5; ctx.stroke();
      }
      ctx.restore();
    }

    // 检查点
    if (world.level.checkpoint) {
      const cp = world.level.checkpoint;
      ctx.save();
      ctx.fillStyle = '#495057'; ctx.fillRect(cp.x - 5, cp.y - 20, 10, 90);
      if (world.checkpointLit) {
        const g = ctx.createRadialGradient(cp.x, cp.y - 26, 4, cp.x, cp.y - 26, 48);
        g.addColorStop(0, 'rgba(255, 212, 59, 0.75)'); g.addColorStop(1, 'rgba(255, 212, 59, 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cp.x, cp.y - 26, 48, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(cp.x, cp.y - 26, 12, 0, Math.PI * 2);
      ctx.fillStyle = world.checkpointLit ? '#ffd43b' : '#6c757d'; ctx.fill();
      ctx.strokeStyle = '#fff3bf'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }

    // 终点星门
    if (world.level.exit) {
      const ex = world.level.exit;
      const unlocked = !ex.lockedUntilBossDead || (world.boss && world.boss.dead);
      ctx.save();
      if (unlocked) {
        const g = ctx.createRadialGradient(ex.x, ex.y + 20, 12, ex.x, ex.y + 20, 90);
        g.addColorStop(0, 'rgba(116, 192, 252, 0.65)'); g.addColorStop(0.5, 'rgba(255, 212, 59, 0.25)'); g.addColorStop(1, 'rgba(255, 212, 59, 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex.x, ex.y + 20, 90, 0, Math.PI * 2); ctx.fill();
      }
      this.roundRect(ctx, ex.x - 38, ex.y - 24, 76, 114, 38);
      ctx.fillStyle = unlocked ? 'rgba(20, 45, 70, 0.85)' : 'rgba(30, 30, 40, 0.75)'; ctx.fill();
      ctx.strokeStyle = unlocked ? '#ffd43b' : '#6c757d'; ctx.lineWidth = 5; ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillStyle = unlocked ? '#fff3bf' : '#adb5bd';
      ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
      ctx.fillText(unlocked ? '✨ 双人共进星门' : '🔒 击败BOSS开启', ex.x, ex.y - 38);
      ctx.restore();
    }

    for (const th of world.thorns) {
      if (th.broken) continue;
      this.roundRect(ctx, th.x, th.y, th.w, th.h, 8);
      ctx.fillStyle = '#6b1d2f'; ctx.fill();
      ctx.strokeStyle = '#ff6b81'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#ffa8a8'; ctx.font = 'bold 12px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🔥斩', th.x + th.w / 2, th.y + th.h / 2);
    }

    for (const b of world.boxes) {
      this.roundRect(ctx, b.x, b.y, b.w, b.h, 8);
      ctx.fillStyle = '#6c584c'; ctx.fill();
      ctx.strokeStyle = '#d4a373'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,243,191,0.45)'; ctx.lineWidth = 2;
      ctx.strokeRect(b.x + 10, b.y + 10, b.w - 20, b.h - 20);
    }

    for (const p of world.plates) {
      const h = p.pressed ? 5 : p.h;
      this.roundRect(ctx, p.x, p.y + (p.h - h), p.w, h, 4);
      ctx.fillStyle = p.pressed ? '#ffffff' : p.color; ctx.fill();
    }

    for (const c of world.crystals) {
      ctx.save();
      ctx.translate(c.x, c.y + Math.sin(world.time * 0.08) * 4);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = c.lit ? '#ffd43b' : c.color;
      ctx.fillRect(-13, -13, 26, 26);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.strokeRect(-13, -13, 26, 26);
      ctx.restore();
    }

    for (const g of world.gates) {
      if (g.openProg >= 0.98) continue;
      this.roundRect(ctx, g.x, g.y, g.w, g.h * (1 - g.openProg), 6);
      ctx.fillStyle = g.color; ctx.fill();
      ctx.strokeStyle = '#fff3bf'; ctx.lineWidth = 2.5; ctx.stroke();
    }

    for (const st of world.stars) {
      if (st.collected) continue;
      const sy = st.y + Math.sin(world.time * 0.1 + st.x) * 6;
      const g = ctx.createRadialGradient(st.x, sy, 2, st.x, sy, 28);
      g.addColorStop(0, 'rgba(255, 212, 59, 0.75)'); g.addColorStop(1, 'rgba(255, 212, 59, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(st.x, sy, 28, 0, Math.PI * 2); ctx.fill();
      this.drawStarShape(ctx, st.x, sy, 14, '#ffd43b');
    }

    // 星光丝带
    const rCx = world.red.x + world.red.w / 2; const rCy = world.red.y + world.red.h / 2;
    const bCx = world.blue.x + world.blue.w / 2; const bCy = world.blue.y + world.blue.h / 2;
    const maxDist = CFG.TETHER_DIST + world.getBuff('tether') * 70;
    if (Math.hypot(rCx - bCx, rCy - bCy) <= maxDist) {
      ctx.save();
      const grad = ctx.createLinearGradient(rCx, rCy, bCx, bCy);
      grad.addColorStop(0, 'rgba(255, 146, 43, 0.7)');
      grad.addColorStop(0.5, 'rgba(255, 243, 191, 0.9)');
      grad.addColorStop(1, 'rgba(116, 192, 252, 0.7)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = world.getBuff('tether') > 0 ? 5.5 : 3.5;
      ctx.beginPath();
      ctx.moveTo(rCx, rCy);
      ctx.quadraticCurveTo((rCx + bCx) / 2, (rCy + bCy) / 2 + Math.sin(world.time * 0.15) * 14, bCx, bCy);
      ctx.stroke();
      ctx.restore();
    }

    for (const e of world.enemies) this.drawEnemy(ctx, e, world.time);
    if (world.boss && !world.boss.dead) this.drawBoss(ctx, world.boss, world.time, world.level.width);

    this.drawHero(ctx, world.red);
    this.drawHero(ctx, world.blue);

    // 玩家光球与月牙剑气
    for (const o of world.orbs) {
      const cx = o.x + o.w / 2; const cy = o.y + o.h / 2;
      if (o.isCrescent) {
        ctx.save();
        ctx.strokeStyle = '#ff6b81'; ctx.lineWidth = 8;
        ctx.beginPath();
        if (o.vx > 0) ctx.arc(cx - 8, cy, 18, -1.1, 1.1);
        else ctx.arc(cx + 8, cy, 18, Math.PI - 1.1, Math.PI + 1.1);
        ctx.stroke();
        ctx.strokeStyle = '#fff3bf'; ctx.lineWidth = 3; ctx.stroke();
        ctx.restore();
      } else {
        const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#74c0fc'); g.addColorStop(1, 'rgba(116, 192, 252, 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 敌方弹幕
    for (const es of world.enemyShots) {
      ctx.beginPath(); ctx.arc(es.x, es.y, es.r, 0, Math.PI * 2);
      ctx.fillStyle = es.color; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    }

    // 星光爆裂大招全屏光环波
    if (world.ultWave > 0) {
      const t = world.ultWave / 26;
      const mx = (world.red.x + world.blue.x) / 2 + 18;
      const my = (world.red.y + world.blue.y) / 2 + 24;
      ctx.save();
      ctx.globalAlpha = t;
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 14 * t;
      ctx.beginPath(); ctx.arc(mx, my, (1 - t) * 760, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#74c0fc'; ctx.lineWidth = 7 * t;
      ctx.beginPath(); ctx.arc(mx, my, (1 - t) * 580, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const f of world.floats) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life / 16);
      ctx.font = 'bold 15px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();

    this.drawHUD(ctx, world);
  },

  drawMossPlatform(ctx, p, isMoving) {
    ctx.save();
    this.roundRect(ctx, p.x, p.y, p.w, p.h, 10);
    const g = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    g.addColorStop(0, isMoving ? '#2b4c5e' : '#2d3b42');
    g.addColorStop(1, '#141e26');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = isMoving ? '#63e6be' : '#4a6b6e'; ctx.lineWidth = 2.5; ctx.stroke();
    this.roundRect(ctx, p.x + 2, p.y, p.w - 4, 9, 5);
    ctx.fillStyle = isMoving ? '#3bc9db' : '#40916c'; ctx.fill();
    ctx.fillStyle = isMoving ? '#99e9f2' : '#74c69d';
    ctx.fillRect(p.x + 8, p.y + 1, p.w - 16, 3);
    ctx.restore();
  },

  drawHero(ctx, h) {
    if (h.invuln > 0 && Math.floor(h.invuln / 4) % 2 === 0) return;
    const img = Assets.imgs[h.role];

    // 冲刺与奔跑披风星光残影
    for (const tr of h.trail) {
      ctx.save();
      ctx.globalAlpha = (tr.life / 10) * (tr.soft ? 0.16 : 0.42);
      if (img && img.complete) ctx.drawImage(img, tr.x - 10, tr.y - 8, 58, 72);
      ctx.restore();
    }

    ctx.save();
    const cx = h.x + h.w / 2;
    const bottomY = h.y + h.h;
    ctx.fillStyle = h.role === 'red' ? 'rgba(255, 146, 43, 0.28)' : 'rgba(116, 192, 252, 0.28)';
    ctx.beginPath(); ctx.ellipse(cx, bottomY - 2, 22, 6, 0, 0, Math.PI * 2); ctx.fill();

    // 动态姿势：奔跑前倾 + 攻击前扑 + 施法轻仰 + 呼吸节奏
    const running = h.onGround && Math.abs(h.vx) > 0.5;
    let tilt = running ? (h.facing * 0.14 + Math.sin(h.walkPhase) * 0.08) : 0;
    if (h.attackTimer > 0) tilt = h.facing * 0.24;
    else if (h.castTimer > 0) tilt = -h.facing * 0.12;
    else if (!h.onGround) tilt = h.facing * Math.max(-0.18, Math.min(0.18, h.vy * 0.015));

    const bob = running ? Math.abs(Math.sin(h.walkPhase)) * 5 : Math.sin(World.time * 0.08 + (h.role === 'red' ? 0 : 2)) * 1.4;
    const lungeX = h.attackTimer > 0 ? h.facing * 8 : 0;
    ctx.translate(cx + lungeX, bottomY - bob);
    ctx.rotate(tilt);

    const flip = h.role === 'red' ? (h.facing < 0 ? -1 : 1) : (h.facing > 0 ? -1 : 1);
    ctx.scale(flip * h.scaleX, h.scaleY);

    if (img && img.complete && img.naturalWidth > 0) ctx.drawImage(img, -30, -70, 60, 74);
    else { ctx.fillStyle = h.role === 'red' ? '#ff6b81' : '#4dabf7'; ctx.fillRect(-18, -54, 36, 54); }
    ctx.restore();

    // 小蓝施法星辰魔法阵光环
    if (h.castTimer > 0) {
      ctx.save();
      const t = h.castTimer / 14;
      const fx = cx + h.facing * 24;
      const fy = h.y + h.h * 0.45;
      ctx.globalAlpha = t;
      ctx.strokeStyle = '#74c0fc'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(fx, fy, 18 * (1.3 - t * 0.4), 0, Math.PI * 2); ctx.stroke();
      this.drawStarShape(ctx, fx, fy, 10 * t, '#fff3bf');
      ctx.restore();
    }

    if (h.downed) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      if (img && img.complete && img.naturalWidth > 0) ctx.drawImage(img, h.x - 10, h.y + 8, 58, 48);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, h.y + h.h / 2, 34, 0, Math.PI * 2); ctx.stroke();
      if (h.reviveProgress > 0) {
        ctx.strokeStyle = '#63e6be'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(cx, h.y + h.h / 2, 40, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (h.reviveProgress / 120)); ctx.stroke();
      }
      ctx.fillStyle = '#ffd43b'; ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('贴近拉我 2秒！', cx, h.y - 12);
      ctx.restore();
      return;
    }

    if (h.shield > 0) {
      ctx.save();
      ctx.strokeStyle = '#63e6be'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, h.y + h.h / 2, 34, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    const slash = h.getSlashBox();
    if (slash) {
      ctx.save();
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 7;
      ctx.beginPath();
      if (h.facing > 0) ctx.arc(h.x + h.w, h.y + h.h / 2, 34, -1.1, 1.1);
      else ctx.arc(h.x, h.y + h.h / 2, 34, Math.PI - 1.1, Math.PI + 1.1);
      ctx.stroke();
      ctx.strokeStyle = '#fff9db'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }

    if (h.emoteTimer > 0 && h.emoteText) {
      ctx.save();
      const bx = cx; const by = h.y - 34;
      ctx.globalAlpha = Math.min(1, h.emoteTimer / 18);
      this.roundRect(ctx, bx - 48, by - 14, 96, 26, 12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)'; ctx.fill();
      ctx.strokeStyle = h.role === 'red' ? '#ff6b81' : '#4dabf7'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#1b1828'; ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(h.emoteText, bx, by - 1);
      ctx.restore();
    }
  },

  drawEnemy(ctx, e, time) {
    ctx.save();
    const cx = e.x + 17; const cy = e.y + 17;
    const spriteKey = e.kind === 'shooter' ? 'slime' : e.kind;
    const img = Assets.imgs[spriteKey];

    if (e.kind === 'shooter') {
      // 暗影射手专属紫色光环区分
      ctx.strokeStyle = '#da77f2'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.stroke();
    }

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.translate(cx, cy + Math.sin(time * 0.14) * 2.5);
      if (e.vx > 0) ctx.scale(-1, 1);
      if (e.hurtTimer > 0) ctx.globalAlpha = 0.65;
      ctx.drawImage(img, -24, -24, 48, 48);
    } else {
      ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fillStyle = e.hurtTimer > 0 ? '#ffffff' : (e.kind === 'wisp' ? '#fd7e14' : '#7950f2');
      ctx.fill();
    }
    ctx.restore();
  },

  drawBoss(ctx, b, time, worldW) {
    ctx.save();
    const cx = b.x + b.w / 2; const cy = b.y + b.h / 2;
    const bob = Math.sin(time * 0.06) * 4;

    if (b.kind === 'eclipse') {
      // 终极 BOSS 星蚀魔君：暗金日蚀光环 + 紫金核心 + 激光预警/扫射
      if (b.beamState === 'warn') {
        ctx.strokeStyle = 'rgba(255, 80, 120, 0.85)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
        ctx.beginPath(); ctx.moveTo(0, b.beamY); ctx.lineTo(worldW, b.beamY); ctx.stroke();
        ctx.setLineDash([]);
      } else if (b.beamState === 'fire') {
        ctx.fillStyle = 'rgba(240, 101, 149, 0.85)';
        ctx.fillRect(0, b.beamY - 16, worldW, 32);
        ctx.fillStyle = '#fff5f7';
        ctx.fillRect(0, b.beamY - 6, worldW, 12);
      }

      const g = ctx.createRadialGradient(cx, cy + bob, 16, cx, cy + bob, 95);
      g.addColorStop(0, 'rgba(240, 101, 149, 0.65)');
      g.addColorStop(0.55, 'rgba(121, 80, 242, 0.35)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy + bob, 95, 0, Math.PI * 2); ctx.fill();

      // 旋转暗金星环
      ctx.save();
      ctx.translate(cx, cy + bob);
      ctx.rotate(time * 0.03);
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 4;
      ctx.strokeRect(-48, -48, 96, 96);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = '#da77f2'; ctx.lineWidth = 3;
      ctx.strokeRect(-48, -48, 96, 96);
      ctx.restore();

      ctx.beginPath(); ctx.arc(cx, cy + bob, 44, 0, Math.PI * 2);
      ctx.fillStyle = b.hurtTimer > 0 ? '#ffffff' : '#1a102e'; ctx.fill();
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 4; ctx.stroke();

      // 发光魔君之眼
      ctx.fillStyle = b.phase === 3 ? '#ff4d6d' : '#ffd43b';
      ctx.beginPath(); ctx.arc(cx, cy + bob, 16 + Math.sin(time * 0.15) * 3, 0, Math.PI * 2); ctx.fill();
    } else {
      const img = Assets.imgs.boss;
      if (img && img.complete && img.naturalWidth > 0) {
        if (b.hurtTimer > 0) ctx.globalAlpha = 0.7;
        ctx.drawImage(img, b.x - 20, b.y + bob - 18, b.w + 40, b.h + 26);
        ctx.globalAlpha = 1;
      } else {
        this.roundRect(ctx, b.x, b.y + bob, b.w, b.h, 24);
        ctx.fillStyle = '#4a5d5e'; ctx.fill();
      }
    }

    if (b.shielded) {
      ctx.strokeStyle = '#74c0fc'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx, cy + bob, 92, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(116, 192, 252, 0.14)'; ctx.fill();
    }
    ctx.restore();
  },

  drawHUD(ctx, world) {
    this.roundRect(ctx, 18, 12, CFG.W - 36, 44, 14);
    ctx.fillStyle = 'rgba(14, 22, 36, 0.8)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 178, 0.35)'; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left'; ctx.font = 'bold 14px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#ff8fa3';
    const rName = Save.data.redName || '小红';
    const bName = Save.data.blueName || '小蓝';
    const rSh = world.red.shield > 0 ? `🛡️${world.red.shield}` : '';
    const rSkill = world.red.skillCd <= 0 ? 'G✓' : `G:${Math.ceil(world.red.skillCd / 60)}s`;
    ctx.fillText(`🔴 ${rName} ${'❤'.repeat(world.red.hp)}${'♡'.repeat(world.red.maxHp - world.red.hp)}${rSh} [${rSkill}]`, 32, 34);

    ctx.textAlign = 'center'; ctx.fillStyle = '#fff3bf';
    const diffTag = Save.isNightmare() ? ' 🔥噩梦' : (Save.isAssist() ? ' 🌸护航' : '');
    const ultTag = world.ultimate >= 100 ? ' | ✨空格大招!' : ` | 能量${world.ultimate}%`;
    if (world.mode === 'tower') {
      const buffsTxt = Object.entries(world.buffs).map(([id, lv]) => {
        const b = TOWER_BUFFS.find((x) => x.id === id);
        return b ? `${b.icon}${lv > 1 ? lv : ''}` : '';
      }).join(' ');
      ctx.fillText(`${world.level.name}${diffTag} | 余怪 ${world.enemies.length + (world.boss && !world.boss.dead ? 1 : 0)}${ultTag} ${buffsTxt}`, CFG.W / 2, 34);
    } else {
      const sec = Math.floor(world.elapsedFrames / 60);
      const st = world.collectedStarCount();
      ctx.fillText(`${world.level.name}${diffTag} | ${'⭐'.repeat(st)}${'☆'.repeat(3 - st)} | ⏱${sec}s${ultTag}`, CFG.W / 2, 34);
    }

    ctx.textAlign = 'right'; ctx.fillStyle = '#74c0fc';
    const bSh = world.blue.shield > 0 ? `🛡️${world.blue.shield} ` : '';
    const bSkill = world.blue.skillCd <= 0 ? '.✓' : `.:${Math.ceil(world.blue.skillCd / 60)}s`;
    ctx.fillText(`[${bSkill}] ${bSh}${'❤'.repeat(world.blue.hp)}${'♡'.repeat(world.blue.maxHp - world.blue.hp)} ${bName} 🔵`, CFG.W - 32, 34);

    if (world.bannerTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, world.bannerTimer / 25);
      this.roundRect(ctx, CFG.W / 2 - 350, 72, 700, 42, 12);
      ctx.fillStyle = 'rgba(14, 22, 36, 0.86)'; ctx.fill();
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#fff9db'; ctx.font = 'bold 14.5px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center'; ctx.fillText(world.bannerText, CFG.W / 2, 93);
      ctx.restore();
    }

    if (world.boss && !world.boss.dead) {
      const bw = 540; const bx = CFG.W / 2 - bw / 2; const by = CFG.H - 42;
      this.roundRect(ctx, bx, by, bw, 24, 10);
      ctx.fillStyle = 'rgba(14, 22, 36, 0.85)'; ctx.fill();
      this.roundRect(ctx, bx + 3, by + 3, (bw - 6) * Math.max(0, world.boss.hp / world.boss.maxHp), 18, 7);
      ctx.fillStyle = world.boss.shielded ? '#74c0fc' : (world.boss.kind === 'eclipse' ? '#da77f2' : '#ff6b81'); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
      const pTag = world.boss.phase ? ` [阶段${world.boss.phase}]` : '';
      ctx.fillText(`${world.boss.name}${pTag}${world.boss.shielded ? ' [星盾]' : ''}  ${world.boss.hp}/${world.boss.maxHp}`, CFG.W / 2, by + 12);
    }
    // 电影感双人互动剧情对话框（覆盖在画面底部）
    if (typeof Story !== 'undefined' && Story.active && Story.lines[Story.idx]) {
      this.drawStoryDialog(ctx);
    }
  },

  drawStoryDialog(ctx) {
    const line = Story.lines[Story.idx];
    const shown = line.text.slice(0, Story.charCount);
    const isRed = line.who === 'red';
    const img = Assets.imgs[line.who];

    ctx.save();
    // 底部柔和暗场衬托
    const g = ctx.createLinearGradient(0, CFG.H - 220, 0, CFG.H);
    g.addColorStop(0, 'rgba(10, 14, 26, 0)');
    g.addColorStop(1, 'rgba(10, 14, 26, 0.88)');
    ctx.fillStyle = g; ctx.fillRect(0, CFG.H - 220, CFG.W, 220);

    const bx = 130; const by = CFG.H - 162; const bw = CFG.W - 260; const bh = 132;
    this.roundRect(ctx, bx, by, bw, bh, 18);
    ctx.fillStyle = 'rgba(18, 26, 46, 0.94)'; ctx.fill();
    ctx.strokeStyle = isRed ? '#ff8fa3' : '#74c0fc'; ctx.lineWidth = 2.8; ctx.stroke();

    // 说话者高清立绘头像框
    const px = isRed ? bx + 22 : bx + bw - 118;
    this.roundRect(ctx, px, by + 14, 96, 104, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'; ctx.fill();
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, px + 10, by + 18, 76, 94);
    }

    const tx = isRed ? bx + 138 : bx + 32;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = isRed ? '#ff8fa3' : '#74c0fc';
    ctx.font = 'bold 19px "Microsoft YaHei", sans-serif';
    ctx.fillText(line.name, tx, by + 34);

    ctx.fillStyle = '#fff9f0';
    ctx.font = '18px "Microsoft YaHei", sans-serif';
    ctx.fillText(shown, tx, by + 74);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#adb5bd'; ctx.font = '12.5px "Microsoft YaHei", sans-serif';
    ctx.fillText(`(${Story.idx + 1}/${Story.lines.length})  按 空格/回车/点击 继续  ·  Esc 跳过`, bx + bw - 22, by + bh - 18);
    ctx.restore();
  },

  drawBuffSelect(ctx, world) {
    this.drawWorld(ctx, world);
    this.buffButtons = [];
    ctx.fillStyle = 'rgba(10, 14, 26, 0.82)'; ctx.fillRect(0, 0, CFG.W, CFG.H);

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd43b'; ctx.font = 'bold 34px "Microsoft YaHei", sans-serif';
    ctx.fillText(`✨ 星塔第 ${world.towerFloor} 层突破！选择一项双人祝福 ✨`, CFG.W / 2, 118);
    ctx.fillStyle = '#ced4da'; ctx.font = '15px "Microsoft YaHei", sans-serif';
    ctx.fillText('点击卡片或按数字键 1 / 2 / 3 领取，立即迈向下一层！', CFG.W / 2, 160);

    world.buffChoices.forEach((b, i) => {
      const w = 270; const h = 250;
      const x = (CFG.W - (w * 3 + 50)) / 2 + i * (w + 25);
      const y = 205;
      this.buffButtons.push({ index: i, x, y, w, h });
      this.roundRect(ctx, x, y, w, h, 18);
      ctx.fillStyle = 'rgba(24, 32, 54, 0.95)'; ctx.fill();
      ctx.strokeStyle = b.color; ctx.lineWidth = 3; ctx.stroke();

      ctx.font = '48px "Microsoft YaHei", sans-serif'; ctx.fillText(b.icon, x + w / 2, y + 66);
      ctx.fillStyle = b.color; ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
      ctx.fillText(`[${i + 1}] ${b.name}`, x + w / 2, y + 124);
      const lv = world.getBuff(b.id);
      if (lv > 0) {
        ctx.fillStyle = '#ffd43b'; ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
        ctx.fillText(`当前 Lv.${lv} → Lv.${lv + 1}`, x + w / 2, y + 154);
      }
      ctx.fillStyle = '#e9ecef'; ctx.font = '14px "Microsoft YaHei", sans-serif';
      ctx.fillText(b.desc, x + w / 2, y + 196);
    });
  },

  drawTowerOver(ctx, world) {
    this.drawWorld(ctx, world);
    ctx.fillStyle = 'rgba(10, 14, 26, 0.8)'; ctx.fillRect(0, 0, CFG.W, CFG.H);
    this.roundRect(ctx, CFG.W / 2 - 260, 165, 520, 290, 22);
    ctx.fillStyle = 'rgba(20, 28, 48, 0.94)'; ctx.fill();
    ctx.strokeStyle = '#da77f2'; ctx.lineWidth = 3; ctx.stroke();

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#da77f2'; ctx.font = 'bold 34px "Microsoft YaHei", sans-serif';
    ctx.fillText('♾️ 无尽星塔挑战结束', CFG.W / 2, 222);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
    ctx.fillText(`本次抵达：第 ${world.towerFloor} 层   ·   历史最高：第 ${Save.data.towerBestFloor} 层`, CFG.W / 2, 286);
    ctx.fillStyle = '#ffd43b'; ctx.font = '18px "Microsoft YaHei", sans-serif';
    ctx.fillText(`共击退 ${world.towerKills} 只暗影魔物`, CFG.W / 2, 330);
    ctx.fillStyle = '#63e6be'; ctx.font = 'bold 17px "Microsoft YaHei", sans-serif';
    ctx.fillText('按 空格 / 回车 或点击返回主封面', CFG.W / 2, 402);
  },

  drawPause(ctx, world) {
    this.drawWorld(ctx, world);
    this.pauseButtons = [];
    ctx.fillStyle = 'rgba(10, 14, 26, 0.76)'; ctx.fillRect(0, 0, CFG.W, CFG.H);

    this.roundRect(ctx, CFG.W / 2 - 210, 95, 420, 445, 22);
    ctx.fillStyle = 'rgba(18, 26, 44, 0.94)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.75)'; ctx.lineWidth = 2.5; ctx.stroke();

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3bf'; ctx.font = 'bold 30px "Microsoft YaHei", sans-serif';
    ctx.fillText('⏸ 冒险暂停', CFG.W / 2, 142);

    const diffLabel = Save.isNightmare()
      ? '🔥 难度：噩梦挑战（3血·怪加速，点击切换）'
      : (Save.isAssist() ? '🌸 难度：温柔护航（免伤，点击切换）' : '⚔️ 难度：标准平衡（点击切噩梦/护航）');
    const diffBg = Save.isNightmare() ? '#8a1c30' : (Save.isAssist() ? '#a61e4d' : '#343a40');
    const btns = [
      { id: 'resume', label: '▶ 继续星光旅程 (Esc)', bg: '#2b8a3e', border: '#8ce99a' },
      { id: 'difficulty', label: diffLabel, bg: diffBg, border: '#ffd43b' },
      { id: 'checkpoint', label: '✨ 回到当前星光检查点', bg: '#1c7ed6', border: '#74c0fc' },
      { id: 'restart', label: world.mode === 'tower' ? '🔄 重新挑战星塔第 1 层' : '🔄 重新开始本章节', bg: '#5f3dc4', border: '#b197fc' },
      { id: 'bgm', label: AudioFX.bgmMuted ? '🔇 背景音乐：已关（点击开启）' : '🔊 背景音乐：已开（点击关闭）', bg: '#343a40', border: '#adb5bd' },
      { id: 'title', label: '🏠 返回主封面', bg: '#c92a49', border: '#ff8fa3' },
    ];
    btns.forEach((b, i) => {
      const bx = CFG.W / 2 - 165; const by = 178 + i * 56;
      this.roundRect(ctx, bx, by, 330, 44, 14);
      ctx.fillStyle = b.bg; ctx.fill();
      ctx.strokeStyle = b.border; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
      ctx.fillText(b.label, CFG.W / 2, by + 22);
      this.pauseButtons.push({ id: b.id, x: bx, y: by, w: 330, h: 44 });
    });
  },

  drawClear(ctx, world) {
    this.drawWorld(ctx, world);
    this.clearButtons = [];
    ctx.fillStyle = 'rgba(10, 14, 26, 0.74)'; ctx.fillRect(0, 0, CFG.W, CFG.H);

    this.roundRect(ctx, CFG.W / 2 - 260, 155, 520, 315, 22);
    ctx.fillStyle = 'rgba(20, 30, 48, 0.94)'; ctx.fill();
    ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 3; ctx.stroke();

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd43b'; ctx.font = 'bold 34px "Microsoft YaHei", sans-serif';
    ctx.fillText('✨ 章节通关！ ✨', CFG.W / 2, 208);

    const st = world.collectedStarCount();
    const sec = Math.round(world.elapsedFrames / 60);
    const rkCol = world.lastRank === 'S' ? '#ffd43b' : (world.lastRank === 'A' ? '#74c0fc' : '#69db7c');
    ctx.font = '32px "Microsoft YaHei", sans-serif';
    ctx.fillText('⭐'.repeat(st) + '☆'.repeat(3 - st), CFG.W / 2, 260);

    ctx.fillStyle = rkCol; ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
    ctx.fillText(`本关评级：${world.lastRank} 级`, CFG.W / 2, 308);
    ctx.fillStyle = '#e9ecef'; ctx.font = '15px "Microsoft YaHei", sans-serif';
    ctx.fillText(`用时 ${sec} 秒  ·  重来 ${world.deaths} 次  ·  进度已自动保存`, CFG.W / 2, 348);

    const bx = CFG.W / 2 - 140; const by = 392;
    this.roundRect(ctx, bx, by, 280, 48, 24);
    ctx.fillStyle = '#ff6b81'; ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px "Microsoft YaHei", sans-serif';
    ctx.fillText('继续下一章 (空格/回车)', CFG.W / 2, by + 24);
    this.clearButtons.push({ id: 'next', x: bx, y: by, w: 280, h: 48 });
  },

  drawEnding(ctx) {
    const cover = Assets.imgs.cover;
    if (cover && cover.complete && cover.naturalWidth > 0) ctx.drawImage(cover, 0, 0, CFG.W, CFG.H);
    ctx.fillStyle = 'rgba(12, 16, 30, 0.7)'; ctx.fillRect(0, 0, CFG.W, CFG.H);

    this.roundRect(ctx, CFG.W / 2 - 340, 145, 680, 320, 24);
    ctx.fillStyle = 'rgba(18, 26, 44, 0.9)'; ctx.fill();
    ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 3; ctx.stroke();

    const totalStars = Save.data.stars.reduce((a, b) => a + b, 0);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd43b'; ctx.font = 'bold 40px "Microsoft YaHei", sans-serif';
    ctx.fillText('✨ 感谢陪伴 · 全 10 章通关 ✨', CFG.W / 2, 220);
    ctx.fillStyle = '#ffccd5'; ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
    ctx.fillText(Save.data.endingMsg || '愿我们像星光森林里的骑士与法师一样，永远并肩同行 ❤', CFG.W / 2, 290);
    ctx.fillStyle = '#74c0fc'; ctx.font = '18px "Microsoft YaHei", sans-serif';
    ctx.fillText(`全章共收集星辰碎片：⭐ ${totalStars} / 30   ·   无尽星塔最高：${Save.data.towerBestFloor} 层`, CFG.W / 2, 348);
    ctx.fillStyle = '#ced4da'; ctx.font = '15px "Microsoft YaHei", sans-serif';
    ctx.fillText('按 空格 / 回车 或点击返回主封面（可继续挑战无尽星塔！）', CFG.W / 2, 412);
  },
};
