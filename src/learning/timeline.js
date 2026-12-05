import {learningSession} from './session.js';
import {play} from '../audio.js';

export const timelineLevels = {
  easy:{name:'入门 · 跨朝代',showYears:true,rounds:[
    [[960,'北宋建立'],[221,'秦统一六国',true],[1644,'清军入关']],
    [[1271,'忽必烈定国号为大元'],[1368,'明朝建立'],[618,'唐朝建立']],
    [[73,'东汉班超第一次出使西域'],[1405,'郑和第一次下西洋'],[645,'玄奘取经归来，抵达长安']],
  ]},
  medium:{name:'进阶 · 近现代',showYears:false,rounds:[
    [[1949,'中华人民共和国成立'],[1911,'武昌起义'],[1978,'中共十一届三中全会召开'],[1919,'五四运动']],
    [[1945,'联合国正式成立'],[1789,'法国大革命爆发'],[1969,'阿波罗 11 号登月'],[1914,'第一次世界大战爆发']],
    [[1997,'香港回归'],[2008,'北京夏季奥运会开幕'],[1970,'东方红一号发射'],[2001,'中国加入世界贸易组织']],
  ]},
  hard:{name:'挑战 · 科学与世界',showYears:false,rounds:[
    [[1859,'《物种起源》出版'],[1687,'牛顿《自然哲学的数学原理》出版'],[1905,'爱因斯坦发表狭义相对论论文'],[1895,'伦琴发现 X 射线'],[1869,'门捷列夫发表第一张元素周期表']],
    [[1957,'第一颗人造地球卫星发射'],[1969,'人类首次登月'],[1981,'航天飞机第一次飞行'],[1961,'加加林首次载人绕地球飞行'],[1998,'国际空间站首个组件发射']],
    [[2003,'神舟五号首次载人飞行'],[2021,'祝融号抵达火星表面'],[2019,'嫦娥四号在月球背面着陆'],[2011,'天宫一号发射'],[2024,'嫦娥六号带回月球背面样本']],
  ]},
};

const yearValue = ([year,,bce]) => bce ? -year : year;
export const displayYear = ([year,,bce]) => (bce ? '公元前 ' : '') + year + ' 年';
export const firstInversion = events => events.findIndex((event,i) => i > 0 && yearValue(events[i - 1]) > yearValue(event));

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply,guardExit} = ui;
  const panel = learningSession(container,ui,() => reset('[data-timeline-title]'));
  let level = 'easy', round, order, mistakes, inversion, checked, feedback, finished;
  guardExit(() => !finished && (round > 0 || mistakes > 0 || order.length > 0));
  function reset(focus) {
    round = 0; mistakes = 0; finished = false; clear(); draw(focus);
  }
  function clear() {
    order = []; feedback = ''; inversion = -1; checked = false;
  }
  function next() {
    if (++round < timelineLevels[level].rounds.length) {clear(); draw('[data-timeline-title]'); return;}
    finished = true;
    const attempts = round + mistakes;
    const improved = recordBest(level,attempts);
    const supplied = !mistakes && sendSupply();
    play('victory');
    panel.replaceChildren(el('h2',{'data-timeline-title':'',tabindex:-1},'史册归档完成'),
      el('p',{role:'status'},'完成 ' + round + ' 页史册，共校对 ' + attempts + ' 次。' +
        (improved ? ' 新纪录！' : '') + (supplied ? ' 已给星图远征送出补给。' : '')),
      button('再排一轮',() => reset('[data-timeline-title]'),{class:'primary'}));
    panel.querySelector('[data-timeline-title]').focus();
  }
  function draw(focus) {
    const {rounds,showYears} = timelineLevels[level], events = rounds[round], best = getBest(level);
    const available = i => '[data-timeline-file="' + i + '"]';
    const edit = (position,offset) => {
      const nextPosition = position + offset;
      [order[position],order[nextPosition]] = [order[nextPosition],order[position]];
      feedback = ''; inversion = -1;
      const moved = '[data-timeline-position="' + nextPosition + '"]';
      draw(moved + ' button[data-timeline-move="' + offset + '"]:not(:disabled), ' + moved + ' button[data-timeline-return]');
    };
    const time = event => showYears || checked ? el('small',null,displayYear(event)) : null;
    panel.replaceChildren(
      el('p',null,'你是档案整理员。按从早到晚的顺序收录事件；顺序有误时，可以移动或退回档案。用触控点选，或用 Tab 与空格操作。'),
      picker('难度',Object.entries(timelineLevels).map(([id,{name}]) => [id,name]),level,value => {level = value; reset('select');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : '校对 ' + best + ' 次')),
      el('h2',{'data-timeline-title':'',tabindex:-1},'史册第 ' + (round + 1) + ' / ' + rounds.length + ' 页'),
      el('h3',null,'待收录档案'),
      el('div',{class:'timeline-files'},events.map((event,i) => order.includes(i) ? null :
        button([event[1],time(event)],() => {
          order.push(i); feedback = '';
          const nextFile = events.findIndex((_,j) => j > i && !order.includes(j));
          const firstFile = events.findIndex((_,j) => !order.includes(j));
          draw(firstFile < 0 ? '[data-timeline-check]' : available(nextFile >= 0 ? nextFile : firstFile));
        },{'data-timeline-file':i}))),
      el('h3',null,'时间轴 · 早 → 晚'),
      el('ol',{class:'timeline-order'},Array.from({length:events.length},(_,position) => {
        const i = order[position], event = events[i];
        return el('li',{'data-timeline-position':position,tabindex:-1,
          class:checked ? 'timeline-verified' : inversion > 0 && (position === inversion || position === inversion - 1) ? 'timeline-inversion' : null},
          el('div',null,event ? event[1] : '待收录',event ? time(event) : null),
          !event || checked ? null : el('div',{class:'timeline-moves'},
            button('↑',() => edit(position,-1),{disabled:position === 0,'aria-label':'提前：' + event[1],'data-timeline-move':-1}),
            button('↓',() => edit(position,1),{disabled:position === order.length - 1,'aria-label':'推后：' + event[1],'data-timeline-move':1}),
            button('退回',() => {order.splice(position,1); feedback = ''; inversion = -1; draw(available(i));},
              {'aria-label':'退回：' + event[1],'data-timeline-return':''})));
      })),
      el('p',{role:'status'},feedback || '已收录 ' + order.length + ' / ' + events.length + ' 条档案'),
      checked ? button(round + 1 === rounds.length ? '查看结算' : '下一页',next,{'data-timeline-next':'',class:'primary'}) :
        button('校对时间轴',() => {
          inversion = firstInversion(order.map(i => events[i]));
          checked = inversion === -1;
          play(checked ? 'correct' : 'wrong');
          if (checked) feedback = '顺序正确，已公开各事件的年份。';
          else {
            mistakes++;
            feedback = '第 ' + inversion + ' 与第 ' + (inversion + 1) + ' 条时间先后颠倒，请调整。';
          }
          draw(checked ? '[data-timeline-next]' : '[data-timeline-position="' + inversion + '"]');
        },{'data-timeline-check':'',class:'primary',disabled:order.length !== events.length}));
    if (focus) panel.querySelector(focus)?.focus();
  }
  reset();
  return () => {};
}
