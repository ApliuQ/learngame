import {play} from '../audio.js';
import {learningSession} from './session.js';
import {boardSize,maskPath,placementError,shapes,silhouette,tileCells,traceSilhouette,vertices} from './tangram-geometry.js';
import {tangramLevels} from './tangram-levels.js';

const palette = ['#efb660','#76cce2','#e89eb6','#9ed6a5','#c7afea','#f39274','#b4d47d'];
const directions = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
const errors = {outside:'这块板超出了目标轮廓。',overlap:'这块板与已放下的板重叠。'};
const defaultPose = () => ({x:3,y:3,turn:0,flip:false});
const points = list => list.map(point => point.join(',')).join(' ');
const svg = (tag,attributes,...children) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg',tag);
  for (const [name,value] of Object.entries(attributes)) node.setAttribute(name,value);
  node.append(...children);
  return node;
};
const inset = .16;
const gridPath = Array.from({length:boardSize + 1},(_,i) => 'M' + i + ' 0V' + boardSize + 'M0 ' + i + 'H' + boardSize).join('');

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply,guardExit} = ui;
  const panel = learningSession(container,ui,() => reset('[data-tangram-piece="0"]'));
  let level = 'easy', round, placed, selected, draft, target, notes, penalties, hints, hint, done, finished;
  const stage = () => tangramLevels[level].rounds[round];
  const boardFocus = '[data-tangram-board]';
  guardExit(() => !finished && (round > 0 || placed.some(Boolean) || penalties > 0 || hints > 0));

  function reset(focus) {
    round = 0; penalties = 0; hints = 0; finished = false; deal(focus);
  }
  function deal(focus) {
    target = silhouette(stage().tiles);
    placed = Array(stage().tiles.length).fill(null);
    selected = 0; draft = defaultPose(); hint = false; done = false; notes = '';
    draw(focus);
  }
  function next() {
    const total = tangramLevels[level].rounds.length;
    if (round + 1 < total) {round++; deal('[data-tangram-piece="0"]'); return;}
    finished = true;
    const score = 1 + penalties + hints;
    const improved = recordBest(level,score);
    const supplied = score === 1 && sendSupply();
    play('victory');
    panel.replaceChildren(el('h2',{'data-tangram-title':'',tabindex:-1},'拼板挑战完成'),
      el('p',{role:'status'},'完成 ' + total + ' 幅图。超界或重叠 ' + penalties + ' 次，使用参考 ' + hints + ' 次。' +
        (improved ? ' 新纪录！' : '') + (supplied ? ' 已给星图远征送出补给。' : '')),
      button('再拼一轮',() => reset('[data-tangram-piece="0"]'),{class:'primary'}));
    panel.querySelector('[data-tangram-title]').focus();
  }
  const tileShape = i => stage().tiles[i][0];
  function select(i) {
    selected = i;
    draft = placed[i] ?? draft;
    if (!placed[i]) draft = {...draft,turn:0,flip:false};
    hint = false; notes = ''; draw(boardFocus);
  }
  function change(pose,focus = boardFocus) {
    draft = {...draft,...pose}; notes = ''; draw(focus);
  }
  function cursor(x,y) {
    const clamp = n => Math.max(0,Math.min(boardSize - 1,n));
    change({x:clamp(x),y:clamp(y)});
  }
  function issue() {
    const occupied = new Set(placed.flatMap((pose,i) =>
      pose && i !== selected ? tileCells(tileShape(i),pose) : []));
    return placementError(tileCells(tileShape(selected),draft),target,occupied);
  }
  function place() {
    if (done) return;
    const error = issue();
    if (error) {
      penalties++; notes = errors[error] + ' 移动或旋转后再放下。';
      play('wrong'); draw(boardFocus); return;
    }
    placed[selected] = {...draft};
    play('correct');
    const nextPiece = placed.indexOf(null);
    if (nextPiece < 0) {
      done = true; hint = false; notes = '轮廓已完整填满！'; draw('[data-tangram-next]');
    } else {
      if (nextPiece !== selected) {
        selected = nextPiece; draft = {...draft,turn:0,flip:false};
      }
      hint = false; notes = '放好了，继续摆放下一块。'; draw(boardFocus);
    }
  }
  function lift() {
    if (done || !placed[selected]) return;
    placed[selected] = null; notes = '已收回当前拼板。'; draw(boardFocus);
  }
  function key(event) {
    if (done || event.ctrlKey || event.altKey || event.metaKey) return;
    const move = directions[event.key];
    if (move) cursor(draft.x + move[0],draft.y + move[1]);
    else if (event.key === 'Enter' || event.key === ' ') {if (!event.repeat) place();}
    else if (event.key.toLowerCase() === 'r') change({turn:(draft.turn + 1) % 4});
    else if (event.key.toLowerCase() === 'f' && tileShape(selected) === 'slant') change({flip:!draft.flip});
    else if (event.key === 'Delete') lift();
    else return;
    event.preventDefault();
  }
  function reference(i) {
    const [shape,x,y,turn,flip] = stage().tiles[i];
    return vertices(shape,{x,y,turn,flip});
  }
  function draw(focus) {
    const {tiles,name,lesson} = stage(), {guides,rounds} = tangramLevels[level];
    const count = placed.filter(Boolean).length, best = getBest(level), shape = tileShape(selected);
    const polygon = (list,attributes) => svg('polygon',{points:points(list),...attributes});
    const image = svg('svg',{class:'tangram-board-image',viewBox:[-inset,-inset,boardSize + 2 * inset,boardSize + 2 * inset].join(' '),'aria-hidden':'true'},
      svg('path',{class:'tangram-grid',d:gridPath}),
      svg('path',{class:'tangram-target',d:maskPath(target)}),
      svg('path',{class:'tangram-outline',d:traceSilhouette(target)}),
      ...(!guides ? [] : tiles.map((_,i) => polygon(reference(i),{class:'tangram-guide'}))),
      ...placed.flatMap((pose,i) => pose ? [polygon(vertices(tileShape(i),pose),
        {class:'tangram-placed' + (!done && selected === i ? ' tangram-current' : ''),fill:palette[i]})] : []),
      ...(hint ? [polygon(reference(selected),{class:'tangram-reference'})] : []),
      ...(done ? [] : [
        polygon(vertices(shape,draft),{class:'tangram-draft' + (issue() ? ' tangram-invalid' : ''),fill:palette[selected]}),
        svg('circle',{class:'tangram-anchor',cx:draft.x,cy:draft.y,r:.1}),
      ]));
    const board = el('div',{class:'tangram-board','data-tangram-board':'',tabindex:done ? -1 : 0,
      role:'group','aria-label':'七巧板画布',
      'aria-describedby':'tangram-instructions tangram-position',onkeydown:key,
      onclick:event => {
        if (done) return;
        const {left,top,width,height} = image.getBoundingClientRect(), size = boardSize + 2 * inset;
        cursor(Math.round((event.clientX - left) / width * size - inset),Math.round((event.clientY - top) / height * size - inset));
      }},image);
    const control = (id,label,action,options) => button(label,action,{'data-tangram-control':id,...options});
    panel.replaceChildren(
      picker('难度',Object.entries(tangramLevels).map(([id,value]) => [id,value.name]),level,id => {level = id; reset('select');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : '失误与参考共 ' + (best - 1) + ' 次')),
      el('h2',{'data-tangram-title':'',tabindex:-1},'图样 ' + (round + 1) + ' / ' + rounds.length + ' · ' + name),
      el('p',{id:'tangram-instructions'},'选板后点格点或按方向键移动。旋转（R）、翻面（F），再按「放下」或 Enter。填满轮廓即通过。'),
      el('div',{class:'tangram-workspace'},board,el('div',{class:'tangram-toolbox'},
        done ? null : el('div',{class:'tangram-tools'},
          control('turn','旋转 90°',() => change({turn:(draft.turn + 1) % 4},'[data-tangram-control="turn"]')),
          control('flip','翻面',() => change({flip:!draft.flip},'[data-tangram-control="flip"]'),{disabled:shape !== 'slant'}),
          control('lift','收回',lift,{disabled:!placed[selected]}),
          control('place','放下',place,{class:'primary'}),
          control('hint',hint ? '隐藏参考' : '参考摆法',() => {
            hint = !hint;
            if (hint) hints++;
            notes = hint ? '蓝色虚线是当前板的一种参考摆法；其他拼法也可以过关。' : '';
            draw('[data-tangram-control="hint"]');
          },{'aria-pressed':hint})),
        done ? null : el('p',{id:'tangram-position','data-tangram-pose':[draft.x,draft.y,draft.turn,Number(draft.flip)].join(',')},
          '第 ' + (selected + 1) + ' 块 · 列 ' + (draft.x + 1) + '、行 ' + (draft.y + 1) + ' · ' +
          draft.turn * 90 + '°' + (draft.flip ? ' · 已翻面' : '')),
        el('p',{role:'status',class:'tangram-status'},notes || lesson),
        el('p',{class:'tangram-progress'},'已放下 ' + count + ' / ' + tiles.length + ' 块'),
        el('div',{class:'tangram-tray'},tiles.map(([kind],i) => {
          const label = shapes[kind].name + ' ' + (i + 1), piece = svg('svg',{viewBox:'-.2 -.2 4.4 4.4','aria-hidden':'true'},
            polygon(vertices(kind,{x:0,y:0}),{fill:palette[i]}));
          return button([piece,el('span',null,label + (placed[i] ? ' ✓' : ''))],() => select(i),
            {'data-tangram-piece':i,'aria-pressed':selected === i,disabled:done});
        })),
        done ? button(round + 1 === rounds.length ? '查看结算' : '下一幅图',next,
          {class:'primary','data-tangram-next':''}) : null)));
    if (focus) panel.querySelector(focus)?.focus({preventScroll:focus === boardFocus});
  }
  reset();
  return () => {};
}
