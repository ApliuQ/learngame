import {gradeLabel,gradeSubjects,loadCurriculum,subjects,validCurriculum} from '../curriculum.js';
import {ClassroomRound} from '../engine.js';
import {explainQuestion} from '../practice.js';
import {atlasSupplies,dayKey,getAtlas,putAtlas} from '../storage.js';
import {companions,equipOutfit,ExpeditionKit,instruments,outfitPanel} from './atlas-outfit.js';
import {chapterCount,chapterOpen,chapters,claimMission,clearChapter,GuardianBattle,logMission,missionFor} from './atlas-campaign.js';
import {learningSession} from './session.js';

export const regions = [
  {name:'萤火原野',story:'一场风暴吹散了灯塔的星图。点亮学科信标，给失航的种子舰指路。',grades:[1,2,3,4,5,6],color:'#99d9a4'},
  {name:'回声群岛',story:'海面升起一座会移动的群岛。找回旧航线，重启岛上的观测站。',grades:[7,8,9],color:'#87d9ec'},
  {name:'天穹工坊',story:'天穹的星环停止转动。收集不同领域的星图碎片，修复中央星环。',grades:[10,11,12],color:'#d0aeff'},
];

export const facilities = [
  {name:'瞭望台',cost:4,subjects:1,text:'让伙伴找到下一站'},
  {name:'研究站',cost:8,subjects:2,text:'汇合两门学科的星图'},
  {name:'传送门',cost:12,subjects:3,text:'完成跨学科航线'},
];

export const expeditions = {
  scout:{name:'勘察',count:4,target:3,reward:2},
  explore:{name:'探索',count:6,target:5,reward:4},
  summit:{name:'远征',count:8,target:7,reward:6},
};

export const createAtlas = () => ({xp:0,crystals:0,beacons:{},camps:{},daily:{day:'',streak:0}});
const key = (grade,subject) => grade + '.' + subject;
export const litSubjects = (atlas,grade) => gradeSubjects[grade]?.filter(subject => atlas.beacons[key(grade,subject)]).length ?? 0;
export const rank = atlas => 1 + Math.floor(Math.sqrt(atlas.xp / 12));
export const pendingSupplies = (atlas,total) => Math.max(0,total - (atlas.claimedSupplies ?? 0));
export function claimSupplies(atlas,total) {
  const pending = pendingSupplies(atlas,total);
  return pending ? {...atlas,crystals:atlas.crystals + pending,claimedSupplies:total} : atlas;
}

export function buildFacility(atlas,grade) {
  const level = atlas.camps[grade] ?? 0;
  const next = facilities[level];
  if (!next || litSubjects(atlas,grade) < next.subjects || atlas.crystals < next.cost) return atlas;
  return {...atlas,crystals:atlas.crystals - next.cost,camps:{...atlas.camps,[grade]:level + 1}};
}

export function recordExpedition(atlas,{grade,subject,difficulty,correct,day,previousDay}) {
  const expedition = expeditions[difficulty];
  if (!expedition || !validCurriculum(grade,subject) || !Number.isInteger(correct) ||
      correct < 0 || correct > expedition.count || correct < expedition.target) return atlas;
  const id = key(grade,subject);
  const oldBeacon = atlas.beacons[id] ?? {difficulty:0,correct:0};
  const nextBeacon = {difficulty:Object.keys(expeditions).indexOf(difficulty) + 1,correct};
  const beacon = nextBeacon.difficulty > oldBeacon.difficulty ||
    (nextBeacon.difficulty === oldBeacon.difficulty && correct > oldBeacon.correct) ? nextBeacon : oldBeacon;
  const newDay = day && atlas.daily.day !== day;
  const kit = new ExpeditionKit(atlas);
  return {...atlas,xp:atlas.xp + correct + kit.xp,crystals:atlas.crystals + expedition.reward +
    (atlas.beacons[id] ? 0 : 2) + (newDay ? 2 : 0) + kit.crystals,
    beacons:{...atlas.beacons,[id]:beacon},
    daily:newDay ? {day,streak:atlas.daily.day && atlas.daily.day === previousDay ? atlas.daily.streak + 1 : 1} : atlas.daily};
}

export class Expedition {
  constructor(items,difficulty,rng,atlas = createAtlas(),chapter = null) {
    this.config = expeditions[difficulty];
    this.round = new ClassroomRound(items,1,chapter ? 6 : this.config.count,rng);
    this.kit = new ExpeditionKit(atlas);
    this.guardian = chapter ? new GuardianBattle(chapter) : null;
    this.blocked = new Set();
    this.notice = '';
  }
  answer(index) {
    const {round} = this;
    if (this.blocked.has(index) || round.feedback || this.finished || !Object.hasOwn(round.question.options,index)) return false;
    if (index !== round.question.answer && this.kit.rescue()) {
      this.blocked.add(index);
      this.notice = '萤光狐为你拦住了错误航路，换一个选项再试。';
      return true;
    }
    const result = round.answer(index);
    if (result) this.guardian?.resolve(result.correct,round.turn);
    return !!result;
  }
  usePrism() {
    if (this.round.feedback || this.finished) return false;
    const removed = this.kit.removeOption(this.round.question,this.blocked);
    if (removed < 0) return false;
    this.blocked.add(removed);
    this.notice = '棱镜排除了一个错误选项。';
    return true;
  }
  advance() {
    if (!this.round.feedback) return;
    this.round.advance();
    this.blocked.clear();
    this.notice = '';
  }
  get correct() { return this.round.scores[0]; }
  get finished() { return this.round.done || !!this.guardian?.done; }
  get won() { return this.finished && (this.guardian ? this.guardian.hp === 0 : this.correct >= this.config.target); }
}

export function mount(container,ui) {
  const {el,button,picker} = ui;
  let panel = container;
  let atlas = getAtlas(createAtlas()), region = 0, grade = 1, subject = gradeSubjects[1][0];
  let difficulty = 'scout', voyage, active = true, message = '', chapter = null;
  const save = next => { atlas = next; putAtlas(next); };
  const focus = selector => panel.querySelector(selector)?.focus();
  const reset = () => {panel = container; voyage = null; message = ''; map('[data-launch]');};
  const start = async (selected = null) => {
    panel = container;
    chapter = selected;
    voyage = null;
    const departure = el('p',{role:'status'},'正在绘制航线…');
    panel.replaceChildren(departure);
    try {
      const {items} = await loadCurriculum(grade,subject);
      if (!active) return;
      if (items.length < (selected === null ? expeditions[difficulty].target : 3)) {
        message = '这条航线的题量不足，请选择其他学科或降低远征强度。';
        map(selected === null ? '[data-launch]' : '[data-chapter="' + selected + '"]');
        return;
      }
      voyage = new Expedition(items,difficulty,Math.random,atlas,chapters[chapter]);
      panel = learningSession(container,ui,() => start(selected));
      battle();
    } catch {
      if (!active) return;
      message = '航线未加载，请联网后重试。';
      map('[data-launch]');
    }
  };
  function map(to) {
    const destination = regions[region], level = atlas.camps[grade] ?? 0, found = litSubjects(atlas,grade);
    const next = facilities[level];
    const built = facilities.slice(0,level);
    const supply = pendingSupplies(atlas,atlasSupplies());
    const unlocked = Math.max(0,...Object.values(atlas.camps));
    const mission = missionFor(atlas,dayKey());
    const firstVoyage = !Object.keys(atlas.beacons).length;
    const firstGuardian = chapterCount(atlas) === 0;
    panel.replaceChildren(
      el('div',{class:'atlas-banner'},
        el('p',{class:'eyebrow'},'STARLIGHT ATLAS'),
        el('h2',null,'星图远征'),
        el('p',null,'为失去航线的世界恢复信标。每一门学科，都是一束不同的光。'),
        el('ul',{class:'atlas-stats','aria-label':'航海档案'},
          el('li',null,'导航员 Lv.' + rank(atlas)),el('li',null,'星晶 ' + atlas.crystals),
          el('li',null,'远征连胜 ' + currentStreak(atlas) + ' 天')),
        el('img',{class:'atlas-illustration',src:new URL('./atlas-map.svg',import.meta.url),alt:'',width:720,height:285}),
        el('div',{class:'atlas-map','aria-label':'选择大陆'},regions.map(({name,color},i) =>
          button([el('span',{'aria-hidden':true},['▲','≋','✦'][i]),name],() => {
            region = i; grade = regions[i].grades[0]; subject = gradeSubjects[grade][0]; map('[data-region="' + i + '"]');
          },{class:i === region ? 'selected' : '',style:'--region:' + color,'aria-pressed':String(i === region),'data-region':i})))),
      el('section',{class:'atlas-section'},
        el('h3',null,destination.name),el('p',null,destination.story),
        picker('星图航线',destination.grades.map(id => [id,gradeLabel(id)]),grade,value => {
          grade = Number(value); subject = gradeSubjects[grade][0]; map('.atlas-section select');
        }),
        el('p',{role:'status'},gradeLabel(grade) + '信标：' + found + ' / ' + gradeSubjects[grade].length),
        el('div',{class:'atlas-beacons','aria-label':'选择学科信标'},gradeSubjects[grade].map(id => {
          const beacon = atlas.beacons[key(grade,id)];
          return button([el('span',{'aria-hidden':true},beacon ? '◆ ' : '◇ '),subjects[id]],() => {
            subject = id; map('[data-subject="' + id + '"]');
          },{class:id === subject ? 'selected' : '', 'aria-pressed':String(id === subject),
            'aria-label':subjects[id] + (beacon ? '，已点亮' : '，未点亮'),'data-subject':id});
        })),
        picker('远征强度',Object.entries(expeditions).map(([id,{name,count,target}]) =>
          [id,name + ' · ' + count + ' 题答对 ' + target + ' 题']),difficulty,value => {difficulty = value;}),
        message ? el('p',{role:'status'},message) : null,
        button('启航 · ' + subjects[subject],() => start(),{class:'primary','data-launch':''}),
        firstVoyage ? el('p',{'data-atlas-guide':''},'第一步：选一门学科并启航。勘察答对 3 题就能点亮信标。') : null),
      el('section',{class:'atlas-section'},
        el('h3',null,gradeLabel(grade) + ' · 营地'),
        el('p',null,'擂台一局答对至少 3 题，或独立游戏满条件通关，可为营地送补给；每种玩法每天一次。'),
        supply ? button('领取 ' + supply + ' 份补给（每份 1 星晶）',() => {
          save(claimSupplies(atlas,atlasSupplies())); message = '补给已入库。'; map('[data-launch]');
        },{'data-claim-supply':''}) : null,
        el('p',null,built.length ? '已建造：' + built.map(({name}) => name).join('、') : '营地还是空地，先点亮第一座信标。'),
        next ? el('p',null,'下一座：' + next.name + ' · ' + next.text + '（' + next.cost + ' 星晶，至少点亮 ' + next.subjects + ' 门学科）') :
          el('p',null,'传送门已点亮，跨学科航线修复完成。'),
        next ? button('建造' + next.name,() => {save(buildFacility(atlas,grade)); map('[data-camp]');},
          {disabled:found < next.subjects || atlas.crystals < next.cost,'data-camp':''}) : null),
      el('details',{class:'atlas-section atlas-story',open:!firstVoyage},
        el('summary',null,'星环纪事'),
        el('p',null,'先点亮当前学科信标，再使用该学科的题目挑战守卫。章节按顺序解锁。'),
        el('ol',null,chapters.map(({title,intro,ending},i) => el('li',null,
          el('h4',null,title),el('p',null,intro),
          i < chapterCount(atlas) ? el('p',{'data-chapter-clear':i},ending) : null,
          button(i < chapterCount(atlas) ? '再次挑战' : '挑战守卫',() => start(i),
            {'data-chapter':i,disabled:!chapterOpen(atlas,i,grade,subject),'aria-label':title + ' · 挑战守卫'}))))),
      el('details',{class:'atlas-section atlas-mission',open:!firstGuardian},
        el('summary',null,'每日航海委托'),
        el('p',null,'成功返航一次：' + (mission.survey ? '已完成' : '待完成') +
          ' · 击败任一守卫：' + (mission.battle ? '已完成' : '待完成')),
        button(mission.claimed ? '今日奖励已领取' : '领取 3 星晶',() => {
          save(claimMission(atlas,dayKey()));
          map('[data-mission]');
        },{disabled:mission.claimed || !mission.survey || !mission.battle,'data-mission':''})),
      outfitPanel({el,button},atlas,unlocked,(slot,id) => {
        save(equipOutfit(atlas,slot,id,unlocked));
        map('[data-launch]');
      }));
    if (to) focus(to);
  }
  function answer(i) {
    if (voyage.answer(i)) battle();
  }
  function advance() {
    voyage.advance();
    if (!voyage.finished) {battle(); return;}
    const before = atlas.crystals;
    const firstBeacon = chapter === null && !Object.keys(atlas.beacons).length;
    const firstGuardian = chapter === 0 && chapterCount(atlas) === 0;
    if (voyage.won) {
      const today = new Date(), yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      const day = dayKey(today);
      save(chapter === null ? logMission(recordExpedition(atlas,
        {grade,subject,difficulty,correct:voyage.correct,day,previousDay:dayKey(yesterday)}),day,'survey') :
        clearChapter(atlas,chapter,day));
    }
    panel = container;
    panel.replaceChildren(...[
      el('h2',{class:'atlas-result',tabindex:'-1'},chapter === null ?
        (voyage.won ? '信标已点亮！' : '本次航线暂未点亮') : (voyage.won ? '守卫已击退！' : '种子舰撤退')),
      chapter !== null && voyage.won ? el('p',null,chapters[chapter].ending) : null,
      el('p',null,'答对 ' + voyage.correct + ' / ' + voyage.round.turn + ' 题 · 获得 ' + (atlas.crystals - before) + ' 星晶'),
      voyage.won && firstBeacon ? el('p',{'data-atlas-guide':''},'返回星图后，可以到营地查看补给和建造瞭望台，再挑战第一位守卫。') : null,
      voyage.won && firstGuardian ? el('p',{'data-atlas-guide':''},'每日航海委托已展开。当天成功远征并击退守卫，就能领取 3 星晶。') : null,
      el('div',{class:'actions'},button('返回星图',reset,{class:'primary','data-map':''}),
        button('再探一次',() => start(chapter)))].filter(Boolean));
    focus('.atlas-result');
  }
  function battle(target) {
    const {question,feedback,turn,limit} = voyage.round;
    const {kit,guardian} = voyage;
    const kitNames = [companions[kit.companion]?.name,instruments[kit.instrument]?.name].filter(Boolean);
    const topic = kit.topic(question,turn);
    panel.replaceChildren(...[
      el('p',{class:'eyebrow'},regions[region].name + ' · ' + gradeLabel(grade) + subjects[subject]),
      guardian ? el('section',{class:'atlas-combat'},
        el('h3',null,guardian.chapter.enemy),
        el('label',null,'种子舰 ' + guardian.hull + ' / 8',el('progress',{value:guardian.hull,max:8})),
        el('label',null,'守卫 ' + guardian.hp + ' / ' + guardian.chapter.hp,
          el('progress',{value:guardian.hp,max:guardian.chapter.hp})),
        guardian.charged ? el('p',null,'反击就绪：下一次命中额外扣守卫 2 点。') : null,
        el('p',{role:'status'},feedback ? guardian.message : turn % 2 ? '守卫准备重击。' : '守卫准备试探。'),
        el('div',{class:'actions'},[['strike','攻击 · 答对扣守卫 3 点'],['guard','防御 · 答对挡下攻击并蓄力']].map(([id,label]) =>
          button(label,() => {guardian.stance = id; battle('[data-stance="' + id + '"]');},
            {disabled:!!feedback,'aria-pressed':String(guardian.stance === id),'data-stance':id})))) : null,
      el('h2',{class:'atlas-question',tabindex:'-1'},question.prompt),
      el('p',null,'航程 ' + (turn + 1) + ' / ' + limit + ' · 已答对 ' + voyage.correct + ' 题'),
      kitNames.length ? el('p',{class:'muted'},'携带：' + kitNames.join('、')) : null,
      topic ? el('p',{class:'muted'},'壳星兽标记：' + topic) : null,
      el('div',{class:'atlas-options'},question.options.map((option,i) =>
        button('ASDF'[i] + ' · ' + option,() => answer(i),{disabled:!!feedback || voyage.blocked.has(i),
          class:feedback && i === question.answer ? 'selected' : '', 'data-answer':i}))),
      feedback ? el('p',{class:'atlas-feedback',role:'status'},feedback.correct ? '正确！' : '正确答案：' + question.options[question.answer],
        el('small',null,explainQuestion(question))) : el('p',{class:'muted',role:'status'},voyage.notice || '触控或按 A、S、D、F 作答。'),
      el('div',{class:'actions'},
        !feedback && kit.instrument === 'prism' && !kit.prismUsed ? button('使用棱镜',() => {if (voyage.usePrism()) battle();}) : null,
        feedback ? button(voyage.finished || turn + 1 === limit ? '查看战报' : '继续航行',advance,{class:'primary','data-advance':''}) : null,
        button('退出远征',reset,{'data-exit-voyage':''}))].filter(Boolean));
    focus(feedback ? '[data-advance]' : target || '.atlas-question');
  }
  const keydown = event => {
    if (!voyage || panel.hidden || voyage.finished || voyage.round.feedback || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const index = 'asdf'.indexOf(event.key.toLowerCase());
    if (event.key.length === 1 && index >= 0) {event.preventDefault(); answer(index);}
  };
  map();
  window.addEventListener('keydown',keydown);
  return () => {active = false; window.removeEventListener('keydown',keydown);};
}

function currentStreak(atlas) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return [dayKey(),dayKey(yesterday)].includes(atlas.daily.day) ? atlas.daily.streak : 0;
}
