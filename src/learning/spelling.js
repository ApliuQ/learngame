import {learningSession} from './session.js';

export const spellingLevels = {
  easy:{name:'入门 · 四个字母',words:[['book','书；可以翻页阅读'],['fish','鱼；生活在水里'],['milk','牛奶；乳制品']]},
  medium:{name:'进阶 · 五个字母',words:[['apple','苹果；一种水果'],['plant','植物；需要阳光和水'],['clock','钟；用于看时间']]},
  hard:{name:'挑战 · 六个字母',words:[['banana','香蕉；可剥皮的水果'],['pencil','铅笔；通常可以用橡皮擦掉笔迹'],['rabbit','兔子；长耳朵的动物']]},
};

const marks = {exact:'位置正确',near:'字母存在，位置错误',miss:'没有可匹配的此字母'};
const symbols = {exact:'✓',near:'↔',miss:'·'};

export function spellMarks(answer,guess) {
  const remaining = [...answer], result = Array(guess.length).fill('miss');
  for (const [i,letter] of [...guess].entries()) if (letter === answer[i]) {
    result[i] = 'exact';
    remaining[i] = null;
  }
  for (const [i,letter] of [...guess].entries()) {
    if (result[i] === 'exact') continue;
    const match = remaining.indexOf(letter);
    if (match < 0) continue;
    remaining[match] = null;
    result[i] = 'near';
  }
  return result;
}

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply,guardExit} = ui;
  const panel = learningSession(container,ui,() => reset('[data-spell-title]'));
  let level = 'easy', index, guess, history, total, solved, finished;
  const current = () => spellingLevels[level].words[index];
  const roundOver = () => history.length === 6 || history.at(-1)?.guess === current()[0];
  guardExit(() => !finished && (index > 0 || guess.length > 0 || history.length > 0));
  function reset(focus) {
    index = 0; total = 0; solved = 0; finished = false; clear(); draw(focus);
  }
  function clear() {guess = ''; history = [];}
  function next() {
    total += history.length;
    if (history.at(-1).guess === current()[0]) solved++;
    if (++index < spellingLevels[level].words.length) {clear(); draw('[data-spell-title]'); return;}
    finished = true;
    const improved = solved === index && recordBest(level,total);
    const supplied = solved === index && sendSupply();
    panel.replaceChildren(el('h2',{'data-spell-title':'',tabindex:-1},'拼写塔结算'),
      el('p',{role:'status'},'拼出 ' + solved + ' / ' + index + ' 个单词，共提交 ' + total + ' 次。' +
        (improved ? ' 新纪录！' : '') + (supplied ? ' 已给星图远征送出补给。' : '') +
        (solved < index ? ' 全部拼出才记录成绩。' : '')),
      button('再爬一轮',() => reset('[data-spell-title]'),{class:'primary'}));
    panel.querySelector('[data-spell-title]').focus();
  }
  function action(key,focus) {
    if (panel.hidden || finished || roundOver()) return false;
    const [answer] = current();
    if (key === 'Enter') {
      if (guess.length !== answer.length) return false;
      history.push({guess,marks:spellMarks(answer,guess)});
      guess = '';
      if (roundOver()) focus = '[data-spell-next]';
    } else if (key === 'Backspace') {
      if (!guess) return false;
      guess = guess.slice(0,-1);
    } else if (/^[a-z]$/.test(key)) {
      if (guess.length === answer.length) return false;
      guess += key;
    } else return false;
    draw(focus);
    return true;
  }
  function draw(focus) {
    const [word,clue] = current(), over = roundOver(), best = getBest(level);
    const tile = (letter,mark) => el('span',{class:'spell-tile' + (mark ? ' spell-' + mark : ''),
      'aria-label':letter && mark ? letter + '：' + marks[mark] : null},letter?.toUpperCase(),
      mark ? el('small',{'aria-hidden':'true'},symbols[mark]) : null);
    const keyButton = (key,label,disabled) => {
      const selector = '[data-spell-key="' + key + '"]';
      return button(label,event => action(key,event.detail === 0 ? selector : null),
        {'data-spell-key':key,disabled,'aria-label':key === 'Backspace' ? '退格' : null});
    };
    panel.replaceChildren(
      el('p',null,'看中文线索，拼出目标单词。每层最多尝试六次；可用屏幕键盘或直接按英文字母、退格和 Enter。'),
      picker('难度',Object.entries(spellingLevels).map(([id,{name}]) => [id,name]),level,value => {level = value; reset('select');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : '提交 ' + best + ' 次')),
      el('h2',{'data-spell-title':'',tabindex:-1},'拼写塔第 ' + (index + 1) + ' / ' + spellingLevels[level].words.length + ' 层'),
      el('p',{class:'spell-clue'},word.length + ' 个字母 · ' + clue),
      el('div',{class:'spell-legend'},Object.entries(marks).map(([key,label]) => el('span',{class:'spell-' + key},symbols[key] + ' ' + label))),
      el('div',{class:'spell-board',style:'--letters:' + word.length},history.map(row =>
        el('div',{class:'spell-row'},[...row.guess].map((letter,i) => tile(letter,row.marks[i])))),
      over ? null : el('div',{class:'spell-row','aria-label':'当前拼写'},Array.from({length:word.length},(_,i) => tile(guess[i])))),
      el('p',{role:'status'},over ? (history.at(-1).guess === word ? '拼对了：' : '机会已用完，正确拼写：') + word :
        '还可提交 ' + (6 - history.length) + ' 次' + (guess ? ' · 当前：' + guess.toUpperCase() : '')),
      over ? button(index + 1 === spellingLevels[level].words.length ? '查看结算' : '上一层楼',next,
        {class:'primary','data-spell-next':''}) :
        el('div',{class:'spell-keyboard',role:'group','aria-label':'屏幕键盘'},['qwertyuiop','asdfghjkl','zxcvbnm'].map(row =>
          el('div',null,[...row].map(key => keyButton(key,key.toUpperCase(),false)))),
        el('div',null,keyButton('Backspace','退格',!guess),keyButton('Enter','提交',guess.length !== word.length))));
    if (focus) panel.querySelector(focus)?.focus();
  }
  function keydown(event) {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.isComposing ||
      event.target.matches?.('input, textarea, select') || event.key === 'Enter' && event.target.matches?.('button')) return;
    if (action(event.key.length === 1 ? event.key.toLowerCase() : event.key)) event.preventDefault();
  }
  reset();
  window.addEventListener('keydown',keydown);
  return () => window.removeEventListener('keydown',keydown);
}
