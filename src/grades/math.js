const math = (topic,expression,result,steps = [1,2,3]) => {
  const answer = String(result);
  return {kind:'subject',subject:'math',id:'math:'+expression,topic,prompt:expression,answer,
    options:[answer,...steps.map(d => String(Number(result)+d))]};
};
const series = (length,fn) => Array.from({length},(_,i) => fn(i));
const extensions = {
  1:i => {
    const a = 11+i, b = i%9+1;
    return math('100以内数的认识','比 '+a+' 大 '+b+' 的数是？',a+b);
  },
  3:i => {
    const a = i%9+1,b = i+2;
    return math('分数的初步认识','把一个整体平均分成 '+b+' 份，其中 '+a+' 份写成 '+a+'/（　），分母是？',b);
  },
  4:i => {
    const a = 20+i,b = i%4+5;
    return math('三角形','三角形两个内角分别是 '+a+'° 和 '+b+'°，第三个内角是多少度？',180-a-b);
  },
  5:i => {
    const a = i+4,b = i%7+2;
    return math('长方体和正方体','长方体的长、宽、高分别是 '+a+'、'+b+' 和 3 厘米，体积是多少立方厘米？',3*a*b);
  },
  6:i => {
    const a = i+4,b = i%4+2;
    return math('比和比例','如果 x : '+a+' = '+b+' : 2，2x 等于多少？',a*b);
  },
  7:i => {
    const a = i+3,b = i%4+1;
    return math('有理数','−'+a+' + '+b+' 等于多少？',b-a);
  },
  8:i => {
    const n = i+1;
    return math('勾股定理','直角三角形的两条直角边分别长 '+3*n+' 和 '+4*n+'，斜边长多少？',5*n);
  },
  9:i => {
    const a = i+6,b = i%4+2;
    return math('反比例函数','反比例函数 y = k/x 的图象经过点 ('+a+', '+b+')，k 等于多少？',a*b);
  },
  10:i => {
    const a = i+5,b = i%5+2;
    return math('三角函数','半径为 '+a+' 的圆中，圆心角为 π/'+b+' 的扇形弧长乘以 '+b+' 再除以 π，结果是多少？',a);
  },
  11:i => {
    const a = i+2,b = i%7+3;
    return math('空间向量','向量 (1, '+a+', 0) 与 ('+b+', 2, 1) 的数量积是多少？',b+2*a);
  },
  12:i => {
    const a = i+4;
    return math('计数原理','从 '+a+' 人中选出两人组成不分职务的小组，有多少种选法？',a*(a-1)/2);
  },
};
function elementary(a,operation,b,topic,limit) {
  const result = operation === '+' ? a+b : operation === '−' ? a-b : operation === '×' ? a*b : a/b;
  return {kind:'math',terms:[a,b],operation,result,limit,expression:a+' '+operation+' '+b,topic};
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
      return i%2 ? math('多位数乘一位数',a+' × '+b+' = ?',a*b) : math('一位数除多位数',a*b+' ÷ '+b+' = ?',a);
    });
  } else if (grade === 4) {
    items = series(120,i => {
      const a = 103+i, b = 11+i%20;
      return i%2 ? math('三位数乘两位数',a+' × '+b+' = ?',a*b) : math('除数是两位数的除法',a*b+' ÷ '+b+' = ?',a);
    });
  } else if (grade === 5) {
    items = series(120,i => {
      const a = 13+i, b = i%8+2;
      return math('小数乘法',(a/10)+' × '+b+' = ?',a*b/10);
    });
  } else if (grade === 6) {
    items = series(120,i => {
      const a = 12+i, b = i%8+2;
      return math('百分数',a+'% × '+(b*100)+' = ?',a*b);
    });
  } else if (grade === 7) {
    items = series(120,i => {
      const a = i+2,b = i%5+2,c = a*b-(i%11);
      return math('一元一次方程',b+'x − '+c+' = '+(i%11)+'，x = ?',a);
    });
  } else if (grade === 8) {
    items = series(120,i => {
      const a = i+3,b = i%5+2;
      return math('一次函数','y = '+b+'x − '+(i%9)+'，当 x = '+a+' 时 y = ?',a*b-(i%9));
    });
  } else if (grade === 9) {
    items = series(120,i => {
      const a = i+2,b = i%7+1;
      return math('二次函数','y = (x − '+a+')² − '+b+' 取最小值时，x 等于多少？',a);
    });
  } else if (grade === 10) {
    items = series(120,i => {
      const a = i+2,b = i%5+2;
      return math('函数的概念','已知 f(x) = '+b+'x + 1，f('+a+') 等于多少？',a*b+1);
    });
  } else if (grade === 11) {
    items = series(120,i => {
      const a = i+2,b = i%9+1;
      return math('数列','等差数列首项为 '+a+'、公差为 '+b+'，第 '+(i%13+2)+' 项是多少？',a+b*(i%13+1));
    });
  } else {
    items = series(120,i => {
      const a = i+2,b = i%7+2,c = i%4+1;
      return math('导数与函数','f(x) = '+a+'x² + '+b+'x，在 x = '+c+' 处的导数是多少？',2*a*c+b);
    });
  }
  if (grade !== 2) items.push(...series(60,extensions[grade]));
  return {items,units:[...new Set(items.map(x => x.topic))]};
}
