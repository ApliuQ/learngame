import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {listeningLevels,listeningSignal} from '../src/learning/listening-levels.js';

const clips = new Set();
for (const {kind,stations} of Object.values(listeningLevels)) {
  for (const {pairs} of stations) for (const pair of pairs) {
    for (const answer of [0,1]) {
      clips.add(pair[answer]);
      listeningSignal(pair,kind,answer).forEach(line => clips.add(line));
    }
  }
}
const rate = 16000, silence = Buffer.alloc(rate / 5 * 2);
const audio = [], cues = {};
let offset = 0;
for (const line of clips) {
  cues[line] = [1,.75].map(tempo => {
    const pcm = execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','flite=voice=slt:text=' + line,
      '-af','atempo=' + tempo,'-f','s16le','-ar',String(rate),'-ac','1','pipe:1']);
    const duration = pcm.length / 2 / rate;
    const cue = [offset,duration];
    audio.push(pcm,silence);
    offset += duration + silence.length / 2 / rate;
    return cue;
  });
}
const file = new URL('../src/learning/listening-audio.mp3',import.meta.url);
execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar',String(rate),'-ac','1','-i','pipe:0',
  '-codec:a','libmp3lame','-b:a','32k',file.pathname],{input:Buffer.concat(audio)});
writeFileSync(new URL('../src/learning/listening-cues.js',import.meta.url),
  'export const listeningCues = {\n' + Object.entries(cues)
    .map(([line,cue]) => '  ' + JSON.stringify(line) + ':' + JSON.stringify(cue) + ',').join('\n') + '\n};\n');
