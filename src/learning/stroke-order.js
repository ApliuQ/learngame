import {play} from '../audio.js';
import {learningSession} from './session.js';
import {characters,strokeLevels} from './stroke-order-levels.js';
import {strokeIssue,strokeChoices} from './stroke-order-rules.js';

const feedback = {
  short:'这一笔还没写完。从起笔处连贯地写到收笔处。',
  reverse:'方向反了，换一端起笔。',
  start:'落笔位置不对。看看下一笔应从哪里开始。',
  shape:'笔形没有对上。注意转折和收笔的位置。',
  order:'这一笔还没轮到，找一找下一笔。',
};
function svg(tag,attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg',tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  return node;
}
const line = (points,kind) => svg('polyline',{points:points.map(p => p.join(',')).join(' '),class:kind});
const boardArt = () => svg('svg',{viewBox:'0 0 100 100','aria-hidden':'true'});

function touchButtons(container) {
  const controller = new AbortController();
  const options = {capture:true,signal:controller.signal};
  let pressed, pending, fallback;
  container.addEventListener('pointerdown',event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    fallback = null;
    const button = event.target.closest('button:not(:disabled)');
    pressed = button && {button,id:event.pointerId,x:event.clientX,y:event.clientY};
  },options);
  container.addEventListener('pointercancel',event => {
    if (pressed?.id === event.pointerId) pressed = null;
  },options);
  container.addEventListener('pointerup',event => {
    if (pressed?.id !== event.pointerId) return;
    const {button,id,x,y} = pressed;
    pressed = null;
    if (Math.hypot(event.clientX - x,event.clientY - y) > 12 ||
        !button.contains(document.elementFromPoint(event.clientX,event.clientY))) return;
    const tap = pending = {button,id};
    requestAnimationFrame(() => {
      if (pending !== tap) return;
      pending = null;
      if (!container.contains(button) || button.disabled) return;
      fallback = tap;
      button.click();
    });
  },options);
  container.addEventListener('click',event => {
    const button = event.target.closest('button');
    if (pending?.button === button) pending = null;
    if (fallback && ((event.pointerType === 'touch' && event.pointerId === fallback.id) ||
        (event.sourceCapabilities?.firesTouchEvents && button === fallback.button))) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },options);
  return () => {
    pending = null;
    controller.abort();
  };
}

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply,guardExit} = ui;
  const removeTouchButtons = touchButtons(container);
  let level = 'easy',mode = 'trace',index,step,misses,streak,hinted,finished,phase,message,active,settle;
  const panel = learningSession(container,ui,() => start('[data-stroke-title]'),paused => {
    if (paused) clearInk();
  });
  const settings = () => strokeLevels[level];
  const char = () => settings().characters[index];
  const model = () => characters[char()];
  const bestKey = () => mode === 'trace' ? level : level + '-order';
  const modes = () => picker('练习方式',[['trace','描红（触控或鼠标）'],['order','认笔顺（键盘或触控）']],mode,id => {
    mode = id; start('.stroke-mode select');
  });
  const difficulty = () => picker('难度',Object.entries(strokeLevels).map(([id,{name}]) => [id,name]),level,id => {
    level = id; start('.stroke-difficulty select');
  });
  guardExit(() => !finished && Boolean(index || step || misses || active));

  function clearInk() {
    if (settle) {
      cancelAnimationFrame(settle.frame);
      settle.ink.remove();
    }
    settle = null;
    if (!active) return;
    const {board,pointer,ink} = active;
    active = null;
    ink.remove();
    if (board.hasPointerCapture(pointer)) board.releasePointerCapture(pointer);
  }
  function start(focus) {
    misses = index = 0;
    finished = false;
    retry(focus);
  }
  function retry(focus) {
    clearInk();
    step = streak = 0;
    hinted = false;
    phase = 'write';
    message = '';
    draw(focus);
  }
  function error(issue,focus) {
    misses++;
    streak++;
    if (streak === 3) phase = 'failed';
    message = feedback[issue] + (phase === 'failed' ? ' 连续三次未通过，请重写这一字。' : ' 可以重试这一笔。');
    play('wrong');
    draw(phase === 'failed' ? '[data-stroke-retry]' : focus);
  }
  function accept() {
    const [name] = model().strokes[step++];
    streak = 0;
    hinted = false;
    message = '写对了：' + name + '。';
    if (step === model().strokes.length) {
      phase = 'complete';
      message = '「' + char() + '」已写好！' + model().rule;
    }
    play('correct');
    draw(phase === 'complete' ? '[data-stroke-next]' : mode === 'order' ? '[data-stroke-choice]' : null);
  }
  function next() {
    if (index + 1 < settings().characters.length) {index++; retry('[data-stroke-title]'); return;}
    finished = true;
    const improved = recordBest(bestKey(),misses + 1);
    const supplied = mode === 'trace' && misses === 0 && sendSupply();
    play('victory');
    panel.replaceChildren(el('div',{class:'stroke-selectors'},el('div',{class:'stroke-mode'},modes()),
      el('div',{class:'stroke-difficulty'},difficulty())),
      el('h2',{'data-stroke-title':'',tabindex:-1},mode === 'trace' ? '描红册已完成' : '笔顺册已完成'),
      el('p',{role:'status'},'完成三个字；失误与额外提示共 ' + misses + ' 次。' +
        (improved ? ' 新纪录！' : '') + (supplied ? ' 已给星图远征送出补给。' : '')),
      el('ul',{class:'stroke-summary'},settings().characters.map(value => el('li',null,
        el('strong',null,value),characters[value].rule))),
      button('再练一册',() => start('[data-stroke-title]'),{class:'primary'}));
    panel.querySelector('[data-stroke-title]').focus();
  }

  function picture() {
    const image = boardArt();
    const strokes = model().strokes;
    image.append(...strokes.map(([,points],i) => line(points,i < step ? 'stroke-done' : 'stroke-guide')));
    if (phase === 'write' && mode === 'trace') {
      const [,points] = strokes[step];
      if (settings().guide === 'path' || hinted) image.append(line(points,'stroke-current'));
      if (settings().guide !== 'none' || hinted) {
        image.append(svg('circle',{cx:points[0][0],cy:points[0][1],r:2.9,class:'stroke-start'}));
      }
    }
    const board = el('div',{class:'stroke-board','data-stroke-board':'',role:'img',
      'aria-label':'田字格，' + char() + '，已完成 ' + step + ' 笔'},image);
    if (phase !== 'write' || mode !== 'trace') return board;
    board.classList.add('stroke-drawable');
    const point = event => {
      const {left,top,width,height} = image.getBoundingClientRect();
      return [(event.clientX - left) * 100 / width,(event.clientY - top) * 100 / height];
    };
    const append = event => {
      const at = point(event);
      const last = active.points.at(-1);
      if (Math.hypot(at[0] - last[0],at[1] - last[1]) < .6) return;
      active.points.push(at);
      active.ink.setAttribute('points',active.points.map(p => p.join(',')).join(' '));
    };
    board.onpointerdown = event => {
      if (active || settle || event.button !== 0) return;
      const ink = line([],'stroke-ink');
      active = {board,pointer:event.pointerId,ink,points:[point(event)]};
      board.setPointerCapture(event.pointerId);
      image.append(ink);
    };
    board.onpointermove = event => {
      if (active?.pointer !== event.pointerId) return;
      for (const sample of event.getCoalescedEvents?.() || []) append(sample);
      append(event);
    };
    board.onpointerup = event => {
      if (active?.pointer !== event.pointerId) return;
      append(event);
      const {points,ink} = active;
      active = null;
      const frame = requestAnimationFrame(() => {
        settle = null;
        ink.remove();
        const issue = strokeIssue(points,strokes[step][1],settings().tolerance);
        if (issue) error(issue);
        else accept();
      });
      settle = {frame,ink};
    };
    board.onpointercancel = board.onlostpointercapture = event => {
      if (active?.pointer === event.pointerId) clearInk();
    };
    return board;
  }
  function orderButtons() {
    return el('div',{class:'stroke-choices',role:'group','aria-label':'选择下一笔'},
      strokeChoices(model().strokes,step).map(({name,points,index},i) => {
        const graphic = boardArt();
        graphic.append(line(points,'stroke-done'));
        return button([graphic,el('span',null,name)],() => {
          if (index === step) accept();
          else error('order','[data-stroke-choice="' + i + '"]');
        },{'data-stroke-choice':i,'aria-label':'第 ' + (i + 1) + ' 个备选：' + name});
      }));
  }
  function draw(focus) {
    const {reading,example,rule,strokes} = model();
    const best = getBest(bestKey());
    const current = step < strokes.length ? strokes[step][0] : '';
    const instruction = phase !== 'write' ? '' : mode === 'order' ? '从下方选出下一笔。' :
      settings().guide === 'path' ? '从圆点出发，沿亮色笔画描。' :
        settings().guide === 'start' ? '圆点是落笔位置，请沿淡色字形描。' : '按照笔顺，在淡色字形上写。';
    panel.replaceChildren(el('div',{class:'stroke-selectors'},el('div',{class:'stroke-mode'},modes()),
      el('div',{class:'stroke-difficulty'},difficulty())),
      el('p',{class:'game-best'},'本档最佳：' + (best === null ? '—' : '失误与额外提示共 ' + (best - 1) + ' 次')),
      el('h2',{'data-stroke-title':'',tabindex:-1},char() + ' · ' + reading + ' · ' + (index + 1) + ' / ' + settings().characters.length),
      el('p',null,example + '｜已完成 ' + step + ' / ' + strokes.length + ' 笔'),
      picture(),el('p',{class:'stroke-feedback',role:'status'},message || instruction),
      ...(phase === 'write' && mode === 'order' ? [orderButtons()] : []),
      ...(phase === 'write' && mode === 'trace' && settings().guide !== 'path' ?
        [button(hinted ? '下一笔：' + current : '看下一笔',() => {
          clearInk();
          misses++;
          hinted = true;
          draw('[data-stroke-hint]');
        },{'data-stroke-hint':'',disabled:hinted})] : []),
      ...(phase === 'failed' ? [button('重写此字',() => retry(mode === 'order' ? '[data-stroke-choice]' : '[data-stroke-title]'),
        {class:'primary','data-stroke-retry':''})] : []),
      ...(phase === 'complete' ? [el('p',{class:'muted'},strokes.map(([name]) => name).join(' → ')),
        button(index + 1 === settings().characters.length ? '收好字帖' : '下一字',next,{class:'primary','data-stroke-next':''})] : []));
    if (focus) panel.querySelector(focus)?.focus();
  }
  start();
  return () => {
    clearInk();
    removeTouchButtons();
  };
}
