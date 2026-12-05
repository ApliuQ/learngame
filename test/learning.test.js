import test from 'node:test';
import assert from 'node:assert/strict';
import {TwentyFourRound,solve24,twentyFourLevels} from '../src/learning/twenty-four.js';
import {getLearningBest,recordLearningBest} from '../src/storage.js';
import {pizzaLevels,requiredSlices} from '../src/learning/fraction-pizza.js';

test('24 点难度与题库匹配，包括必须经过分数的题',() => {
  for (const [level,{puzzles}] of Object.entries(twentyFourLevels)) {
    for (const puzzle of puzzles) {
      assert.ok(solve24(puzzle,level),puzzle.join(','));
      if (level !== 'easy') assert.equal(solve24(puzzle,level === 'hard' ? 'medium' : 'easy'),null);
    }
  }
  assert.equal(solve24([1,1,1,1]),null);
});

test('24 点精确处理分数、撤销、禁止除零和同牌重复使用',() => {
  const round = new TwentyFourRound([3,3,8,8]);
  assert.equal(round.play(0,'+',0),null);
  assert.deepEqual(round.play(2,'÷',0),{n:8,d:3,text:'(8 ÷ 3)'});
  assert.deepEqual(round.play(0,'−',2),{n:1,d:3,text:'(3 − (8 ÷ 3))'});
  assert.equal(round.solved,false);
  assert.equal(round.play(0,'÷',1).n,24);
  assert.equal(round.solved,true);
  round.undo();
  assert.equal(round.solved,false);
  const zero = new TwentyFourRound([1,1,3,4]);
  zero.play(0,'−',1);
  assert.equal(zero.play(0,'÷',2),null);
  assert.equal(zero.cards.length,3);
});

test('学习游戏只保存各难度更快的成绩',() => {
  assert.equal(getLearningBest('24','easy'),null);
  assert.equal(recordLearningBest('24','easy',17),true);
  assert.equal(recordLearningBest('24','easy',21),false);
  assert.equal(recordLearningBest('24','easy',0),false);
  assert.equal(recordLearningBest('24','easy',12),true);
  assert.equal(getLearningBest('24','easy'),12);
  assert.equal(getLearningBest('24','medium'),null);
  assert.equal(getLearningBest('pizza','easy'),null);
});

test('分数披萨三档订单按等分、等值转换和同分母加减计算',() => {
  assert.deepEqual(pizzaLevels.easy.orders.map(requiredSlices),[1,2,3,3,5]);
  assert.deepEqual(pizzaLevels.medium.orders.map(requiredSlices),[3,6,6,4,10]);
  assert.deepEqual(pizzaLevels.hard.orders.map(requiredSlices),[7,5,7,7,9]);
  for (const {orders} of Object.values(pizzaLevels)) for (const order of orders) {
    const count = requiredSlices(order);
    assert.ok(Number.isInteger(count) && count > 0 && count < order[2]);
  }
});
