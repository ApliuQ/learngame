import {calculationOptions, explainArithmetic} from '../practice.js';

const math = (topic,expression,result,steps) => {
  const answer = String(result);
  return {kind:'subject',subject:'math',id:'math:'+expression,topic,prompt:expression,answer,
    explanation:steps + '；答案是 ' + answer + '。',options:calculationOptions(result,String)};
};
const series = (length,fn) => Array.from({length},(_,i) => fn(i));
const extensions = {
  1:i => {
    const a = 11+i, b = i%9+1;
    return math('100以内数的认识','比 '+a+' 大 '+b+' 的数是？',a+b,'把原数和增加的数量相加');
  },
  3:i => {
    const a = i%9+1,b = i+2;
    return math('分数的初步认识','把一个整体平均分成 '+b+' 份，其中 '+a+' 份写成 '+a+'/（　），分母是？',b,'分母表示整体被平均分成的总份数');
  },
  4:i => {
    const a = 20+i,b = i%4+5;
    return math('三角形','三角形两个内角分别是 '+a+'° 和 '+b+'°，第三个内角是多少度？',180-a-b,'用内角和 180° 减去已知的两个角');
  },
  5:i => {
    const a = i+4,b = i%7+2;
    return math('长方体和正方体','长方体的长、宽、高分别是 '+a+'、'+b+' 和 3 厘米，体积是多少立方厘米？',3*a*b,'长方体体积等于长乘宽乘高');
  },
  6:i => {
    const a = i+4,b = i%4+2;
    return math('比和比例','如果 x : '+a+' = '+b+' : 2，2x 等于多少？',a*b,'按比例的内项积等于外项积，2x 等于另外两个数的积');
  },
  7:i => {
    const a = i+3,b = i%4+1;
    return math('有理数','−'+a+' + '+b+' 等于多少？',b-a,'异号两数相加，用绝对值大的减去小的，再取绝对值较大者的符号；绝对值相等时和为零');
  },
  8:i => {
    const n = i+1;
    return math('勾股定理','直角三角形的两条直角边分别长 '+3*n+' 和 '+4*n+'，斜边长多少？',5*n,'把两条直角边的平方相加再开平方');
  },
  9:i => {
    const a = i+6,b = i%4+2;
    return math('反比例函数','反比例函数 y = k/x 的图象经过点 ('+a+', '+b+')，k 等于多少？',a*b,'将点的坐标代入 y = k/x，再将等式两边乘 x，得到 k = xy');
  },
  10:i => {
    const a = i+5,b = i%5+2;
    return math('三角函数','半径为 '+a+' 的圆中，圆心角为 π/'+b+' 的扇形弧长乘以 '+b+' 再除以 π，结果是多少？',a,'弧长是半径乘以弧度角；再乘上角度表达式的分母并除以 π，恰好还原半径');
  },
  11:i => {
    const a = i+2,b = i%7+3;
    return math('空间向量','向量 (1, '+a+', 0) 与 ('+b+', 2, 1) 的数量积是多少？',b+2*a,'对应分量相乘，再把各项相加');
  },
  12:i => {
    const a = i+4;
    return math('计数原理','从 '+a+' 人中选出两人组成不分职务的小组，有多少种选法？',a*(a-1)/2,'按先后顺序选两人有 n(n−1) 种，每组被数了两次，所以再除以 2');
  },
};
function elementary(a,operation,b,topic,limit) {
  const result = operation === '+' ? a+b : operation === '−' ? a-b : operation === '×' ? a*b : a/b;
  const item = {kind:'math',terms:[a,b],operation,result,limit,expression:a+' '+operation+' '+b,topic};
  return {...item,explanation:explainArithmetic(item)};
}
export function mathBank(grade) {
  let items = [];
  if (grade === 1 || grade === 2) {
    const max = grade === 1 ? 20 : 99, min = grade === 1 ? 0 : 10;
    for (let a = min; a <= max; a++) for (let b = min; b <= max; b++) {
      if (a+b <= max) items.push(elementary(a,'+',b,grade === 1 ? '20以内的加法' : '两位数加法',max));
      if (a>=b) items.push(elementary(a,'−',b,grade === 1 ? '20以内的减法' : '两位数减法',max));
    }
    if (grade === 2) for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) {
      items.push(elementary(a,'×',b,'表内乘法',81),elementary(a*b,'÷',b,'表内除法',81));
    }
  } else if (grade === 3) {
    items = series(120,i => {
      const a = 12+i, b = i%7+2;
      return i%2 ? math('多位数乘一位数',a+' × '+b+' = ?',a*b,'按数位拆分多位数，分别相乘后把积相加') : math('一位数除多位数',a*b+' ÷ '+b+' = ?',a,'用乘法验算，商乘除数等于被除数');
    });
  } else if (grade === 4) {
    items = series(120,i => {
      const a = 103+i, b = 11+i%20;
      return i%2 ? math('三位数乘两位数',a+' × '+b+' = ?',a*b,'把两位数拆成整十数和个位数，分别相乘后把积相加') : math('除数是两位数的除法',a*b+' ÷ '+b+' = ?',a,'用乘法验算，商乘除数等于被除数');
    });
  } else if (grade === 5) {
    items = series(120,i => {
      const a = 13+i, b = i%8+2;
      return math('小数乘法',(a/10)+' × '+b+' = ?',a*b/10,'把小数乘数扩大到 10 倍做整数乘法，再把所得的积除以 10');
    });
  } else if (grade === 6) {
    items = series(120,i => {
      const a = 12+i, b = i%8+2;
      return math('百分数',a+'% × '+(b*100)+' = ?',a*b,'把百分数写成分母为 100 的分数，再做乘法');
    });
  } else if (grade === 7) {
    items = series(120,i => {
      const a = i+2,b = i%5+2,c = a*b-(i%11);
      return math('一元一次方程',b+'x − '+c+' = '+(i%11)+'，x = ?',a,'先将常数项移到等式右边，再把等式两边同时除以 x 的系数');
    });
  } else if (grade === 8) {
    items = series(120,i => {
      const a = i+3,b = i%5+2;
      return math('一次函数','y = '+b+'x − '+(i%9)+'，当 x = '+a+' 时 y = ?',a*b-(i%9),'把给定的 x 代入，先乘后减');
    });
  } else if (grade === 9) {
    items = series(120,i => {
      const a = i+2,b = i%7+1;
      return math('二次函数','y = (x − '+a+')² − '+b+' 取最小值时，x 等于多少？',a,'平方项非负，括号内等于零时函数取最小值');
    });
  } else if (grade === 10) {
    items = series(120,i => {
      const a = i+2,b = i%5+2;
      return math('函数的概念','已知 f(x) = '+b+'x + 1，f('+a+') 等于多少？',a*b+1,'把指定数代入 x，先乘以系数再加 1');
    });
  } else if (grade === 11) {
    items = series(120,i => {
      const a = i+2,b = i%9+1;
      return math('数列','等差数列首项为 '+a+'、公差为 '+b+'，第 '+(i%13+2)+' 项是多少？',a+b*(i%13+1),'用首项加上 (n−1) 个公差');
    });
  } else {
    items = series(120,i => {
      const a = i+2,b = i%7+2,c = i%4+1;
      return math('导数与函数','f(x) = '+a+'x² + '+b+'x，在 x = '+c+' 处的导数是多少？',2*a*c+b,'用幂法则把二次项变为一次项，一次项的导数等于其系数，再代入给定的 x');
    });
  }
  if (grade !== 2) items.push(...series(60,extensions[grade]));
  return {items,units:[...new Set(items.map(x => x.topic))]};
}
