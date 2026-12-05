import {audioVolume,onSilence,play} from '../audio.js';
import {learningSession} from './session.js';
import {listeningLevels,listeningSignal,stationSignals} from './listening-levels.js';
import {listeningAudio} from './listening-audio.js';

const instructions = {
  word:'听一个英语单词，选出你听到的词。',
  phrase:'听一句广播，选出句尾的暗号。',
  order:'听两个英语单词，选出先听到的词。',
};

export function mount(container,ui) {
  const {el,button,picker,guardExit,getBest,recordBest,sendSupply} = ui;
  const audio = listeningAudio();
  let level = 'easy',station,index,signals,misses,missed,heard,choice,slow = false,finished,request = 0;
  let status,options,stationMisses;
  const panel = learningSession(container,ui,() => start('[data-listening-title]'),paused => {
    if (paused) stop();
  });
  const config = () => listeningLevels[level];
  const channel = () => config().stations[station];
  const current = () => signals[index];
  const difficulty = () => picker('难度',Object.entries(listeningLevels).map(([id,{name}]) => [id,name]),
    level,id => {level = id; start('select');});

  function stop() {
    request++;
    audio.stop();
    if (status) status.textContent = finished || choice !== null ? '' : '播放已停止，可以重听。';
  }
  const unsubscribe = onSilence(stop);
  const visibility = () => {if (document.hidden) stop();};
  document.addEventListener('visibilitychange',visibility);
  guardExit(() => !finished && Boolean(station || index || choice !== null || misses));

  function start(focus) {
    station = misses = 0;
    missed = [];
    finished = false;
    setStation(focus);
  }
  function setStation(focus) {
    stationMisses = 0;
    index = 0;
    signals = stationSignals(channel());
    setSignal(focus);
  }
  function setSignal(focus) {
    stop();
    heard = false;
    choice = null;
    draw(focus);
  }
  async function listen(lines,training = false) {
    const ticket = ++request;
    const volume = audioVolume();
    if (!volume) {status.textContent = '声音已关闭：请开启声音，或在首页设置中调高音量。'; return;}
    status.textContent = '正在播放…';
    const source = await audio.play(lines,slow,volume);
    if (ticket !== request) return;
    if (source !== 'recorded' && source !== 'system') {
      status.textContent = '声音未能播放，请重试。离线时需要先联网打开并播放过一次。';
      return;
    }
    if (training) {
      heard = true;
      for (const option of options) option.disabled = false;
      status.textContent = '播放完毕，选择频道。';
    } else status.textContent = '对比播放完毕。';
  }
  function answer(value) {
    if (!heard || choice !== null || panel.hidden || finished) return;
    stop();
    choice = value;
    const {answer,pair} = current();
    if (choice !== answer) {
      misses++;
      stationMisses++;
      missed.push({pair,channel:channel()});
    }
    play(choice === answer ? 'correct' : 'wrong');
    draw(stationMisses === 2 ? '[data-listening-retry]' : '[data-listening-next]');
  }
  function next() {
    if (++index < signals.length) {setSignal('[data-listening-play]'); return;}
    if (++station < config().stations.length) {setStation('[data-listening-title]'); return;}
    finished = true;
    const improved = recordBest(level,misses + 1);
    const supplied = misses === 0 && sendSupply();
    play('victory');
    const review = [...new Map(missed.map(item => [item.pair,item])).values()];
    panel.replaceChildren(difficulty(),el('h2',{'data-listening-title':'',tabindex:-1},'三个站点已联通'),
      el('p',{role:'status'},'接通九条信号；误接 ' + misses + ' 次。' + (improved ? ' 新纪录！' : '') +
        (supplied ? ' 已给星图远征送出补给。' : '')),
      ...(review.length ? [el('h3',null,'回听误接的词音'),...review.map(({pair,channel}) => compare(pair,channel))] : []),
      audioStatus(),button('再接一轮',() => start('[data-listening-title]'),{class:'primary'}));
    panel.querySelector('[data-listening-title]').focus();
  }
  function compare(pair,channel,correct) {
    return el('div',{class:'listening-compare'},
      el('div',{class:'listening-models'},pair.slice(0,2).map((word,i) =>
        button([el('strong',{lang:'en'},word),el('small',null,(correct === i ? '正确 · ' : '') + pair[i + 2])],
          () => listen([word]),{'data-listening-model':i}))),
      el('p',null,channel.tip));
  }
  function audioStatus() {
    return status = el('p',{role:'status',class:'listening-status'});
  }
  function draw(focus) {
    const {kind,stations} = config();
    const {pair,answer:correct} = current();
    const best = getBest(level);
    const failed = stationMisses === 2;
    options = pair.slice(0,2).map((word,i) =>
      button([el('small',null,'频道 ' + (i + 1)),el('strong',{lang:'en'},word)],
        () => answer(i),{'data-listening-choice':i,disabled:!heard}));
    const launch = button('▶ 播放信号',() => listen(listeningSignal(pair,kind,correct),true),
      {class:'primary','data-listening-play':''});
    panel.replaceChildren(
      difficulty(),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : '误接 ' + (best - 1) + ' 次')),
      el('h2',{'data-listening-title':'',tabindex:-1},channel().name + ' · ' + (station + 1) + ' / ' + stations.length),
      el('div',{class:'listening-signal',role:'group','aria-label':'当前信号'},
        el('span',{class:'listening-meter','aria-hidden':'true'},[2,4,6,4,2].map(height => el('i',{style:'--bar:' + height}))),
        el('div',null,el('small',null,'信号 ' + (index + 1) + ' / ' + signals.length),
          el('p',null,instructions[kind]))),
      el('div',{class:'actions listening-controls'},
        ...(choice === null ? [launch] : []),
        button(slow ? '语速：慢速' : '语速：原速',event => {
          slow = !slow;
          event.currentTarget.textContent = slow ? '语速：慢速' : '语速：原速';
          event.currentTarget.setAttribute('aria-pressed',String(slow));
        },{'aria-pressed':String(Boolean(slow)),'data-listening-speed':''})),
      audioStatus(),
      ...(choice === null ? [
        el('div',{class:'listening-options'},options),
        el('p',{class:'muted'},'先听完，再点选或按 1／2。可不限次重播。每站误接两次需重试。'),
      ] : [
        el('p',{class:'listening-feedback',role:'status'},
          choice === correct ? '接通正确！' : failed ? '本台误接两次，请重试本站。' : '接错频道！试听两个词再继续。'),
        compare(pair,channel(),correct),
        failed ? button('重试本站',() => setStation('[data-listening-play]'),{class:'primary','data-listening-retry':''}) :
          button(index === signals.length - 1 ? '完成本站' : '下一条信号',next,{class:'primary','data-listening-next':''}),
      ]));
    if (focus) panel.querySelector(focus)?.focus();
  }
  const keydown = event => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || panel.hidden || finished) return;
    if (!['1','2'].includes(event.key) || !panel.contains(document.activeElement)) return;
    event.preventDefault();
    answer(Number(event.key) - 1);
  };
  panel.addEventListener('keydown',keydown);
  start();
  return () => {
    request++;
    unsubscribe();
    document.removeEventListener('visibilitychange',visibility);
    audio.dispose();
  };
}
