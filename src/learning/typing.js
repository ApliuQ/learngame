import {learningSession,practiceClock} from './session.js';
import {play} from '../audio.js';

export const typingLevels = {
  easy:{name:'入门 · 小写单词',lines:[
    ['颜色', 'red blue'],['天空', 'sun moon star'],['教室', 'book pen desk'],
    ['自然笔记', 'a red fish and a blue bird'],['自然笔记', 'three green leaves on a branch'],
  ]},
  medium:{name:'进阶 · 大写与标点',lines:[
    ['句号', 'I like apples.'],['问号', 'Where is my book?'],['逗号与感叹号', 'Hello, little bird!'],
    ['校园对话', "It's on the desk, next to my bag."],
    ['校园对话', 'Bring your notebook. Are you ready?'],
  ]},
  hard:{name:'挑战 · 数字与标点',lines:[
    ['数字和逗号', 'We counted 27 stars, then 13 more.'],['冒号', 'At 7:30, I packed 2 books and a pen.'],
    ['问句', 'The map shows 4 paths. Which is shortest?'],
    ['实验日志', 'Trial 1: 3 cm; trial 2: 5 cm.'],
    ['实验日志', 'On day 4, the tallest plant grew 1.5 cm.'],
  ]},
};

export function typingProgress(target,value) {
  let prefix = 0;
  while (prefix < target.length && target[prefix] === value[prefix]) prefix++;
  return {prefix,error:value.length > prefix,done:value === target};
}

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply,guardExit} = ui;
  const clock = practiceClock();
  let level = 'easy', line, edited, inputDraft, started = false, finished, cleanLines, lineHadError, complete;
  const panel = learningSession(container,ui,() => reset('[data-typing-title]'),paused => clock.pause(paused || !started));
  guardExit(() => !finished && (line > 0 || edited));
  function reset(focus) {
    line = 0; edited = false; finished = false; cleanLines = 0; clearLine();
    clock.reset(); clock.pause(true);
    draw(focus);
  }
  function clearLine() {
    inputDraft = ''; started = false; lineHadError = false; complete = false;
  }
  function next(lines) {
    if (!complete) return;
    if (!lineHadError) cleanLines++;
    if (++line < lines.length) {clearLine(); draw('[data-typing-input]'); return;}
    finished = true;
    const seconds = clock.seconds();
    const improved = recordBest(level,seconds);
    const supplied = cleanLines === lines.length && sendSupply();
    const characters = lines.reduce((sum,[,target]) => sum + target.length,0);
    play('victory');
    panel.replaceChildren(el('h2',{'data-typing-title':'',tabindex:-1},'抄录完成'),
      el('p',{role:'status'},'录入 ' + lines.length + ' 行、' + characters + ' 个字符，共用 ' + seconds + ' 秒。' +
        '无错字通过 ' + cleanLines + ' / ' + lines.length + ' 行。' +
        (improved ? ' 新纪录！' : '') + (supplied ? ' 已给星图远征送出补给。' : '')),
      button('再练一轮',() => reset('[data-typing-title]'),{class:'primary'}));
    panel.querySelector('[data-typing-title]').focus();
  }
  function draw(focus) {
    const {lines} = typingLevels[level], [skill,target] = lines[line], best = getBest(level);
    const correct = el('span',{class:'typing-correct'});
    const cursor = el('span',{class:'typing-cursor'});
    const rest = el('span');
    const status = el('p',{'data-typing-status':'',role:'status'});
    const advance = button(line + 1 === lines.length ? '查看结算' : '下一行',() => next(lines),
      {class:'primary','data-typing-next':'',disabled:true});
    let previousError = false;
    const input = el('input',{type:'text',lang:'en','data-typing-input':'',inputmode:'text',autocapitalize:'off',autocomplete:'off',
      autocorrect:'off',spellcheck:'false',maxlength:target.length,'aria-label':'逐字录入英文原文',
      onpaste:event => event.preventDefault(),ondrop:event => event.preventDefault(),oninput:event => {
        if (event.isComposing || complete) return;
        if (!started && input.value.length) {started = true; clock.pause(false);}
        inputDraft = input.value; edited = true;
        const {done,error} = update();
        if (error) {
          lineHadError = true;
          if (!previousError) play('wrong');
        }
        previousError = error;
        if (done) {
          complete = true;
          started = false;
          clock.pause(true);
          input.readOnly = true;
          status.classList.add('typing-done');
          play('correct');
        }
      },onkeydown:event => {
        if (event.key === 'Enter' && complete && !event.repeat && !event.isComposing) {
          event.preventDefault();
          next(lines);
        }
      }});
    input.value = inputDraft;
    function update() {
      const progress = typingProgress(target,inputDraft);
      const {prefix,error,done} = progress;
      correct.textContent = target.slice(0,prefix);
      cursor.textContent = done ? '' : target[prefix] === ' ' ? '␣' : target[prefix];
      cursor.classList.toggle('typing-error',error);
      rest.textContent = target.slice(prefix + 1);
      const message = done ? '本行一致。' : error ? '第 ' + (prefix + 1) + ' 个字符不一致，请检查大小写、空格或标点。' :
        '已正确录入 ' + prefix + ' / ' + target.length + ' 个字符';
      if (status.textContent !== message) status.textContent = message;
      advance.disabled = !done;
      return progress;
    }
    panel.replaceChildren(
      el('p',null,'照着原文录入英文；注意大小写、空格和标点。␣ 表示下一键是空格。仅计算每行从开始输入到完全匹配的时间，暂停不计时。完成一行后可按 Enter。'),
      picker('难度',Object.entries(typingLevels).map(([id,{name}]) => [id,name]),level,value => {level = value; reset('select');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : best + ' 秒')),
      el('h2',{'data-typing-title':'',tabindex:-1},'录入第 ' + (line + 1) + ' / ' + lines.length + ' 行'),
      el('p',{class:'typing-skill'},'本站练习：' + skill),
      el('p',{class:'typing-reference',lang:'en','aria-label':target},correct,cursor,rest),
      input,status,advance);
    update();
    if (focus) panel.querySelector(focus)?.focus();
  }
  reset();
  return () => {};
}
