import {academies, difficulties, grades, heroes, modeLabels, pictogram} from './data.js';
import {Battle, canPlay, earnedStars, levelCount, levelProfile} from './engine.js';
import {allLists, deleteList, exportLists, getProgress, getRecords, getSettings, getWrongBook,
  importLists, parseWords, putSettings, recordSolo, saveList, userLists} from './storage.js';
import {play, setMuted, speak, startMusic, stopMusic, stopSpeech, unlockAudio} from './audio.js';

const app = document.getElementById('app');
let settings = getSettings(), dispose = () => {}, route = '', draftDirty = false;
let setupStep = 0, campaignPage = -1, botHero = null, activeMatch = null, completed = null;
const screens = {home,setup,lists,levels,battle,result};
const listFor = id => allLists().find(l => l.id === id);
const listsFilter = ['全部','小学','初中','我的'];
const filtered = filter => allLists().filter(list => filter === '全部' || (filter === '我的' ? !list.builtin : list.grade === filter));
const heroFor = id => heroes.find(h => h.id === Number(id)) || heroes[0];
const pct = value => Math.round(value * 100) + '%';

function el(tag, attributes, ...children) {
  const node = document.createElement(tag);
  for (const [key,value] of Object.entries(attributes || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2),value);
    else if (key === 'class') node.className = value;
    else node.setAttribute(key,value === true ? '' : String(value));
  }
  node.append(...children.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false));
  return node;
}
function button(label, action, options = {}) {
  return el('button',{type:'button',onclick:event => {play('tap'); action(event);},...options},label);
}
function field(label, control) {
  return el('label',{class:'field'},el('span',null,label),control);
}
function picker(label, entries, selected, onChange) {
  const select = el('select',{onchange:event => onChange(event.target.value)},
    entries.map(([value,text]) => el('option',{value,selected:String(value) === String(selected)},text)));
  return field(label,select);
}
function textField(label, value, onInput, options = {}) {
  const input = el('input',{type:'text',value,oninput:event => onInput(event.target.value),...options});
  return field(label,input);
}
function store(next) {
  settings = {...settings,...next};
  putSettings(settings);
}
function config(next) {
  store({config:{...settings.config,...next}});
}
function toast(message) {
  app.querySelector('.toast')?.remove();
  const note = el('div',{class:'toast',role:'status'},message);
  app.append(note);
  setTimeout(() => note.remove(),2500);
}
function fullScreen() {
  const root = document.documentElement;
  const task = document.fullscreenElement
    ? document.exitFullscreen?.()
    : document.webkitFullscreenElement ? document.webkitExitFullscreen?.()
      : root.requestFullscreen ? root.requestFullscreen() : root.webkitRequestFullscreen?.();
  task?.catch?.(() => toast('当前环境无法开启全屏'));
}
function toolbar() {
  const mute = button(settings.muted ? '开启声音' : '静音',() => {
    store({muted:!settings.muted});
    setMuted(settings.muted);
    mute.textContent = settings.muted ? '开启声音' : '静音';
  });
  const music = button(settings.bgm ? '关音乐' : '开音乐',() => {
    store({bgm:!settings.bgm});
    if (settings.bgm && route === 'battle') startMusic();
    else stopMusic();
    music.textContent = settings.bgm ? '关音乐' : '开音乐';
  });
  return el('div',{class:'tools'},mute,music,button('全屏',fullScreen));
}
function header(title, back = () => go('home')) {
  return el('header',{class:'bar'},button('← 返回',back),el('h1',null,title),toolbar());
}
function paint() {
  dispose();
  dispose = () => {};
  stopSpeech();
  app.replaceChildren();
  const screen = el('main',{class:'screen screen-' + route});
  app.append(screen);
  screens[route](screen);
}
function go(name, query = '') {
  draftDirty = false;
  const hash = '#' + name + (query ? '?' + query : '');
  if (location.hash !== hash) history.pushState(null,'',hash);
  route = name;
  paint();
}
function editRoute(query) {
  history.replaceState(null,'','#lists' + (query ? '?' + query : ''));
}
function fromHash() {
  const [name, query = ''] = location.hash.slice(1).split('?');
  const args = new URLSearchParams(query);
  if (name === 'setup') {
    setupStep = args.get('step') === 'heroes' ? 1 : 0;
    if (['bot','human'].includes(args.get('kind'))) store({opponent:args.get('kind')});
  }
  route = Object.hasOwn(screens,name) ? name : 'home';
  paint();
}
function setSetupStep(step) {
  setupStep = step;
  go('setup',step ? 'step=heroes' : '');
}
function heroArt(hero, large = false) {
  return el('div',{class:'hero-art' + (large ? ' hero-large' : ''),style:'--hero:' + hero.color,'aria-hidden':true},
    el('span',{class:'hero-glyph'},hero.icon));
}
function home(screen) {
  const start = opponent => {
    store({opponent});
    botHero = null;
    setSetupStep(0);
  };
  screen.append(el('div',{class:'home-tools'},toolbar()),
    el('div',{class:'home-decoration', 'aria-hidden':true},heroArt(heroes[0],true),heroArt(heroes[15],true)),
    el('section',{class:'home-body'},el('p',{class:'eyebrow'},'WORD ARENA'),
      el('h1',null,'单词擂台'),
      el('p',{class:'tagline'},'5 大学院 · 50 位英雄 · 看图学单词'),
      el('div',{class:'home-actions'},
        button('双人对战',() => start('human'),{class:'primary'}),
        button('挑战电脑',() => start('bot')),
        button('单人闯关',() => {campaignPage = -1; go('levels');}),
        button('词表管理',() => go('lists'))),
      el('p',{class:'muted'},'双人同屏 · 打电脑 · 单人闯关')));
}
function wordListCard(list, action) {
  return button([el('strong',null,list.name),el('span',{class:'muted'},[list.grade,list.unit,list.words.length + ' 词'].filter(Boolean).join(' · ')),
    list.builtin ? el('small',{class:'pill'},'内置') : null],() => action(list),{class:'list-card'});
}
function tabs(labels, selected, cb) {
  return el('div',{class:'tabs'},labels.map(label => button(label,() => cb(label),
    {class:label === selected ? 'selected' : '', 'aria-pressed':String(label === selected)})));
}
function showWords(list) {
  dialog(list.name, body => {
    body.append(el('div',{class:'word-preview'},list.words.map(word =>
      el('div',{class:'word-row'},el('strong',null,word.en),el('span',null,word.zh),button('🔊',() => speak(word.en),{'aria-label':'朗读 ' + word.en})))));
  });
}
function dialog(title, render) {
  const modal = el('dialog',null);
  const close = () => modal.close();
  const content = el('div',{class:'dialog-body'});
  modal.append(el('h2',null,title),content,button('关闭',close,{class:'dialog-close'}));
  modal.addEventListener('close',() => modal.remove());
  app.append(modal);
  render(content,close);
  modal.showModal();
}
function selectHero(label, id, onSelect) {
  const initial = heroFor(id);
  const title = el('h3',null,initial.name);
  const figure = el('div',{class:'hero-figure'},heroArt(initial),title);
  const choices = el('div',{class:'hero-choices'});
  const select = group => {
    choices.replaceChildren(tabs(academies,group,select),
      el('div',{class:'hero-grid'},heroes.filter(h => h.academy === group).map(h => button([h.icon,' ',h.name],() => {
        id = h.id;
        onSelect(id);
        figure.replaceChildren(heroArt(h),el('h3',null,h.name));
        select(group);
      },{class:h.id === id ? 'selected' : '', 'aria-pressed':String(h.id === id)}))));
  };
  select(initial.academy);
  return el('section',{class:'panel hero-picker'},el('h2',null,label),figure,choices);
}
function setup(screen) {
  screen.append(header(setupStep ? '选择英雄' : '对战设置',() => setupStep ? setSetupStep(0) : go('home')));
  let chosen = listFor(settings.listId) || allLists()[0];
  if (!setupStep) {
    let filter = '全部';
    const chooser = el('div',null);
    const feedback = el('p',{class:'muted'});
    const peek = button('预览词表',() => showWords(chosen));
    const next = button('下一步 · 选择英雄',() => setSetupStep(1),{class:'primary'});
    const render = () => {
      const cards = filtered(filter).map(list => {
        const card = wordListCard(list,item => {
          chosen = item;
          store({listId:item.id});
          render();
        });
        card.classList.toggle('selected',list.id === chosen.id);
        return card;
      });
      chooser.replaceChildren(tabs(listsFilter,filter,item => {filter = item; render();}),
        el('div',{class:'list-grid'},cards.length ? cards : el('p',{class:'muted'},'这个分类还没有词表')));
      next.disabled = !canPlay(chosen.words);
      feedback.textContent = chosen.name + ' · ' + (next.disabled ? '至少需要 4 个不同的英文和中文词条' : chosen.words.length + ' 词');
    };
    render();
    screen.append(el('div',{class:'setup-columns'},
      el('section',{class:'panel'},el('h2',null,'选词表'),chooser,el('div',{class:'actions'},peek,button('管理词表',() => go('lists','back=setup'))),feedback),
      el('section',{class:'panel config'},el('h2',null,'对战规则'),
        picker('题型',Object.entries(modeLabels),settings.config.mode,value => config({mode:value})),
        picker('对战时长',[[1200,'短局'],[2000,'标准'],[3000,'长局']],settings.config.maxHp,value => config({maxHp:Number(value)})),
        picker('每题限时',[[5,'5 秒'],[8,'8 秒'],[10,'10 秒'],[15,'15 秒'],[0,'不限时']],settings.config.timePerQuestion,value => config({timePerQuestion:Number(value)})),
        picker('对战中读词',[[0,'关'],[1,'开']],Number(settings.config.speakInBattle),value => config({speakInBattle:value === '1'})),
        next)));
    return;
  }
  const chooseBot = () => {
    const pool = heroes.filter(h => h.id !== settings.hero1 && h.id !== botHero);
    botHero = pool[Math.floor(Math.random() * pool.length)].id;
  };
  if (botHero === null || botHero === settings.hero1) chooseBot();
  const opponent = el('div',null);
  function drawOpponent() {
    const computer = settings.opponent === 'bot';
    const filters = tabs(['同学','电脑'],computer ? '电脑' : '同学',label => {
      store({opponent:label === '电脑' ? 'bot' : 'human'});
      drawOpponent();
    });
    if (!computer) {
      opponent.replaceChildren(filters,selectHero('玩家二',settings.hero2,hero2 => store({hero2})),
        textField('玩家二昵称',settings.name2,name2 => store({name2}),{maxlength:14}));
      return;
    }
    const hero = heroFor(botHero);
    const records = getRecords();
    opponent.replaceChildren(filters,el('div',{class:'panel'},el('h2',null,'电脑 · ' + hero.name),heroArt(hero),
      button('换一个',() => {chooseBot(); drawOpponent();}),
      el('div',{class:'difficulty'},difficulties.map(item => {
        const record = records[item.id] || {wins:0,losses:0};
        return button([el('strong',null,item.name),el('span',null,item.description),el('small',null,record.wins + ' 胜 ' + record.losses + ' 负')],
          () => {store({difficulty:item.id}); drawOpponent();},{class:item.id === settings.difficulty ? 'selected' : ''});
      }))));
  }
  drawOpponent();
  screen.append(el('div',{class:'setup-columns'},
    el('div',null,selectHero('玩家一',settings.hero1,hero1 => {
      store({hero1});
      if (hero1 === botHero) {chooseBot(); if (settings.opponent === 'bot') drawOpponent();}
    }),textField('玩家一昵称',settings.name1,name1 => store({name1}),{maxlength:14})),
    opponent),
    el('div',{class:'actions center'},button('开战',() => {
      if (!canPlay(chosen.words)) {toast('当前词表无法开战'); return;}
      const bot = settings.opponent === 'bot' ? difficulties.find(d => d.id === settings.difficulty) : null;
      begin(chosen,bot ? 'bot' : 'human',bot,bot ? botHero : settings.hero2,
        bot ? '电脑 · ' + bot.name : settings.name2);
    },{class:'primary'})));
}
function begin(list, kind, bot, hero2, name2, level) {
  activeMatch = {list,kind,bot,level,heroes:[heroFor(settings.hero1),heroFor(hero2)],
    names:[settings.name1 || '玩家一',name2 || '玩家二'],
    config:{...settings.config,...(kind === 'campaign' ? {speakInBattle:false} : {})}};
  go('battle');
}
function levels(screen) {
  const progress = getProgress();
  if (campaignPage < 0) campaignPage = Math.floor((progress.unlocked - 1) / 10);
  const playable = allLists().filter(l => canPlay(l.words));
  const list = playable.find(l => l.id === settings.listId) || playable[0];
  const page = campaignPage;
  const book = getWrongBook();
  const changePage = n => {campaignPage = n; paint();};
  const left = el('div',{class:'panel campaign-tools'},
    picker('闯关词表',playable.map(l => [l.id,l.name]),list.id,listId => {store({listId}); paint();}),
    el('div',{class:'level-avatar'},heroArt(heroFor(settings.hero1)),button('更换英雄',() => {
      dialog('选择闯关英雄',(body,close) => {
        let selected = settings.hero1;
        body.append(selectHero('玩家一',selected,id => {selected = id;}),
          button('确认',() => {store({hero1:selected}); close(); paint();},{class:'primary'}));
      });
    })),
    button('错词本 ' + book.length,() => wrongBook(book)));
  const entries = Array.from({length:10},(_,i) => page * 10 + i + 1).map(level => {
    const locked = level > progress.unlocked, stars = progress.stars[level] || 0;
    return button([el('strong',null,'第 ' + level + ' 关'),level % 10 === 0 ? el('small',{class:'pill'},'首领关') : null,
      el('span',{class:'stars'},locked ? '🔒 未解锁' : '★'.repeat(stars) + '☆'.repeat(3 - stars))],() => {
      const i = (level - 1) % heroes.length;
      const hero = heroes[i].id === settings.hero1 ? heroes[(i + 25) % heroes.length] : heroes[i];
      begin(list,'campaign',levelProfile(level),hero.id,'第 ' + level + ' 关 · ' + hero.name,level);
    },{class:'level' + (locked ? ' locked' : ''),disabled:locked});
  });
  screen.append(header('单人闯关'),left,el('div',{class:'level-grid'},entries),el('div',{class:'actions center'},
    button('上一页',() => changePage(page - 1),{disabled:page === 0}),el('span',null,'第 ' + (page + 1) + ' / ' + levelCount / 10 + ' 页'),
    button('下一页',() => changePage(page + 1),{disabled:(page + 1) * 10 >= levelCount})));
}
function wrongBook(words) {
  const sorted = [...words].sort((a,b) => b.wrong - a.wrong || a.en.localeCompare(b.en));
  dialog('错词本（' + words.length + ' 个）',body => {
    const content = el('div',{class:'word-preview'});
    const nav = el('div',{class:'actions'});
    const draw = (page = 0) => {
      const size = 8, pages = Math.max(1,Math.ceil(sorted.length / size));
      content.replaceChildren(...(sorted.length ? sorted.slice(page * size,(page + 1) * size).map(word =>
        el('div',{class:'word-row'},el('strong',null,word.en),el('span',null,word.zh + ' · 错 ' + word.wrong + ' 次'),
          button('🔊',() => speak(word.en),{'aria-label':'朗读 ' + word.en}))) : ['还没有错词，继续保持！']));
      nav.replaceChildren(button('上一页',() => draw(page - 1),{disabled:page === 0}),
        '第 ' + (page + 1) + ' / ' + pages + ' 页',button('下一页',() => draw(page + 1),{disabled:page + 1 === pages}));
    };
    body.append(el('p',{class:'muted'},'打错过的词都记在这里，错得多的排前面。'),content,nav);
    draw();
  });
}
function lists(screen) {
  const args = new URLSearchParams(location.hash.split('?')[1] || '');
  const back = () => {
    if (draftDirty && !confirm('放弃未保存的修改？')) return;
    if (args.get('back') === 'setup') setSetupStep(0);
    else go('home');
  };
  const body = el('div',null);
  const baseQuery = args.get('back') === 'setup' ? 'back=setup' : '';
  const query = (key, value) => [baseQuery,value ? key + '=' + encodeURIComponent(value) : ''].filter(Boolean).join('&');
  let filter = '全部';
  screen.append(header('词表管理',back),body);
  const browse = () => {
    draftDirty = false;
    editRoute(baseQuery);
    const file = el('input',{type:'file',accept:'.json,application/json',hidden:true,onchange:async event => {
      const entry = event.target.files[0];
      if (!entry) return;
      try {
        const {added,skipped} = importLists(await entry.text());
        browse();
        toast('已导入 ' + added + ' 份，跳过 ' + skipped + ' 份');
      } catch (error) {toast(error.message || '读取文件失败');}
    }});
    const cards = filtered(filter).map(list => wordListCard(list,editor));
    body.replaceChildren(el('div',{class:'panel'},
      tabs(listsFilter,filter,value => {filter = value; browse();}),
      el('div',{class:'list-grid'},cards.length ? cards : el('p',{class:'muted'},'这个分类还没有词表')),
      el('div',{class:'actions'},
        button('＋ 新建词表',() => editor(),{class:'primary'}),
        button('导出全部',() => {
          if (!userLists().length) {toast('没有可导出的用户词表'); return;}
          const href = URL.createObjectURL(new Blob([exportLists()],{type:'application/json'}));
          const a = el('a',{href,download:'单词擂台词表-' + new Date().toISOString().slice(0,10).replaceAll('-','') + '.json'});
          a.click();
          setTimeout(() => URL.revokeObjectURL(href),1000);
        }),button('导入',() => file.click()),file)));
  };
  function editor(original, copy = false) {
    const readonly = original?.builtin && !copy;
    editRoute(original && !copy ? query('id',original.id) : query('mode','new'));
    const draft = {id:copy ? null : original?.id,name:original ? original.name + (copy ? '（副本）' : '') : '',
      grade:original?.grade || '小学',unit:original?.unit || ''};
    draftDirty = copy;
    const update = (key,value) => {draft[key] = value; draftDirty = true;};
    const value = original?.words.map(w => w.en + '\t' + w.zh).join('\n') || '';
    const input = el('textarea',{rows:15,readonly,placeholder:'hurt 伤害\noften,经常\nhardly ever\t几乎从不'},value);
    const preview = el('div',{class:'preview'});
    const snapshot = () => {
      if (readonly || (original && input.value === value)) {
        return {words:original.words,errors:[],duplicates:[]};
      }
      const result = parseWords(input.value);
      const prior = new Map(original?.words.map(w => [w.en.toLowerCase(),w.pic]));
      for (const word of result.words) {
        const pic = prior.get(word.en.toLowerCase());
        if (pic) word.pic = pic;
      }
      return result;
    };
    const redraw = () => {
      const {words,errors,duplicates} = snapshot();
      preview.replaceChildren(el('h3',null,'识别 ' + words.length + ' 个词'),
        duplicates.length ? el('p',{class:'muted'},duplicates.length + ' 个重复已合并：' + duplicates.join('、')) : null,
        errors.length ? el('div',{class:'error'},errors.map(({line,text,reason}) => el('p',null,'第 ' + line + ' 行：' + text + ' — ' + reason))) : null,
        !canPlay(words) ? el('p',{class:'muted'},'至少要 4 个不同的英文和中文词条才能用于对战。') : null,
        el('div',{class:'word-preview'},words.map(word => el('div',{class:'word-row'},el('strong',null,word.en),
          el('span',null,word.zh),button('🔊',() => speak(word.en),{'aria-label':'朗读 ' + word.en})))));
    };
    input.addEventListener('input',() => {draftDirty = true; redraw();});
    const cancel = () => {
      if (!draftDirty || confirm('放弃未保存的修改？')) browse();
    };
    body.replaceChildren(el('section',{class:'panel'},
      el('h2',null,readonly ? '内置词表' : original && !copy ? '编辑词表' : '新建词表'),
      readonly ? el('p',{class:'muted'},'内置词表不能直接修改，可以复制一份。') : null,
      el('div',{class:'meta-grid'},
        textField('名称',draft.name,v => update('name',v),{readonly,maxlength:80}),
        readonly ? el('div',null,'学段：' + draft.grade) : picker('学段',grades.map(g => [g,g]),draft.grade,v => update('grade',v)),
        textField('单元',draft.unit,v => update('unit',v),{readonly,maxlength:80})),
      el('div',{class:'editor-grid'},
        field('每行一个：英文 + 中文，可用空格、逗号、Tab，支持从 Excel 粘贴两列。',input),preview),
      el('div',{class:'actions'},
        readonly ? button('复制一份来改',() => editor(original,true),{class:'primary'}) : button('保存',() => {
          const {words,errors} = snapshot();
          if (!draft.name.trim()) {toast('请给词表填写名称');return;}
          if (!words.length || errors.length) {toast('请填写词条并修正问题行');return;}
          saveList({...draft,name:draft.name.trim(),unit:draft.unit.trim(),words});
          browse();
          toast('已保存');
        },{class:'primary'}),
        original && !original.builtin && !copy ? button('删除',() => {
          if (confirm('删除「' + original.name + '」？删除后无法恢复。')) {deleteList(original.id); browse(); toast('已删除');}
        },{class:'danger'}) : null,button(readonly ? '返回列表' : '取消',cancel))));
    redraw();
  }
  const item = listFor(args.get('id'));
  if (item) editor(item);
  else if (args.get('mode') === 'new') editor();
  else browse();
}

function battle(screen) {
  if (!activeMatch) {
    const selected = listFor(settings.listId);
    activeMatch = {list:selected && canPlay(selected.words) ? selected : allLists()[0],kind:'human',bot:null,
      heroes:[heroFor(settings.hero1),heroFor(settings.hero2)],names:[settings.name1 || '玩家一',settings.name2 || '玩家二'],
      config:{...settings.config}};
  }
  const match = activeMatch;
  const engine = new Battle(match.list.words,match.config,match.bot);
  const {config:rules} = match;
  const {maxHp,timePerQuestion,superCharge} = rules;
  const overlay = el('div',{class:'battle-overlay'});
  const notice = el('div',{class:'battle-notice','aria-live':'polite'});
  const exit = () => {
    if (match.kind === 'bot') setSetupStep(0);
    else go(match.kind === 'campaign' ? 'levels' : 'home');
  };
  let frame, koTimer, active = true;
  let started = performance.now() + 3000, lastCount = 4, lastStatus = '';
  function pause() {
    const now = performance.now();
    if (engine.status === 'fighting' || (engine.status === 'ready' && !overlay.hidden)) {
      if (engine.status === 'ready' && overlay.dataset.pause === 'true') {
        started += now - Number(overlay.dataset.at);
        overlay.dataset.pause = 'false';
        lastCount = 4;
        return;
      }
      engine.pause(now);
      overlay.dataset.pause = 'true';
      overlay.dataset.at = now;
      overlay.hidden = false;
      overlay.replaceChildren(el('section',{class:'panel pause'},
        el('p',{class:'eyebrow'},'BATTLE PAUSED'),el('h2',null,'对战暂停'),
        el('div',{class:'actions center'},button('继续',pause,{class:'primary'}),
          button('重新开始',() => go('battle')),button('退出',exit))));
      stopMusic();
      stopSpeech();
    } else if (engine.status === 'paused') {
      engine.resume(now);
      overlay.dataset.pause = 'false';
      overlay.hidden = true;
      if (settings.bgm) startMusic();
    }
  }
  const pauseButton = button('暂停',pause);
  const sides = match.heroes.map((hero,side) => {
    const art = heroArt(hero);
    const hp = el('div',{class:'hp-fill'});
    const hpLabel = el('strong',{class:'hp-label'});
    const shield = el('span',{class:'shields'});
    const combo = el('span',{class:'combo'});
    const feedback = el('p',{class:'feedback','aria-live':'polite'});
    const prompt = el('div',{class:'prompt'});
    const clock = el('span',{class:'clock'});
    const retry = el('span',{class:'retry'});
    const options = [0,1,2,3].map(i => button('—',() => playEvent(engine.answer(side,i,performance.now())),{disabled:true}));
    const superMove = button('必杀技',() => playEvent(engine.super(side,performance.now())),{class:'super',disabled:true});
    const panel = el('section',{class:'fighter side-' + side,style:'--hero:' + hero.color},
      el('div',{class:'fighter-header'},art,el('div',{class:'fighter-meta'},
        el('h2',null,match.names[side]),el('span',null,hero.name),el('div',{class:'hp',role:'meter','aria-label':'生命值','aria-valuemin':0,'aria-valuemax':maxHp},hp,hpLabel),
        el('div',{class:'fighter-tags'},shield,combo))),
      el('section',{class:'question'},el('div',{class:'question-meta'},retry,clock),prompt,el('div',{class:'options'},options),feedback),
      el('div',{class:'fighter-foot'},superMove,el('small',null,side === 0 ? 'A S D F · W 必杀' : match.bot ? '电脑自动答题' : 'J K L ; · P 必杀')));
    return {panel,art,hp,hpLabel,shield,combo,feedback,prompt,clock,retry,options,superMove,question:null,phase:null};
  });
  screen.append(el('header',{class:'bar battle-bar'},pauseButton,
    el('div',null,el('strong',null,match.list.name),el('span',{class:'muted'},' · ' + modeLabels[rules.mode])),
    toolbar()),el('div',{class:'fight-grid'},sides.map(side => side.panel)),notice,overlay);
  function render(now) {
    for (const [i,ui] of sides.entries()) {
      const player = engine.players[i], q = player.question;
      const disabled = engine.status !== 'fighting' || player.phase !== 'answering' || (i === 1 && !!match.bot);
      ui.hp.style.width = (100 * player.hp / maxHp) + '%';
      ui.hp.classList.toggle('low',player.hp < maxHp / 4);
      ui.hp.parentElement.setAttribute('aria-valuenow',player.hp);
      ui.hpLabel.textContent = player.hp + ' / ' + maxHp;
      ui.shield.textContent = '◆'.repeat(player.shields);
      ui.combo.textContent = player.combo >= 2 ? '连击 ×' + player.combo : '';
      const meter = '●'.repeat(player.charge) + '○'.repeat(superCharge - player.charge);
      ui.superMove.textContent = (player.charge === superCharge ? '释放必杀 ' : '必杀蓄力 ') + meter;
      ui.superMove.disabled = engine.status !== 'fighting' || player.charge !== superCharge || (i === 1 && !!match.bot);
      ui.clock.textContent = timePerQuestion > 0 && q
        ? Math.max(0,Math.ceil((timePerQuestion * 1000 - (now - player.started)) / 1000)) + ' 秒' : '不限时';
      if (q && q !== ui.question) {
        ui.question = q;
        ui.prompt.textContent = q.prompt;
        ui.prompt.classList.toggle('picture',q.mode === 'pic2en');
        ui.retry.textContent = q.retry ? '错词再挑战' : '';
        for (const [j,option] of ui.options.entries()) {
          option.textContent = q.options[j];
          option.className = q.mode === 'en2pic' ? 'picture' : '';
        }
        if (rules.speakInBattle && (i === 0 || !match.bot)) speak(q.word.en,true);
      }
      if (ui.phase !== player.phase || q !== ui.drawnQuestion) {
        ui.phase = player.phase;
        ui.drawnQuestion = q;
        ui.feedback.textContent = player.feedback ? player.feedback.correct ? '答对！' :
          player.feedback.choice === null ? '时间到' : '答错了' : '';
        for (const [j,option] of ui.options.entries()) {
          option.classList.toggle('correct',!!player.feedback && j === q?.answer);
          option.classList.toggle('incorrect',!!player.feedback && j === player.feedback.choice && !player.feedback.correct);
        }
      }
      for (const option of ui.options) option.disabled = disabled;
    }
  }
  function playEvent(event) {
    if (!event) return;
    play(event.type);
    if (event.shield) play('shield');
    const from = sides[event.side], to = sides[1 - event.side];
    if (event.type === 'correct' || event.type === 'super') {
      from.art.animate([{transform:'scale(1)'},{transform:'scale(1.24)'},{transform:'scale(1)'}],{duration:400});
      to.panel.animate([{transform:'translateX(0)'},{transform:'translateX(5px)'},{transform:'translateX(-5px)'},{transform:'translateX(0)'}],{duration:260});
    }
    notice.textContent = event.shield ? '护盾挡住致命一击！' : event.type === 'super' ? '必杀技！ −' + event.damage :
      event.damage ? '伤害 −' + event.damage : event.heal ? '对手回复 +' + event.heal : '';
    if (notice.textContent) notice.animate([{opacity:1},{opacity:0}],{duration:640,fill:'forwards'});
    if (engine.status === 'ko' && !koTimer) {
      render(performance.now());
      stopMusic();
      play('victory');
      overlay.hidden = false;
      overlay.replaceChildren(el('strong',{class:'countdown ko'},'K.O.'));
      koTimer = setTimeout(() => {
        if (!active) return;
        completed = {match,summary:engine.summary()};
        if (match.kind !== 'human') recordSolo(match,completed.summary,earnedStars(completed.summary,maxHp));
        go('result');
      },1050);
    }
  }
  function tick(now) {
    if (engine.status === 'ready' && overlay.dataset.pause !== 'true') {
      const countdown = Math.ceil((started - now) / 1000);
      if (countdown <= 0) {
        engine.start(now);
        overlay.hidden = true;
        if (settings.bgm) startMusic();
        play('start');
      } else if (lastCount !== countdown || lastStatus !== 'ready') {
        lastCount = countdown;
        overlay.replaceChildren(el('strong',{class:'countdown'},countdown));
        play('count');
      }
    }
    if (overlay.dataset.pause === 'true') lastStatus = 'paused';
    else lastStatus = engine.status;
    if (engine.status === 'fighting') {
      for (const event of engine.tick(now)) playEvent(event);
      render(now);
    }
    if (engine.status !== 'ko') frame = requestAnimationFrame(tick);
  }
  const keydown = event => {
    if (event.repeat || /^(INPUT|TEXTAREA|BUTTON|SELECT)$/.test(event.target.tagName) && event.key === ' ') return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'escape') {
      event.preventDefault();
      pause();
      return;
    }
    const left = ['a','s','d','f'].indexOf(key), right = ['j','k','l',';'].indexOf(key);
    const now = performance.now();
    if (left >= 0) playEvent(engine.answer(0,left,now));
    else if (right >= 0 && !match.bot) playEvent(engine.answer(1,right,now));
    else if (key === 'w') playEvent(engine.super(0,now));
    else if (key === 'p' && !match.bot) playEvent(engine.super(1,now));
  };
  window.addEventListener('keydown',keydown);
  frame = requestAnimationFrame(tick);
  dispose = () => {
    active = false;
    cancelAnimationFrame(frame);
    clearTimeout(koTimer);
    window.removeEventListener('keydown',keydown);
    stopMusic();
  };
}
function result(screen) {
  if (!completed) {
    screen.append(header('对战结果'),el('div',{class:'panel'},'暂无对战结果。',button('回主页',() => go('home'))));
    return;
  }
  const {match,summary} = completed, won = summary.winner === 0, campaign = match.kind === 'campaign';
  const stars = campaign ? earnedStars(summary,match.config.maxHp) : 0;
  const title = match.kind === 'human' ? match.names[summary.winner] + ' 获胜' : won ? '你赢了' : '惜败';
  const stats = player => [
    ['答对',player.correct],['答错',player.wrong],['超时',player.timeouts],['正确率',pct(player.accuracy)],
    ['最高连击',player.best],['总伤害',player.damage],['剩余生命',player.hp],
  ];
  const review = player => {
    const recovered = new Set(player.recovered.map(w => w.en.toLowerCase()));
    return el('div',{class:'word-preview'},player.missed.length ? player.missed.map(word =>
      el('div',{class:'word-row'},el('strong',null,word.en),el('span',null,word.zh + (recovered.has(word.en.toLowerCase()) ? ' · 已答对' : '')),
        button('🔊',() => speak(word.en),{'aria-label':'朗读 ' + word.en}))) : '全对，太强了！');
  };
  const cards = summary.players.map((player,i) => el('section',{class:'panel stats'},
    heroArt(match.heroes[i]),el('h2',null,match.names[i]),el('dl',null,stats(player).map(([label,val]) =>
      el('div',null,el('dt',null,label),el('dd',null,val)))),el('h3',null,'这局错的词'),review(player)));
  screen.append(header('对战结果'),el('div',{class:'result-title'},el('p',{class:'eyebrow'},'BATTLE RESULT'),el('h2',null,title),
    campaign ? el('p',{class:'stars'},'★'.repeat(stars) + '☆'.repeat(3 - stars)) : null,
    el('p',{class:'muted'},'用时 ' + Math.floor(summary.elapsed / 60000) + ' 分 ' + Math.floor(summary.elapsed / 1000 % 60) + ' 秒'),
    match.kind === 'bot' ? el('p',null,match.bot.name + ' · ' + (getRecords()[match.bot.id]?.wins || 0) + ' 胜 ' + (getRecords()[match.bot.id]?.losses || 0) + ' 负') : null),
    el('div',{class:'result-grid'},cards),el('div',{class:'actions center'},
      button(won ? '再来一次' : '重试',() => {activeMatch = match; go('battle');},{class:'primary'}),
      campaign && won && match.level < levelCount ? button('下一关',() => {
        const next = match.level + 1;
        const i = (next - 1) % heroes.length;
        const hero = heroes[i].id === settings.hero1 ? heroes[(i + 25) % heroes.length] : heroes[i];
        begin(match.list,'campaign',levelProfile(next),hero.id,'第 ' + next + ' 关 · ' + hero.name,next);
      }) : null,
      campaign ? button('回选关',() => {campaignPage = -1; go('levels');}) :
        button(match.kind === 'bot' ? '换难度' : '换设置',() => setSetupStep(match.kind === 'bot' ? 1 : 0)),
      button('回主页',() => go('home'))));
}

setMuted(settings.muted);
document.addEventListener('pointerdown',unlockAudio,{capture:true});
document.addEventListener('keydown',unlockAudio,{capture:true});
window.addEventListener('hashchange',fromHash);
window.addEventListener('beforeunload',event => {
  if (draftDirty) {
    event.preventDefault();
    event.returnValue = '';
  }
});
fromHash();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register(new URL('../sw.js',import.meta.url)).catch(() => {});
}
