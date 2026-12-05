import {play} from '../audio.js';
import {rhythmLevels} from './rhythm-charts.js';
import {RhythmTake,RhythmTransport,schedule} from './rhythm-timing.js';
import {learningSession} from './session.js';

const labels = {center:'准拍',early:'偏早',late:'偏晚',miss:'漏投',extra:'空拍多投',pending:'未到'};
const markLabel = slot => Math.floor(slot / 2) + 1 + (slot % 2 ? '和' : '');
const line = 22;
const visibleBeats = 2.6;

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply,guardExit} = ui;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const chart = () => rhythmLevels[level].charts[route];
  let level = 'easy', route = 0, finished, loss, retries, take, clock, report, holds, started, frame, view, lastBeat, note;
  const panel = learningSession(container,ui,() => reset('[data-rhythm-start]'),pause);
  guardExit(() => !finished && (started || route > 0 || retries > 0));

  function reset(focus) {
    route = 0; loss = 0; retries = 0; finished = false; started = false;
    ready('',focus);
  }
  function ready(message,focus) {
    cancelAnimationFrame(frame);
    take = null; clock = null; report = null; holds = false; note = message;
    draw(focus);
  }
  function start() {
    const timings = schedule(chart());
    take = new RhythmTake(timings);
    clock = new RhythmTransport(timings,performance.now());
    started = true; note = ''; lastBeat = null;
    draw('[data-rhythm-tap]');
    frame = requestAnimationFrame(tick);
  }
  function continueTake() {
    holds = false;
    clock.resume(performance.now());
    lastBeat = null;
    draw('[data-rhythm-tap]');
    frame = requestAnimationFrame(tick);
  }
  function pause(paused) {
    if (!clock || report) return;
    if (paused) {
      clock.pause(performance.now());
      cancelAnimationFrame(frame);
    } else if (!holds && clock.frozen !== null) {
      continueTake();
      queueMicrotask(() => {
        if (clock && !panel.hidden) panel.querySelector('[data-rhythm-tap]')?.focus();
      });
    }
  }
  function visibility() {
    if (!document.hidden || !clock || report || clock.frozen !== null) return;
    clock.pause(performance.now());
    cancelAnimationFrame(frame);
    holds = true;
    note = '切换页面时已暂停，继续后会先听到一次预备拍。';
    draw();
  }
  function tap(event) {
    if (!clock || report || holds || panel.hidden) return;
    const now = performance.now();
    const timestamp = Math.abs(now - event.timeStamp) < 500 ? event.timeStamp : now;
    const {kind,elapsed} = clock.phase(timestamp);
    if (kind !== 'play' && kind !== 'countIn') return;
    const result = take.tap(elapsed);
    if (result === 'ignored') return;
    view.feedback.textContent = labels[result];
    view.feedback.dataset.rhythmResult = result;
  }
  function results() {
    report = take.result();
    if (report.passed) {
      loss += report.loss;
      play('correct');
    } else {
      retries++;
      play('wrong');
    }
    note = report.passed ?
      '路线通过：命中 ' + report.hits + ' / ' + take.notes.length + ' 个邮戳。' :
      '本条路线未通过：至少命中 ' + report.needed + ' 个邮戳，多投不超过 ' + report.extraLimit + ' 次。';
    draw('[data-rhythm-next]');
  }
  function next() {
    if (!report.passed) {ready('可先读拍格，再重试本路线。','[data-rhythm-start]'); return;}
    if (++route < rhythmLevels[level].charts.length) {ready('','[data-rhythm-start]'); return;}
    finished = true;
    const score = loss + 3 * retries;
    const improved = recordBest(level,score + 1);
    const supplied = score === 0 && sendSupply();
    play('victory');
    panel.replaceChildren(el('h2',{'data-rhythm-title':'',tabindex:-1},'三条邮路已送达'),
      el('p',{role:'status'},'通过 3 条路线，判定损失 ' + loss + ' 分，重试 ' + retries +
        ' 次（每次计 3 分）。本轮合计 ' + score + ' 分，越少越好。' +
        (improved ? ' 新纪录！' : '') + (supplied ? ' 已给星图远征送出补给。' : '')),
      button('再送一轮',() => reset('[data-rhythm-start]'),{class:'primary'}));
    panel.querySelector('[data-rhythm-title]').focus();
  }
  function tick(now) {
    const phase = clock.phase(now);
    if (phase.kind === 'done') {results(); return;}
    paintFrame(phase);
    frame = requestAnimationFrame(tick);
  }
  function paintFrame(phase) {
    const {beatMs} = take.timings;
    const {beats} = chart();
    const elapsed = phase.elapsed, beat = Math.max(-beats,Math.floor((elapsed + .0001) / beatMs));
    const index = ((beat % beats) + beats) % beats;
    const strong = index === 0;
    const warming = phase.kind === 'countIn', rejoin = phase.kind === 'rejoin';
    const ticker = rejoin ? '准备接回原节拍' : warming ? '预备 · ' + (index + 1) :
      phase.kind === 'paused' ? '已暂停' : '第 ' + (Math.floor(beat / beats) + 1) + ' 小节 · 第 ' + (index + 1) + ' 拍';
    if (view.ticker.textContent !== ticker) view.ticker.textContent = ticker;
    view.ticker.classList.toggle('rhythm-strong',strong && !rejoin);
    if (phase.kind !== 'paused') {
      const beatKey = rejoin ? 'rejoin' : beat;
      if (beatKey !== lastBeat) play(rejoin || strong ? 'rhythmAccent' : 'rhythmBeat');
      lastBeat = beatKey;
    }
    if (phase.kind === 'play') take.expire(elapsed - 30);
    const slot = Math.floor((elapsed + beatMs * .05) / (beatMs / 2));
    for (const [i,cell] of view.cells.entries()) cell.classList.toggle('rhythm-now',!warming && !rejoin && i === slot);
    const travel = reduced.matches ? 0 : elapsed;
    for (const [i,{at,result}] of take.notes.entries()) {
      const token = view.tokens[i], pos = line + (at - travel) / (beatMs * visibleBeats) * (100 - line);
      const close = Math.abs(at - elapsed) <= take.timings.window;
      token.hidden = reduced.matches || pos < -8 || pos > 104;
      token.style.left = pos + '%';
      token.dataset.rhythmResult = result;
      token.classList.toggle('rhythm-target-now',close);
      if (view.noteCells[i].dataset.rhythmResult !== result) view.noteCells[i].dataset.rhythmResult = result;
    }
    const ready = !rejoin && phase.kind !== 'paused' && take.notes.some(({at,result}) =>
      result === 'pending' && Math.abs(at - elapsed) <= take.timings.center);
    view.track.classList.toggle('rhythm-arrival',ready);
    view.tap.classList.toggle('rhythm-ready',ready);
  }
  function draw(focus) {
    const {title,bpm,beats,bars,lesson} = chart(), {charts} = rhythmLevels[level], best = getBest(level);
    const active = clock && !report, playing = active && !holds;
    const ticker = el('p',{class:'rhythm-ticker'},active ? holds ? '已暂停' : '预备拍' : '先看拍格，再启动');
    const feedback = el('p',{class:'rhythm-feedback',role:'status'},note || '● 代表邮戳，· 代表空位。');
    const cells = [], noteCells = [];
    const score = el('div',{class:'rhythm-score','aria-label':'各小节拍格'},bars.map((bar,i) =>
      el('section',{class:'rhythm-bar'},
        el('h3',null,'第 ' + (i + 1) + ' 小节'),
        el('div',{class:'rhythm-slots'},Array.from({length:beats * 2},(_,slot) => {
          const hasNote = bar.includes(slot / 2);
          const result = take && hasNote ? take.notes[noteCells.length].result : 'pending';
          const cell = el('span',{class:'rhythm-cell' + (hasNote ? ' rhythm-note' : ''),'data-rhythm-result':result,
            'aria-label':markLabel(slot) + (hasNote ? '，邮戳，' + labels[result] : '，空位')},
            el('small',null,markLabel(slot)),el('b',null,hasNote ? (report ? {miss:'×',center:'✓',early:'‹',late:'›'}[result] : '●') : '·'));
          cells.push(cell);
          if (hasNote) noteCells.push(cell);
          return cell;
        })))));
    const tokens = (take?.notes ?? []).map(() => el('span',{class:'rhythm-token'},'✦'));
    const track = el('div',{class:'rhythm-track','aria-hidden':'true'},
      el('span',{class:'rhythm-line'},'到站'),tokens);
    const stamp = el('button',{type:'button',class:'primary rhythm-stamp','data-rhythm-tap':'',
      onpointerdown:event => {if (event.isPrimary && event.button === 0) tap(event);},
      onkeydown:event => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        if (!event.repeat) tap(event);
      },
      onclick:event => {if (event.detail === 0) tap(event);}},'投递 · 空格');
    view = {ticker,feedback,cells,noteCells,track,tokens,tap:stamp};
    const stats = report ? el('p',{class:'rhythm-counts'},Object.entries(report.counts)
      .map(([key,value]) => labels[key] + ' ' + value).join(' · ') + ' · 多投 ' + take.extra) : null;
    panel.replaceChildren(
      el('p',null,'跟着预备拍数拍。邮戳到达判定线时点投递或按空格，空拍不要按。'),
      picker('难度',Object.entries(rhythmLevels).map(([id,value]) => [id,value.name]),level,id => {level = id; reset('select');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : '损失 ' + (best - 1) + ' 分')),
      el('h2',{'data-rhythm-title':'',tabindex:-1},'路线 ' + (route + 1) + ' / ' + charts.length + ' · ' + title),
      el('p',{class:'rhythm-meter'},beats + ' 拍一小节 · ' + bpm + ' 拍／分'),
      el('p',{class:'rhythm-lesson'},lesson),
      ...(active ? [ticker,track] : []),
      el('div',{class:'rhythm-actions'},
        report ? button(report.passed ? route + 1 === charts.length ? '查看结算' : '下一条路线' : '重试同一路线',next,
          {class:'primary','data-rhythm-next':''}) :
          playing ? stamp : button(holds ? '继续这条路线' : '开始预备拍',holds ? continueTake : start,
            {class:'primary','data-rhythm-start':''}),
        feedback),
      ...(stats ? [stats] : []),score);
    if (active && holds) paintFrame(clock.phase(performance.now()));
    if (focus) panel.querySelector(focus)?.focus();
  }
  reset();
  document.addEventListener('visibilitychange',visibility);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange',visibility);
  };
}
