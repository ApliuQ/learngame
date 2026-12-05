const effects = {
  tap:[440], correct:[523,659,784], wrong:[220,165], timeout:[305,196],
  super:[110,220,440,880], shield:[700,490], victory:[523,659,784,1047], count:[340], start:[440,660],
  rhythmBeat:[330], rhythmAccent:[520],
};
let context, music, step = 0, muted = false, volume = 1, voiceRequest = 0;
const silenceListeners = new Set();
export const audioVolume = () => muted ? 0 : volume;
export function onSilence(listener) {
  silenceListeners.add(listener);
  return () => silenceListeners.delete(listener);
}
function silence() {
  stopSpeech();
  silenceListeners.forEach(listener => listener());
}
function tone(frequency,start,length,amplitude,type = 'triangle') {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(amplitude * volume,start);
  gain.gain.exponentialRampToValueAtTime(.00001,start + length);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + length);
}
export function unlockAudio() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Audio) return;
  try {
    context ||= new Audio();
    if (context.state === 'suspended') void context.resume().catch(() => {});
  } catch {}
}
export function play(name) {
  if (!context || muted || !volume || !effects[name]) return;
  effects[name].forEach((note,i) => tone(note,context.currentTime + i * .07,.14,.085,name === 'super' ? 'sawtooth' : 'triangle'));
}
export function setMuted(value) {
  muted = value;
  if (muted) silence();
}
export function setVolume(percent) {
  volume = percent / 100;
  if (!volume) silence();
}
export function startMusic() {
  stopMusic();
  const lead = [262,330,392,523,392,330,294,392,220,262,330,440,392,330,294,196];
  const bass = [131,98,110,98];
  music = setInterval(() => {
    if (!context || muted || !volume) return;
    tone(lead[step % lead.length],context.currentTime,.19,.025);
    if (step % 4 === 0) tone(bass[Math.floor(step / 4) % bass.length],context.currentTime,.4,.035,'sine');
    step++;
  }, 210);
}
export function stopMusic() {
  clearInterval(music);
}
export function stopSpeech() {
  voiceRequest++;
  globalThis.speechSynthesis?.cancel();
}
export function speak(text, queued = false) {
  if (muted || !volume || !globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance) return;
  const speech = globalThis.speechSynthesis;
  const request = ++voiceRequest;
  if (!queued) speech.cancel();
  const say = () => {
    const voice = new SpeechSynthesisUtterance(text);
    const english = speech.getVoices().filter(v => /^en\b/i.test(v.lang));
    voice.voice = english.find(v => v.localService && /^en-US/i.test(v.lang)) || english.find(v => v.localService) || english[0] || null;
    voice.lang = voice.voice?.lang || 'en-US';
    voice.rate = .9;
    voice.volume = volume;
    speech.speak(voice);
  };
  if (queued && speech.speaking) return;
  if (speech.getVoices().length) say();
  else setTimeout(() => { if (request === voiceRequest && !muted) say(); }, 120);
}
