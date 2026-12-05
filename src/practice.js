import {subjectItems, subjectNames} from './subjects.js';

export const arenas = {
  word:{name:'单词擂台',icon:'📚',description:'看图学词 · 英汉互译'},
  math:{name:'数学擂台',icon:'🧮',description:'两位数加减法 · 进位与退位'},
  chinese:{name:'语文擂台',icon:'✍️',description:'拼音识字 · 部首量词 · 古诗'},
  science:{name:'科学擂台',icon:'🔬',description:'动植物 · 天气 · 材料与磁铁'},
  civics:{name:'道德与法治擂台',icon:'🤝',description:'安全 · 礼仪 · 合作与环保'},
  music:{name:'音乐擂台',icon:'🎵',description:'唱名 · 节奏 · 乐器'},
  art:{name:'美术擂台',icon:'🎨',description:'颜色 · 形状 · 工具与手工'},
  grade2:{name:'二年级综合擂台',icon:'🎒',description:'七科轮换 · 含表内乘法'},
};
export const mathFormats = {number:'输入数字',choice:'四选一'};
export const usesNumbers = arena => arena === 'math' || arena === 'grade2';
export const mixedGroups = ['arithmetic','multiply','word',...Object.keys(subjectNames)];
const gradeWords = [
  ['cat','猫'],['dog','狗'],['fish','鱼'],['bird','鸟'],['rabbit','兔子'],['duck','鸭'],
  ['red','红色'],['blue','蓝色'],['green','绿色'],['yellow','黄色'],['black','黑色'],['white','白色'],
  ['book','书'],['pencil','铅笔'],['bag','书包'],['desk','课桌'],['ruler','尺子'],['chair','椅子'],
  ['apple','苹果'],['banana','香蕉'],['milk','牛奶'],['egg','鸡蛋'],['cake','蛋糕'],['water','水'],
].map(([en,zh]) => ({en,zh}));

const add = '+', subtract = '−', multiply = '×';
function makeProblem(terms, operation, result, limit) {
  const kind = 'math';
  const item = {kind,terms,operation,result,limit,expression:terms.join(' ' + operation + ' ')};
  return {...item,explanation:explainArithmetic(item)};
}
export const questionKey = item => item.kind === 'subject' ? 'subject:' + item.id :
  item.kind === 'math' ? 'math:' + item.expression : item.en.trim().toLowerCase();
export const questionGroup = item => item.kind === 'subject' ? item.subject :
  item.kind !== 'math' ? 'word' : item.operation === multiply ? 'multiply' : 'arithmetic';
export function mathStage(level) {
  if (level == null) return '基础与进退位';
  if (level <= 10) return '不进位、不退位';
  if (level <= 20) return '进位与退位';
  if (level <= 30) return '加减综合';
  return '加减综合与连加连减';
}
export function practiceSummary(arena, level) {
  if (arena === 'math') return '两位数加减 · ' + mathStage(level);
  if (arena === 'grade2') {
    const table = level == null || level > 20 ? '1–9 的乘法口诀' : level <= 10 ? '1–5 的乘法口诀' : '1–7 的乘法口诀';
    return '七科学习 · 100 以内加减 · ' + table;
  }
  return arenas[arena]?.description || '';
}

function takeSample(items, count, rng) {
  for (let i = 0, length = Math.min(items.length,count); i < length; i++) {
    const j = i + Math.floor(rng() * (items.length - i));
    [items[i],items[j]] = [items[j],items[i]];
  }
  return items.slice(0,count);
}
function pairs(min, limit, operation, level, rng, count = 18, usable = () => true) {
  const candidates = [];
  for (let a = min; a <= 99; a++) {
    for (let b = min; b <= 99; b++) {
      const plus = operation === add;
      const result = plus ? a + b : a - b;
      if (result < 0 || result > limit || !usable(result)) continue;
      const regroup = plus ? a % 10 + b % 10 >= 10 : a % 10 < b % 10;
      if (level != null && (level <= 10 && regroup || level > 10 && level <= 20 && !regroup)) continue;
      candidates.push([a,b,result]);
    }
  }
  return takeSample(candidates,count,rng).map(([a,b,result]) => makeProblem([a,b],operation,result,limit));
}
function chains(operation, rng) {
  const candidates = pairs(10,99,operation,null,rng,16,value => operation === add ? value <= 89 : value >= 10);
  return candidates.map(({terms,result}) => {
    const plus = operation === add;
    const maximum = plus ? 99 - result : result;
    const third = 10 + Math.floor(rng() * (maximum - 9));
    return makeProblem([...terms,third],operation,plus ? result + third : result - third,99);
  });
}
function tables(level, rng) {
  const maximum = level == null || level > 20 ? 9 : level <= 10 ? 5 : 7;
  const candidates = [];
  for (let a = 1; a <= maximum; a++) {
    for (let b = 1; b <= maximum; b++) candidates.push(makeProblem([a,b],multiply,a*b,81));
  }
  return takeSample(candidates,24,rng);
}
export function practiceItems(arena, level, rng = Math.random) {
  if (arena === 'math') {
    const basic = [add,subtract].flatMap(op => {
      if (level == null || level > 20) return [...pairs(10,99,op,1,rng,9),...pairs(10,99,op,11,rng,9)];
      return pairs(10,99,op,level,rng);
    });
    return level > 30 ? [...basic,...chains(add,rng),...chains(subtract,rng)] : basic;
  }
  if (arena === 'grade2') {
    return [add,subtract].flatMap(op => [...pairs(1,100,op,1,rng,8),...pairs(1,100,op,11,rng,8)])
      .concat(tables(level,rng),gradeWords,Object.keys(subjectNames).flatMap(subject => subjectItems(subject,level)));
  }
  if (Object.hasOwn(subjectNames,arena)) return subjectItems(arena,level);
  throw new Error('单词擂台需要选择词表');
}
export function numericQuestion(item, format, rng) {
  const {result,limit,operation,terms} = item;
  const alternatives = new Set();
  const adjacent = [result + 1,result - 1,result + 10,result - 10,result + 2,result - 2,result + 20,result - 20];
  const candidates = operation === multiply ? [result + terms[0],result - terms[1],...adjacent] : adjacent;
  for (const value of candidates) {
    if (value >= 0 && value <= limit && value !== result) alternatives.add(value);
  }
  const options = [result,...takeSample([...alternatives],3,rng)];
  takeSample(options,options.length,rng);
  return {mode:format === 'choice' ? 'math-choice' : 'number',prompt:item.expression + ' = ？',options,
    answer:format === 'choice' ? options.indexOf(result) : result};
}
export function subjectQuestion(item, rng) {
  const options = [...item.options];
  takeSample(options,options.length,rng);
  return {mode:'subject-choice',prompt:item.prompt,options,answer:options.indexOf(item.answer)};
}
export function explainArithmetic({terms:[a,b,...rest],result,operation}) {
  if (operation === '÷') return `用乘法验算：${b} × ${result} = ${a}。`;
  if (operation === multiply) return `把 ${a} 个 ${b} 相加，得 ${result}。`;
  if (rest.length) {
    const first = operation === add ? a + b : a - b;
    return `从左到右：先算 ${a} ${operation} ${b} = ${first}，再算 ${first} ${operation} ${rest.join(' ' + operation + ' ')} = ${result}。`;
  }
  if (Math.max(a,b,result) >= 100) {
    const tens = Math.floor(b / 10) * 10, ones = b % 10;
    const first = operation === add ? a + tens : a - tens;
    return `把 ${b} 拆成 ${tens} 和 ${ones}：先算 ${a} ${operation} ${tens} = ${first}，再算 ${first} ${operation} ${ones} = ${result}。`;
  }
  if (Math.max(a,b) >= 10 || result >= 10) {
    const ones = a % 10, other = b % 10;
    const tens = Math.floor(a / 10), otherTens = Math.floor(b / 10);
    if (operation === add) {
      const carry = Number(ones + other >= 10);
      return `竖式先算个位：${ones} + ${other} = ${ones + other}${carry ? '，满十向十位进 1' : '，不进位'}；十位算 ${tens} + ${otherTens}${carry ? ' + 1' : ''}，结果是 ${result}。`;
    }
    const borrow = Number(ones < other);
    return `竖式先算个位：${borrow ? '个位不够减，向十位借 1 当作 10，算 ' : ''}${ones + borrow * 10} − ${other}；十位算 ${tens - borrow} − ${otherTens}，结果是 ${result}。`;
  }
  return operation === subtract ? `从 ${a} 中去掉 ${b}，还剩 ${result}。` : `从 ${a} 往后数 ${b} 个数，得到 ${result}。`;
}
export function explainQuestion({word}) {
  if (word.explanation?.trim()) return word.explanation;
  if (word.kind === 'math') return explainArithmetic(word);
  if (word.kind === 'subject') {
    const clue = word.prompt.replace(/^[^：]{1,24}：/u,'');
    return '「' + word.topic + '」中，“' + clue + '”对应“' + word.answer + '”。';
  }
  return '词义：' + word.en + ' 表示“' + word.zh + '”。';
}
