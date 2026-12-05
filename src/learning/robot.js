import {learningSession} from './session.js';

export const commands = {forward:'前进',left:'左转',right:'右转',repeat:'前进 ×2'};
export const robotLevels = {
  easy:{name:'入门 · 顺序执行',map:['#######','#>...G#','#######'],limit:4,commands:['forward']},
  medium:{name:'进阶 · 改变朝向',map:['#######','#>..###','###.###','###..G#','#######'],limit:8,commands:['forward','left','right']},
  hard:{name:'挑战 · 重复指令',map:['########','#>...###','####.###','####...#','######G#','########'],limit:8,commands:Object.keys(commands)},
};
const directions = [[0,-1],[1,0],[0,1],[-1,0]];
const arrows = '↑→↓←';

export function runRobot(level,program) {
  const {map,limit} = level;
  const y = map.findIndex(row => /[\^>v<]/.test(row));
  const x = map[y].search(/[\^>v<]/);
  let state = {x,y,facing:'^>v<'.indexOf(map[y][x])};
  const steps = [state];
  const result = status => ({status,steps});
  if (program.length > limit || program.some(command => !level.commands.includes(command))) return result('invalid');
  for (const [index,command] of program.entries()) {
    if (command === 'left' || command === 'right') {
      state = {...state,facing:(state.facing + (command === 'left' ? 3 : 1)) % 4};
      steps.push(state);
      continue;
    }
    for (let i = 0; i < (command === 'repeat' ? 2 : 1); i++) {
      const [dx,dy] = directions[state.facing];
      const x = state.x + dx, y = state.y + dy, cell = map[y]?.[x];
      if (!cell || cell === '#') return {...result('wall'),blocked:{index,x,y}};
      state = {...state,x,y};
      steps.push(state);
    }
  }
  return result(map[state.y][state.x] === 'G' ? 'success' : 'short');
}

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply} = ui;
  const panel = learningSession(container,ui,() => reset('[data-command]'));
  let level = 'easy', program = [], trace = runRobot(robotLevels[level],[]), step = 0, done = false, status = '';
  const reset = focus => {
    program = []; trace = runRobot(robotLevels[level],[]); step = 0; done = false; status = ''; draw(focus);
  };
  function run() {
    trace = runRobot(robotLevels[level],program);
    step = trace.steps.length - 1;
    done = trace.status === 'success';
    if (done) {
      const improved = recordBest(level,program.length), supplied = sendSupply();
      status = '到达信标！用了 ' + program.length + ' 条指令' + (improved ? ' · 新纪录' : '') +
        (supplied ? ' · 已给星图远征送出补给' : '');
    } else {
      status = trace.blocked ? '撞墙了：第 ' + (trace.blocked.index + 1) + ' 条「' +
        commands[program[trace.blocked.index]] + '」未走完。检查标有 × 的地格。' : '未到达信标：请继续规划路线。';
    }
    draw('[data-robot-run]');
  }
  function edit(next,focus) {
    program = next;
    trace = runRobot(robotLevels[level],[]);
    step = 0;
    done = false;
    status = '';
    draw(focus);
  }
  function moveBackward(index) {
    const next = [...program];
    [next[index - 1],next[index]] = [next[index],next[index - 1]];
    edit(next,index === 1 ? '[data-remove-command="0"]' : '[data-move-command="' + (index - 1) + '"]');
  }
  function draw(focus) {
    const board = robotLevels[level], state = trace.steps[step], best = getBest(level);
    const blocked = step === trace.steps.length - 1 ? trace.blocked : null;
    const trail = new Set(trace.steps.slice(0,step).map(({x,y}) => x + ':' + y));
    panel.replaceChildren(
      el('p',null,'先排好积木再运行。左右转只改变朝向；向前走时别撞墙，最后要停在星标上。可上移或删除积木，键盘用 Tab 和空格操作。'),
      picker('难度',Object.entries(robotLevels).map(([id,item]) => [id,item.name]),level,value => {level = value; reset('select');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best ? best + ' 条指令' : '—')),
      el('div',{class:'robot-grid',style:'--columns:' + board.map[0].length,role:'img',
        'aria-label':'机器人在第 ' + (state.y + 1) + ' 行、第 ' + (state.x + 1) + ' 列，朝向' +
          ['上','右','下','左'][state.facing] + (blocked ? '，撞到第 ' + (blocked.y + 1) + ' 行、第 ' +
            (blocked.x + 1) + ' 列' : '')},board.map.map((row,y) => [...row].map((cell,x) => {
        const robot = state.x === x && state.y === y;
        const hit = blocked?.x === x && blocked.y === y;
        return el('span',{'aria-hidden':true,class:'robot-cell ' + (cell === '#' ? 'robot-wall' : cell === 'G' ? 'robot-goal' :
           trail.has(x + ':' + y) ? 'robot-trail' : '') + (hit ? ' robot-blocked' : '')},
          robot ? arrows[state.facing] : hit ? '×' : cell === 'G' ? '★' : '');
      }))),
      el('div',{class:'actions','aria-label':'添加指令'},board.commands.map(id =>
        button(commands[id],() => edit([...program,id],'[data-command="' + id + '"]'),{
          'data-command':id,disabled:program.length >= board.limit}))),
      el('p',null,'积木程序：' + program.length + ' / ' + board.limit),
      el('ol',{class:'robot-program'},program.map((id,index) => el('li',{class:blocked?.index === index ? 'robot-blocked' : ''},
        el('span',null,(index + 1) + ' · ' + commands[id] + (blocked?.index === index ? '（撞墙）' : '')),
        button('↑',() => moveBackward(index),{'aria-label':'上移第 ' + (index + 1) + ' 条：' + commands[id],
          'data-move-command':index,disabled:!index}),
        button('×',() => edit(program.filter((_,i) => i !== index),'[data-command]'),
          {'aria-label':'删除第 ' + (index + 1) + ' 条：' + commands[id],'data-remove-command':index})))),
      el('div',{class:'actions'},
        button('运行',run,{class:'primary','data-robot-run':'',disabled:!program.length || done}),
        button('清空',() => reset('[data-command]'),{disabled:!program.length}),
        button('上一步',() => {step--; draw('[data-trace-back]');},{disabled:!step,'data-trace-back':''}),
        button('下一步',() => {step++; draw('[data-trace-next]');},{disabled:step >= trace.steps.length - 1,'data-trace-next':''})),
      el('p',{role:'status'},status || '添加积木，规划航线。'));
    if (focus) (panel.querySelector(focus + ':not(:disabled)') ?? panel.querySelector('[data-command]:not(:disabled), [data-robot-run]:not(:disabled), [data-trace-back]:not(:disabled)'))?.focus();
  }
  draw();
  return () => {};
}
