import assert from 'node:assert/strict';
import {readdir} from 'node:fs/promises';
import test from 'node:test';
import {gradeSubjects,loadCurriculum} from '../src/curriculum.js';
import {ClassroomRound} from '../src/engine.js';
import {SideGame} from '../src/games.js';
import {englishPictureIds} from '../src/word-picture.js';

test('英语图标均对应教材词条，发布目录只包含所用的 SVG',async () => {
  const keys = new Set();
  for (const grade of Object.keys(gradeSubjects).filter(grade => gradeSubjects[grade].includes('word'))) {
    const {items} = await loadCurriculum(grade,'word');
    let mapped = false;
    for (const {vocabulary} of items) {
      if (!vocabulary) continue;
      const {en,zh} = vocabulary;
      keys.add(en);
      keys.add(en + ':' + zh);
      mapped ||= Object.hasOwn(englishPictureIds,en) || Object.hasOwn(englishPictureIds,en + ':' + zh);
    }
    assert.ok(mapped,'年级 ' + grade);
  }
  for (const key of Object.keys(englishPictureIds)) assert.ok(keys.has(key),key);
  const icons = (await readdir(new URL('../src/pictures/',import.meta.url))).filter(file => file.endsWith('.svg'));
  assert.deepEqual(icons.sort(),[...new Set(Object.values(englishPictureIds))].sort().map(id => id + '.svg'));
});

test('课堂的两种图片题保留正确选项，抽象英语保留文字题',async () => {
  const {items} = await loadCurriculum(3,'word',null,'Our animal friends');
  for (const rng of [() => .1,() => .9]) {
    const round = new ClassroomRound(items,2,items.length,rng);
    const seen = new Set();
    while (!round.done) {
      const q = round.question;
      seen.add(q.mode);
      if (q.promptImage) {
        assert.equal(q.promptImage.id,englishPictureIds[q.word.vocabulary.en]);
        assert.equal(q.options[q.answer],q.word.vocabulary.en);
      }
      if (q.optionImages) {
        assert.equal(q.optionImages[q.answer].id,englishPictureIds[q.word.vocabulary.en]);
        assert.equal(new Set(q.optionImages.map(image => image.id)).size,4);
        assert.equal(q.options[q.answer],q.word.vocabulary.zh);
      }
      assert.equal(round.answer(q.answer).correct,true);
      round.advance();
    }
    assert.ok(seen.has(rng() < .5 ? 'pic2en' : 'en2pic'));
    assert.ok(seen.has('subject-choice'));
  }
  const abstract = await loadCurriculum(12,'word');
  const item = abstract.items.find(({vocabulary}) => vocabulary?.en === 'assumption');
  assert.equal(new ClassroomRound([item],2,1).question.mode,'subject-choice');
});

test('连连看的混合图文卡片在重排后与正确配对一致',async () => {
  const {items} = await loadCurriculum(3,'word',null,'Our animal friends');
  const game = new SideGame(items,{curriculum:true},null,'match',() => .9);
  game.start(0);
  for (const [i,player] of game.players.entries()) {
    const {pairOrder,pairs,pairIndex} = game.state[i];
    const {question} = player;
    assert.equal(question.answer,pairOrder.indexOf(pairIndex));
    assert.deepEqual(question.optionImages,pairOrder.map(index => pairs[index].image));
    assert.equal(question.options[question.answer],pairs[pairIndex].label);
  }
});
