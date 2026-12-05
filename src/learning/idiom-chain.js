import {play} from '../audio.js';
import {idiomRoutes} from './idiom-chain-routes.js';
import {canFinish,chainOptions,chainProgress,chainTail,nextHint} from './idiom-chain-rules.js';
import {learningSession} from './session.js';

export function mount(container,ui) {
  const {button,el,picker,guardExit,getBest,recordBest,sendSupply} = ui;
  let difficulty = 'easy', index, path, assists, solved, finished, feedback, hinted;
  const panel = learningSession(container,ui,() => reset('[data-idiom-title]'));
  const current = () => idiomRoutes[difficulty].routes[index];
  guardExit(() => !finished && (index || path.length || assists || solved));

  function deal(focus) {
    path = []; solved = false; hinted = null;
    feedback = '先找一张首字相同的成语牌。';
    draw(focus);
  }
  function reset(focus) {
    index = assists = 0; finished = false;
    deal(focus);
  }
  function choose(word,event) {
    const route = current();
    hinted = null;
    if (word[0] !== chainTail(route,path)) {
      assists++;
      feedback = '现在要接「' + chainTail(route,path) + '」，「' + word + '」以「' + word[0] + '」开头。';
      play('wrong');
      draw('[data-idiom-card="' + word + '"]');
      return;
    }
    path.push(word);
    const hasExit = canFinish(route,path);
    const hasChoices = chainOptions(route,path).length > 0;
    feedback = hasExit ? '可以接上终点，完成这条驿路。' :
      hasChoices ? '已接上「' + word + '」，下一张要以「' + chainTail(route,path) + '」开头。' :
        '这条支路暂时没有后继。可撤回一张再选。';
    draw(hasExit ? '[data-idiom-finish]' : hasChoices ? '[data-idiom-tail]' : '[data-idiom-undo]',
      hasChoices && !hasExit && event.detail > 0);
  }
  function undo() {
    const word = path.pop();
    assists++;
    hinted = null;
    feedback = '已撤回「' + word + '」。';
    draw('[data-idiom-card="' + word + '"]');
  }
  function hint() {
    assists++;
    hinted = nextHint(current(),path);
    feedback = hinted === current().finish ? '现在可以接上终点。' :
      hinted ? '试着接「' + hinted + '」。' : '从现在的位置走不到终点。撤回一张再试。';
    draw('[data-idiom-hint]');
  }
  function finishRoute() {
    solved = true;
    feedback = '终点已接通，所需驿站全部经过。';
    play('correct');
    draw('[data-idiom-next]');
  }
  function next() {
    if (++index < idiomRoutes[difficulty].routes.length) {deal('[data-idiom-title]'); return;}
    finished = true;
    const improved = recordBest(difficulty,assists + 1);
    const supplied = assists === 0 && sendSupply();
    play('victory');
    panel.replaceChildren(el('h2',{'data-idiom-title':'',tabindex:-1},'三条驿路全部接通'),
      el('p',{role:'status'},'共用 ' + assists + ' 次试错、撤回或提示。' + (improved ? ' 新纪录！' : '') +
        (supplied ? ' 已给星图远征送出补给。' : '')),
      button('再接一轮',() => reset('[data-idiom-title]'),{class:'primary'}));
    panel.querySelector('[data-idiom-title]').focus();
  }
  function draw(focus,preventScroll = false) {
    const route = current(), best = getBest(difficulty), visited = chainProgress(route,path);
    const chain = [route.start,...path,...(solved ? [route.finish] : [])];
    const needs = chainTail(route,path);
    panel.replaceChildren(
      el('p',null,'前一个成语的末字要和后一个的首字相同。同音不同字不能接，每张牌只能用一次。'),
      picker('难度',Object.entries(idiomRoutes).map(([key,{name}]) => [key,name]),difficulty,id => {difficulty = id; reset('select');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : '试错、撤回与提示 ' + (best - 1) + ' 次')),
      el('h2',{'data-idiom-title':'',tabindex:-1},'驿路 ' + (index + 1) + ' / ' + idiomRoutes[difficulty].routes.length + ' · ' + route.name),
      el('p',null,'终点：',el('strong',null,route.finish)),
      el('ol',{class:'idiom-path','aria-label':'目前的接龙'},chain.map((word,i) =>
        el('li',null,word.slice(0,-1),el('b',null,word.at(-1)),i + 1 < chain.length ? el('span',{'aria-hidden':'true'},' → ') : null))),
      el('div',{class:'idiom-stops'},route.stops.map(({clue,accepts},i) => el('p',{'data-idiom-visited':i < visited ? '' : null},
        '驿站 ' + (i + 1) + ' · ' + (i < visited ? '已到达：' : '待到达：') +
          (solved ? accepts.join('、') + '。' + clue : clue)))),
      el('p',{'data-idiom-tail':'',tabindex:-1},solved ? '已接通。' : '待接首字：' + needs),
      el('p',{role:'status',class:'idiom-feedback'},feedback),
      el('div',{class:'actions'},solved ? button('继续',next,{'data-idiom-next':'',class:'primary'}) : [
        button('接上终点',finishRoute,{'data-idiom-finish':'',class:'primary',disabled:!canFinish(route,path)}),
        button('撤回一张',undo,{'data-idiom-undo':'',disabled:!path.length}),
        button('提示下一张',hint,{'data-idiom-hint':''}),
      ]),
      el('div',{class:'idiom-cards',role:'group','aria-label':'备选成语牌'},route.cards.map(([word,meaning]) =>
        button([el('strong',null,el('b',null,word[0]),word.slice(1)),
          el('small',null,path.includes(word) ? '已接入' : hinted === word ? '建议下一张 · ' + meaning : meaning)],
        event => choose(word,event),{'data-idiom-card':word,disabled:path.includes(word) || solved}))));
    if (focus) panel.querySelector(focus)?.focus({preventScroll});
  }
  reset();
  return () => {};
}
