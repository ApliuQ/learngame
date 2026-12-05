import {play} from '../audio.js';
import {learningSession} from './session.js';
import {poetryLevels,poems} from './poetry-flight-verses.js';
import {submitVerse,suggestedVerse} from './poetry-flight-rules.js';

const positions = {head:'句首',tail:'句尾'};
const describe = prompt => typeof prompt === 'string' ? '诗句中要有「' + prompt + '」' :
  '「' + prompt[0] + '」必须在' + positions[prompt[1]];
const errorText = {
  empty:'先写一句再递笺。',
  unlisted:'本茶席未收录这句，不扣次数。可以换一句，或查看下方的收录篇目。',
  prompt:'这句已收录，但不合这一令。',
  repeat:'这句在本席已经用过了。',
  poem:'本席不能重复使用同一篇诗词。',
};
const maxAttempts = 3;

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply,guardExit} = ui;
  let level = 'easy',table,accepted,history,assists,attempts,hintStep,finished,phase,feedback,view;
  const panel = learningSession(container,ui,() => reset('[data-poetry-title]'));
  const settings = () => poetryLevels[level];
  const prompts = () => settings().tables[table];
  const prompt = () => prompts()[accepted.length];
  const used = () => accepted.map(({entry}) => entry);
  const suggestion = () => suggestedVerse(prompts().slice(accepted.length),used(),settings().unique);
  guardExit(() => !finished && Boolean(history.length || accepted.length || assists || view?.input?.value.trim()));

  function reset(focus) {
    table = assists = 0; history = []; finished = false;
    setTable(focus);
  }
  function setTable(focus) {
    accepted = [];
    prepare(focus);
  }
  function prepare(focus) {
    attempts = maxAttempts;
    hintStep = 0;
    phase = suggestion() ? 'write' : 'blocked';
    feedback = phase === 'write' ? '写一分句，或原诗中的完整一联。' :
      '按当前用过的诗句，无法接完这席。可以收回上一笺，换一句。';
    draw(focus);
  }
  function submit(text) {
    if (phase !== 'write') return;
    const {entry,issue} = submitVerse(text,prompt(),used(),settings().unique);
    if (entry) {
      accepted.push({entry,prompt:prompt()});
      phase = 'accepted';
      feedback = '合令！「' + entry.parts.join('，') + '」出自' + entry.author + '《' + entry.title + '》。';
      play('correct');
      draw('[data-poetry-next]');
      return;
    }
    feedback = errorText[issue];
    if (issue === 'prompt') {
      attempts--; assists++;
      play('wrong');
      if (!attempts) {
        phase = 'failed';
        feedback += ' 三次未合令，请重试本席。';
        draw('[data-poetry-retry]');
        return;
      }
      feedback += ' 还可试 ' + attempts + ' 次。';
    }
    view.status.textContent = feedback;
    view.input.focus();
    view.input.select();
  }
  function next() {
    if (accepted.length < prompts().length) {prepare('[data-poetry-input]'); return;}
    history.push(accepted);
    if (++table < settings().tables.length) {setTable('[data-poetry-title]'); return;}
    finished = true;
    const improved = recordBest(level,assists + 1);
    const supplied = assists === 0 && sendSupply();
    play('victory');
    panel.replaceChildren(
      el('h2',{'data-poetry-title':'',tabindex:-1},'三席飞花令已完成'),
      el('p',{role:'status'},'接成九令；错令、提示与收回共 ' + assists + ' 次。' +
        (improved ? ' 新纪录！' : '') + (supplied ? ' 已给星图远征送出补给。' : '')),
      el('h3',null,'飞花笺集'),
      el('p',null,'想一想：相同的令字，在不同诗句里描写的景象一样吗？'),
      el('ol',{class:'poetry-cards'},history.flat().map(({entry,prompt}) => card(entry,prompt))),
      button('再开三席',() => reset('[data-poetry-title]'),{class:'primary'}));
    panel.querySelector('[data-poetry-title]').focus();
  }
  function withdraw() {
    accepted.pop();
    assists++;
    prepare('[data-poetry-input]');
  }
  function card({parts,title,author},prompt) {
    const char = typeof prompt === 'string' ? prompt : prompt[0];
    return el('li',null,el('span',null,parts.join('，').split(char).flatMap((part,i) =>
      i ? [el('mark',null,char),part] : [part])),el('small',null,author + '《' + title + '》'));
  }
  function reveal() {
    if (hintStep === 0) assists++;
    hintStep++;
    const {title,author,parts} = suggestion();
    const char = typeof prompt() === 'string' ? prompt() : prompt()[0];
    const clue = hintStep === 1 ? '' : ' · ' + (hintStep === 2 ?
      Array.from(parts[0],word => word === char ? word : '□').join('') : parts[0]);
    view.hint.textContent = author + '《' + title + '》' + clue;
    view.hintButton.textContent = ['看题名','看字位','看参考句','返回输入'][Math.min(hintStep,3)];
    if (hintStep === 3) {
      const copy = button('用参考句练习',() => submit(parts[0]),{'data-poetry-copy':''});
      view.hintButton.replaceWith(copy,button('返回输入',() => view.input.focus()));
      copy.focus();
    }
  }
  function draw(focus) {
    const best = getBest(level);
    const current = phase === 'accepted' ? accepted.at(-1).prompt : prompt();
    let composing = false;
    const status = el('p',{id:'poetry-status',role:'status',class:'poetry-feedback'},feedback);
    const input = el('input',{id:'poetry-input','data-poetry-input':'',type:'text',dir:'ltr',lang:'zh-Hans',
      maxlength:42,autocomplete:'off',enterkeyhint:'send','aria-describedby':'poetry-order poetry-status',
      oncompositionstart:() => {composing = true;},oncompositionend:() => {composing = false;},
      onkeydown:event => {
        if (event.key === 'Enter' && (composing || event.isComposing || event.keyCode === 229)) event.preventDefault();
      }});
    const hint = el('p',{class:'poetry-hint',role:'status'});
    const hintButton = button('看题名',reveal,{'data-poetry-hint':''});
    view = {input,status,hint,hintButton};
    const form = el('form',{class:'poetry-form',onsubmit:event => {
      event.preventDefault();
      if (!composing) submit(input.value);
    }},
    el('label',{for:'poetry-input'},'我的飞花笺'),
    el('div',{class:'poetry-entry'},input,el('button',{type:'submit',class:'primary','data-poetry-submit':''},'递笺')));
    panel.replaceChildren(
      picker('难度',Object.entries(poetryLevels).map(([id,{name}]) => [id,name]),level,id => {level = id; reset('select');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : '错令、提示与收回共 ' + (best - 1) + ' 次')),
      el('h2',{'data-poetry-title':'',tabindex:-1},'飞花茶席 ' + (table + 1) + ' / ' + settings().tables.length),
      el('div',{class:'poetry-order'},
        el('b',{'aria-hidden':'true'},typeof current === 'string' ? current : current[0]),
        el('div',null,el('small',null,'第 ' + (accepted.length + Number(phase !== 'accepted')) + ' / ' + prompts().length + ' 令'),
          el('p',{id:'poetry-order'},describe(current),settings().unique ? '；本席不重复诗篇。' : '。'))),
      ...(phase === 'write' ? [form] : []),
      status,
      phase === 'write' ? el('div',{class:'poetry-support'},hint,el('div',{class:'actions'},hintButton)) :
        phase === 'accepted' ? el('div',{class:'actions'},
          button(accepted.length === prompts().length ? '收好本席' : '下一令',next,{class:'primary','data-poetry-next':''}),
          button('收回本笺',withdraw,{'data-poetry-undo':''})) :
          phase === 'blocked' ? button('收回上一笺',withdraw,{class:'primary','data-poetry-undo':''}) :
            button('重试本席',() => setTable('[data-poetry-input]'),{class:'primary','data-poetry-retry':''}),
      ...(accepted.length ? [el('ol',{class:'poetry-cards'},accepted.map(({entry,prompt}) => card(entry,prompt)))] : []),
      el('details',null,el('summary',null,'本茶席收录篇目（部分为节选；标点与空格不计）'),
        el('p',null,poems.map(([title,author]) => author + '《' + title + '》').join('、'))));
    if (focus) panel.querySelector(focus)?.focus();
  }
  reset();
  return () => {};
}
