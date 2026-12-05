export const chapters = [
  {title:'一 · 沉默的灯塔',intro:'种子舰循着新亮的信标驶来，守灯的雾灵却拦住了入口。',enemy:'守灯雾灵',
    hp:7,damage:2,ending:'雾灵退开，灯塔传出一段来自群岛的旧航线。'},
  {title:'二 · 逆流的航线',intro:'观测站发出回声。借助重建的航线，穿过潮汐守卫封锁的水道。',enemy:'潮汐守卫',
    hp:8,damage:3,ending:'潮汐平息，失踪的观测员送回了天穹星环的坐标。'},
  {title:'三 · 星环重启',intro:'星环正在坠落。击退裂隙幻影，让各学科的信标一同为星环供能。',enemy:'裂隙幻影',
    hp:9,damage:4,ending:'星环重新转动，种子舰将修复航线的消息送往每座营地。'},
];

export const chapterCount = atlas => atlas.chapterCount ?? 0;
export function chapterOpen(atlas,chapter,grade,subject) {
  return !!chapters[chapter] && chapter <= chapterCount(atlas) && !!atlas.beacons[grade + '.' + subject];
}

export const missionFor = (atlas,day) => atlas.mission?.day === day ? atlas.mission :
  {day,survey:false,battle:false,claimed:false};
export function logMission(atlas,day,goal) {
  return {...atlas,mission:{...missionFor(atlas,day),[goal]:true}};
}
export function claimMission(atlas,day) {
  const mission = missionFor(atlas,day);
  if (!mission.survey || !mission.battle || mission.claimed) return atlas;
  return {...atlas,crystals:atlas.crystals + 3,mission:{...mission,claimed:true}};
}
export function clearChapter(atlas,chapter,day) {
  const next = logMission(atlas,day,'battle');
  return chapter === chapterCount(atlas) ?
    {...next,chapterCount:chapter + 1,crystals:atlas.crystals + 4,xp:atlas.xp + 4} : next;
}

export class GuardianBattle {
  constructor(chapter) {
    this.chapter = chapter;
    this.hull = 8;
    this.hp = chapter.hp;
    this.stance = 'strike';
    this.charged = false;
    this.message = '';
  }
  get done() { return !this.hull || !this.hp; }
  resolve(correct,turn) {
    const guarding = this.stance === 'guard' && correct;
    const incoming = turn % 2 ? this.chapter.damage : 1;
    const damage = correct && !guarding ? (this.charged ? 5 : 3) : 0;
    if (guarding) this.charged = true;
    if (damage) this.charged = false;
    this.hp = Math.max(0,this.hp - damage);
    const lost = this.hp && !guarding ? incoming : 0;
    this.hull = Math.max(0,this.hull - lost);
    this.message = (damage ? '命中：守卫耐久 −' + damage + '。' : guarding ? '屏障展开。' : '指令未生效。') +
      (lost ? '舰体耐久 −' + lost + '。' : this.hp ? '舰体未受损。' : '守卫停止攻击。');
  }
}
