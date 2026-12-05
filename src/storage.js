import {builtins, defaultConfig, difficulties, grades, heroes, modeLabels, rewardHeroes} from './data.js';
import {levelCount} from './engine.js';
import {arenas, mathFormats, questionKey} from './practice.js';
import {curriculumKey, validCurriculum} from './curriculum.js';

export const badges = [
  ['first','初次胜利',profile => profile.wins >= 1],
  ['combo','五连击',profile => profile.bestCombo >= 5],
  ['stars','星光满满',profile => profile.stars >= 10],
  ['daily','每日达人',profile => profile.dailyWins >= 3],
  ['variety','玩法探索家',profile => Object.keys(profile.played).length >= 5],
];
export const dayKey = (date = new Date()) => [date.getFullYear(),date.getMonth() + 1,date.getDate()].join('-');

const prefix = 'word-arena.sync.';
const memory = new Map();
function read(name, fallback) {
  const key = prefix + name;
  try {
    return JSON.parse(memory.get(key) ?? globalThis.localStorage?.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function write(name, value) {
  const key = prefix + name;
  const text = JSON.stringify(value);
  memory.set(key,text);
  try {
    globalThis.localStorage?.setItem(key,text);
  } catch {}
}
export function getArenaSession(name) {
  try {return JSON.parse(sessionStorage.getItem(prefix + 'session.' + name));}
  catch {return null;}
}
export function putArenaSession(name,value) {
  try {sessionStorage.setItem(prefix + 'session.' + name,JSON.stringify(value));}
  catch {}
}
export function getSettings() {
  const s = read('settings', {});
  const c = s.config || {};
  const {unlocked} = getProfile();
  const playable = id => heroes.some(h => h.id === id) || unlocked.includes(id) && rewardHeroes.some(h => h.id === id);
  return {listId:typeof s.listId === 'string' ? s.listId : builtins[0].id,
    hero1:playable(s.hero1) ? s.hero1 : 0,
    hero2:playable(s.hero2) ? s.hero2 : 15,
    name1:typeof s.name1 === 'string' ? s.name1 : '',
    name2:typeof s.name2 === 'string' ? s.name2 : '',
    opponent:s.opponent === 'bot' ? 'bot' : 'human',
    turnBased:s.turnBased === true,
    difficulty:difficulties.some(d => d.id === s.difficulty) ? s.difficulty : 'tongzhuo',
    mathFormat:Object.hasOwn(mathFormats,s.mathFormat) ? s.mathFormat : 'number',
    muted:s.muted === true, bgm:s.bgm !== false, vibration:s.vibration !== false,
    volume:Number.isFinite(s.volume) ? Math.max(0,Math.min(100,s.volume)) : 100,
    config:{...defaultConfig, mode:Object.hasOwn(modeLabels,c.mode) ? c.mode : defaultConfig.mode,
      timePerQuestion:[0,5,8,10,15].includes(c.timePerQuestion) ? c.timePerQuestion : defaultConfig.timePerQuestion,
      questionLimit:[0,5,10,20,30].includes(c.questionLimit) ? c.questionLimit : defaultConfig.questionLimit,
      roundSeconds:[0,20,30,45,60].includes(c.roundSeconds) ? c.roundSeconds : defaultConfig.roundSeconds,
      maxHp:[1200,2000,3000].includes(c.maxHp) ? c.maxHp : defaultConfig.maxHp,
      speakInBattle:c.speakInBattle === true}};
}
export const putSettings = settings => write('settings',settings);

const han = /\p{Script=Han}/u;
const trimRight = text => text.replace(/[\s,，:：\-—=、/]+$/u,'').replace(/\s+/g,' ').trim();
const trimLeft = text => text.replace(/^[\s,，:：\-—=、/]+/u,'').trim();
export function parseWords(text) {
  const words = [], errors = [], duplicates = [], seen = new Set();
  for (const [i,raw] of text.replace(/^\uFEFF/,'').split(/\r\n?|\n/).entries()) {
    const row = raw.trim();
    if (!row || row.startsWith('#')) continue;
    const tab = raw.indexOf('\t');
    const firstHan = row.search(han);
    let en, zh;
    if (tab >= 0) [en,zh] = [raw.slice(0,tab),raw.slice(tab + 1)];
    else if (firstHan === 0) {
      const english = row.search(/[a-z]/i);
      [en,zh] = english < 0 ? ['',row] : [row.slice(english),trimRight(row.slice(0,english))];
    } else if (firstHan > 0) [en,zh] = [row.slice(0,firstHan),row.slice(firstHan)];
    else [en,zh] = [row,''];
    en = trimRight(en);
    zh = trimLeft(zh);
    const reason = !en ? '缺英文' : !zh ? '缺中文' : han.test(en) ? '英文里有中文' : '';
    if (reason) errors.push({line:i + 1,text:raw,reason});
    else if (seen.has(en.toLowerCase())) duplicates.push(en);
    else {
      seen.add(en.toLowerCase());
      words.push({en,zh});
    }
  }
  return {words,errors,duplicates};
}
export const userLists = () => read('lists', []);
export const allLists = () => [...builtins,...userLists()];
export function saveList(draft) {
  const lists = userLists();
  const now = Date.now();
  const existing = lists.find(item => item.id === draft.id);
  const list = {...draft,id:existing?.id || makeId(),builtin:false,createdAt:existing?.createdAt ?? now,updatedAt:now};
  write('lists', existing ? lists.map(item => item.id === list.id ? list : item) : [...lists,list]);
  return list;
}
export function deleteList(id) {
  write('lists',userLists().filter(item => item.id !== id));
}
function makeId() {
  return 'wl-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}
export function importLists(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('词表数据不是有效的 JSON'); }
  const items = Array.isArray(data) ? data : data?.lists;
  if (!Array.isArray(items)) throw new Error('词表数据格式不对');
  const lists = userLists();
  const ids = new Set(allLists().map(item => item.id));
  let added = 0;
  for (const item of items) {
    if (typeof item?.name !== 'string' || !item.name.trim() || !Array.isArray(item.words) ||
        !item.words.every(w => typeof w?.en === 'string' && w.en.trim() && typeof w.zh === 'string' && w.zh.trim())) continue;
    let id = typeof item.id === 'string' && item.id.trim() && !item.id.startsWith('builtin-') ? item.id : makeId();
    while (ids.has(id)) id = makeId();
    ids.add(id);
    const words = item.words.map(({en,zh,pic}) => ({en:en.trim(),zh:zh.trim(),...(typeof pic === 'string' && pic ? {pic} : {})}));
    lists.push({id,name:item.name.trim(),grade:grades.includes(item.grade) ? item.grade : '其他',builtin:false,
      unit:typeof item.unit === 'string' ? item.unit : '',words,
      createdAt:Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
      updatedAt:Number.isFinite(item.updatedAt) ? item.updatedAt : Date.now()});
    added++;
  }
  write('lists',lists);
  return {added,skipped:items.length - added};
}
export const exportLists = () => JSON.stringify({app:'word-arena',version:1,exportedAt:Date.now(),lists:userLists()},null,2);

const legacySubjects = new Set(['math','chinese','science','civics','music','art']);
function arenaKey(name, arena = 'word') {
  const [grade,subject] = arena.split('.');
  if (validCurriculum(grade,subject)) {
    const key = curriculumKey(grade,subject) + '.' + name;
    if (grade === '2' && legacySubjects.has(subject) && read(key,null) === null) {
      const previous = read(subject + '.' + name,null);
      if (previous !== null) write(key,previous);
    }
    return key;
  }
  return Object.hasOwn(arenas,arena) && arena !== 'word' ? arena + '.' + name : name;
}
export const getProgress = arena => read(arenaKey('campaign',arena),{unlocked:1,stars:{}});
export const getWrongBook = arena => read(arenaKey('wrongbook',arena),[]);
export const getRecords = arena => read(arenaKey('records',arena),{});
export const getBestScores = arena => read(arenaKey('best',arena),{});
export const getLearningBest = (game,level) => read('learning.' + game + '.' + level,null);
export const getAtlas = fallback => read('learning.atlas',fallback);
export const putAtlas = atlas => write('learning.atlas',atlas);
export function fundAtlas(source,date = dayKey()) {
  const ledger = read('learning.atlas-supply',{total:0,sources:{}});
  if (ledger.sources[source] === date) return false;
  write('learning.atlas-supply',{total:ledger.total + 1,sources:{...ledger.sources,[source]:date}});
  return true;
}
export const atlasSupplies = () => read('learning.atlas-supply',{total:0}).total;
export function recordLearningBest(game,level,seconds) {
  const previous = getLearningBest(game,level);
  if (!Number.isFinite(seconds) || seconds <= 0 || (previous !== null && seconds >= previous)) return false;
  write('learning.' + game + '.' + level,seconds);
  return true;
}
export const getProfile = () => ({coins:0,stars:0,wins:0,bestCombo:0,dailyWins:0,daily:null,played:{},unlocked:[],...read('profile',{})});
export function unlockHero(id) {
  const hero = rewardHeroes.find(h => h.id === id), profile = getProfile();
  if (!hero?.cost || profile.unlocked.includes(id) || hero.cost > profile.coins) return false;
  write('profile',{...profile,coins:profile.coins - hero.cost,unlocked:[...profile.unlocked,id]});
  return true;
}
export function recordRewards(battle,summary,stars) {
  if (battle.kind === 'warmup') return {coins:0,stars:0,earned:[],dailyWon:false};
  const previous = getProfile(), profile = {...previous,played:{...previous.played}}, player = summary.players[0];
  const won = summary.winner === 0;
  const date = dayKey();
  const dailyWon = won && battle.daily === date && profile.daily !== date;
  const coins = player.correct + (won ? 3 : 0) + (dailyWon ? 10 : 0);
  profile.coins += coins;
  profile.stars += stars;
  profile.wins += Number(won);
  profile.bestCombo = Math.max(profile.bestCombo,player.best);
  if (dailyWon) {
    profile.daily = date;
    profile.dailyWins++;
  }
  profile.played[battle.game] = true;
  const earned = badges.filter(([, ,test]) => test(profile) && !test(previous)).map(([,name]) => name);
  write('profile',profile);
  const {saveKey,game} = battle;
  const supplied = player.correct >= 3 && fundAtlas('arena.' + game,date);
  const best = getBestScores(saveKey), score = game === 'arena' ? player.correct : player.progress;
  if (best[game] === undefined || score > best[game]) write(arenaKey('best',saveKey),{...best,[game]:score});
  return {coins,stars,earned,dailyWon,...(supplied ? {supplied} : {})};
}
export function recordSolo(battle, summary, stars) {
  if (battle.kind === 'warmup') return;
  const arena = battle.saveKey ?? battle.arena;
  const book = new Map(getWrongBook(arena).map(w => [questionKey(w),w]));
  const players = battle.kind === 'human' ? summary.players : summary.players.slice(0,1);
  for (const word of players.flatMap(player => player.missed)) {
    const id = questionKey(word);
    book.set(id,{...word,wrong:(book.get(id)?.wrong || 0) + 1});
  }
  write(arenaKey('wrongbook',arena),[...book.values()].slice(-500));
  if (battle.kind === 'bot' && !battle.daily) {
    const all = getRecords(arena), id = battle.bot.id;
    const record = {wins:0,losses:0,...all[id]};
    const outcome = summary.winner === null ? 'ties' : summary.winner === 0 ? 'wins' : 'losses';
    record[outcome] = (record[outcome] || 0) + 1;
    write(arenaKey('records',arena),{...all,[id]:record});
  } else if (battle.kind === 'campaign' && stars > 0) {
    const progress = getProgress(arena), level = battle.level;
    progress.unlocked = Math.max(progress.unlocked,Math.min(level + 1,levelCount));
    progress.stars[level] = Math.max(progress.stars[level] || 0,stars);
    write(arenaKey('campaign',arena),progress);
  }
}
