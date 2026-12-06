// 电影级手绘奇幻渲染器：高清封面/视差森林背景、透明主角弹性动画、星光丝带、光影粒子

const Render = {
  titleButtons: [],
  clearButtons: [],
  pauseButtons: [],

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

    // 1. 全屏高清手绘封面图（带缓慢电影感呼吸推拉镜头）
    const cover = Assets.imgs.cover;
    if (cover && cover.complete && cover.naturalWidth > 0) {
      const zoom = 1.03 + Math.sin(time * 0.008) * 0.025;
      const dw = W * zoom; const dh = H * zoom;
      ctx.drawImage(cover, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#141b2d';
      ctx.fillRect(0, 0, W, H);
    }

    // 上下电影暗角渐变，保证标题和按钮极度清晰高级
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(10, 14, 26, 0.55)');
    grad.addColorStop(0.4, 'rgba(10, 14, 26, 0.12)');
    grad.addColorStop(0.72, 'rgba(10, 14, 26, 0.52)');
    grad.addColorStop(1, 'rgba(10, 14, 26, 0.88)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 飘浮暖金萤火虫
    for (let i = 0; i < 26; i++) {
      const fx = ((i * 97 + Math.sin(time * 0.015 + i) * 32) % W + W) % W;
      const fy = ((i * 61 - time * (0.28 + (i % 3) * 0.12)) % H + H) % H;
      const a = 0.4 + 0.5 * Math.sin(time * 0.08 + i);
      ctx.fillStyle = `rgba(255, 232, 163, ${a})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2 + (i % 2.5), 0, Math.PI * 2); ctx.fill();
    }

    // 2. 典雅金色主标题
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 64px "Microsoft YaHei", serif';
    ctx.fillStyle = 'rgba(8, 12, 22, 0.65)';
    ctx.fillText('星 光 森 语', W / 2 + 3, 108);
    const tg = ctx.createLinearGradient(0, 65, 0, 138);
    tg.addColorStop(0, '#fff9db');
    tg.addColorStop(0.55, '#ffd43b');
    tg.addColorStop(1, '#ff922b');
    ctx.fillStyle = tg;
    ctx.fillText('星 光 森 语', W / 2, 104);

    ctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
    ctx.fillText('S T A R L I G H T   D U O   ·   双 人 合 作 奇 幻 冒 险', W / 2, 152);

    // 3. 6 大章节 3×2 精致卡片网格（显示每章星辰碎片收集度）
    const cardW = 248; const cardH = 56; const gapX = 16; const gapY = 12;
    const startX = (W - (cardW * 3 + gapX * 2)) / 2;
    const startY = 358;
    LEVELS.forEach((lv, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const unlocked = idx <= Save.data.unlockedChapter;
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);
      this.roundRect(ctx, x, y, cardW, cardH, 12);
      ctx.fillStyle = unlocked ? 'rgba(20, 30, 48, 0.84)' : 'rgba(15, 20, 32, 0.65)';
      ctx.fill();
      ctx.strokeStyle = unlocked ? (lv.isBossLevel ? '#ff6b81' : 'rgba(255, 212, 59, 0.68)') : 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 2; ctx.stroke();

      ctx.fillStyle = unlocked ? '#fff3bf' : '#868e96';
      ctx.font = 'bold 13.5px "Microsoft YaHei", sans-serif';
      ctx.fillText(unlocked ? lv.name : `🔒 第${idx + 1}章（未解锁）`, x + cardW / 2, y + 20);

      const st = Save.data.stars[idx] || 0;
      ctx.fillStyle = unlocked ? '#ffd43b' : '#495057';
      ctx.font = '13px "Microsoft YaHei", sans-serif';
      ctx.fillText(unlocked ? ('⭐'.repeat(st) + '☆'.repeat(3 - st)) : '完成上一章解锁', x + cardW / 2, y + 40);

      if (unlocked) {
        this.titleButtons.push({ id: 'chapter', index: idx, x, y, w: cardW, h: cardH });
      }
    });

    // 4. 主开始按钮 + 右侧定制通关寄语按钮
    const bx = W / 2 - 220; const by = 496;
    this.roundRect(ctx, bx, by, 280, 50, 25);
    const bg = ctx.createLinearGradient(bx, by, bx + 280, by);
    bg.addColorStop(0, '#ff6b81'); bg.addColorStop(1, '#ff922b');
    ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = '#fff3bf'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
    const nextCh = Save.data.unlockedChapter;
    ctx.fillText(nextCh > 0 ? `▶ 继续第 ${nextCh + 1} 章冒险` : '✨ 开始双人星光之旅', bx + 140, by + 25);
    this.titleButtons.push({ id: 'start', index: nextCh, x: bx, y: by, w: 280, h: 50 });

    const mx = W / 2 + 78; const my = 496;
    this.roundRect(ctx, mx, my, 178, 50, 25);
    ctx.fillStyle = 'rgba(28, 38, 62, 0.88)'; ctx.fill();
    ctx.strokeStyle = '#ff9ebb'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffccd5'; ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
    ctx.fillText('💌 定制通关寄语', mx + 89, my + 25);
    this.titleButtons.push({ id: 'editMsg', x: mx, y: my, w: 178, h: 50 });

    // 底部极简操作提示（若接入了手柄自动提示）
    ctx.fillStyle = 'rgba(233, 236, 239, 0.8)';
    ctx.font = '13px "Microsoft YaHei", sans-serif';
    const padHint = Input.connectedPads > 0 ? `  |  🎮 已连接 ${Input.connectedPads} 个手柄` : '  |  🎮 支持手柄即插即用';
    ctx.fillText(`🔴 小红：A/D·W跳·F斩·G冲刺   |   🔵 小蓝：←/→·↑二段跳·/光球·.瞬移${padHint}`, W / 2, 588);
  },

  drawWorld(ctx, world) {
    const W = CFG.W; const H = CFG.H;
    ctx.save();
    if (world.shake > 0) {
      ctx.translate((Math.random() - 0.5) * world.shake * 1.5, (Math.random() - 0.5) * world.shake * 1.5);
    }

    // 1. 高清视差滚动森林背景
    const forest = Assets.imgs.forest;
    if (forest && forest.complete && forest.naturalWidth > 0) {
      const parallax = -(world.camX * 0.25) % W;
      ctx.drawImage(forest, parallax, 0, W, H);
      ctx.drawImage(forest, parallax + W, 0, W, H);
    } else {
      ctx.fillStyle = '#132030';
      ctx.fillRect(0, 0, W, H);
    }

    // 轻微压暗背景提升前景清晰度 + 温暖阳光斜光柱
    ctx.fillStyle = 'rgba(10, 18, 28, 0.28)';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    const rayG = ctx.createLinearGradient(180, 0, 480, H);
    rayG.addColorStop(0, 'rgba(255, 224, 150, 0.14)');
    rayG.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = rayG;
    ctx.beginPath(); ctx.moveTo(120, 0); ctx.lineTo(320, 0); ctx.lineTo(580, H); ctx.lineTo(310, H); ctx.closePath(); ctx.fill();
    ctx.restore();

    // 进入世界摄像机坐标系
    ctx.save();
    ctx.translate(-Math.round(world.camX), 0);

    // 2. 氛围萤火虫
    for (const f of world.fireflies) {
      const fx = f.x + Math.sin(world.time * 0.02 + f.phase) * 18;
      const fy = f.y + Math.cos(world.time * 0.025 + f.phase) * 12;
      const a = 0.35 + 0.5 * Math.sin(world.time * 0.07 + f.phase);
      ctx.fillStyle = `rgba(180, 245, 235, ${a})`;
      ctx.beginPath(); ctx.arc(fx, fy, f.r, 0, Math.PI * 2); ctx.fill();
    }

    // 3. 手绘风青苔古石平台 & 移动浮空石台
    for (const p of world.platforms) this.drawMossPlatform(ctx, p, false);
    for (const m of world.movingPlatforms) this.drawMossPlatform(ctx, m, true);

    // 4. 星光存档灯柱（检查点）
    if (world.level.checkpoint) {
      const cp = world.level.checkpoint;
      ctx.save();
      ctx.fillStyle = '#495057';
      ctx.fillRect(cp.x - 5, cp.y - 20, 10, 90);
      const lit = world.checkpointLit;
      if (lit) {
        const g = ctx.createRadialGradient(cp.x, cp.y - 26, 4, cp.x, cp.y - 26, 48);
        g.addColorStop(0, 'rgba(255, 212, 59, 0.75)');
        g.addColorStop(1, 'rgba(255, 212, 59, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cp.x, cp.y - 26, 48, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(cp.x, cp.y - 26, 12, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#ffd43b' : '#6c757d'; ctx.fill();
      ctx.strokeStyle = '#fff3bf'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }

    // 5. 终点古神殿星门
    const ex = world.level.exit;
    const unlocked = !ex.lockedUntilBossDead || (world.boss && world.boss.dead);
    ctx.save();
    if (unlocked) {
      const g = ctx.createRadialGradient(ex.x, ex.y + 20, 12, ex.x, ex.y + 20, 90);
      g.addColorStop(0, 'rgba(116, 192, 252, 0.65)');
      g.addColorStop(0.5, 'rgba(255, 212, 59, 0.25)');
      g.addColorStop(1, 'rgba(255, 212, 59, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(ex.x, ex.y + 20, 90, 0, Math.PI * 2); ctx.fill();
    }
    this.roundRect(ctx, ex.x - 38, ex.y - 24, 76, 114, 38);
    ctx.fillStyle = unlocked ? 'rgba(20, 45, 70, 0.85)' : 'rgba(30, 30, 40, 0.75)'; ctx.fill();
    ctx.strokeStyle = unlocked ? '#ffd43b' : '#6c757d'; ctx.lineWidth = 5; ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = unlocked ? '#fff3bf' : '#adb5bd';
    ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
    ctx.fillText(unlocked ? '✨ 双人共进星门' : '🔒 击败守卫开启', ex.x, ex.y - 38);
    ctx.restore();

    // 6. 荆棘墙、重石块、压力板、星光水晶、机关门
    for (const th of world.thorns) {
      if (th.broken) continue;
      ctx.save();
      this.roundRect(ctx, th.x, th.y, th.w, th.h, 8);
      ctx.fillStyle = '#6b1d2f'; ctx.fill();
      ctx.strokeStyle = '#ff6b81'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#ffa8a8'; ctx.font = 'bold 12px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🔥斩', th.x + th.w / 2, th.y + th.h / 2);
      ctx.restore();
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
      const gh = g.h * (1 - g.openProg);
      this.roundRect(ctx, g.x, g.y, g.w, gh, 6);
      ctx.fillStyle = g.color; ctx.fill();
      ctx.strokeStyle = '#fff3bf'; ctx.lineWidth = 2.5; ctx.stroke();
    }

    // 7. 发光星辰碎片
    for (const st of world.stars) {
      if (st.collected) continue;
      const sy = st.y + Math.sin(world.time * 0.1 + st.x) * 6;
      const g = ctx.createRadialGradient(st.x, sy, 2, st.x, sy, 28);
      g.addColorStop(0, 'rgba(255, 212, 59, 0.75)');
      g.addColorStop(1, 'rgba(255, 212, 59, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(st.x, sy, 28, 0, Math.PI * 2); ctx.fill();
      this.drawStarShape(ctx, st.x, sy, 14, '#ffd43b');
    }

    // 8. 星光牵手丝带
    const rCx = world.red.x + world.red.w / 2; const rCy = world.red.y + world.red.h / 2;
    const bCx = world.blue.x + world.blue.w / 2; const bCy = world.blue.y + world.blue.h / 2;
    const d = Math.hypot(rCx - bCx, rCy - bCy);
    if (d <= CFG.TETHER_DIST) {
      ctx.save();
      const grad = ctx.createLinearGradient(rCx, rCy, bCx, bCy);
      grad.addColorStop(0, 'rgba(255, 146, 43, 0.65)');
      grad.addColorStop(0.5, 'rgba(255, 243, 191, 0.85)');
      grad.addColorStop(1, 'rgba(116, 192, 252, 0.65)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(rCx, rCy);
      ctx.quadraticCurveTo((rCx + bCx) / 2, (rCy + bCy) / 2 + Math.sin(world.time * 0.15) * 14, bCx, bCy);
      ctx.stroke();
      ctx.restore();
    }

    // 9. 暗影怪与远古森林石像守卫 BOSS
    for (const e of world.enemies) this.drawEnemy(ctx, e, world.time);
    if (world.boss && !world.boss.dead) this.drawBoss(ctx, world.boss, world.time);

    // 10. 高清手绘双人主角
    this.drawHero(ctx, world.red);
    this.drawHero(ctx, world.blue);

    // 11. 星辰光球、粒子、飘字
    for (const o of world.orbs) {
      const cx = o.x + 7; const cy = o.y + 7;
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#74c0fc'); g.addColorStop(1, 'rgba(116, 192, 252, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill();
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

    ctx.restore(); // 退出世界镜头坐标
    ctx.restore(); // 退出震屏

    // 12. 高级极简玻璃 HUD & BOSS 血条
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

    // 顶部手绘感青苔与荧光草缘
    this.roundRect(ctx, p.x + 2, p.y, p.w - 4, 9, 5);
    ctx.fillStyle = isMoving ? '#3bc9db' : '#40916c'; ctx.fill();
    ctx.fillStyle = isMoving ? '#99e9f2' : '#74c69d';
    ctx.fillRect(p.x + 8, p.y + 1, p.w - 16, 3);
    ctx.restore();
  },

  drawHero(ctx, h) {
    if (h.invuln > 0 && Math.floor(h.invuln / 4) % 2 === 0) return;
    const img = Assets.imgs[h.role];

    // 冲刺残影
    for (const tr of h.trail) {
      ctx.save();
      ctx.globalAlpha = (tr.life / 10) * 0.4;
      if (img && img.complete) ctx.drawImage(img, tr.x - 10, tr.y - 8, 58, 72);
      ctx.restore();
    }

    ctx.save();
    const cx = h.x + h.w / 2;
    const bottomY = h.y + h.h;

    // 柔和脚底光影
    ctx.fillStyle = h.role === 'red' ? 'rgba(255, 146, 43, 0.25)' : 'rgba(116, 192, 252, 0.25)';
    ctx.beginPath(); ctx.ellipse(cx, bottomY - 2, 22, 6, 0, 0, Math.PI * 2); ctx.fill();

    // 弹性缩放 + 走路轻快摇摆
    const tilt = h.onGround && Math.abs(h.vx) > 0.5 ? Math.sin(h.walkPhase) * 0.08 : 0;
    const bob = h.onGround && Math.abs(h.vx) > 0.5 ? Math.abs(Math.sin(h.walkPhase)) * 3 : 0;
    ctx.translate(cx, bottomY - bob);
    ctx.rotate(tilt);

    // 注意朝向：red 原图朝右，blue 原图朝左
    const flip = h.role === 'red' ? (h.facing < 0 ? -1 : 1) : (h.facing > 0 ? -1 : 1);
    ctx.scale(flip * h.scaleX, h.scaleY);

    const drawW = 60; const drawH = 74;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -drawW / 2, -drawH + 4, drawW, drawH);
    } else {
      ctx.fillStyle = h.role === 'red' ? '#ff6b81' : '#4dabf7';
      ctx.fillRect(-18, -54, 36, 54);
    }
    ctx.restore();

    // 小红烈焰剑气弧光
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

    // 情侣可爱表情气泡（Q / ' 触发）
    if (h.emoteTimer > 0 && h.emoteText) {
      ctx.save();
      const bx = h.x + h.w / 2;
      const by = h.y - 34;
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
    const img = Assets.imgs[e.kind];
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.translate(cx, cy + Math.sin(time * 0.14) * 2.5);
      if (e.vx > 0) ctx.scale(-1, 1);
      if (e.hurtTimer > 0) ctx.globalAlpha = 0.65;
      ctx.drawImage(img, -24, -24, 48, 48);
      ctx.restore();
      return;
    }
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 26);
    g.addColorStop(0, e.kind === 'wisp' ? 'rgba(255, 169, 77, 0.5)' : 'rgba(190, 75, 219, 0.5)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 16 + Math.sin(time * 0.14) * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = e.hurtTimer > 0 ? '#ffffff' : (e.kind === 'wisp' ? '#fd7e14' : '#7950f2');
    ctx.fill();
    ctx.strokeStyle = '#1b1828'; ctx.lineWidth = 2.5; ctx.stroke();

    ctx.fillStyle = '#fff3bf';
    ctx.beginPath(); ctx.arc(cx - 5, cy - 2, 3.5, 0, Math.PI * 2); ctx.arc(cx + 5, cy - 2, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  drawBoss(ctx, b, time) {
    ctx.save();
    const cx = b.x + b.w / 2; const cy = b.y + b.h / 2;
    const bob = Math.sin(time * 0.06) * 4;
    const img = Assets.imgs.boss;

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      if (b.hurtTimer > 0) ctx.globalAlpha = 0.7;
      ctx.drawImage(img, b.x - 20, b.y + bob - 18, b.w + 40, b.h + 26);
      ctx.restore();
    } else {
      this.roundRect(ctx, b.x, b.y + bob, b.w, b.h, 24);
      const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      g.addColorStop(0, b.hurtTimer > 0 ? '#ffffff' : '#4a5d5e');
      g.addColorStop(1, '#253136');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#63e6be'; ctx.lineWidth = 4; ctx.stroke();

      this.roundRect(ctx, b.x + 12, b.y + bob - 4, b.w - 24, 18, 9);
      ctx.fillStyle = '#40916c'; ctx.fill();

      ctx.fillStyle = '#63e6be';
      ctx.beginPath(); ctx.arc(cx - 22, b.y + 42 + bob, 9, 0, Math.PI * 2); ctx.arc(cx + 22, b.y + 42 + bob, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = b.hp < b.maxHp * 0.5 ? '#ff6b81' : '#ffd43b';
      ctx.beginPath(); ctx.arc(cx, cy + 16 + bob, 16 + Math.sin(time * 0.12) * 2, 0, Math.PI * 2); ctx.fill();
    }

    // 符文护盾
    if (b.shielded) {
      ctx.strokeStyle = '#74c0fc'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx, cy + bob, 92, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(116, 192, 252, 0.14)'; ctx.fill();
    }

    // 敌方荧光石弹
    for (const pr of b.projectiles) {
      ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
      ctx.fillStyle = '#63e6be'; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  },

  drawHUD(ctx, world) {
    this.roundRect(ctx, 18, 12, CFG.W - 36, 44, 14);
    ctx.fillStyle = 'rgba(14, 22, 36, 0.78)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 178, 0.35)'; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left'; ctx.font = 'bold 14px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#ff8fa3';
    const rSkill = world.red.skillCd <= 0 ? 'G冲刺✓' : `G:${Math.ceil(world.red.skillCd / 60)}s`;
    ctx.fillText(`🔴 小红 ${'❤'.repeat(world.red.hp)}${'♡'.repeat(world.red.maxHp - world.red.hp)}  [${rSkill} · Q表情]`, 32, 34);

    ctx.textAlign = 'center'; ctx.fillStyle = '#fff3bf';
    const st = world.collectedStarCount();
    const assistTag = Save.data.assistMode ? ' 🌸护航' : '';
    ctx.fillText(`${world.level.name}${assistTag}  |  ${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}  |  Esc暂停`, CFG.W / 2, 34);

    ctx.textAlign = 'right'; ctx.fillStyle = '#74c0fc';
    const bSkill = world.blue.skillCd <= 0 ? '.瞬移✓' : `.:${Math.ceil(world.blue.skillCd / 60)}s`;
    ctx.fillText(`[${bSkill} · '表情]  ${'❤'.repeat(world.blue.hp)}${'♡'.repeat(world.blue.maxHp - world.blue.hp)} 小蓝 🔵`, CFG.W - 32, 34);

    if (world.bannerTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, world.bannerTimer / 25);
      this.roundRect(ctx, CFG.W / 2 - 330, 72, 660, 42, 12);
      ctx.fillStyle = 'rgba(14, 22, 36, 0.84)'; ctx.fill();
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#fff9db'; ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center'; ctx.fillText(world.bannerText, CFG.W / 2, 93);
      ctx.restore();
    }

    if (world.boss && !world.boss.dead) {
      const bw = 520; const bx = CFG.W / 2 - bw / 2; const by = CFG.H - 42;
      this.roundRect(ctx, bx, by, bw, 24, 10);
      ctx.fillStyle = 'rgba(14, 22, 36, 0.85)'; ctx.fill();
      this.roundRect(ctx, bx + 3, by + 3, (bw - 6) * Math.max(0, world.boss.hp / world.boss.maxHp), 18, 7);
      ctx.fillStyle = world.boss.shielded ? '#74c0fc' : '#ff6b81'; ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`远古森林石像守卫 ${world.boss.shielded ? '[星盾展开]' : ''}  ${world.boss.hp}/${world.boss.maxHp}`, CFG.W / 2, by + 12);
    }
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

    const btns = [
      { id: 'resume', label: '▶ 继续星光旅程 (Esc)', bg: '#2b8a3e', border: '#8ce99a' },
      { id: 'assist', label: Save.data.assistMode ? '🌸 温柔护航：已开（受伤不扣血）' : '🌸 温柔护航：已关（点击开启）', bg: Save.data.assistMode ? '#a61e4d' : '#343a40', border: '#ff9ebb' },
      { id: 'checkpoint', label: '✨ 回到当前星光检查点', bg: '#1c7ed6', border: '#74c0fc' },
      { id: 'restart', label: '🔄 重新开始本章节', bg: '#5f3dc4', border: '#b197fc' },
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
    ctx.fillStyle = 'rgba(10, 14, 26, 0.72)'; ctx.fillRect(0, 0, CFG.W, CFG.H);

    this.roundRect(ctx, CFG.W / 2 - 250, 175, 500, 270, 22);
    ctx.fillStyle = 'rgba(20, 30, 48, 0.94)'; ctx.fill();
    ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 3; ctx.stroke();

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd43b'; ctx.font = 'bold 34px "Microsoft YaHei", sans-serif';
    ctx.fillText('✨ 章节通关！ ✨', CFG.W / 2, 232);

    const st = world.collectedStarCount();
    ctx.font = '34px "Microsoft YaHei", sans-serif';
    ctx.fillText('⭐'.repeat(st) + '☆'.repeat(3 - st), CFG.W / 2, 290);

    ctx.fillStyle = '#e9ecef'; ctx.font = '16px "Microsoft YaHei", sans-serif';
    ctx.fillText('章节进度与星辰碎片已自动保存', CFG.W / 2, 340);

    const bx = CFG.W / 2 - 140; const by = 376;
    this.roundRect(ctx, bx, by, 280, 48, 24);
    ctx.fillStyle = '#ff6b81'; ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px "Microsoft YaHei", sans-serif';
    ctx.fillText('继续下一章 (空格/回车)', CFG.W / 2, by + 24);
    this.clearButtons.push({ id: 'next', x: bx, y: by, w: 280, h: 48 });
  },

  drawEnding(ctx, time) {
    const cover = Assets.imgs.cover;
    if (cover && cover.complete && cover.naturalWidth > 0) ctx.drawImage(cover, 0, 0, CFG.W, CFG.H);
    ctx.fillStyle = 'rgba(12, 16, 30, 0.68)'; ctx.fillRect(0, 0, CFG.W, CFG.H);

    this.roundRect(ctx, CFG.W / 2 - 330, 150, 660, 310, 24);
    ctx.fillStyle = 'rgba(18, 26, 44, 0.88)'; ctx.fill();
    ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 3; ctx.stroke();

    const totalStars = Save.data.stars.reduce((a, b) => a + b, 0);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd43b'; ctx.font = 'bold 40px "Microsoft YaHei", sans-serif';
    ctx.fillText('✨ 感谢陪伴 · 全 6 章通关 ✨', CFG.W / 2, 225);
    ctx.fillStyle = '#ffccd5'; ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
    ctx.fillText(Save.data.endingMsg || '愿我们像星光森林里的骑士与法师一样，永远并肩同行 ❤', CFG.W / 2, 295);
    ctx.fillStyle = '#74c0fc'; ctx.font = '18px "Microsoft YaHei", sans-serif';
    ctx.fillText(`全章共收集星辰碎片：⭐ ${totalStars} / 18`, CFG.W / 2, 348);
    ctx.fillStyle = '#ced4da'; ctx.font = '15px "Microsoft YaHei", sans-serif';
    ctx.fillText('按 空格 / 回车 或点击返回主封面', CFG.W / 2, 412);
  },
};
