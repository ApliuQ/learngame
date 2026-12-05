import {learningSession,practiceClock} from './session.js';

const symbols = ['+','−','×','÷'];
export const twentyFourLevels = {
  easy:{name:'入门 · 可用加减乘',puzzles:[[1,1,1,8],[1,2,3,9],[1,3,6,6],[1,5,9,9],[2,2,5,9],[2,4,4,4],[2,6,7,9],[3,4,4,8],[3,6,9,9],[4,6,6,6],[6,6,6,8]]},
  medium:{name:'进阶 · 必用除法',puzzles:[[1,1,6,8],[1,3,7,9],[1,3,9,9],[2,5,6,9],[3,3,5,5],[3,5,5,9],[4,4,4,5],[4,5,5,8],[4,5,9,9],[4,7,7,7],[4,8,9,9],[5,5,8,8]]},
  hard:{name:'挑战 · 分数中间值',puzzles:[[1,3,4,6],[1,4,5,6],[1,5,5,5],[1,6,6,8],[3,3,7,7],[3,3,8,8],[4,4,7,7]]},
};
const integer = value => ({n:value,d:1,text:String(value)});
const gcd = (a,b) => b ? gcd(b,a % b) : a;

export function combineCards(a,op,b) {
  let n, d;
  if (op === '+' || op === '−') {
    n = a.n * b.d + (op === '+' ? 1 : -1) * b.n * a.d;
    d = a.d * b.d;
  } else if (op === '×') {
    n = a.n * b.n;
    d = a.d * b.d;
  } else if (op === '÷' && b.n) {
    n = a.n * b.d;
    d = a.d * b.n;
  } else return null;
  const divisor = gcd(Math.abs(n),Math.abs(d)) * Math.sign(d);
  return {n:n / divisor,d:d / divisor,text:'(' + a.text + ' ' + op + ' ' + b.text + ')'};
}

export function solve24(numbers,level = 'hard') {
  const operations = level === 'easy' ? symbols.slice(0,3) : symbols;
  const visited = new Set();
  function find(cards) {
    if (cards.length === 1) return cards[0].n === 24 * cards[0].d ? cards[0].text : null;
    const key = cards.map(card => card.n + '/' + card.d).sort().join(',');
    if (visited.has(key)) return null;
    visited.add(key);
    for (let i = 0; i < cards.length; i++) for (let j = 0; j < cards.length; j++) {
      if (i === j) continue;
      for (const op of operations) {
        if (i > j && (op === '+' || op === '×')) continue;
        const result = combineCards(cards[i],op,cards[j]);
        if (!result || (level !== 'hard' && result.d !== 1)) continue;
        const rest = cards.filter((_,k) => k !== i && k !== j);
        const solution = find([...rest,result]);
        if (solution) return solution;
      }
    }
    return null;
  }
  return find(numbers.map(integer));
}

export class TwentyFourRound {
  constructor(numbers) {
    this.cards = numbers.map(integer);
    this.history = [];
  }
  play(left,op,right) {
    if (left === right || !this.cards[left] || !this.cards[right]) return null;
    const result = combineCards(this.cards[left],op,this.cards[right]);
    if (!result) return null;
    this.history.push(this.cards);
    this.cards = this.cards.filter((_,i) => i !== left && i !== right).concat(result);
    return result;
  }
  undo() {
    if (this.history.length) this.cards = this.history.pop();
  }
  get solved() {
    return this.cards.length === 1 && this.cards[0].n === this.cards[0].d * 24;
  }
}

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply} = ui;
  const clock = practiceClock();
  const screen = learningSession(container,ui,() => next(true,0),clock.pause);
  let level = 'easy', index = -1, round, left = null, operation = null;
  let hint = '', seenHint = false, message = '', result;
  const next = (same = false,focus) => {
    const puzzles = twentyFourLevels[level].puzzles;
    if (!same) index = (index + 1) % puzzles.length;
    round = new TwentyFourRound(puzzles[index]);
    left = operation = null;
    hint = message = '';
    if (!same) seenHint = false;
    result = null;
    clock.reset();
    draw(focus);
  };
  const play = choice => {
    if (result || !round.cards[choice]) return;
    message = '';
    if (left === null || !operation) {
      left = left === choice ? null : choice;
    } else if (left === choice) {
      left = operation = null;
    } else {
      const merged = round.play(left,operation,choice);
      if (!merged) message = '不能除以 0，请换一张牌或运算符号。';
      else {
        left = operation = null;
        if (round.solved) {
          const seconds = clock.seconds();
          result = {seconds,improved:!seenHint && recordBest(level,seconds),supplied:!seenHint && sendSupply()};
        } else if (round.cards.length === 1) {
          message = '还没有得到 24：' + merged.text + ' = ' + (merged.d === 1 ? merged.n : merged.n + '/' + merged.d) +
            '。可撤销一步再试。';
        }
      }
    }
    draw(choice);
  };
  const select = symbol => {
    if (left === null || result) return;
    operation = operation === symbol ? null : symbol;
    draw(symbol);
  };
  const undo = () => {
    if (result || !round.history.length) return;
    round.undo();
    left = operation = null;
    message = '';
    draw('undo');
  };
  function draw(focus) {
    const best = getBest(level);
    const cardChoice = round.cards.map(({n,d,text},i) => button([
      el('small',null,'数字键 ' + (i + 1)),el('strong',null,d === 1 ? n : n + '/' + d),
      el('span',{class:'make-expression'},text),
    ],() => play(i),{class:'make-card' + (i === left ? ' selected' : ''),'aria-pressed':String(i === left),'data-card':i,
      disabled:!!result}));
    const status = el('p',{role:'status'},result ? '成功！' + round.cards[0].text + ' = 24 · 用时 ' + result.seconds +
      ' 秒' + (result.improved ? ' · 新纪录' : seenHint ? ' · 使用提示，不计最佳纪录' : '') +
      (result.supplied ? ' · 已给星图远征送出补给' : '') :
      message || (left === null ? '先选一张数字牌。' : operation ? '再选另一张牌。' : '选一个运算符号。'));
    screen.replaceChildren(
      el('p',null,'用完四张牌，每张恰好一次。两张牌通过 +、−、× 或 ÷ 合并；可以使用分数。'),
      picker('难度',Object.entries(twentyFourLevels).map(([key,value]) => [key,value.name]),level,value => {level = value; index = -1; next(false,'level');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best ? best + ' 秒' : '—')),
      el('p',{class:'muted'},'本题原始牌：' + twentyFourLevels[level].puzzles[index].join('、')),
      !result ? el('p',{class:'muted'},round.cards.length > 1 ? '还需合并 ' + (round.cards.length - 1) + ' 次。' : '四张原始牌均已用完。') : null,
      el('div',{class:'make-cards','aria-label':'数字牌'},cardChoice),
      el('div',{class:'actions','aria-label':'运算符号'},symbols.map((symbol,i) =>
        button(symbol,() => select(symbol),{'aria-label':['加','减','乘','除'][i],'aria-pressed':String(symbol === operation),
          'data-op':symbol,class:symbol === operation ? 'selected' : '',disabled:left === null || !!result}))),
      status,
      hint ? el('p',{class:'muted'},hint) : el('p',{class:'muted'},'键盘：1–4 选牌、+ − * / 运算、Backspace 撤销。'),
      el('div',{class:'actions'},
        button('撤销',undo,{disabled:!round.history.length || !!result,'data-undo':''}),
        button('查看示例解法',() => {
          seenHint = true;
          hint = '示例：' + solve24(twentyFourLevels[level].puzzles[index],level) + ' = 24。';
          draw('hint');
        },{disabled:!!result,'data-hint':''}),
        button('下一题',() => next(false,0),{class:result ? 'primary' : '', 'data-next':''})));
    if (result) screen.querySelector('[data-next]').focus();
    else if (focus === 'undo') (screen.querySelector('[data-undo]:not(:disabled)') ?? cardChoice[0]).focus();
    else if (focus === 'hint') screen.querySelector('[data-hint]').focus();
    else if (focus === 'level') screen.querySelector('select').focus();
    else if (typeof focus === 'number') (cardChoice[focus] ?? cardChoice[0])?.focus();
    else if (focus) [...screen.querySelectorAll('[data-op]')].find(node => node.dataset.op === focus)?.focus();
  }
  function keydown(event) {
    if (screen.hidden || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target.matches?.('select,input,textarea')) return;
    const symbol = symbols.includes(event.key) ? event.key : ({'-':'−','*':'×','/':'÷'})[event.key];
    if (/^[1-4]$/.test(event.key)) {event.preventDefault(); play(Number(event.key) - 1);}
    else if (symbol) {event.preventDefault(); select(symbol);}
    else if (event.key === 'Backspace') {event.preventDefault(); undo();}
  }
  next();
  window.addEventListener('keydown',keydown);
  return () => window.removeEventListener('keydown',keydown);
}
