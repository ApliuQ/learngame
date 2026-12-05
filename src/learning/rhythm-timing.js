export function schedule(chart) {
  const beatMs = 60000 / chart.bpm;
  const notes = chart.bars.flatMap((bar,barIndex) => bar.map(beat => (barIndex * chart.beats + beat) * beatMs));
  const gap = Math.min(beatMs,...notes.slice(1).map((at,i) => at - notes[i]));
  return {beatMs,notes,countIn:chart.beats * beatMs,duration:chart.beats * chart.bars.length * beatMs,
    window:Math.min(150,gap * .39),center:Math.min(58,gap * .18)};
}

export class RhythmTake {
  constructor(timings) {
    this.timings = timings;
    this.notes = timings.notes.map(at => ({at,result:'pending'}));
    this.extra = 0;
  }
  expire(elapsed) {
    for (const note of this.notes) {
      if (note.result === 'pending' && elapsed > note.at + this.timings.window) note.result = 'miss';
    }
  }
  tap(elapsed) {
    if (elapsed < -this.timings.window || elapsed > this.timings.duration) return 'ignored';
    const note = this.notes.find(({at,result}) => result === 'pending' && Math.abs(elapsed - at) <= this.timings.window);
    if (!note) {
      if (elapsed < 0) return 'ignored';
      this.extra++; return 'extra';
    }
    const drift = elapsed - note.at;
    note.result = Math.abs(drift) <= this.timings.center ? 'center' : drift < 0 ? 'early' : 'late';
    return note.result;
  }
  result() {
    this.expire(Infinity);
    const counts = Object.fromEntries(['center','early','late','miss'].map(result =>
      [result,this.notes.filter(note => note.result === result).length]));
    const hits = counts.center + counts.early + counts.late;
    const needed = Math.ceil(this.notes.length * .75);
    const extraLimit = Math.floor(this.notes.length * .2);
    return {counts,hits,needed,extraLimit,passed:hits >= needed && this.extra <= extraLimit,
      loss:counts.early + counts.late + 2 * (counts.miss + this.extra)};
  }
}

export class RhythmTransport {
  constructor(timings,now) {
    this.timings = timings;
    this.anchor = now + timings.countIn;
    this.frozen = null;
    this.rejoin = null;
  }
  phase(now) {
    if (this.frozen !== null) return {kind:'paused',elapsed:this.frozen};
    if (this.rejoin && now < this.rejoin.until) {
      return {kind:'rejoin',elapsed:this.rejoin.elapsed,remaining:this.rejoin.until - now};
    }
    const elapsed = now - this.anchor;
    if (elapsed < 0) return {kind:'countIn',elapsed,remaining:-elapsed};
    return {kind:elapsed >= this.timings.duration ? 'done' : 'play',elapsed};
  }
  pause(now) {
    if (this.frozen === null) this.frozen = this.phase(now).elapsed;
    this.rejoin = null;
  }
  resume(now) {
    if (this.frozen === null) return;
    const elapsed = this.frozen;
    this.frozen = null;
    const countIn = elapsed >= 0 ? this.timings.beatMs : 0;
    this.anchor = now + countIn - elapsed;
    this.rejoin = countIn ? {until:now + countIn,elapsed} : null;
  }
}
