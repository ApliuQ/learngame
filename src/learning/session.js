export function learningSession(container,{el,button},restart,onPause) {
  const body = el('div',{class:'learning-session-body'});
  const notice = el('p',{role:'status'});
  const actions = el('div',{class:'actions'});
  const toolbar = el('div',{class:'learning-session',role:'group','aria-label':'本轮控制'},actions,notice);
  container.replaceChildren(toolbar,body);
  let previous = 'play';

  function render(mode,focus) {
    body.hidden = mode !== 'play';
    onPause?.(body.hidden);
    notice.textContent = mode === 'pause' ? '已暂停，本轮进度仍在。' :
      mode === 'confirm' ? '重开会清除本轮进度，不影响已保存的最佳成绩。' : '';
    const main = mode === 'play' ? button('暂停',() => render('pause',true),{'data-session-pause':''}) :
      mode === 'pause' ? button('继续游戏',() => render('play',true),{'data-session-resume':''}) :
      button('确认重开',() => {render('play',true); restart();},{'data-session-confirm':''});
    const secondary = mode === 'confirm' ? button('取消',() => render(previous,true),{'data-session-cancel':''}) :
      button('重开本轮',() => {previous = mode; render('confirm',true);},{'data-session-restart':''});
    actions.replaceChildren(main,secondary);
    if (focus) main.focus();
  }
  render('play',false);
  return body;
}

export function practiceClock(now = () => performance.now()) {
  let elapsed = 0, since = now();
  return {
    reset() {elapsed = 0; since = now();},
    pause(paused) {
      if (paused && since !== null) {elapsed += now() - since; since = null;}
      if (!paused && since === null) since = now();
    },
    seconds() {return Math.max(1,Math.ceil((elapsed + (since === null ? 0 : now() - since)) / 1000));},
  };
}
