// 全 10 章双人温馨互动剧情脚本（支持 {R} / {B} 自动替换专属昵称）

const CHAPTER_STORIES = [
  // 第 1 章：暮光林径
  [
    { who: 'blue', text: '{R}，快看！传说中的星光森林就在前面，萤火虫都在发光呢！' },
    { who: 'red', text: '别怕，前面的红色荆棘交给我用剑斩开，高处的水晶就拜托你啦 {B}！' },
    { who: 'blue', text: '嘻嘻，要是我跳不过去，就偷偷按 . 瞬移到你身边蹭顺风车哦～' },
  ],
  // 第 2 章：浮空遗迹
  [
    { who: 'red', text: '哇，这些石头居然飘在半空中！下面全是云雾，踩稳别掉下去。' },
    { who: 'blue', text: '前面有两块共鸣石，需要我们俩一上一下同时踩亮才行！' },
    { who: 'red', text: '小意思！踩我头顶叠罗汉，或者踩那个会发光的弹跳蘑菇，冲鸭！' },
  ],
  // 第 3 章：星河裂谷
  [
    { who: 'blue', text: '裂谷把路分成了上下两层……看来这关要兵分两路互相开路了。' },
    { who: 'red', text: '我在下层推石块帮你开上层的门，你在上层点水晶放我过去！' },
    { who: 'blue', text: '就算暂时走在不同高度，星光丝带也会把我们连在一起的 ❤' },
  ],
  // 第 4 章：星泉回廊
  [
    { who: 'red', text: '空气里有点紧张的气息……前面的暗影射手会吐紫弹，我用剑气帮你劈掉！' },
    { who: 'blue', text: '还有一闪一闪的红线激光！看准红线停下来的时候再冲刺过去！' },
  ],
  // 第 5 章：双子高塔
  [
    { who: 'blue', text: '再往上爬就是古神殿了，高塔上的星星好像伸手就能摘到。' },
    { who: 'red', text: '走吧 {B}，这关把咱们学过的配合全用上，一起登顶！' },
  ],
  // 第 6 章：森林守卫（中章 BOSS）
  [
    { who: 'red', text: '地面在震动！是长满鲜花的远古森林石像守卫醒过来了！' },
    { who: 'blue', text: '它身上亮起蓝色星盾时刀剑砍不动，交给我用星光球破盾，破盾后我们一起集火！' },
  ],
  // 第 7 章：碎石断崖
  [
    { who: 'blue', text: '呀！这些裂开的古石台踩上去会晃，感觉不到一秒就会塌掉！' },
    { who: 'red', text: '千万别犹豫，踩上去立刻起跳！借着弹跳星光蘑菇一口气飞过去！' },
  ],
  // 第 8 章：星光雷域
  [
    { who: 'red', text: '整条走廊全是交替开关的激光阵，这下真考验咱们俩的节奏感了。' },
    { who: 'blue', text: '深呼吸～跟着红线闪烁的节拍一步步来，我在你身后随时支援你！' },
  ],
  // 第 9 章：深渊圣径
  [
    { who: 'blue', text: '穿过这条深渊圣径就是星蚀王座了……一路走来，感觉我们越来越有默契了呢。' },
    { who: 'red', text: '那当然！不管是碎石台还是激光阵，只要和你一起，就没有过不去的关！' },
  ],
  // 第 10 章：星蚀王座（最终 BOSS）
  [
    { who: 'red', text: '终于见到幕后黑手「星蚀魔君」了！小心它半血后的全屏激光扫射！' },
    { who: 'blue', text: '能量攒满记得按空格放「双人星光爆裂」清空弹幕！{R}，最后一战，并肩上吧 ❤' },
  ],
];

const Story = {
  active: false,
  lines: [],
  idx: 0,
  charCount: 0,
  tick: 0,

  start(chapterIdx) {
    const raw = CHAPTER_STORIES[chapterIdx];
    if (!raw || raw.length === 0) { this.active = false; return; }
    const rName = Save.data.redName || '小红';
    const bName = Save.data.blueName || '小蓝';
    this.lines = raw.map((l) => ({
      who: l.who,
      name: l.who === 'red' ? rName : bName,
      text: l.text.replace(/\{R\}/g, rName).replace(/\{B\}/g, bName),
    }));
    this.idx = 0;
    this.charCount = 0;
    this.tick = 0;
    this.active = true;
  },

  advance() {
    if (!this.active) return;
    const cur = this.lines[this.idx];
    if (this.charCount < cur.text.length) {
      this.charCount = cur.text.length;
      return;
    }
    this.idx += 1;
    this.charCount = 0;
    if (this.idx >= this.lines.length) {
      this.active = false;
    } else {
      AudioFX.play('talk');
    }
  },

  skip() {
    this.active = false;
  },

  update() {
    if (!this.active) return;
    this.tick += 1;
    const cur = this.lines[this.idx];
    if (this.charCount < cur.text.length && this.tick % 2 === 0) {
      this.charCount += 1;
      if (this.charCount % 4 === 0) AudioFX.play('talk');
    }
  },
};
