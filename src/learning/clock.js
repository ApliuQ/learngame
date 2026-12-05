import {learningSession} from './session.js';

export const clockLevels = {
  easy:{name:'入门 · 整点和半点',orders:[
    {label:'图书角开门',hour:7,minute:0},
    {label:'绘画课开始',hour:9,minute:30},
    {label:'钟楼报时',hour:12,minute:0},
  ]},
  medium:{name:'进阶 · 刻钟和五分钟',orders:[
    {label:'邮车离站',hour:2,minute:15},
    {label:'诗歌分享会',hour:6,minute:45},
    {label:'整理书架',hour:8,minute:25},
  ]},
  hard:{name:'挑战 · 推算经过的时间',orders:[
    {label:'4:38 出发，28 分钟后到站',hour:4,minute:38,elapsed:28},
    {label:'11:47 开始，26 分钟后结束',hour:11,minute:47,elapsed:26},
    {label:'12:33 发车，39 分钟后到达',hour:12,minute:33,elapsed:39},
  ]},
};
const wrap = (number,max) => ((number % max) + max) % max;
const minuteText = minute => String(minute).padStart(2,'0');
export function shiftTime(hour,minute,step) {
  const total = wrap(hour * 60 + minute + step,720);
  return {hour:Math.floor(total / 60) || 12,minute:total % 60};
}
export const targetTime = ({hour,minute,elapsed = 0}) => shiftTime(hour,minute,elapsed);
export function dialValue(x,y,steps) {
  return wrap(Math.round(Math.atan2(x,-y) / (Math.PI * 2) * steps),steps);
}
export const hourAngle = (hour,minute) => (hour % 12) * 30 + minute / 2;

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply} = ui;
  const panel = learningSession(container,ui,() => start('[data-clock-order]'));
  let level = 'easy', index, hour, minute, hand, misses, feedback, accepted;
  const status = text => el('p',{role:'status',class:'clock-status'},text);
  function start(focus) {
    index = 0; misses = 0; resetOrder(); draw(focus);
  }
  function resetOrder() {
    hour = 12; minute = 0; hand = 'hour'; feedback = ''; accepted = false;
  }
  function adjust(step,focus) {
    ({hour,minute} = shiftTime(hour,minute,hand === 'hour' ? step * 60 : step));
    feedback = '';
    draw(focus);
  }
  function dial(event) {
    if (accepted || event.detail === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2, y = event.clientY - rect.top - rect.height / 2;
    if (Math.hypot(x,y) < rect.width / 8) return;
    if (hand === 'hour') hour = dialValue(x,y,12) || 12;
    else minute = dialValue(x,y,60);
    feedback = '';
    draw('.clock-face');
  }
  function check(order) {
    const target = targetTime(order);
    accepted = target.hour === hour && target.minute === minute;
    if (accepted) {
      feedback = order.elapsed ? '正确！从 ' + order.hour + ':' + minuteText(order.minute) + ' 往后数 ' + order.elapsed +
        ' 分钟，到 ' + hour + ':' + minuteText(minute) + '。' : '校时正确！';
    } else {
      misses++;
      feedback = target.minute !== minute ? '分针不对：一大格是 5 分钟，一小格是 1 分钟。' :
        '时针不对：满 60 分钟前进一小时，12 点后是 1 点。';
    }
    draw(accepted ? '[data-clock-next]' : '[data-clock-check]');
  }
  function next(orders) {
    if (++index < orders.length) {resetOrder(); draw('[data-clock-order]'); return;}
    const improved = recordBest(level,orders.length + misses);
    const supplied = misses === 0 && sendSupply();
    panel.replaceChildren(el('h2',{'data-clock-order':'',tabindex:-1},'钟楼已校准！'),
      status('完成 ' + orders.length + ' 项校时，核对 ' + (orders.length + misses) + ' 次。' +
        (improved ? ' 新纪录！' : '') + (supplied ? ' 已给星图远征送出补给。' : '')),
      button('再校一轮',() => start('[data-clock-order]'),{class:'primary'}));
    panel.querySelector('[data-clock-order]').focus();
  }
  function draw(focus) {
    const {orders} = clockLevels[level], order = orders[index], best = getBest(level);
    panel.replaceChildren(
      el('p',null,'先选时针或分针，再点表盘直接定位。也可用加减按钮或方向键逐格拨动，分针拨过整点会带动时针。'),
      picker('难度',Object.entries(clockLevels).map(([id,item]) => [id,item.name]),level,value => {
        level = value; start('select');
      }),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : '核对 ' + best + ' 次')),
      el('h2',{'data-clock-order':'',tabindex:-1},'校时 ' + (index + 1) + ' / ' + orders.length),
      el('p',{class:'clock-task'},order.label + (order.elapsed ? '：请设到达或结束时刻。' :
        '：请设为 ' + order.hour + ':' + minuteText(order.minute) + '。')),
      el('div',{class:'actions'},[['hour','时针'],['minute','分针']].map(([id,label]) =>
        button(label,() => {hand = id; draw('[data-clock-hand="' + id + '"]');},
          {'data-clock-hand':id,disabled:accepted,'aria-pressed':String(hand === id)}))),
      el('div',{class:'clock-face',tabindex:accepted ? -1 : 0,role:'group',
        'aria-label':'表盘，当前 ' + hour + ' 点 ' + minute + ' 分，正在调整' + (hand === 'hour' ? '时针' : '分针'),
        onclick:dial,onkeydown:event => {
          const step = {ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[event.key];
          if (!step || accepted) return;
          event.preventDefault(); adjust(step,'.clock-face');
        }},
        Array.from({length:60},(_,i) => el('span',{'aria-hidden':true,class:'clock-tick' + (i % 5 ? '' : ' major'),
          style:'--angle:' + i * 6 + 'deg'})),
        Array.from({length:12},(_,i) => {
          const angle = i * Math.PI / 6;
          return el('span',{'aria-hidden':true,class:'clock-number',
            style:'left:' + (50 + 35 * Math.sin(angle)) + '%;top:' + (50 - 35 * Math.cos(angle)) + '%'},i || 12);
        }),
        el('span',{'aria-hidden':true,class:'clock-hand hour',style:'--angle:' + hourAngle(hour,minute) + 'deg'}),
        el('span',{'aria-hidden':true,class:'clock-hand minute',style:'--angle:' + minute * 6 + 'deg'}),
        el('span',{'aria-hidden':true,class:'clock-pivot'})),
      el('div',{class:'actions clock-adjust'},button('−',() => adjust(-1,'[data-clock-less]'),{
        'data-clock-less':'','aria-label':hand === 'hour' ? '减一小时' : '减一分钟',disabled:accepted}),
        el('strong',{'aria-live':'polite'},hour + ':' + minuteText(minute)),
        button('+',() => adjust(1,'[data-clock-more]'),{
          'data-clock-more':'','aria-label':hand === 'hour' ? '加一小时' : '加一分钟',disabled:accepted})),
      status(feedback || '棕色短针指小时，蓝色长针指分钟。'),
      accepted ? button(index + 1 === orders.length ? '查看结算' : '下一项',() => next(orders),
        {class:'primary','data-clock-next':''}) :
        button('核对钟面',() => check(order),{class:'primary','data-clock-check':''}));
    if (focus) panel.querySelector(focus)?.focus();
  }
  start();
  return () => {};
}
