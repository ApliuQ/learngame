import {subjectItems, subjectNames} from './subjects.js';
import {explainArithmetic, takeSample} from './practice.js';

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
