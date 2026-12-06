import assert from 'node:assert/strict';
import test from 'node:test';
import {builtins,difficulties,heroes,pictogram} from '../src/data.js';
import {Battle,ClassroomRound,campaignChapters,canPlay,earnedStars,levelProfile} from '../src/engine.js';
import {dayKey,deleteList,exportLists,getBestScores,getProfile,getProgress,getRecords,getSettings,getWrongBook,importLists,parseWords,
  putSettings,recordRewards,recordSolo,saveList,unlockHero,userLists} from '../src/storage.js';
import {explainQuestion} from '../src/practice.js';
import {loadCurriculum} from '../src/curriculum.js';

const words = builtins[0].words;
test('低年级长题延长倒计时，并在延长后的截止点超时',async () => {
  const {items} = await loadCurriculum(2,'science');
  const long = items.filter(item => item.kind === 'subject' &&
    item.prompt.length + item.options.join('').length > 90).slice(0,4);
  assert.equal(long.length,4);
  const start = grade => {
    const battle = new Battle(long,{curriculum:true,timePerQuestion:10,grade});
    battle.start(0);
    return battle;
  };
  const young = start(2);
  const deadline = young.players[0].limitMs;
  assert.ok(deadline > 10000);
  assert.ok(start(10).players[0].limitMs < deadline);
  assert.deepEqual(young.tick(10000),[]);
  assert.equal(young.answer(0,young.players[0].question.answer,deadline - 1).type,'correct');
  const other = young.players[1];
  assert.equal(young.tick(other.limitMs).find(event => event.side === 1)?.type,'timeout');
});
const playAnswer = (battle, side, now, correct = true) => {
  const {answer} = battle.players[side].question;
  const event = battle.answer(side,(answer + Number(!correct)) % 4,now);
  battle.tick(now + battle.config.feedbackMs);
  return event;
};
test('双人独立出题，四种题型各有四个选项，缺图回退到文字',() => {
  for (const mode of ['picture','en2zh','zh2en','mixed']) {
    const battle = new Battle(words,{mode},null,() => .1);
    battle.start(0);
    const [a,b] = battle.players.map(p => p.question);
    assert.notEqual(a.word.en,b.word.en);
    assert.equal(new Set(a.options).size,4);
    assert.equal(a.options[a.answer],mode === 'picture' ? pictogram(a.word) : mode === 'zh2en' ? a.word.en : a.word.zh);
    if (mode === 'picture') assert.equal(a.mode,'en2pic');
  }
  const textOnly = new Battle(builtins[6].words,{mode:'picture'});
  textOnly.start(0);
  assert.equal(textOnly.players[0].question.mode,'en2zh');
  assert.equal(canPlay(words.slice(0,3)),false);
  assert.equal(heroes.length,50);
});
test('看图选英文与中英混合均可出另一方向的题',() => {
  const picture = new Battle(words,{mode:'picture'},null,() => .8);
  picture.start(0);
  assert.equal(picture.players[0].question.mode,'pic2en');
  assert.equal(picture.players[0].question.options[picture.players[0].question.answer],picture.players[0].question.word.en);
  const mixed = new Battle(words,{mode:'mixed'},null,() => .8);
  mixed.start(0);
  assert.equal(mixed.players[0].question.mode,'zh2en');
});

test('轮流擂台仅当前方答题，交接前停留解析且不消耗下一位时间',() => {
  const battle = new Battle(words,{turnBased:true,questionLimit:1,timePerQuestion:5},null,() => .1);
  battle.start(0);
  assert.equal(battle.turn,0);
  assert.equal(battle.answer(1,0,100),undefined);
  assert.equal(battle.advanceTurn(100),undefined);
  assert.equal(battle.turn,0);
  const first = battle.players[0].question.answer;
  battle.answer(0,first,200);
  battle.tick(8000);
  assert.equal(battle.turn,0);
  assert.equal(battle.players[1].question,undefined);
  battle.advanceTurn(9000);
  assert.equal(battle.turn,1);
  assert.equal(battle.players[0].phase,'done');
  assert.equal(battle.players[1].started,9000);
  assert.deepEqual(battle.tick(13999),[]);
  assert.equal(battle.tick(14000)[0].type,'timeout');
  battle.pause(14100);
  assert.equal(battle.advanceTurn(14200),undefined);
  battle.resume(14500);
  assert.equal(battle.advanceTurn(15000).type,'limit');
  assert.equal(battle.summary().winner,0);
});
test('连击、错题回血、护盾与无视护盾的必杀技',() => {
  const battle = new Battle(words,{maxHp:450,timePerQuestion:0});
  battle.start(0);
  assert.equal(playAnswer(battle,0,0).damage,100);
  assert.equal(playAnswer(battle,0,650).damage,150);
  const shield = playAnswer(battle,0,1300);
  assert.equal(shield.shield,true);
  assert.equal(battle.players[1].hp,1);
  assert.equal(battle.players[1].shields,0);
  assert.equal(playAnswer(battle,0,1950,false).heal,100);
  assert.equal(battle.players[0].combo,0);
  assert.equal(battle.players[0].charge,3);
  battle.players[1].shields = 1;
  const superMove = battle.super(0,2600);
  assert.equal(superMove.type,'super');
  assert.equal(superMove.shield,false);
  assert.equal(battle.winner,0);
  assert.equal(battle.summary().players[0].accuracy,.75);
  assert.equal(battle.summary().players[0].best,3);
});
test('超时计分、暂停时间不算进每题时限，错词重新出现后可标为已答对',() => {
  const battle = new Battle(words,{timePerQuestion:5},null,() => .01);
  battle.start(0);
  const word = battle.players[0].question.word;
  battle.pause(1000);
  assert.deepEqual(battle.tick(5000),[]);
  battle.resume(6000);
  assert.deepEqual(battle.tick(9999),[]);
  assert.equal(battle.tick(10000)[0].type,'timeout');
  assert.equal(battle.summary().players[0].timeouts,1);
  battle.tick(10650);
  assert.equal(battle.players[1].question.word.en,word.en);
  playAnswer(battle,1,10650);
  let now = 10650;
  for (let i = 0; i < 5 && !battle.players[0].question.retry; i++) {
    playAnswer(battle,0,now);
    now += 650;
  }
  assert.equal(battle.players[0].question.retry,true);
  assert.deepEqual(battle.players[0].question.word,word);
  playAnswer(battle,0,now);
  assert.deepEqual(battle.summary().players[0].recovered,[word]);
});
test('电脑按难度时间作答并自动释放必杀；首领更难',() => {
  const battle = new Battle(words,{timePerQuestion:0},difficulties[4],() => 0);
  battle.start(0);
  assert.equal(battle.tick(1199).length,0);
  assert.equal(battle.tick(1200)[0].side,1);
  battle.tick(1850);
  battle.tick(3050);
  battle.tick(3700);
  assert.equal(battle.tick(4900)[0].side,1);
  assert.equal(battle.tick(5180)[0].type,'super');
  assert.ok(levelProfile(10).minMs < levelProfile(9).minMs);
  assert.ok(levelProfile(50).accuracy > levelProfile(1).accuracy);
});
test('从 Excel 两列或普通文本解析词表、识别错行和重复',() => {
  const parsed = parseWords('\uFEFF# 注释\r\nlook after\t照顾\r\ncat,猫\n狗 dog\nAPPLE 苹果\napple 苹果\nwrong\n  \t无英文');
  assert.deepEqual(parsed.words.map(w => w.en),['look after','cat','dog','APPLE']);
  assert.deepEqual(parsed.duplicates,['apple']);
  assert.deepEqual(parsed.errors.map(e => e.reason),['缺中文','缺英文']);
});
test('编辑、导出、导入与删除词表；不会覆盖内置词表或现有编号',() => {
  const list = saveList({name:'自建词表',grade:'高中',unit:'Unit 2',words:words.slice(0,4)});
  saveList({...list,name:'改名'});
  const exported = JSON.parse(exportLists());
  assert.equal(exported.version,1);
  assert.equal(exported.lists[0].name,'改名');
  exported.lists.push({id:builtins[0].id,name:'另一份',words:words.slice(0,4)},{name:'坏格式',words:[{}]});
  assert.deepEqual(importLists(JSON.stringify(exported)),{added:2,skipped:1});
  assert.equal(new Set(userLists().map(l => l.id)).size,3);
  assert.ok(userLists().every(l => !l.id.startsWith('builtin-')));
  deleteList(list.id);
  assert.equal(userLists().length,2);
});
test('星级、解锁、错词本和分难度胜负统计独立保存',() => {
  const summary = {winner:0,players:[{hp:1200,accuracy:.92,missed:[words[0]]}]};
  const stars = earnedStars(summary,2000);
  assert.equal(stars,3);
  assert.equal(earnedStars({...summary,winner:1},2000),0);
  recordSolo({kind:'campaign',level:1},summary,stars);
  assert.deepEqual(getProgress(),{unlocked:2,stars:{1:3}});
  recordSolo({kind:'bot',bot:difficulties[0]},{...summary,winner:1},0);
  assert.deepEqual(getRecords().xuezha,{wins:0,losses:1});
  assert.equal(getWrongBook()[0].wrong,2);
});

test('每方题量各自生效，双方答完才按剩余生命结算',() => {
  const battle = new Battle(words,{questionLimit:1,feedbackMs:0});
  battle.start(0);
  playAnswer(battle,0,100);
  assert.equal(battle.players[0].phase,'done');
  assert.equal(battle.status,'fighting');
  assert.equal(battle.answer(0,0,200),undefined);
  playAnswer(battle,1,300,false);
  assert.equal(battle.summary().winner,0);
  assert.equal(battle.summary().players[0].answered,1);
});

test('错题优先使用题库解析，其余提供算式或词义',() => {
  assert.equal(explainQuestion({word:{explanation:'教材解析'}}),'教材解析');
  assert.match(explainQuestion({word:{kind:'math',terms:[50,13],operation:'−',result:37}}),/向十位借 1.*10 − 3.*4 − 1.*37/);
  assert.match(explainQuestion({word:{kind:'math',terms:[48,36],operation:'+',result:84}}),/8 \+ 6 = 14.*向十位进 1.*4 \+ 3 \+ 1.*84/);
  assert.match(explainQuestion({word:{kind:'math',terms:[20,17,15],operation:'+',result:52}}),/20 \+ 17 = 37.*37 \+ 15 = 52/);
  assert.equal(explainQuestion({word:{en:'cat',zh:'猫'}}),'词义：cat 表示“猫”。');
});

test('五章地图汇总各章星级和通关数，最后一关也是首领关',() => {
  const chapters = campaignChapters({unlocked:12,stars:{1:3,2:2,10:1,11:3}});
  assert.equal(chapters.length,5);
  assert.deepEqual(chapters.map(({cleared,stars,locked}) => [cleared,stars,locked]),
    [[3,6,false],[1,3,false],[0,0,true],[0,0,true],[0,0,true]]);
  assert.deepEqual(chapters.map(({levels}) => [levels[0],levels.at(-1)]),
    [[1,10],[11,20],[21,30],[31,40],[41,50]]);
  assert.ok(levelProfile(50).minMs < levelProfile(49).minMs);
  assert.ok(levelProfile(50).accuracy > levelProfile(49).accuracy);
});

test('课堂轮流作答，反馈期间不能重复得分，题量限制不导致重题',() => {
  const items = Array.from({length:5},(_,i) => ({kind:'math',terms:[i,2],operation:'+',result:i+2,limit:20,expression:i + ' + 2'}));
  const round = new ClassroomRound(items,4,8,() => .5);
  const prompts = new Set();
  for (let i = 0; i < 5; i++) {
    prompts.add(round.question.prompt);
    round.advance();
    assert.equal(round.team,i % 4);
    const answer = round.question.answer;
    assert.equal(round.answer(i === 0 ? (answer + 1) % 4 : answer).correct,i > 0);
    assert.equal(round.answer(answer),undefined);
    round.advance();
  }
  assert.equal(prompts.size,5);
  assert.equal(round.done,true);
  assert.deepEqual(round.scores,[1,1,1,1]);
});

test('最佳成绩分题库和玩法，金币、星星、每日奖励和英雄存入档案',() => {
  const battle = {saveKey:'12.math',game:'fish',daily:dayKey()};
  const summary = {winner:0,players:[{correct:7,best:5,progress:5}]};
  assert.deepEqual(recordRewards(battle,summary,3),{coins:20,stars:3,earned:['初次胜利','五连击'],dailyWon:true,supplied:true});
  assert.equal(recordRewards(battle,{...summary,players:[{correct:1,best:1,progress:1}]},1).dailyWon,false);
  assert.equal(getProfile().dailyWins,1);
  assert.equal(getProfile().stars,4);
  assert.equal(getBestScores('12.math').fish,5);
  assert.deepEqual(getBestScores('11.math'),{});
  assert.equal(unlockHero(50),true);
  assert.equal(unlockHero(50),false);
  assert.equal(unlockHero(53),false);
  assert.equal(getProfile().coins,4);
  putSettings({hero1:50,volume:47,vibration:false,config:{questionLimit:5,timePerQuestion:8,roundSeconds:20}});
  const settings = getSettings();
  assert.equal(settings.hero1,50);
  assert.equal(settings.volume,47);
  assert.equal(settings.vibration,false);
  assert.deepEqual([settings.config.questionLimit,settings.config.timePerQuestion,settings.config.roundSeconds],[5,8,20]);
});

test('热身结算不会写入正式成绩、错题、档案或战绩',() => {
  const before = getProfile();
  const battle = {kind:'warmup',saveKey:'2.math',game:'blitz',bot:difficulties[0]};
  const summary = {winner:0,players:[{correct:4,best:4,progress:4,missed:[words[0]]}]};
  assert.deepEqual(recordRewards(battle,summary,3),{coins:0,stars:0,earned:[],dailyWon:false});
  recordSolo(battle,summary,3);
  assert.deepEqual(getProfile(),before);
  assert.equal(getBestScores('2.math').blitz,undefined);
  assert.deepEqual(getWrongBook('2.math'),[]);
  assert.deepEqual(getRecords('2.math'),{});
});
