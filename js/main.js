// 主循环与状态机：title / playing / paused / buffSelect / towerOver / clear / ending

const App = {
  canvas: null,
  ctx: null,
  state: 'title',
  time: 0,
  lastTs: 0,
  acc: 0,
  STEP: 1000 / 60,

  init() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    Save.load();
    Input.init(this.canvas);
    const fsBtn = typeof document !== 'undefined' ? document.getElementById('fs-btn') : null;
    if (fsBtn && fsBtn.addEventListener) {
      fsBtn.addEventListener('click', () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
        } else {
          document.exitFullscreen && document.exitFullscreen();
        }
      });
    }
    AudioFX.setBgm('forest');
    Assets.load(() => {
      requestAnimationFrame((ts) => this.loop(ts));
    });
  },

  hit(list, click) {
    return list.find((b) => click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h);
  },

  update() {
    this.time += 1;
    Input.pollGamepads();
    if (Input.wasPressed('KeyM')) AudioFX.muted = !AudioFX.muted;
    if (Input.wasPressed('KeyB')) AudioFX.bgmMuted = !AudioFX.bgmMuted;

    if (this.state === 'title') {
      AudioFX.setBgm('forest');
      for (const c of Input.clicks) {
        const b = this.hit(Render.titleButtons, c);
        if (!b) continue;
        if (b.id === 'editMsg') {
          if (typeof window !== 'undefined' && typeof window.prompt === 'function') {
            const rn = window.prompt('定制小红骑士的专属昵称（例如你的名字，最多8字）：', Save.data.redName);
            const bn = window.prompt('定制小蓝法师的专属昵称（例如她的名字，最多8字）：', Save.data.blueName);
            if (rn !== null || bn !== null) Save.setNames(rn || Save.data.redName, bn || Save.data.blueName);
            const input = window.prompt('输入你想在全章通关时对她说的话（最多60字）：', Save.data.endingMsg);
            if (input !== null) Save.setEndingMessage(input);
          }
          break;
        }
        if (b.id === 'tower') {
          World.startTower();
          this.state = 'playing';
          break;
        }
        World.load(b.index);
        this.state = 'playing';
        break;
      }
      if (this.state === 'title' && Input.anyPressed('Space', 'Enter')) {
        World.load(Save.data.unlockedChapter);
        this.state = 'playing';
      }
    } else if (this.state === 'playing') {
      if (typeof Story !== 'undefined' && Story.active) {
        Story.update();
        if (Input.wasPressed('Escape')) Story.skip();
        else if (Input.anyPressed('Space', 'Enter', 'KeyF', 'Slash') || Input.clicks.length > 0) Story.advance();
      } else if (Input.wasPressed('Escape')) {
        this.state = 'paused';
      } else if (Input.wasPressed('KeyR')) {
        if (World.mode === 'tower') World.startTower();
        else World.load(World.chapterIdx);
      } else {
        World.update();
        if (World.pendingBuffSelect) this.state = 'buffSelect';
        else if (World.towerOver) this.state = 'towerOver';
        else if (World.cleared) this.state = World.chapterIdx + 1 < LEVELS.length ? 'clear' : 'ending';
      }
    } else if (this.state === 'buffSelect') {
      ['Digit1', 'Digit2', 'Digit3'].forEach((k, idx) => {
        if (this.state === 'buffSelect' && Input.wasPressed(k)) {
          if (World.chooseTowerBuff(idx)) this.state = 'playing';
        }
      });
      for (const c of Input.clicks) {
        const b = this.hit(Render.buffButtons, c);
        if (b && World.chooseTowerBuff(b.index)) { this.state = 'playing'; break; }
      }
    } else if (this.state === 'towerOver') {
      if (Input.anyPressed('Space', 'Enter') || Input.clicks.length > 0) this.state = 'title';
    } else if (this.state === 'paused') {
      if (Input.wasPressed('Escape')) this.state = 'playing';
      for (const c of Input.clicks) {
        const b = this.hit(Render.pauseButtons, c);
        if (!b) continue;
        if (b.id === 'resume') { this.state = 'playing'; break; }
        if (b.id === 'difficulty') {
          Save.cycleDifficulty();
          const newMax = Save.isNightmare() ? 3 : 5;
          World.red.maxHp = newMax; World.red.hp = Math.min(World.red.hp, newMax);
          World.blue.maxHp = newMax; World.blue.hp = Math.min(World.blue.hp, newMax);
          break;
        }
        if (b.id === 'checkpoint') { World.respawnAtCheckpoint('已回到星光灯柱！'); this.state = 'playing'; break; }
        if (b.id === 'restart') {
          if (World.mode === 'tower') World.startTower();
          else World.load(World.chapterIdx);
          this.state = 'playing'; break;
        }
        if (b.id === 'bgm') { AudioFX.bgmMuted = !AudioFX.bgmMuted; break; }
        if (b.id === 'title') { this.state = 'title'; break; }
      }
    } else if (this.state === 'clear') {
      let next = Input.anyPressed('Space', 'Enter');
      for (const c of Input.clicks) if (this.hit(Render.clearButtons, c)) next = true;
      if (next) {
        World.load(World.chapterIdx + 1);
        this.state = 'playing';
      }
    } else if (this.state === 'ending') {
      if (Input.anyPressed('Space', 'Enter') || Input.clicks.length > 0) this.state = 'title';
    }

    Input.endFrame();
  },

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CFG.W, CFG.H);
    if (this.state === 'title') Render.drawTitle(ctx, this.time);
    else if (this.state === 'playing') Render.drawWorld(ctx, World);
    else if (this.state === 'buffSelect') Render.drawBuffSelect(ctx, World);
    else if (this.state === 'towerOver') Render.drawTowerOver(ctx, World);
    else if (this.state === 'paused') Render.drawPause(ctx, World);
    else if (this.state === 'clear') Render.drawClear(ctx, World);
    else if (this.state === 'ending') Render.drawEnding(ctx);
  },

  loop(ts) {
    if (!this.lastTs) this.lastTs = ts;
    const dt = Math.min(ts - this.lastTs, 100);
    this.lastTs = ts;
    this.acc += dt;
    while (this.acc >= this.STEP) {
      this.update();
      this.acc -= this.STEP;
    }
    this.render();
    requestAnimationFrame((t) => this.loop(t));
  },
};

window.addEventListener('DOMContentLoaded', () => App.init());
