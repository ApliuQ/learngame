import {unitPractice} from './unit-practice.js';

export function bank(grade, subject, groups) {
  const items = [];
  const units = [];
  for (const [topic,title,text,reverse] of groups) {
    if (!units.includes(topic)) units.push(topic);
    const rows = text.trim().split(/\n|;/).map(line => line.trim().split('|'));
    if (rows.length < 4 || rows.some(row => row.length < 2 || row.length > 3 || !row.every(Boolean))) {
      throw new Error('题库格式错误：' + grade + '/' + subject + '/' + topic);
    }
    for (const [i,[clue,answer,reason]] of rows.entries()) {
      const explanation = reason?.trim() || `「${topic}」知识点：${clue} → ${answer}。`;
      const others = Array.from({length:rows.length - 1},(_,j) => rows[(i+j+1) % rows.length]);
      const wrong = [...new Set(others.map(([,value]) => value).filter(value => value !== answer))].slice(0,3);
      if (wrong.length < 3) throw new Error('题库选项不足：' + grade + '/' + subject + '/' + topic);
      const push = (prompt,correct,options,reason) => {
        items.push({kind:'subject',subject,id:grade + ':' + subject + ':' + items.length,topic,prompt,answer:correct,
          options:[correct,...options],explanation:reason});
      };
      push(title + '：' + clue,answer,wrong,explanation);
      if (subject === 'word' && /^[a-z]+(?:[- '][a-z]+)*$/i.test(clue) && /[\u3400-\u9fff]/u.test(answer)) {
        items.at(-1).vocabulary = {en:clue.toLowerCase(),zh:answer,topic};
      }
      if (!reverse) continue;
      const otherClues = others.filter(([,value]) => value !== answer).map(([value]) => value).slice(0,3);
      push(reverse + '：' + answer,clue,otherClues,explanation);
      const next = others.find(([,value]) => value !== answer);
      push('选择正确配对：① ' + clue + '；② ' + next[0],answer + '；' + next[1],
        [next[1] + '；' + answer,wrong[1] + '；' + next[1],answer + '；' + wrong[2]],
        `分别核对两组：① ${clue} → ${answer}；② ${next[0]} → ${next[1]}。`);
    }
  }
  return {units,items};
}
export function defineGrade(grade, groups, extras = {}) {
  return {...Object.fromEntries(Object.entries(groups).map(([subject,entries]) =>
    [subject,bank(grade,subject,entries.concat(unitPractice[grade]?.[subject] ?? []))])),...extras};
}
