import {Battle} from './engine.js';

export const games = {
  arena:{name:'擂台对战',icon:'⚔️',rule:'连击、护盾与必杀技'},
  jump:{name:'跳一跳',icon:'🐸',rule:'连对跳得更远，答错会掉一条命'},
  dig:{name:'挖宝藏',icon:'💎',rule:'答对挖一格，找齐三颗宝石'},
  tug:{name:'拔河',icon:'🪢',rule:'答对拉绳，夺下胜利旗'},
  mole:{name:'打地鼠',icon:'🐹',rule:'45 秒内点中正确的地鼠得分'},
  race:{name:'赛车',icon:'🏎️',rule:'答对加速，先到终点获胜'},
};

const shuffle = (n,rng) => {
  const cells = Array.from({length:n},(_,i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cells[i],cells[j]] = [cells[j],cells[i]];
  }
  return cells;
};

export class SideGame extends Battle {
  constructor(words,config,bot,mode,rng = Math.random) {
    if (!Object.hasOwn(games,mode) || mode === 'arena') throw new Error('未知游戏');
    super(words,{...config,mathFormat:'choice',shields:0},bot,rng);
    this.mode = mode;
    this.target = {jump:12,dig:3,tug:5,mole:0,race:100}[mode];
    const gems = mode === 'dig' ? new Set(shuffle(12,rng).slice(0,3)) : new Set();
    this.state = [0,1].map(() => ({progress:0,lives:3,opened:[],order:mode === 'dig' ? shuffle(12,rng) : []}));
    this.gems = gems;
    this.pull = 0;
  }
  remaining(now) {
    if (this.status === 'paused') now = this.pausedAt;
    return Math.max(0,45000 - (now - this.started - this.pausedTotal));
  }
  tick(now) {
    if (this.mode === 'mole' && this.status === 'fighting' && !this.remaining(now)) {
      this.now = this.started + this.pausedTotal + 45000;
      const [left,right] = this.state.map(player => player.progress);
      this.finish(left === right ? null : left > right ? 0 : 1);
      return [{type:'timeup',side:0}];
    }
    return super.tick(now);
  }
  answer(side,choice,now) {
    if (this.mode === 'mole' && this.status === 'fighting' && !this.remaining(now)) return this.tick(now)[0];
    return super.answer(side,choice,now);
  }
  onCorrect(side) {
    const state = this.state[side], combo = this.players[side].combo;
    if (this.mode === 'jump') state.progress = Math.min(this.target,state.progress + Math.min(3,combo));
    if (this.mode === 'dig') {
      const index = state.order[state.opened.length];
      state.opened.push(index);
      if (this.gems.has(index)) state.progress++;
    }
    if (this.mode === 'tug') {
      this.pull += side === 0 ? -1 : 1;
      if (Math.abs(this.pull) === this.target) this.finish(side);
    }
    if (this.mode === 'race') state.progress = Math.min(this.target,state.progress + 10 + 2 * Math.min(combo - 1,5));
    if (this.mode === 'mole') state.progress++;
    else if (this.target && state.progress >= this.target) this.finish(side);
    return {type:'correct',side};
  }
  onMiss(side,timeout) {
    if (this.mode === 'jump' && --this.state[side].lives === 0) this.finish(1 - side);
    return {type:timeout ? 'timeout' : 'wrong',side};
  }
  super() {}
  summary() {
    const summary = super.summary();
    summary.players = summary.players.map((player,i) => ({...player,
      hp:this.mode === 'jump' ? Math.round(this.config.maxHp * this.state[i].lives / 3) : player.hp,
      progress:this.mode === 'tug' ? Math.max(0,i === 0 ? -this.pull : this.pull) : this.state[i].progress}));
    return summary;
  }
}
