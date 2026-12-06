// 6 章节进度、星辰碎片收集与自定义专属告白寄语自动存档（localStorage）

const Save = {
  KEY: 'starlight_duo_save_v2',
  data: null,

  defaultData() {
    return {
      unlockedChapter: 0, // 0..5
      stars: [0, 0, 0, 0, 0, 0], // 每章最高收集星辰碎片数 (0..3)
      clearedAll: false,
      assistMode: false, // 温柔护航模式：受伤不掉血
      endingMsg: '愿我们像星光森林里的骑士与法师一样，永远并肩同行 ❤',
    };
  },

  load() {
    this.data = this.defaultData();
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(this.KEY) || localStorage.getItem('starlight_duo_save_v1');
        if (raw) {
          const p = JSON.parse(raw);
          const stars = [0, 0, 0, 0, 0, 0];
          if (Array.isArray(p.stars)) {
            for (let i = 0; i < Math.min(6, p.stars.length); i++) stars[i] = p.stars[i] || 0;
          }
          this.data = {
            ...this.data,
            ...p,
            stars,
          };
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

  toggleAssistMode() {
    this.data.assistMode = !this.data.assistMode;
    this.persist();
  },

  recordClear(chapterIdx, collectedStars) {
    if (collectedStars > this.data.stars[chapterIdx]) {
      this.data.stars[chapterIdx] = collectedStars;
    }
    if (chapterIdx + 1 > this.data.unlockedChapter && chapterIdx + 1 < 6) {
      this.data.unlockedChapter = chapterIdx + 1;
    }
    if (chapterIdx === 5) {
      this.data.clearedAll = true;
    }
    this.persist();
  },
};
