import {subjectBanks} from '../subjects.js';
import {defineGrade} from './builder.js';
import {mathBank} from './math.js';

const legacy = Object.fromEntries(Object.entries(subjectBanks).map(([subject,items]) =>
  [subject,{items,units:[...new Set(items.map(item => item.topic))]}]));
export default defineGrade(2,{
  pe:[
    ['基本运动技能','选择适合这个任务的动作','把软球送入远处框中|投掷;两脚同时越过地上的横线|跳跃;两手迎接抛来的软球|接球;转向绕过地上的圆锥|绕行','选这个动作最适合完成的任务'],
    ['健康行为','这个情境怎样做较合适？',`接力出发前|在起跑线后等待;做完运动出汗|擦汗并适量补水;发现练习地面有积水|绕开并报告老师;热身时同伴离你太近|拉开安全距离`],
  ],
},{...legacy,math:mathBank(2)});
