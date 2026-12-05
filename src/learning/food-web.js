import {play} from '../audio.js';
import {foodWebLevels} from './food-web-levels.js';
import {checkWeb,linkIssue} from './food-web-rules.js';
import {learningSession} from './session.js';

const issues = {self:'同一个生物不能连到自己。',duplicate:'这条箭头已接上。',backward:'方向反了：箭头要从食物指向取食者。',diet:'此模型里的取食者不吃这种食物。'};
const tile = id => '[data-food-node="' + id + '"]';
const svg = (name,attributes,children = []) => {
  const element = document.createElementNS('http://www.w3.org/2000/svg',name);
  for (const [key,value] of Object.entries(attributes)) element.setAttribute(key,value);
  element.append(...children);
  return element;
};

function drawNetwork(nodes,links,source,simulation,removed) {
  const depths = new Map();
  const depth = node => {
    if (!depths.has(node.id)) depths.set(node.id,node.foods.length ?
      1 + Math.max(...node.foods.map(id => depth(nodes.find(item => item.id === id)))) : 0);
    return depths.get(node.id);
  };
  const columns = Array.from({length:Math.max(...nodes.map(depth)) + 1},(_,i) => nodes.filter(node => depth(node) === i));
  const width = 320, height = Math.max(...columns.map(column => column.length)) * 45 + 12;
  const point = new Map(columns.flatMap((column,i) => column.map((node,j) =>
    [node.id,[24 + i * (width - 48) / (columns.length - 1),(j + 1) * height / (column.length + 1)]])));
  const edges = links.map(([from,to]) => {
    const [x,y] = point.get(from), [xx,yy] = point.get(to);
    const angle = Math.atan2(yy - y,xx - x);
    const ux = Math.cos(angle), uy = Math.sin(angle);
    const startX = x + ux * 14, startY = y + uy * 14, endX = xx - ux * 15, endY = yy - uy * 15;
    const interrupted = simulation && (!simulation.fed.has(from) || to === removed);
    return svg('path',{class:interrupted ? 'food-route food-broken' : 'food-route',
      d:`M${startX},${startY} L${endX},${endY} m${-ux * 7 + uy * 4},${-uy * 7 - ux * 4} L${endX},${endY} l${-ux * 7 - uy * 4},${-uy * 7 + ux * 4}`});
  });
  const dots = nodes.map(({id},i) => {
    const [x,y] = point.get(id);
    const dot = id === removed ? 'food-removed' : simulation && !simulation.fed.has(id) ? 'food-unfed' : source === id ? 'food-selected' : '';
    return svg('g',{class:dot},[svg('circle',{cx:x,cy:y,r:13}),svg('text',{x,y:y + 5},[String(i + 1)])]);
  });
  return svg('svg',{class:'food-network',viewBox:`0 0 ${width} ${height}`,'aria-hidden':'true'},[...edges,...dots]);
}

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply,guardExit} = ui;
  const panel = learningSession(container,ui,() => reset('[data-food-heading]'));
  let level = 'easy', index, links, source, message, errors, predicting, stress, passed, finished;
  const site = () => foodWebLevels[level].sites[index];
  const label = id => site().nodes.find(node => node.id === id).name;
  guardExit(() => !finished && (index > 0 || links.length > 0 || errors > 0));

  function reset(focus) {
    index = errors = 0; finished = false;
    deal(focus);
  }
  function deal(focus) {
    links = []; source = null; predicting = stress = passed = false;
    message = '先选食物，再选取食者。';
    draw(focus);
  }
  function reject(text,focus) {
    errors++;
    message = text;
    play('wrong');
    draw(focus);
  }
  function choose(id) {
    if (passed || predicting || (stress && id === site().remove)) return;
    if (source === null) {
      source = id;
      message = '已选起点：' + label(id) + '。请选择取食者。';
    } else {
      const from = source;
      source = null;
      const problem = linkIssue(site(),links,from,id);
      if (problem) {reject(issues[problem],tile(id)); return;}
      links.push([from,id]);
      message = '已接上：' + label(from) + ' → ' + label(id) + '。';
      play('tap');
    }
    draw(tile(id));
  }
  function remove(i) {
    links.splice(i,1);
    message = '已拆除一条箭头。';
    draw(links.length ? '[data-food-remove="' + Math.min(i,links.length - 1) + '"]' : '[data-food-check]');
  }
  function check() {
    source = null;
    const result = checkWeb(site(),links,stress);
    if (!result.passed) {
      const text = stress ? label(site().protect) + ' 暂无可达食物；请补一条不经过 ' + label(site().remove) + ' 的路径。' :
        result.missing.length ? '这些生物还没有接到生产者：' + result.missing.map(label).join('、') + '。' :
          label(site().double) + ' 还需要第二条食物箭头。';
      reject(text,'[data-food-check]');
      return;
    }
    if (site().remove && !stress) {
      predicting = true;
      message = '原网接通！先预测撤去 ' + label(site().remove) + ' 后，现有网络能否继续为 ' + label(site().protect) + ' 提供食物。';
      play('tap');
      draw('[data-food-predict="yes"]');
      return;
    }
    passed = true;
    message = stress ? label(site().protect) + ' 在剩下的网络中仍能沿箭头获得能量。' : '食物网接通！每个消费者都连到了生产者。';
    play('correct');
    draw('[data-food-next]');
  }
  function predict(yes) {
    const correct = checkWeb(site(),links,true).passed === yes;
    if (!correct) errors++;
    predicting = false;
    stress = true;
    message = (correct ? '预测正确。' : '预测与模型结果不同。') + '已撤去 ' + label(site().remove) +
      '。检查虚线和剩余路径，必要时加线，再运行实验。';
    play(correct ? 'tap' : 'wrong');
    draw('[data-food-check]');
  }
  function next() {
    if (++index < foodWebLevels[level].sites.length) {deal('[data-food-heading]'); return;}
    finished = true;
    const improved = recordBest(level,errors + 1);
    const supplied = errors === 0 && sendSupply();
    play('victory');
    panel.replaceChildren(el('h2',{'data-food-heading':'',tabindex:-1},'三个生态站都已接通'),
      el('p',{role:'status'},'完成 ' + index + ' 站；连接与检测失误 ' + errors + ' 次。' +
        (improved ? ' 新纪录！' : '') + (supplied ? ' 已给星图远征送出补给。' : '')),
      button('再接一轮',() => reset('[data-food-heading]'),{class:'primary'}));
    panel.querySelector('[data-food-heading]').focus();
  }
  function draw(focus) {
    const current = site(), best = getBest(level);
    const simulation = stress ? checkWeb(current,links,true) : null;
    const inactive = id => stress && id === current.remove;
    const nodes = [...current.nodes].sort((a,b) => a.foods.length - b.foods.length);
    const cards = nodes.map(({id,name,kind,foods},i) =>
      el('div',{class:'food-card','data-food-state':inactive(id) ? 'removed' : simulation && !simulation.fed.has(id) ? 'unfed' : null},
        button((i + 1) + ' · ' + name,() => choose(id),{'data-food-node':id,'aria-pressed':source === id,disabled:passed || predicting || inactive(id)}),
        el('small',null,inactive(id) ? '实验中撤去' : simulation && !simulation.fed.has(id) ? '暂无食物路径' : kind),
        el('small',null,foods.length ? '食谱：' + foods.map(label).join('、') : '利用光能制造有机物')));
    const arrows = links.map(([from,to],i) => {
      const interrupted = simulation && (!simulation.fed.has(from) || inactive(to));
      return el('li',{'data-food-interrupted':interrupted || null},
        el('span',null,label(from),' → ',label(to),interrupted ? '（中断）' : ''),
        button('拆',() => remove(i),{'data-food-remove':i,disabled:passed || predicting,'aria-label':'拆除 ' + label(from) + ' 到 ' + label(to)}));
    });
    panel.replaceChildren(
      el('p',null,'从食物连向取食者，箭头表示能量传递。每张卡的食谱只用于这个简化模型。'),
      picker('难度',Object.entries(foodWebLevels).map(([id,value]) => [id,value.name]),level,id => {level = id; reset('select');}),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : '失误 ' + (best - 1) + ' 次')),
      el('h2',{'data-food-heading':'',tabindex:-1},'第 ' + (index + 1) + ' 站 · ' + current.name),
      el('p',{class:'food-lesson'},current.lesson),
      el('div',{class:'food-cards',role:'group','aria-label':'生物卡'},cards),
      drawNetwork(nodes,links,source,simulation,stress ? current.remove : null),
      el('p',{class:'food-feedback',role:'status'},message),
      el('div',{class:'actions'},
        predicting ? [button('还有食物路径',() => predict(true),{'data-food-predict':'yes'}),
          button('没有食物路径',() => predict(false),{'data-food-predict':'no'})] :
          passed ? button('继续',next,{'data-food-next':'',class:'primary'}) :
          button(stress ? '运行中断实验' : '检查食物网',check,{'data-food-check':'',class:'primary'}),
        !passed && source !== null ? button('取消起点',() => {
          const focus = tile(source);
          source = null; message = '已取消起点。';
          draw(focus);
        }) : null),
      el('div',{class:'food-links'},el('h3',null,'已接箭头 · ' + links.length),
        arrows.length ? el('ul',null,arrows) : el('p',null,'还没接上箭头。')));
    if (focus) panel.querySelector(focus)?.focus({preventScroll:true});
  }
  reset();
  return () => {};
}
