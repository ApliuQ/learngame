import {learningSession} from './session.js';
import {play} from '../audio.js';

export const elementLevels = {
  easy:{name:'入门 · 常见非金属',boards:[
    [[1,'H','氢'],[6,'C','碳'],[7,'N','氮'],[8,'O','氧']],
    [[9,'F','氟'],[15,'P','磷'],[16,'S','硫'],[17,'Cl','氯']],
  ]},
  medium:{name:'进阶 · 常见金属',boards:[
    [[11,'Na','钠'],[12,'Mg','镁'],[13,'Al','铝'],[19,'K','钾']],
    [[20,'Ca','钙'],[26,'Fe','铁'],[29,'Cu','铜'],[30,'Zn','锌']],
  ]},
  hard:{name:'挑战 · 混合元素',boards:[
    [[2,'He','氦'],[5,'B','硼'],[10,'Ne','氖'],[14,'Si','硅'],[18,'Ar','氩']],
    [[24,'Cr','铬'],[25,'Mn','锰'],[28,'Ni','镍'],[47,'Ag','银'],[53,'I','碘']],
  ]},
};

export function matchElement(number,symbol,board) {
  return board.some(([atomicNumber,elementSymbol]) => number === atomicNumber && symbol === elementSymbol);
}

function shuffle(values) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i],values[j]] = [values[j],values[i]];
  }
  return values;
}

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply,guardExit} = ui;
  const panel = learningSession(container,ui,() => reset('[data-elements-title]'));
  let level = 'easy', index, attempts, finished, symbols, pairs, selected, feedback, wrongSymbol, lastPair;
  const board = () => elementLevels[level].boards[index];
  guardExit(() => !finished && (attempts > 0 || selected !== null));
  function reset(focus) {
    index = 0; attempts = 0; finished = false; deal(focus);
  }
  function deal(focus) {
    symbols = shuffle(board().map(([,symbol]) => symbol));
    pairs = new Set(); selected = null; feedback = ''; wrongSymbol = null; lastPair = null; draw(focus);
  }
  function next() {
    const {boards} = elementLevels[level];
    if (++index < boards.length) {deal('[data-elements-title]'); return;}
    finished = true;
    const count = boards.reduce((sum,items) => sum + items.length,0);
    const improved = recordBest(level,attempts);
    const supplied = attempts === count && sendSupply();
    play('victory');
    panel.replaceChildren(el('h2',{'data-elements-title':'',tabindex:-1},'元素归位完成'),
      el('p',{role:'status'},'配对 ' + count + ' 个元素，共试配 ' + attempts + ' 次。' +
        (improved ? ' 新纪录！' : '') + (supplied ? ' 已给星图远征送出补给。' : '')),
      button('再做一轮',() => reset('[data-elements-title]'),{class:'primary'}));
    panel.querySelector('[data-elements-title]').focus();
  }
  function draw(focus) {
    const items = board(), best = getBest(level);
    const done = pairs.size === items.length;
    const nameOf = number => items.find(([id]) => id === number)?.[2];
    panel.replaceChildren(
      el('p',null,'先选一个元素，再选它的化学符号。卡片上的数字是原子序数；元素符号区分大小写。可触控，也可用 Tab 和空格。'),
      picker('难度',Object.entries(elementLevels).map(([id,{name}]) => [id,name]),level,value => {level = value; reset('select');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : '试配 ' + best + ' 次')),
      el('h2',{'data-elements-title':'',tabindex:-1},'元素柜 ' + (index + 1) + ' / ' + elementLevels[level].boards.length),
      el('p',{class:'element-progress'},'本柜已归位 ' + pairs.size + ' / ' + items.length),
      el('div',{class:'element-pairing'},
        el('section',null,el('h3',null,'元素'),items.map(([number,symbol,name]) => pairs.has(number)
          ? el('div',{class:'element-paired' + (number === lastPair ? ' element-latest' : '')},number + ' · ' + name + ' → ' + symbol + ' ✓')
          : button(number + ' · ' + name,() => {
            selected = number; feedback = ''; wrongSymbol = null; lastPair = null;
            draw('.element-symbols button:not(:disabled)');
          },{'data-element-number':number,'aria-pressed':selected === number}))),
        el('section',{class:'element-symbols'},el('h3',null,'化学符号'),symbols.map(symbol => {
          const number = items.find(item => item[1] === symbol)[0];
          if (pairs.has(number)) return el('div',{class:'element-empty','aria-hidden':true});
          return button(symbol,() => {
            const name = nameOf(selected);
            attempts++;
            if (!matchElement(selected,symbol,items)) {
              wrongSymbol = symbol;
              play('wrong');
              feedback = name + '不是 ' + symbol + '，请再试。';
              draw('[data-element-symbol="' + symbol + '"]');
              return;
            }
            pairs.add(selected); lastPair = selected; selected = null; wrongSymbol = null;
            play('correct');
            feedback = name + '的符号是 ' + symbol + '。';
            draw(pairs.size === items.length ? '[data-elements-next]' : '[data-element-number]');
          },{'data-element-symbol':symbol,disabled:selected === null,class:wrongSymbol === symbol ? 'element-mismatch' : null});
        }))),
      el('p',{role:'status',class:wrongSymbol ? 'element-error' : null},feedback || (selected === null
        ? '已归位 ' + pairs.size + ' / ' + items.length + '，请选择元素。' : '已选 ' + nameOf(selected) + '，请选择化学符号。')),
      ...(done ? [button(index + 1 === elementLevels[level].boards.length ? '查看结算' : '打开下一柜',next,
        {class:'primary','data-elements-next':''})] : []));
    if (focus) panel.querySelector(focus)?.focus();
  }
  reset();
  return () => {};
}
