import {learningSession} from './session.js';

export const denominations = [1000,500,200,100,50,20,10];
const order = (name,price,paid,stock) => ({name,price,paid,stock});
export const marketLevels = {
  easy:{name:'入门 · 整元找零',orders:[
    order('田字本',300,500,[0,0,1,3]),
    order('彩色铅笔',600,1000,[0,0,2,4]),
    order('图画本',1300,2000,[0,1,1,3]),
  ]},
  medium:{name:'进阶 · 元角换算',fewest:true,orders:[
    order('书签',350,500,[0,0,0,1,2,2,2]),
    order('植物种子',620,1000,[0,0,1,2,1,2,2]),
    order('练习册',1180,2000,[0,1,1,2,1,2,2]),
  ]},
  hard:{name:'挑战 · 最少张／枚',fewest:true,orders:[
    order('手工纸',560,1000,[0,0,2,3,1,2,0]),
    order('水彩笔',1280,2000,[0,1,3,1,1,1,1]),
    order('地球仪',2430,3000,[0,1,2,1,1,2,0]),
  ]},
};

export const totalChange = pieces => pieces.reduce((sum,count,i) => sum + count * denominations[i],0);
const money = cents => (cents / 100).toFixed(2) + ' 元';
const label = cents => cents >= 100 ? cents / 100 + ' 元' : cents / 10 + ' 角';

export function checkChange(order,pieces) {
  const target = order.paid - order.price, change = totalChange(pieces);
  if (pieces.length !== denominations.length ||
      !pieces.every((count,i) => Number.isInteger(count) && count >= 0 && count <= (order.stock[i] ?? 0))) return 'stock';
  if (change < target) return 'short';
  if (change > target) return 'over';
  return 'exact';
}

export function minimumPieces({paid,price,stock}) {
  const target = paid - price;
  const counts = Array(target + 1).fill(Infinity);
  counts[0] = 0;
  for (const [i,value] of denominations.entries()) {
    for (let copy = 0; copy < (stock[i] ?? 0); copy++) {
      for (let amount = target; amount >= value; amount--) {
        counts[amount] = Math.min(counts[amount],counts[amount - value] + 1);
      }
    }
  }
  return counts[target];
}

export function mount(container,ui) {
  const {el,button,picker,getBest,recordBest,sendSupply} = ui;
  const panel = learningSession(container,ui,() => start('[data-market-heading]'));
  let level = 'easy', index, pieces, counted, mistakes, receipt, message;
  function start(target) {
    index = 0; counted = 0; mistakes = 0; newOrder();
    draw(target);
  }
  function newOrder() {
    pieces = denominations.map(() => 0);
    receipt = false;
    message = '';
  }
  function change(i,step) {
    pieces[i] += step;
    message = '';
    draw('[data-market-' + (step > 0 ? 'add' : 'remove') + '="' + i + '"]');
  }
  function submit(order) {
    const actual = totalChange(pieces), due = order.paid - order.price;
    const result = checkChange(order,pieces);
    const count = pieces.reduce((total,quantity) => total + quantity,0);
    if (result === 'exact' && marketLevels[level].fewest && count > minimumPieces(order)) {
      mistakes++;
      message = '金额正确，但用了 ' + count + ' 张／枚。试试拿大面额替换几张小面额。';
    } else if (result === 'exact') {
      receipt = true;
      counted += count;
      message = money(order.paid) + ' − ' + money(order.price) + ' = ' + money(due) + '，找零正确！';
    } else {
      mistakes++;
      message = (result === 'short' ? '找少了，还差 ' + money(due - actual) + '。' :
        '找多了，多出 ' + money(actual - due) + '。') +
        ' 实付减去标价：' + money(order.paid) + ' − ' + money(order.price) + ' = ' + money(due) + '。';
    }
    draw(receipt ? '[data-market-next]' : '[data-market-check]');
  }
  function next(orders) {
    if (++index < orders.length) {newOrder(); draw('[data-market-heading]'); return;}
    const improved = mistakes === 0 && recordBest(level,counted);
    const supplied = mistakes === 0 && sendSupply();
    panel.replaceChildren(el('h2',{'data-market-heading':'',tabindex:-1},'收银完成！'),
      el('p',{role:'status'},'完成 ' + orders.length + ' 单，共交出 ' + counted + ' 张／枚零钱，试错 ' + mistakes + ' 次。' +
        (improved ? ' 新纪录！' : '') + (supplied ? ' 已给星图远征送出补给。' : '') +
        (mistakes ? ' 每单一次找对才计入最佳成绩。' : '')),
      button('再开一轮',() => start('[data-market-heading]'),{class:'primary'}));
    panel.querySelector('[data-market-heading]').focus();
  }
  function draw(target) {
    const {orders,fewest} = marketLevels[level], order = orders[index], best = getBest(level);
    const actual = totalChange(pieces), due = order.paid - order.price;
    panel.replaceChildren(
      el('p',null,'根据标价和实收金额，从钱箱挑选零钱。触控或用 Tab 与空格选取；每单一次找对才会记录成绩。' +
        (fewest ? ' 挑战：每单还要使用尽可能少的零钱。' : '')),
      picker('难度',Object.entries(marketLevels).map(([id,{name}]) => [id,name]),level,value => {
        level = value; start('select');
      }),
      el('p',{class:'game-best'},'本难度最佳：' + (best === null ? '—' : best + ' 张／枚')),
      el('section',{class:'market-receipt'},
        el('p',{class:'eyebrow'},'第 ' + (index + 1) + ' / ' + orders.length + ' 单'),
        el('h2',{'data-market-heading':'',tabindex:-1},order.name),
        el('p',null,'商品标价 ' + money(order.price) + ' · 顾客实付 ' + money(order.paid))),
      el('div',{class:'market-total','aria-live':'polite'},
        el('span',null,'应找：' + money(due)),
        el('span',{'data-market-actual':''},'已给：' + money(actual)),
        el('span',null,(actual > due ? '多给：' : '还差：') + money(Math.abs(due - actual)))),
      el('div',{class:'market-tray','aria-label':'钱箱'},denominations.map((cents,i) => !order.stock[i] ? null :
        el('div',{class:'market-denomination'},
          el('strong',null,label(cents)),el('small',null,'已选 ' + pieces[i] + ' / ' + order.stock[i]),
          el('div',{class:'market-controls'},
            button('−',() => change(i,-1),{'aria-label':'撤下 ' + label(cents),'data-market-remove':i,disabled:receipt || !pieces[i]}),
            button('+',() => change(i,1),{'aria-label':'取出 ' + label(cents),'data-market-add':i,
              disabled:receipt || pieces[i] >= order.stock[i]}))))),
      el('p',{role:'status',class:'market-message'},message || '先计算实付与标价的差，再配出零钱。'),
      receipt ? button(index + 1 === orders.length ? '查看结算' : '下一单',() => next(orders),{class:'primary','data-market-next':''}) :
        button('核对找零',() => submit(order),{class:'primary','data-market-check':'',disabled:!totalChange(pieces)}));
    if (target) (panel.querySelector(target + ':not(:disabled)') ??
      panel.querySelector('[data-market-add]:not(:disabled),[data-market-check]'))?.focus();
  }
  start();
  return () => {};
}
