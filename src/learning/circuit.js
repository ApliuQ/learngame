import {learningSession} from './session.js';

const N = 0, E = 1, S = 2, W = 3;
const names = ['上','右','下','左'];
const directions = [[0,-1],[1,0],[0,1],[-1,0]];
const wire = (ports,rotation = 0) => ({ports,rotation,kind:'wire'});
const part = (kind,ports) => ({ports,rotation:0,kind});
const tileNames = {battery:'电池',lamp:'灯泡',switch:'开关',wire:'导线'};
export const circuitLevels = {
  easy:{name:'入门 · 闭合回路',board:[
    [part('battery',[E,S]),wire([E,W],1),wire([S,W])],
    [wire([N,E]),part('lamp',[E,W]),wire([W,N],1)],
  ]},
  medium:{name:'进阶 · “开”与“合”',board:[
    [part('battery',[E,S]),wire([E,W],1),part('switch',[E,W]),wire([S,W],2)],
    [wire([N,S]),null,null,wire([N,S],1)],
    [wire([N,E],1),wire([E,W]),part('lamp',[E,W]),wire([W,N])],
  ]},
  hard:{name:'挑战 · 两灯串联',board:[
    [wire([E,S],3),wire([E,W],1),part('lamp',[E,W]),wire([E,W],3),wire([S,W])],
    [part('battery',[S,N]),null,wire([N,S]),null,wire([N,S],3)],
    [wire([N,E],2),part('lamp',[E,W]),wire([E,W],1),part('switch',[E,W]),wire([W,N],2)],
  ]},
};

export const initialCircuit = board => board.flat().map(tile => tile?.rotation ?? 0);
const portsAt = (tile,rotation) => tile?.ports.map(port => (port + rotation) % 4) ?? [];

export function readCircuit(board,rotations,closed) {
  const width = board[0].length, tiles = board.flat();
  const battery = tiles.findIndex(tile => tile?.kind === 'battery');
  const [positive,negative] = portsAt(tiles[battery],rotations[battery]);
  let current = battery, forward = positive;
  const active = new Set([battery]);
  const broken = (index,port) => ({active,lit:false,breakAt:{index,port}});
  while (true) {
    const [dx,dy] = directions[forward];
    const x = current % width + dx, y = Math.floor(current / width) + dy;
    if (x < 0 || x >= width || y < 0 || y >= board.length) return broken(current,forward);
    const next = y * width + x, entry = (forward + 2) % 4;
    if (next === battery) return {active,lit:entry === negative &&
      tiles.every((tile,i) => tile?.kind !== 'lamp' || active.has(i))};
    const ports = portsAt(tiles[next],rotations[next]);
    if (active.has(next) || !ports.includes(entry)) return broken(current,forward);
    if (tiles[next]?.kind === 'switch' && !closed) return broken(next,entry);
    active.add(next);
    forward = ports.find(port => port !== entry);
    current = next;
  }
}

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply} = ui;
  const panel = learningSession(container,ui,() => reset('[data-circuit-test]'));
  let level = 'easy', rotations, closed, moves, result = '';
  function reset(focus) {
    rotations = initialCircuit(circuitLevels[level].board);
    closed = false;
    moves = 0;
    result = '';
    draw(focus);
  }
  function change(tile,index) {
    if (tile.kind === 'wire') rotations[index] = (rotations[index] + 1) % 4;
    else closed = !closed;
    moves++;
    result = '';
    draw('[data-circuit-tile="' + index + '"]');
  }
  function testCircuit() {
    const {lit,breakAt} = readCircuit(circuitLevels[level].board,rotations,closed);
    if (lit) {
      const improved = recordBest(level,moves), supplied = sendSupply();
      result = '闭合回路成立，灯亮了！共 ' + moves + ' 步' + (improved ? ' · 新纪录' : '') +
        (supplied ? ' · 已给星图远征送出补给' : '');
    } else {
      const {board} = circuitLevels[level], width = board[0].length;
      const tile = board.flat()[breakAt?.index];
      result = tile?.kind === 'switch' && !closed ? '开关断开，合上开关再检测。' : '回路不通。';
      result += breakAt ? ' 从电池正极找到的首个断点：第 ' + (Math.floor(breakAt.index / width) + 1) +
        ' 行、第 ' + (breakAt.index % width + 1) + ' 列，标有 ×。' : ' 请检查是否经过所有灯泡。';
    }
    draw(lit ? '.circuit-status' : '[data-circuit-test]');
  }
  function draw(focus) {
    const {board} = circuitLevels[level], best = getBest(level);
    const {lit,active,breakAt} = readCircuit(board,rotations,closed), showLit = lit && !!result;
    panel.replaceChildren(
      el('p',null,'转动导线，合上开关，让电池两极经过所有灯泡连成闭合回路。用触控或 Tab 和空格操作。'),
      picker('难度',Object.entries(circuitLevels).map(([id,{name}]) => [id,name]),level,value => {
        level = value; reset('select');
      }),
      el('p',{class:'game-best'},'操作 ' + moves + ' 步 · 本难度最佳：' + (best === null ? '—' : best + ' 步')),
      el('div',{class:'circuit-grid',style:'--columns:' + board[0].length,'aria-label':'电路板'},
        board.flat().map((tile,index) => {
          if (!tile) return el('span',{class:'circuit-gap','aria-hidden':true});
          const ports = portsAt(tile,rotations[index]);
          const name = tileNames[tile.kind] + (tile.kind === 'switch' ? (closed ? '已合上' : '已断开') : '');
          const broken = !!result && breakAt?.index === index;
          const attrs = {class:'circuit-tile' + (showLit && active.has(index) ? ' powered' : '') + (broken ? ' circuit-break' : ''),
            'aria-label':name + '，接口朝' + ports.map(port => names[port]).join('、') + (broken ? '，断点在' + names[breakAt.port] + '侧' : ''),
            'data-circuit-tile':index,'aria-pressed':tile.kind === 'switch' ? String(closed) : null};
          const symbol = {battery:'+ −',lamp:showLit ? '☀' : '○',switch:closed ? '●' : '／'}[tile.kind];
          const drawing = [ports.map(port => el('span',{class:'circuit-port port-' + port + (broken && breakAt.port === port ?
            ' broken-port' : ''),'aria-hidden':true})),
            broken ? el('span',{class:'circuit-break-mark','aria-hidden':true},'×') : null,
            ...(symbol ? [el('span',{class:'circuit-part','aria-hidden':true},symbol)] : [])];
          return tile.kind === 'wire' || tile.kind === 'switch' ? button(drawing,() => change(tile,index),attrs) :
            el('span',{...attrs,tabindex:'0',role:'img'},drawing);
        })),
      button('通电检测',testCircuit,{class:'primary','data-circuit-test':'',disabled:showLit}),
      el('p',{class:'circuit-status',role:'status',tabindex:-1},result || '两组接口需要面对面，才能相连。'));
    if (focus) panel.querySelector(focus)?.focus();
  }
  reset();
  return () => {};
}
