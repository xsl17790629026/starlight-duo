// 10 章节进度、星辰碎片、S/A/B 评级、速通时间、无尽星塔最高层与自定义告白寄语存档

const Save = {
  KEY: 'starlight_duo_save_v3',
  data: null,

  defaultData() {
    return {
      unlockedChapter: 0, // 0..9
      stars: Array(10).fill(0),
      ranks: Array(10).fill(''), // 'S' | 'A' | 'B'
      bestTimes: Array(10).fill(0), // 秒
      towerBestFloor: 0,
      clearedAll: false,
      difficulty: 'normal', // 'normal' | 'assist' | 'nightmare'
      redName: '小红',
      blueName: '小蓝',
      endingMsg: '愿我们像星光森林里的骑士与法师一样，永远并肩同行 ❤',
    };
  },

  load() {
    this.data = this.defaultData();
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(this.KEY)
          || localStorage.getItem('starlight_duo_save_v2')
          || localStorage.getItem('starlight_duo_save_v1');
        if (raw) {
          const p = JSON.parse(raw);
          const stars = Array(10).fill(0);
          const ranks = Array(10).fill('');
          const bestTimes = Array(10).fill(0);
          if (Array.isArray(p.stars)) for (let i = 0; i < Math.min(10, p.stars.length); i++) stars[i] = p.stars[i] || 0;
          if (Array.isArray(p.ranks)) for (let i = 0; i < Math.min(10, p.ranks.length); i++) ranks[i] = p.ranks[i] || '';
          if (Array.isArray(p.bestTimes)) for (let i = 0; i < Math.min(10, p.bestTimes.length); i++) bestTimes[i] = p.bestTimes[i] || 0;
          const difficulty = p.difficulty || (p.assistMode ? 'assist' : 'normal');
          this.data = { ...this.data, ...p, stars, ranks, bestTimes, difficulty };
        }
      }
    } catch (e) {
      // 忽略异常
    }
    return this.data;
  },

  persist() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this.KEY, JSON.stringify(this.data));
      }
    } catch (e) {
      // 忽略
    }
  },

  setEndingMessage(msg) {
    if (msg && msg.trim()) {
      this.data.endingMsg = msg.trim().slice(0, 60);
      this.persist();
      return true;
    }
    return false;
  },

  setNames(rName, bName) {
    if (rName && rName.trim()) this.data.redName = rName.trim().slice(0, 8);
    if (bName && bName.trim()) this.data.blueName = bName.trim().slice(0, 8);
    this.persist();
  },

  cycleDifficulty() {
    const order = ['normal', 'nightmare', 'assist'];
    const idx = order.indexOf(this.data.difficulty);
    this.data.difficulty = order[(idx + 1) % order.length];
    this.persist();
    return this.data.difficulty;
  },

  isAssist() { return this.data && this.data.difficulty === 'assist'; },
  isNightmare() { return this.data && this.data.difficulty === 'nightmare'; },

  recordClear(chapterIdx, collectedStars, rank, sec) {
    if (collectedStars > this.data.stars[chapterIdx]) this.data.stars[chapterIdx] = collectedStars;
    const rankOrder = { '': 0, B: 1, A: 2, S: 3 };
    if ((rankOrder[rank] || 0) > (rankOrder[this.data.ranks[chapterIdx]] || 0)) {
      this.data.ranks[chapterIdx] = rank;
    }
    if (sec > 0 && (this.data.bestTimes[chapterIdx] === 0 || sec < this.data.bestTimes[chapterIdx])) {
      this.data.bestTimes[chapterIdx] = sec;
    }
    if (chapterIdx + 1 > this.data.unlockedChapter && chapterIdx + 1 < 10) {
      this.data.unlockedChapter = chapterIdx + 1;
    }
    if (chapterIdx === 9) this.data.clearedAll = true;
    this.persist();
  },

  recordTowerFloor(floor) {
    if (floor > this.data.towerBestFloor) {
      this.data.towerBestFloor = floor;
      this.persist();
    }
  },
};
