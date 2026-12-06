import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {auditCurriculum, auditQuestions} from '../scripts/audit-curriculum.mjs';

test('题库自检识别规范化后的重复题、重复选项、缺失答案和歧义',() => {
  const options = ['甲','乙','丙','丁'];
  const issues = auditQuestions([
    {prompt:'A？',answer:'甲',options},
    {prompt:' ａ? ',answer:'甲',options},
    {prompt:'A',answer:'乙',options},
    {prompt:'B',answer:'甲',options:['甲',' 甲 ','丙','丁']},
    {prompt:'C',answer:'戊',options},
  ].map(item => ({...item,explanation:'知识点说明'})));
  assert.deepEqual(issues.map(({type}) => type),[
    '重复题',
    '答案歧义：同一题干有不同答案',
    '选项重复',
    '答案歧义：多个选项等同于正确答案',
    '正确答案不在选项中',
  ]);
});

test('题库自检报告未提供解析和只含空白的解析',() => {
  const item = {prompt:'示例',answer:'甲',options:['甲','乙','丙','丁']};
  assert.deepEqual(auditQuestions([item]).map(issue => issue.type),['缺少解析']);
  assert.deepEqual(auditQuestions([{...item,explanation:' \n '}]).map(issue => issue.type),['缺少解析']);
});

test('所有年级和学科的题库均通过质量自检',async () => {
  const {banks,total,issues} = await auditCurriculum();
  assert.deepEqual(issues,[]);
  const readme = await readFile(new URL('../README.md',import.meta.url),'utf8');
  assert.ok(readme.includes(banks + ' 个题库、' + total.toLocaleString('en-US') + ' 题'),'README 题库统计已过期');
});
