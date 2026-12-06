export const subjects = {
  chinese:'语文',math:'数学',word:'英语',civics:'道德与法治',science:'科学',music:'音乐',art:'美术',
  pe:'体育与健康',it:'信息技术',history:'历史',geography:'地理',biology:'生物学',
  physics:'物理',chemistry:'化学',russian:'俄语',japanese:'日语',film:'影视与数字媒体艺术',
  drama:'戏剧',dance:'舞蹈',politics:'思想政治',tech:'通用技术',arts:'艺术',
  reader:'思想政治学生读本',
};
const primary = ['chinese','math','civics','science','music','art','pe'];
const junior = ['chinese','math','word','civics','history','music','art','pe','russian','japanese'];
const senior = ['chinese','math','word','politics','history','geography','physics','chemistry','biology','it','tech',
  'art','arts','pe','russian','japanese'];
export const gradeSubjects = {
  1:primary,2:primary,3:[...primary,'word','reader'],4:[...primary,'word'],5:[...primary,'word','reader'],6:[...primary,'word'],
  7:[...junior,'biology','geography'],
  8:[...junior,'biology','geography','physics','film','drama','dance'],
  9:[...junior,'physics','chemistry','film','drama','dance'],
  10:senior,11:senior,12:senior,
};
const names = ['一','二','三','四','五','六','七','八','九'];
export const gradeLabel = grade => grade <= 9 ? names[grade - 1] + '年级' : '高' + names[grade - 10];
export const gradeStages = [
  ['小学',[1,2,3,4,5,6]],['初中',[7,8,9]],['高中',[10,11,12]],
];
export const curriculumKey = (grade,subject) => grade + '.' + subject;
export const validCurriculum = (grade,subject) => gradeSubjects[grade]?.includes(subject) === true;

const packs = new Map();
const attempts = new Map();
export function loadGrade(grade) {
  if (!Object.hasOwn(gradeSubjects,grade)) throw new Error('请选择有效的年级');
  grade = Number(grade);
  if (!packs.has(grade)) {
    const attempt = attempts.get(grade) ?? 0;
    const path = `./grades/grade-${grade}.js` + (attempt ? '?retry=' + attempt : '');
    let timer;
    const timeout = new Promise((_,reject) => {
      timer = setTimeout(() => reject(new Error('题库加载超时')),8000);
    });
    packs.set(grade,Promise.race([import(path),timeout]).then(module => module.default).catch(error => {
      packs.delete(grade);
      attempts.set(grade,attempt + 1);
      throw error;
    }).finally(() => clearTimeout(timer)));
  }
  return packs.get(grade);
}
export async function loadCurriculum(grade,subject,level,unit = '') {
  if (!validCurriculum(grade,subject)) throw new Error('请选择该年级的学科');
  const pack = await loadGrade(grade);
  const bank = pack[subject];
  if (!bank) throw new Error('该题库尚未就绪');
  if (unit) {
    if (!bank.units.includes(unit)) throw new Error('该单元不存在');
    const items = bank.items.filter(item => item.topic === unit);
    return {...bank,units:[unit],items};
  }
  if (level && Number(grade) === 2 && subject === 'math') {
    const twoDigit = bank.items.filter(item => item.operation === '+' || item.operation === '−');
    const select = items => {
      const start = (level - 1) * 29 % items.length;
      return Array.from({length:Math.min(8,items.length)},(_,i) => items[(start + i) % items.length]);
    };
    const regroup = ({operation,terms:[a,b]}) => operation === '+' ? a % 10 + b % 10 >= 10 : a % 10 < b % 10;
    const items = ['+','−'].flatMap(operation => {
      const candidates = twoDigit.filter(item => item.operation === operation);
      return level <= 10 ? select(candidates.filter(item => !regroup(item))) :
        level <= 20 ? select(candidates.filter(regroup)) : select(candidates);
    });
    if (level > 20) for (const operation of ['×','÷']) items.push(...select(bank.items.filter(item => item.operation === operation)));
    return {...bank,items};
  }
  if (!level || bank.items.length <= 36) return bank;
  const start = (level - 1) * 29 % bank.items.length;
  return {...bank,items:Array.from({length:36},(_,i) => bank.items[(start + i) % bank.items.length])};
}
