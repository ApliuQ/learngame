import {pathToFileURL} from 'node:url';
import {gradeSubjects, loadCurriculum} from '../src/curriculum.js';
import {numericQuestion} from '../src/practice.js';

const normalize = value => String(value).normalize('NFKC').trim().toLowerCase()
  .replace(/\s+/gu,' ').replace(/[。.!?]+$/u,'').trim();

export function auditQuestions(items) {
  const issues = [];
  const seen = new Map();
  for (const item of items) {
    let {prompt,answer,options} = item;
    if (item.kind === 'math') {
      ({prompt,options} = numericQuestion(item,'choice',() => 0.5));
      answer = item.result;
    }
    const report = type => issues.push({type,prompt,answer});
    if (typeof item.explanation !== 'string' || !item.explanation.trim()) report('缺少解析');
    if (!normalize(prompt ?? '') || !normalize(answer ?? '') || !Array.isArray(options)) {
      report('题干、答案或选项无效');
      continue;
    }
    const stem = normalize(prompt);
    const correct = normalize(answer);
    if (seen.has(stem)) {
      report(seen.get(stem) === correct ? '重复题' : '答案歧义：同一题干有不同答案');
    } else {
      seen.set(stem,correct);
    }
    const labels = options.map(normalize);
    if (labels.length !== 4 || labels.some(label => !label)) report('选项不完整');
    if (new Set(labels).size !== labels.length) report('选项重复');
    if (!options.includes(answer)) report('正确答案不在选项中');
    if (labels.filter(label => label === correct).length > 1) {
      report('答案歧义：多个选项等同于正确答案');
    }
  }
  return issues;
}

export async function auditCurriculum() {
  const issues = [];
  let banks = 0;
  let total = 0;
  let full = 0;
  for (const [grade,subjects] of Object.entries(gradeSubjects)) {
    for (const subject of subjects) {
      const {items} = await loadCurriculum(grade,subject);
      banks++;
      total += items.length;
      if (items.length >= 100) full++;
      issues.push(...auditQuestions(items).map(issue => ({grade,subject,...issue})));
    }
  }
  return {banks,total,full,issues};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {banks,total,full,issues} = await auditCurriculum();
  for (const {grade,subject,type,prompt,answer} of issues) {
    console.error(`${grade}.${subject} ${type}：${prompt}（答案：${answer}）`);
  }
  console.log(`题库 ${banks} 个，共 ${total} 题；达到 100 题 ${full} 个；发现 ${issues.length} 项问题。`);
  if (issues.length) process.exitCode = 1;
}
