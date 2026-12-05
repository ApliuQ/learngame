import {learningSession} from './session.js';

export const nonogramLevels = {
  easy:{name:'入门 · 五格小镜',pattern:['..#..','.###.','#####','.###.','..#..']},
  medium:{name:'进阶 · 七格帆船',pattern:['...#...','...##..','...###.','...####','.......','#######','.#####.']},
  hard:{name:'挑战 · 九格机器人',pattern:['....#....','....#....','..#####..','.#######.','.##.#.##.','.#######.','.##...##.','..#####..','...#.#...']},
};

export function runs(line) {
  const lengths = [];
  let count = 0;
  for (const cell of line) {
    if (cell === '#') count++;
    else if (count) {lengths.push(count); count = 0;}
  }
  if (count) lengths.push(count);
  return lengths.length ? lengths : [0];
}

export function clues(grid) {
  return {
    rows:grid.map(runs),
    columns:Array.from({length:grid[0].length},(_,column) => runs(grid.map(row => row[column]))),
  };
}

export function matches(candidate,expected) {
  const actual = clues(candidate);
  return ['rows','columns'].every(axis => actual[axis].length === expected[axis].length &&
    matchingClues(actual[axis],expected[axis]).every(Boolean));
}
const matchingClues = (lines,targets) => lines.map((line,i) => line.join(',') === targets[i]?.join(','));

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply,guardExit} = ui;
  const panel = learningSession(container,ui,() => reset('[data-pencil="fill"]'));
  let level = 'easy', board, expected, mode, attempts, done, note, cursor;
  function reset(focus) {
    expected = clues(nonogramLevels[level].pattern);
    board = expected.rows.map(() => expected.columns.map(() => '.'));
    mode = 'fill'; attempts = 0; done = false; note = ''; cursor = '0-0';
    draw(focus);
  }
  function mark(row,column) {
    const value = mode === 'fill' ? '#' : 'x';
    board[row][column] = board[row][column] === value ? '.' : value;
    cursor = row + '-' + column;
    note = '';
    draw('[data-pixel="' + cursor + '"]');
  }
  function check() {
    attempts++;
    done = matches(board,expected);
    if (done) {
      const improved = recordBest(level,attempts), supplied = attempts === 1 && sendSupply();
      note = '拼图完成！核对 ' + attempts + ' 次。' + (improved ? ' 新纪录！' : '') +
        (supplied ? ' 已给星图远征送出补给。' : '');
    } else {
      const actual = clues(board);
      const count = (lines,targets) => matchingClues(lines,targets).filter(Boolean).length;
      note = '已符合 ' + count(actual.rows,expected.rows) + ' / ' + board.length + ' 行、' +
        count(actual.columns,expected.columns) + ' / ' + board[0].length + ' 列。检查剩余的连续格数。';
    }
    draw(done ? '.nonogram-status' : '[data-nonogram-check]');
  }
  function navigate(event,row,column) {
    const move = {ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[event.key];
    if (!move) return;
    event.preventDefault();
    const next = (row + move[0]) + '-' + (column + move[1]);
    const target = panel.querySelector('[data-pixel="' + next + '"]');
    if (!target) return;
    event.currentTarget.tabIndex = -1;
    target.tabIndex = 0;
    cursor = next;
    target.focus();
  }
  function draw(focus) {
    const best = getBest(level);
    const clueLabel = nums => nums.join(' ');
    const actual = clues(board);
    const rows = matchingClues(actual.rows,expected.rows), columns = matchingClues(actual.columns,expected.columns);
    const clue = (scope,nums,satisfied,children) => el('th',{scope,class:satisfied ? 'clue-satisfied' : '',
      'aria-label':clueLabel(nums) + (satisfied ? '，已符合线索' : '')},
      children,satisfied ? el('span',{class:'clue-check','aria-hidden':true},'✓') : null);
    panel.replaceChildren(
      el('p',null,'每串数字表示一组连续的涂黑格；两组之间至少空一格，0 表示整行或整列留空。✓ 表示目前符合该行或列的线索。'),
      picker('难度',Object.entries(nonogramLevels).map(([id,{name}]) => [id,name]),level,value => {
        level = value; reset('select');
      }),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : '核对 ' + best + ' 次')),
      el('div',{class:'actions'},[['fill','涂黑'],['cross','标记空格']].map(([id,label]) =>
        button(label,() => {mode = id; draw('[data-pencil="' + id + '"]');},
          {'data-pencil':id,'aria-pressed':String(id === mode),disabled:done}))),
      el('table',{class:'nonogram-grid','aria-label':'数织棋盘'},
        el('thead',null,el('tr',null,el('td',null),expected.columns.map((nums,i) =>
          clue('col',nums,columns[i],nums.map(n => el('span',null,n)))))),
        el('tbody',null,board.map((cells,row) => el('tr',null,
          clue('row',expected.rows[row],rows[row],clueLabel(expected.rows[row])),
          cells.map((cell,column) => el('td',null,button(cell === 'x' ? '×' : '',() => mark(row,column),{
            class:'nonogram-cell' + (cell === '#' ? ' painted' : ''),disabled:done,
            'data-pixel':row + '-' + column,tabindex:cursor === row + '-' + column ? 0 : -1,
            onkeydown:event => navigate(event,row,column),
            'aria-label':'第 ' + (row + 1) + ' 行第 ' + (column + 1) + ' 列，' +
              (cell === '#' ? '已涂黑' : cell === 'x' ? '标为空格' : '未填写'),
          }))))))),
      button('核对线索',check,{class:'primary','data-nonogram-check':'',disabled:done}),
      el('p',{class:'nonogram-status',role:'status',tabindex:-1},note || '可用方向键移动格子，空格键涂画。'));
    if (focus) panel.querySelector(focus)?.focus();
  }
  reset();
  guardExit(() => !done && board.some(row => row.some(cell => cell !== '.')));
  return () => {};
}
