import {learningSession,practiceClock} from './session.js';

export const pizzaLevels = {
  easy:{name:'入门 · 认识分数',orders:[[1,2,2],[2,3,3],[3,4,4],[3,5,5],[5,6,6]]},
  medium:{name:'进阶 · 等值分数',orders:[[1,2,6],[2,3,9],[3,4,8],[2,5,10],[5,6,12]]},
  hard:{name:'挑战 · 同分母加减',orders:[[5,8,8,'+',2],[8,9,9,'−',3],[3,10,10,'+',4],[10,12,12,'−',3],[5,12,12,'+',4]]},
};

export function requiredSlices([numerator,denominator,slices,operation,other]) {
  const total = operation === '+' ? numerator + other : operation === '−' ? numerator - other : numerator;
  return total * slices / denominator;
}

const svg = (tag,attrs) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg',tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  return node;
};
const point = (index,slices,r) => {
  const angle = 2 * Math.PI * index / slices - Math.PI / 2;
  return [100 + r * Math.cos(angle),100 + r * Math.sin(angle)];
};

function pizzaArt(slices,selected,toggle) {
  const picture = svg('svg',{class:'pizza-art',viewBox:'0 0 200 200','aria-hidden':'true'});
  picture.append(svg('circle',{cx:100,cy:100,r:99,fill:'#41425f'}));
  for (let index = 0; index < slices; index++) {
    const edge = r => 'M100 100 L' + point(index,slices,r).join(' ') + ' A' + r + ' ' + r +
      ' 0 0 1 ' + point(index + 1,slices,r).join(' ') + ' Z';
    const slice = svg('g',{'data-slice':index});
    slice.append(svg('path',{d:edge(92),fill:'#ad6630',stroke:'#272441','stroke-width':2}),
      svg('path',{d:edge(82),fill:selected.has(index) ? '#ffcb71' : '#eee1b8'}));
    if (selected.has(index)) {
      for (const r of [42,65]) {
        const [cx,cy] = point(index + .5,slices,r);
        slice.append(svg('circle',{cx,cy,r:5,fill:'#ab302f'}));
      }
    }
    if (toggle) slice.addEventListener('click',() => toggle(index));
    picture.append(slice);
  }
  return picture;
}

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply} = ui;
  const clock = practiceClock();
  const panel = learningSession(container,ui,() => start('[data-piece="0"]'),clock.pause);
  let level = 'easy', turn, selected, attempts, feedback, finished;
  const start = focus => {
    turn = attempts = 0;
    clock.reset();
    selected = new Set();
    feedback = finished = null;
    draw(focus);
  };
  const toggle = index => {
    if (feedback || finished) return;
    if (selected.has(index)) selected.delete(index);
    else selected.add(index);
    draw('[data-piece="' + index + '"]');
  };
  const submit = () => {
    if (feedback || finished) return;
    const order = pizzaLevels[level].orders[turn];
    attempts++;
    feedback = {actual:selected.size,expected:requiredSlices(order)};
    draw('[data-continue]');
  };
  const advance = () => {
    if (!feedback) return;
    if (feedback.actual !== feedback.expected) {feedback = null; draw('[data-piece="0"]'); return;}
    turn++;
    selected.clear();
    feedback = null;
    const count = pizzaLevels[level].orders.length;
    if (turn === count) {
      const seconds = clock.seconds();
      const perfect = attempts === count;
      finished = {seconds,perfect,improved:perfect && recordBest(level,seconds),supplied:perfect && sendSupply()};
    }
    draw(finished ? '[data-replay]' : '[data-piece="0"]');
  };
  function draw(focus) {
    const {orders} = pizzaLevels[level];
    const best = getBest(level);
    panel.replaceChildren(
      el('p',null,'给指定比例的披萨加配料。点扇形或下方编号加料，再提交订单；键盘可用 Tab 和空格操作。'),
      picker('难度',Object.entries(pizzaLevels).map(([id,{name}]) => [id,name]),level,value => {level = value; start('select');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best ? best + ' 秒' : '—')));
    if (finished) {
      panel.append(el('h2',{role:'status'},'完成全部 ' + orders.length + ' 份订单！'),
        el('p',null,'用时 ' + finished.seconds + ' 秒 · 返工 ' + (attempts - orders.length) + ' 次' +
          (finished.improved ? ' · 新纪录' : finished.perfect ? '' : ' · 无返工才计入最佳成绩') +
          (finished.supplied ? ' · 已给星图远征送出补给' : '')),
        button('再做一轮',() => start('[data-piece="0"]'),{class:'primary','data-replay':''}));
    } else {
      const [a,b,pieces,op,c] = orders[turn];
      const prompt = a + '/' + b + (op ? ' ' + op + ' ' + c + '/' + b : '');
      panel.append(el('h2',null,'订单 ' + (turn + 1) + ' / ' + orders.length + ' · ' + prompt),
        el('p',{class:'pizza-progress',role:'status'},'已加料 ' + selected.size + ' / ' + pieces + ' 片'),
        pizzaArt(pieces,selected,!feedback && toggle),
        el('div',{class:'pizza-pieces','aria-label':'按编号选择披萨片'},Array.from({length:pieces},(_,i) =>
          button(String(i + 1),() => toggle(i),{'data-piece':i,'aria-label':'第 ' + (i + 1) + ' 片',
            'aria-pressed':String(selected.has(i)),class:selected.has(i) ? 'selected' : '',disabled:!!feedback}))));
      const correct = feedback?.actual === feedback?.expected;
      if (feedback) {
        const difference = feedback.expected - feedback.actual;
        panel.append(el('p',{role:'status'},correct ? '正确！本单目标是 ' + feedback.expected + ' / ' + pieces + '。' :
          '还需调整：已加 ' + feedback.actual + ' / ' + pieces + '，目标 ' + feedback.expected + ' / ' + pieces + '；' +
          (difference > 0 ? '还差 ' : '多加了 ') + Math.abs(difference) + ' 片。'));
      }
      panel.append(feedback ? button(correct ? '下一单' : '重新调整',advance,{class:'primary','data-continue':''}) :
        button('提交订单',submit,{class:'primary','data-submit':''}));
    }
    if (focus) panel.querySelector(focus)?.focus();
  }
  start();
  return () => {};
}
