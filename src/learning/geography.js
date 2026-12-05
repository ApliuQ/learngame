import {learningSession} from './session.js';

export const geoLevels = {
  easy:{name:'入门 · 找到交点',step:30,tasks:[
    {text:'前往北纬 30°、东经 60°。',lat:30,lon:60},
    {text:'前往南纬 30°、西经 30°。',lat:-30,lon:-30},
    {text:'前往赤道上、东经 90° 的点。',lat:0,lon:90},
  ]},
  medium:{name:'进阶 · 跨越分界线',step:30,tasks:[
    {text:'从南纬 30°、东经 30° 向北跨越 60° 纬度，保持经度不变。',start:[-30,30],delta:[60,0]},
    {text:'从北纬 60°、东经 30° 向西跨越 90° 经度，保持纬度不变。',start:[60,30],delta:[0,-90]},
    {text:'从南纬 30°、西经 60° 向东跨越 60° 经度，保持纬度不变。',start:[-30,-60],delta:[0,60]},
  ]},
  hard:{name:'挑战 · 组合两段航线',step:20,tasks:[
    {text:'从南纬 20°、西经 20° 出发，先向北跨越 60° 纬度，再向东跨越 80° 经度。',start:[-20,-20],delta:[60,80]},
    {text:'从北纬 20°、东经 80° 出发，先向西跨越 140° 经度，再向南跨越 60° 纬度。',start:[20,80],delta:[-60,-140]},
    {text:'从南纬 40°、西经 80° 出发，先向北跨越 40° 纬度，再向东跨越 160° 经度。',start:[-40,-80],delta:[40,160]},
  ]},
};

export function destination(task) {
  return task.start ? task.start.map((position,i) => position + task.delta[i]) : [task.lat,task.lon];
}
export const latLabel = value => value ? (value > 0 ? '北纬 ' : '南纬 ') + Math.abs(value) + '°' : '赤道 0°';
export const lonLabel = value => value ? (value > 0 ? '东经 ' : '西经 ') + Math.abs(value) + '°' : '本初子午线 0°';
const coordinate = (lat,lon) => latLabel(lat) + '、' + lonLabel(lon);
const axis = (value,positive,negative) => Math.abs(value) + '°' + (value > 0 ? positive : value < 0 ? negative : '');
export function coordinates(step) {
  return {
    lats:Array.from({length:120 / step + 1},(_,i) => 60 - i * step),
    lons:Array.from({length:2 * Math.floor(90 / step) + 1},(_,i) => (i - Math.floor(90 / step)) * step),
  };
}

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply} = ui;
  const panel = learningSession(container,ui,() => reset('[data-geo-order]'));
  let level = 'easy', index, choice, cursor, misses, feedback, correct;
  const pointSelector = point => '[data-coordinate="' + point.join(',') + '"]';
  function reset(focus) {
    index = 0; misses = 0; clear(); draw(focus);
  }
  function clear() {
    choice = null; cursor = [0,0]; feedback = ''; correct = false;
  }
  function select(lat,lon) {
    choice = [lat,lon]; cursor = choice; feedback = ''; draw(pointSelector(choice));
  }
  function move(event,lat,lon,step) {
    const delta = {ArrowUp:[step,0],ArrowDown:[-step,0],ArrowLeft:[0,-step],ArrowRight:[0,step]}[event.key];
    if (!delta) return;
    event.preventDefault();
    const next = [lat + delta[0],lon + delta[1]];
    const target = panel.querySelector(pointSelector(next));
    if (!target) return;
    event.currentTarget.tabIndex = -1;
    target.tabIndex = 0;
    cursor = next;
    target.focus();
  }
  function submit(task) {
    const [lat,lon] = destination(task);
    correct = choice[0] === lat && choice[1] === lon;
    if (correct) feedback = '定位成功：' + coordinate(lat,lon) + '。';
    else {
      misses++;
      feedback = [choice[0] !== lat ? (lat > choice[0] ? '向北' : '向南') + '核对纬度。' : '',
        choice[1] !== lon ? (lon > choice[1] ? '向东' : '向西') + '核对经度。' : ''].filter(Boolean).join(' ');
    }
    draw(correct ? '[data-geo-next]' : '[data-geo-check]');
  }
  function next(tasks) {
    if (++index < tasks.length) {clear(); draw('[data-geo-order]'); return;}
    const improved = recordBest(level,misses + tasks.length);
    const supplied = !misses && sendSupply();
    panel.replaceChildren(el('h2',{'data-geo-order':'',tabindex:-1},'航站全部定位！'),
      el('p',{role:'status'},'完成 ' + tasks.length + ' 项定位，核对 ' + (misses + tasks.length) + ' 次。' +
        (improved ? ' 新纪录！' : '') + (supplied ? ' 已给星图远征送出补给。' : '')),
      button('再飞一轮',() => reset('[data-geo-order]'),{class:'primary'}));
    panel.querySelector('[data-geo-order]').focus();
  }
  function draw(focus) {
    const {tasks,step} = geoLevels[level], task = tasks[index], best = getBest(level);
    const {lats,lons} = coordinates(step);
    panel.replaceChildren(
      el('p',null,'这是示意经纬网。横线表示纬度，竖线表示经度；选择两条线的交点。支持触控，也可用方向键和空格操作。'),
      picker('难度',Object.entries(geoLevels).map(([id,{name}]) => [id,name]),level,value => {level = value; reset('select');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : '核对 ' + best + ' 次')),
      el('h2',{'data-geo-order':'',tabindex:-1},'定位 ' + (index + 1) + ' / ' + tasks.length),
      el('p',null,task.text),
      el('p',{class:'geo-directions'},'北纬／东经记为正，南纬／西经记为负。',
        el('span',null,'↑ 向北：纬度 +' + step + '° · ↓ 向南：纬度 −' + step + '°'),
        el('span',null,'← 向西：经度 −' + step + '° · → 向东：经度 +' + step + '°'),
        el('span',null,'起：出发点 · ◆：选中的落点')),
      el('table',{class:'geo-grid','aria-label':'经纬网'},
        el('thead',null,el('tr',null,el('td',null),lons.map(lon => el('th',{scope:'col'},axis(lon,'E','W'))))),
        el('tbody',null,lats.map(lat => el('tr',null,el('th',{scope:'row'},axis(lat,'N','S')),lons.map(lon => {
          const isStart = task.start?.[0] === lat && task.start?.[1] === lon;
          const selected = choice?.[0] === lat && choice?.[1] === lon;
          return el('td',null,button(selected && isStart ? '起◆' : selected ? '◆' : isStart ? '起' : '·',() => select(lat,lon),{
            class:'geo-point' + (!lat || !lon ? ' geo-axis' : '') + (isStart ? ' geo-start' : ''),
            'aria-label':coordinate(lat,lon) + (isStart ? '，起点' : ''),'aria-pressed':String(selected),
            tabindex:cursor[0] === lat && cursor[1] === lon ? 0 : -1,'data-coordinate':lat + ',' + lon,
            disabled:correct,onkeydown:event => move(event,lat,lon,step),
          }));
        }))))),
      el('p',{role:'status',class:'geo-status'},feedback || (choice ? '已选 ' + coordinate(...choice) :
        'N 北纬 · S 南纬 · E 东经 · W 西经')),
      correct ? button(index + 1 === tasks.length ? '查看结算' : '下一站',() => next(tasks),
        {class:'primary','data-geo-next':''}) :
        button('核对坐标',() => submit(task),{class:'primary','data-geo-check':'',disabled:!choice}));
    if (focus) panel.querySelector(focus)?.focus();
  }
  reset();
  return () => {};
}
