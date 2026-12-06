import {defaultConfig, pictogram} from './data.js';
import {mixedGroups, numericQuestion, questionGroup, questionKey as key, subjectQuestion} from './practice.js';
import {englishPictureQuestion} from './word-picture.js';

const choose = (items, rng) => items[Math.floor(rng() * items.length)];
function shuffle(items, rng) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
const distinct = (items, getKey) => [...new Map(items.map(item => [getKey(item), item])).values()];

export const canPlay = words => Array.isArray(words) &&
  new Set(distinct(words,key).map(w => w.zh.trim())).size >= 4;

class Deck {
  queue = [];
  retries = new Map();
  retryCount = new Map();
  turn = 0;
  constructor(words, config, rng) {
    this.words = distinct(words, key);
    this.vocabulary = this.words.filter(item => !item.kind);
    this.config = config;
    this.rng = rng;
    this.pictures = this.vocabulary.filter(pictogram);
    this.curriculumVocabulary = this.words.flatMap(item => item.vocabulary ?? []);
  }
  refill() {
    if (this.config.arena !== 'grade2') return shuffle(this.words, this.rng);
    const groups = mixedGroups.map(type => shuffle(
      this.words.filter(item => questionGroup(item) === type),this.rng));
    return Array.from({length:Math.min(...groups.map(group => group.length))},
      (_,i) => groups.map(group => group[i])).flat();
  }
  report(word, correct) {
    if (!this.config.retryWrong) return;
    const id = key(word);
    if (correct) this.retries.delete(id);
    else if (!this.retries.has(id) && (this.retryCount.get(id) || 0) < 2) {
      this.retries.set(id, {word, due:this.turn + 3 + Math.floor(this.rng() * 3)});
    }
  }
  next(other) {
    this.turn++;
    const allowed = word => key(word) !== this.last && key(word) !== other;
    const due = [...this.retries.values()].find(({word,due}) => due <= this.turn && allowed(word));
    let word;
    if (due) {
      word = due.word;
      this.retries.delete(key(word));
      this.retryCount.set(key(word), (this.retryCount.get(key(word)) || 0) + 1);
    } else {
      const available = item => allowed(item) && !this.retries.has(key(item));
      if (!this.queue.length || !this.queue.some(available)) this.queue = this.refill();
      let i = this.queue.findIndex(available);
      if (i < 0) i = this.queue.findIndex(allowed);
      word = this.queue.splice(Math.max(i, 0), 1)[0];
    }
    this.last = key(word);
    if (word.kind === 'math') return {word,retry:!!due,...numericQuestion(word,this.config.mathFormat,this.rng)};
    if (word.kind === 'subject') return {word,retry:!!due,
      ...(englishPictureQuestion(word,this.curriculumVocabulary,this.rng) ?? subjectQuestion(word,this.rng))};
    let mode = this.config.mode;
    if (this.config.arena === 'grade2') mode = 'mixed';
    if (mode === 'mixed') mode = this.rng() < .5 ? 'en2zh' : 'zh2en';
    if (mode === 'picture') {
      mode = new Set(this.pictures.map(pictogram)).size >= 4 && pictogram(word)
        ? (this.rng() < .5 ? 'en2pic' : 'pic2en') : 'en2zh';
    }
    const label = mode === 'en2pic' ? pictogram : mode === 'en2zh' ? w => w.zh.trim() : key;
    const bank = mode === 'en2pic' ? this.pictures : this.vocabulary;
    const wrong = distinct(shuffle(bank.filter(w => label(w) !== label(word)), this.rng), label);
    const choices = shuffle([word, ...wrong.slice(0, 3)], this.rng);
    return {
      word, mode, retry:!!due,
      prompt:mode === 'pic2en' ? pictogram(word) : mode === 'zh2en' ? word.zh : word.en,
      options:choices.map(w => mode === 'en2pic' ? pictogram(w) : mode === 'en2zh' ? w.zh : w.en),
      answer:choices.indexOf(word),
    };
  }
}

export class ClassroomRound {
  constructor(items,teams,limit,rng = Math.random) {
    this.scores = Array(teams).fill(0);
    this.limit = Math.min(limit,items.length);
    this.deck = new Deck(items,{mathFormat:'choice'},rng);
    this.turn = 0;
    this.question = this.deck.next();
    this.feedback = null;
  }
  get team() { return this.turn % this.scores.length; }
  get done() { return this.turn >= this.limit; }
  answer(choice) {
    if (this.done || this.feedback || !Number.isInteger(choice) || !(choice in this.question.options)) return;
    const correct = choice === this.question.answer;
    if (correct) this.scores[this.team]++;
    return this.feedback = {choice,correct};
  }
  advance() {
    if (this.done || !this.feedback) return;
    this.turn++;
    this.feedback = null;
    if (!this.done) this.question = this.deck.next();
  }
}

export class Battle {
  status = 'ready';
  winner = null;
  elapsed = 0;
  constructor(words, config = {}, bot = null, rng = Math.random) {
    const valid = config.curriculum ? Array.isArray(words) && new Set(words.map(key)).size >= 4 :
      !config.arena || config.arena === 'word' ? canPlay(words) : Array.isArray(words) &&
      new Set(words.map(key)).size >= 4 && (config.arena === 'grade2'
        ? mixedGroups.every(group => words.some(item => questionGroup(item) === group))
        : words.every(item => questionGroup(item) === (config.arena === 'math' ? 'arithmetic' : config.arena)));
    if (!valid) throw new Error('题库不足，无法开始对战');
    this.config = {...defaultConfig,...config};
    this.bot = bot;
    this.turn = !bot && config.turnBased ? 0 : null;
    this.rng = rng;
    this.players = [0, 1].map(() => ({
      hp:this.config.maxHp, shields:this.config.shields, combo:0, best:0, charge:0,
      correct:0, wrong:0, timeouts:0, damage:0, missed:new Map(), recovered:new Set(),
      deck:new Deck(words,this.config,rng), phase:'waiting', feedbackUntil:0,
    }));
  }
  start(now) {
    if (this.status !== 'ready') return;
    this.status = 'fighting';
    this.started = this.now = now;
    this.pausedTotal = 0;
    this.deal(0, now);
    if (this.turn === null) this.deal(1, now);
  }
  nextQuestion(side) {
    const other = this.players[1 - side];
    return this.players[side].deck.next(other.question ? key(other.question.word) : null);
  }
  deal(side, now) {
    const player = this.players[side];
    player.question = this.nextQuestion(side);
    player.phase = 'answering';
    player.started = now;
    const {grade,timePerQuestion} = this.config;
    const question = player.question;
    const length = [...String(question.prompt) + question.options.join('')].length;
    const bonus = grade && question.word.kind === 'subject' && length > 45 ?
      Math.min(20,Math.ceil((length - 45) / (grade <= 3 ? 5 : grade <= 6 ? 8 : 12))) : 0;
    player.limitMs = timePerQuestion ? (timePerQuestion + bonus) * 1000 : 0;
    player.feedback = null;
    if (side === 1 && this.bot) {
      const {accuracy,minMs,maxMs} = this.bot;
      const limit = player.limitMs;
      const min = limit ? Math.min(minMs, limit - 100) : minMs;
      const max = limit ? Math.min(maxMs, limit - 100) : maxMs;
      this.botAnswerAt = now + min + this.rng() * (max - min);
      const {answer,mode,options,available} = player.question;
      const guesses = available ?? (mode === 'number' ? options : options.map((_,i) => i));
      const misses = guesses.filter(i => i !== answer);
      this.botAnswer = !misses.length || this.rng() < accuracy ? answer : choose(misses,this.rng);
    }
  }
  answer(side, choice, now) {
    if (this.status !== 'fighting' || !this.players[side] || !Number.isInteger(choice) || choice < 0) return;
    const player = this.players[side];
    if (player.phase !== 'answering' || choice >= (player.question.mode === 'number' ? 1000 : player.question.options.length) ||
        (player.question.available && !player.question.available.includes(choice))) return;
    if (player.limitMs && now >= player.started + player.limitMs) {
      return this.resolve(side, null, now);
    }
    return this.resolve(side, choice, now);
  }
  resolve(side, choice, now) {
    const player = this.players[side];
    const {word,answer} = player.question;
    const correct = choice === answer;
    player.phase = 'feedback';
    player.feedbackUntil = now + this.config.feedbackMs;
    player.feedback = {choice,correct};
    player.deck.report(word, correct);
    this.now = now;
    if (correct) {
      player.correct++;
      player.combo++;
      player.best = Math.max(player.best, player.combo);
      if (player.missed.has(key(word))) player.recovered.add(key(word));
      return this.onCorrect(side);
    }
    player[choice === null ? 'timeouts' : 'wrong']++;
    player.combo = 0;
    player.missed.set(key(word), word);
    player.recovered.delete(key(word));
    return this.onMiss(side,choice === null);
  }
  onCorrect(side) {
    const player = this.players[side];
    if (player.charge < this.config.superCharge) {
      player.charge++;
      if (side === 1 && this.bot && player.charge === this.config.superCharge) this.botSuperAt = this.now + this.bot.superDelayMs;
    }
    const ladder = this.config.damageLadder;
    return {type:'correct',...this.hit(side, ladder[Math.min(player.combo, ladder.length) - 1], false)};
  }
  onMiss(side,timeout) {
    const other = this.players[1 - side];
    const heal = Math.min(this.config.wrongHeal, this.config.maxHp - other.hp);
    other.hp += heal;
    return {type:timeout ? 'timeout' : 'wrong',side,heal};
  }
  score(side) {
    return this.players[side].hp;
  }
  finishByScore() {
    const score = this.score(0) - this.score(1);
    this.finish(score === 0 ? null : score > 0 ? 0 : 1);
  }
  finish(winner) {
    this.winner = winner;
    this.status = 'ko';
    this.elapsed = this.now - this.started - this.pausedTotal;
  }
  hit(side, amount, superMove) {
    const player = this.players[side], other = this.players[1 - side];
    const shield = !superMove && other.hp <= amount && other.shields > 0;
    const next = shield ? 1 : Math.max(0, other.hp - amount);
    if (shield) other.shields--;
    const damage = other.hp - next;
    other.hp = next;
    player.damage += damage;
    if (other.hp === 0) this.finish(side);
    return {side,damage,shield};
  }
  canUseSuper(side) {
    const player = this.players[side];
    return this.status === 'fighting' && player?.charge === this.config.superCharge && player.phase !== 'done' &&
      (this.turn === null || this.turn === side && player.phase === 'answering');
  }
  super(side, now) {
    if (!this.canUseSuper(side)) return;
    this.players[side].charge = 0;
    this.now = now;
    return {type:'super',...this.hit(side,this.config.superDamage,true)};
  }
  advanceTurn(now) {
    if (this.status !== 'fighting' || this.turn === null) return;
    const side = this.turn, player = this.players[side];
    if (player.phase !== 'feedback') return;
    const done = this.config.questionLimit && player.correct + player.wrong + player.timeouts >= this.config.questionLimit;
    player.phase = done ? 'done' : 'waiting';
    const next = this.players[1 - side].phase !== 'done' ? 1 - side : side;
    this.now = now;
    if (this.players[next].phase === 'done') {
      this.finishByScore();
      return {type:'limit',side};
    }
    this.turn = next;
    this.deal(next,now);
  }
  tick(now) {
    if (this.status !== 'fighting') return [];
    this.now = now;
    const events = [];
    for (const [side,player] of this.players.entries()) {
      if (this.status !== 'fighting') break;
      if (this.turn !== null && side !== this.turn) continue;
      if (player.phase === 'feedback' && now >= player.feedbackUntil) {
        if (this.turn !== null) continue;
        if (this.config.questionLimit && player.correct + player.wrong + player.timeouts >= this.config.questionLimit) {
          player.phase = 'done';
        } else this.deal(side,now);
      }
      else if (player.phase === 'answering') {
        let event;
        if (side === 1 && this.bot && now >= this.botAnswerAt &&
            (!player.limitMs || this.botAnswerAt < player.started + player.limitMs)) {
          event = this.resolve(side,this.botAnswer,now);
        } else if (player.limitMs && now >= player.started + player.limitMs) {
          event = this.resolve(side,null,now);
        }
        if (event) events.push(event);
      }
    }
    if (this.status === 'fighting' && this.players.every(player => player.phase === 'done')) {
      this.finishByScore();
      events.push({type:'limit',side:0});
    }
    if (this.bot && now >= this.botSuperAt) {
      const event = this.super(1,now);
      if (event) events.push(event);
    }
    return events;
  }
  pause(now) {
    if (this.status !== 'fighting') return;
    this.status = 'paused';
    this.pausedAt = now;
  }
  resume(now) {
    if (this.status !== 'paused') return;
    const shift = now - this.pausedAt;
    this.pausedTotal += shift;
    for (const player of this.players) {
      if (player.started != null) player.started += shift;
      player.feedbackUntil += shift;
    }
    if (this.bot) {
      this.botAnswerAt += shift;
      if (Number.isFinite(this.botSuperAt)) this.botSuperAt += shift;
    }
    this.status = 'fighting';
  }
  summary() {
    return {
      winner:this.winner, elapsed:this.elapsed,
      players:this.players.map(p => {
        const answered = p.correct + p.wrong + p.timeouts;
        return {correct:p.correct,wrong:p.wrong,timeouts:p.timeouts,answered,accuracy:answered ? p.correct / answered : 0,
          best:p.best,damage:p.damage,hp:p.hp,missed:[...p.missed.values()],
          recovered:[...p.recovered].map(id => p.missed.get(id))};
      }),
    };
  }
}

export const levelCount = 50;
export const chapterSize = 10;
export function campaignChapters(progress) {
  return Array.from({length:levelCount / chapterSize},(_,index) => {
    const levels = Array.from({length:chapterSize},(_,i) => index * chapterSize + i + 1);
    const stars = levels.map(level => progress.stars[level] || 0);
    return {levels,cleared:stars.filter(Boolean).length,stars:stars.reduce((total,n) => total + n,0),
      locked:levels[0] > progress.unlocked};
  });
}
export function levelProfile(level) {
  const fraction = (level - 1) / (levelCount - 1);
  const boss = level % chapterSize === 0;
  return {accuracy:Math.min(.99,.45 + .50 * fraction + (boss ? .08 : 0)),
    minMs:Math.round((3500 - 2300 * fraction) * (boss ? .75 : 1)),
    maxMs:Math.round((6000 - 3800 * fraction) * (boss ? .75 : 1)),
    superDelayMs:Math.round((800 - 520 * fraction) * (boss ? .55 : 1))};
}
export function earnedStars(summary, maxHp) {
  if (summary.winner !== 0) return 0;
  const {hp,accuracy} = summary.players[0];
  return accuracy >= .9 && hp >= maxHp / 2 ? 3 : accuracy >= .8 ? 2 : 1;
}
