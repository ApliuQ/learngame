import assert from 'node:assert/strict';
import test from 'node:test';
import {arenas, mixedGroups, numericQuestion, questionGroup, questionKey} from '../src/practice.js';
import {practiceItems} from '../src/legacy-practice.js';
import {subjectBanks} from '../src/subjects.js';
import {Battle} from '../src/engine.js';
import {getProgress, getRecords, getWrongBook, recordSolo} from '../src/storage.js';

const rng = seed => () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 2 ** 32);
const solve = ({operation,terms}) => terms.slice(1).reduce((total,n) =>
  operation === '+' ? total + n : operation === '−' ? total - n : total * n,terms[0]);
const regroup = ({operation,terms:[a,b]}) => operation === '+' ? a % 10 + b % 10 >= 10 : a % 10 < b % 10;
test('数学题的运算数和结果受限，关卡递进且都包含加减',() => {
  for (const level of [undefined,1,10,11,20,21,30,31,50]) {
    for (const random of [rng(2),rng(42),() => 0,() => .999999]) {
      const problems = practiceItems('math',level,random);
      assert.deepEqual(new Set(problems.map(p => p.operation)),new Set(['+','−']));
      assert.equal(new Set(problems.map(questionKey)).size,problems.length);
      assert.equal(problems.some(regroup),level == null || level > 10);
      if (level >= 11 && level <= 20) assert.ok(problems.every(regroup));
      for (const operation of ['+','−']) {
        assert.equal(problems.filter(p => p.terms.length === 3 && p.operation === operation).length,level >= 31 ? 16 : 0);
      }
      for (const item of problems) {
        assert.ok(item.terms.every(t => t >= 10 && t <= 99));
        assert.equal(item.result,solve(item));
        assert.ok(item.result >= 0 && item.result <= 99);
        const q = numericQuestion(item,'choice',random);
        assert.equal(new Set(q.options).size,4);
        assert.equal(q.options[q.answer],item.result);
        assert.ok(q.options.every(option => option >= 0 && option <= 99));
      }
    }
  }
});
test('同场支持数字作答、输入零、超时和电脑自动作答',() => {
  const items = practiceItems('math',1,() => 0);
  const zero = items.find(item => item.result === 0);
  const ordered = [zero,...items.filter(item => item !== zero)];
  const bot = {minMs:100,maxMs:100,accuracy:1,superDelayMs:50};
  const battle = new Battle(ordered,{arena:'math',mathFormat:'number',timePerQuestion:5},bot,() => .99);
  battle.start(0);
  assert.equal(battle.players[0].question.answer,0);
  assert.equal(battle.answer(0,0,30).type,'correct');
  assert.equal(battle.tick(100)[0].type,'correct');
  battle.tick(750);
  assert.equal(battle.answer(0,999,900).type,'wrong');
  battle.tick(1550);
  assert.equal(battle.answer(0,battle.players[0].question.answer,6550).type,'timeout');
  assert.equal(battle.summary().players[0].missed[0].kind,'math');
});
test('综合闯关轮换七科和乘法，保留英语选择题及运算范围',() => {
  for (const [level,max] of [[1,5],[11,7],[21,9],[undefined,9]]) {
    const problems = practiceItems('grade2',level,rng(42));
    assert.deepEqual(new Set(problems.map(questionGroup)),new Set(mixedGroups));
    for (const item of problems.filter(item => item.kind === 'math')) {
      assert.equal(item.result,solve(item));
      assert.ok(item.result >= 0 && item.result <= 100);
      if (item.operation === '×') assert.ok(item.terms.every(t => t >= 1 && t <= max));
    }
    const battle = new Battle(problems,{arena:'grade2',timePerQuestion:0},null,rng(78));
    battle.start(0);
    const covered = new Set();
    for (let turn = 0; turn < 8; turn++) {
      const q = battle.players[0].question;
      covered.add(questionGroup(q.word));
      assert.equal(q.mode,battle.players[0].question.word.kind === 'math' ? 'number' :
        q.word.kind === 'subject' ? 'subject-choice' : q.mode);
      if (!q.word.kind) assert.ok(['en2zh','zh2en'].includes(q.mode));
      battle.answer(0,q.answer,turn * 650);
      battle.tick((turn + 1) * 650);
    }
    assert.deepEqual(covered,new Set(mixedGroups));
  }
});
test('每个新学科有 150 道以上不同题目，50 关轮换且选项不重复',() => {
  for (const [subject,bank] of Object.entries(subjectBanks)) {
    assert.ok(bank.length >= 150,subject);
    assert.equal(new Set(bank.map(q => q.prompt)).size,bank.length,subject);
    assert.equal(new Set(bank.map(questionKey)).size,bank.length);
    for (const item of bank) {
      assert.equal(new Set(item.options).size,4,item.prompt);
      assert.ok(item.options.every(Boolean),item.prompt);
      assert.ok(item.options.includes(item.answer),item.prompt);
    }
    const used = new Set();
    for (let level = 1; level <= 50; level++) {
      const items = practiceItems(subject,level);
      assert.equal(items.length,36);
      for (const item of items) used.add(item.id);
      const battle = new Battle(items,{arena:subject},null,rng(level));
      battle.start(0);
      const q = battle.players[0].question;
      assert.equal(q.options[q.answer],q.word.answer);
      assert.notEqual(questionKey(q.word),questionKey(battle.players[1].question.word));
    }
    assert.equal(used.size,bank.length);
  }
});
test('各学科的错题、关卡、星级及电脑战绩不串档',() => {
  const problem = practiceItems('math',1,rng(19))[0];
  const science = practiceItems('science',1)[0];
  const summary = item => ({winner:0,players:[{missed:[item],hp:2000,accuracy:1}]});
  recordSolo({arena:'math',kind:'campaign',level:1},summary(problem),3);
  recordSolo({arena:'grade2',kind:'campaign',level:1},summary(problem),2);
  recordSolo({arena:'science',kind:'bot',bot:{id:'tongzhuo'}},summary(science),0);
  assert.deepEqual(getProgress('math'),{unlocked:2,stars:{1:3}});
  assert.deepEqual(getProgress('grade2'),{unlocked:2,stars:{1:2}});
  assert.deepEqual(getRecords('science'),{tongzhuo:{wins:1,losses:0}});
  assert.deepEqual(getWrongBook('science'),[{...science,wrong:1}]);
  for (const arena of Object.keys(arenas).filter(a => !['math','grade2','science'].includes(a))) {
    assert.deepEqual(getProgress(arena),{unlocked:1,stars:{}});
    assert.deepEqual(getWrongBook(arena),[]);
    assert.deepEqual(getRecords(arena),{});
  }
  assert.deepEqual(getWrongBook('math'),[{...problem,wrong:1}]);
});
