import {learningSession} from './session.js';

export const leverLevels = {
  easy:{name:'入门 · 找平衡',tasks:[[1,3,1,0],[2,2,2,0],[3,1,1,0]]},
  medium:{name:'进阶 · 配重',tasks:[[3,2,2,0],[2,4,4,0],[4,3,3,0]]},
  hard:{name:'挑战 · 双重负载',tasks:[[2,3,2,2],[4,2,3,1],[3,3,4,3]]},
};

export function leverTorques([load,arm,counter,extra],position) {
  return [load * arm + extra, counter * position];
}

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply,guardExit} = ui;
  const panel = learningSession(container,ui,() => reset('[data-lever-title]'));
  let level = 'easy', index, position, misses, feedback, tested, finished;
  guardExit(() => !finished && (index > 0 || position !== 1 || tested || misses > 0));
  function reset(focus) {
    index = 0; misses = 0; finished = false; clear(); draw(focus);
  }
  function clear() {
    position = 1; tested = false; feedback = '';
  }
  function next() {
    if (++index < leverLevels[level].tasks.length) {clear(); draw('[data-lever-title]'); return;}
    finished = true;
    const checks = index + misses;
    const improved = recordBest(level,checks);
    const supplied = !misses && sendSupply();
    panel.replaceChildren(el('h2',{'data-lever-title':'',tabindex:-1},'平衡实验完成'),
      el('p',{role:'status'},'完成 ' + index + ' 项实验，共释放 ' + checks + ' 次。' +
        (improved ? ' 新纪录！' : '') + (supplied ? ' 已给星图远征送出补给。' : '')),
      button('再做一轮',() => reset('[data-lever-title]'),{class:'primary'}));
    panel.querySelector('[data-lever-title]').focus();
  }
  function draw(focus) {
    const {tasks} = leverLevels[level], task = tasks[index], best = getBest(level);
    const [load,arm,counter,extra] = task, [left,right] = leverTorques(task,position);
    const balanced = tested && left === right;
    const tilt = tested ? Math.sign(right - left) * 7 : 0;
    const weight = (label,column) => el('span',{class:'lever-weight',style:'grid-column:' + column},label);
    panel.replaceChildren(
      el('p',null,'假设横杆重量不计。把右侧砝码放到合适的刻度，再释放锁扣。力矩＝重量 × 离支点的距离；两边相同才会平衡。'),
      picker('难度',Object.entries(leverLevels).map(([id,{name}]) => [id,name]),level,value => {level = value; reset('select');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : '释放 ' + best + ' 次')),
      el('h2',{'data-lever-title':'',tabindex:-1},'实验 ' + (index + 1) + ' / ' + tasks.length),
      el('p',null,'左侧：' + load + ' 单位砝码挂在第 ' + arm + ' 格' +
        (extra ? '，第 1 格另有 ' + extra + ' 单位砝码' : '') + '。右侧：' + counter + ' 单位砝码。'),
      el('div',{class:'lever-figure','aria-hidden':'true'},
        el('div',{class:'lever-beam',style:'--tilt:' + tilt + 'deg'},
          weight(load,5 - arm),extra ? weight(extra,4) : null,weight(counter,5 + position),
          el('div',{class:'lever-rail'})),el('div',{class:'lever-pivot'})),
      el('div',{class:'lever-positions',role:'group','aria-label':'右侧砝码位置'},[1,2,3,4].map(slot => button('第 ' + slot + ' 格',() => {
        position = slot; tested = false; feedback = '';
        draw('[data-lever-slot="' + slot + '"]');
      },{'data-lever-slot':slot,'aria-pressed':position === slot,disabled:balanced}))),
      el('p',{role:'status'},feedback || '锁扣已扣好 · 右侧砝码位于第 ' + position + ' 格'),
      balanced ? button(index + 1 === tasks.length ? '查看结算' : '下项实验',next,{'data-lever-next':'',class:'primary'}) :
        button('释放锁扣',() => {
          tested = true;
          if (left !== right) misses++;
          feedback = '左力矩 ' + load + ' × ' + arm + (extra ? ' + ' + extra + ' × 1' : '') + ' = ' + left +
            '；右力矩 ' + counter + ' × ' + position + ' = ' + right + '。' +
            (left === right ? '横杆平衡！' : left > right ? '左侧下降，右砝码往外移。' : '右侧下降，右砝码往里移。');
          draw(left === right ? '[data-lever-next]' : '[data-lever-slot="' + position + '"]');
        },{'data-lever-check':'',class:'primary',disabled:tested}));
    if (focus) panel.querySelector(focus)?.focus();
  }
  reset();
  return () => {};
}
