import {boardRoute,mazeBranch,mazeRoute} from './games.js';

const at = (x,y,body) => `<g transform="translate(${x} ${y})">${body}</g>`;
const actors = (left,right,draw) => [left,right].map(([x,y],side) =>
  `<g data-actor="${side}">${at(x,y,draw(side))}</g>`).join('');
const colors = ['#ffc477','#82e9dd'];
const sky = color => `<path d="M0 0h640v140H0z" fill="${color}"/>`;
const stars = '<path d="M24 18h1m58 21h1m89-27h1m64 30h1m47-28h1m62 11h1m75 15h1m61-20h1m68 14h1m59-15h1" stroke="#fff0be" stroke-width="3" stroke-linecap="round"/>';
const hills = '<path d="M0 98Q80 15 173 93Q281 18 386 90Q509 23 640 98v42H0Z" fill="#315a60"/>';
const turf = '<path d="M0 103q160-18 320 0t320 0v37H0z" fill="#396845"/>';
const lantern = '<path d="M-7-5v-4a7 7 0 0 1 14 0v4" fill="none" stroke="#ffdb91" stroke-width="2"/><rect x="-9" y="-5" width="18" height="20" rx="4" fill="#604763" stroke="#f6c677" stroke-width="2"/><path d="M-4 0h8v10h-8z" fill="#ffeab4"/>';
const gem = '<path d="M-12-5l5-5H7l5 5L0 11Z" fill="#65dedb" stroke="#dafaff" stroke-width="1.5"/><path d="M-12-5h24M-5-5l5 16 5-16" fill="none" stroke="#e5fff1"/>';
const explorer = color => `<ellipse cy="23" rx="14" ry="4" fill="#152537"/><path d="m-6 7-5 13m16-13 6 13" stroke="#d7a269" stroke-width="6" stroke-linecap="round"/><path d="M-8-10q8-4 16 0l4 19h-24z" fill="${color}"/><circle cy="-16" r="9" fill="#ffce9c"/><path d="M-15-20h30m-25-2 3-8H7l4 8" stroke="#53374c" stroke-width="5" stroke-linecap="round"/><circle cx="4" cy="-16" r="1.3" fill="#302236"/>`;
const mole = '<ellipse cy="14" rx="30" ry="9" fill="#2b2237"/><path d="M-22 14V0a22 20 0 0 1 44 0v14" fill="#ac7758" stroke="#44334b" stroke-width="2"/><ellipse cy="6" rx="12" ry="8" fill="#e8b683"/><path d="M-8-4h.1m16 0h.1" stroke="#292334" stroke-width="4" stroke-linecap="round"/><ellipse cy="2" rx="5" ry="3" fill="#e57f92"/>';
const block = (color,width = 40) => `<rect x="${-width / 2}" y="-9" width="${width}" height="17" rx="3" fill="${color}" stroke="#20304b" stroke-width="2"/><path d="M${-width / 2 + 4}-5h${width - 8}" stroke="#fff" opacity=".44"/>`;
const balloon = color => `<path d="M0 15q-10 10 0 22t-3 13" fill="none" stroke="#e5dabd" stroke-width="1.4"/><path d="m0 11-5 8H5z" fill="${color}"/><ellipse cy="-8" rx="21" ry="24" fill="${color}" stroke="#e7d6f2" stroke-width="1.2"/><path d="M-11-21q-6 4-6 10" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="3" stroke-linecap="round"/>`;
const tower = color => `<path d="M-17 18l4-30H13l4 30z" fill="#9196ab" stroke="#303755" stroke-width="2"/><path d="M-19-15v-12h8v6h7v-6h8v6h7v-6h8v12l-7 7h-24z" fill="${color}" stroke="#303755" stroke-width="2"/><path d="M-4 18V7a4 4 0 0 1 8 0v11" fill="#3e405b"/>`;
const card = (color,mark) => `<rect x="-22" y="-28" width="44" height="56" rx="6" fill="#f4e5c7" stroke="${color}" stroke-width="3"/><path d="M-16-20h32v40h-32z" fill="${color}" opacity=".28"/><path d="${mark}" fill="${color}"/>`;
const star = 'M0-13l4 9 10 1-7 7 1 10-8-5-8 5 1-10-7-7 10-1Z';
const token = color => `<ellipse cy="13" rx="13" ry="4" fill="#203648"/><path d="M-10 10Q-8 4-4 0a8 8 0 1 1 8 0q4 4 6 10Z" fill="${color}" stroke="#284050" stroke-width="2"/>`;
const forest = '<path d="M0 105 31 59l-17 3 22-37 24 37-16-3 28 46zm555 0 28-45-14 3 24-40 23 40-14-3 27 45z" fill="#1d504e"/>';
const combatant = color => `<path d="m-3 6-19 15m26-16 12 13h13m-23-34 12 8 14-5m-38 3-12 10-11-3" fill="none" stroke="#ffd8ac" stroke-width="6" stroke-linecap="round"/><path d="M-5-14 11-11 6 8-10 6z" fill="${color}"/><circle cx="11" cy="-23" r="9" fill="#ffc995"/><path d="M1-23a10 10 0 0 1 19-5l-14 7z" fill="#33345a"/>`;

export const arcadeArt = {
  dig: () => sky('#302841') + '<path d="M0 25 77 2l43 29 73-18 53 15L301 4l60 34 66-23 37 11 101-13 75 13V0H0ZM0 109l48-23 61 24 82-14 77 27 87-18 62 12 79-22 85 15 59-19v49H0Z" fill="#563b60"/><path d="M0 120h640v20H0Z" fill="#34273e"/>' +
    [51,279,361,589].map(x => at(x,50,lantern)).join('') + [84,305,570].map(x => at(x,116,'<path d="m-15 6 5-10 8 3 7-7 13 14z" fill="#806179"/>')).join('') +
    actors([164,92],[478,92],i => explorer(colors[i]) + '<path d="m9 3 24-27m-12-5q17-6 22 10" fill="none" stroke="#b6b8d5" stroke-width="4" stroke-linecap="round"/>') +
    [0,1].map(side => [0,1,2].map(i => `<g data-prop="${side}-${i}" visibility="hidden">${at((side ? 514 : 113) + i * 24,123,gem)}</g>`).join('')).join(''),
  mole: () => sky('#517b81') + hills + turf +
    '<path d="M40 139Q320 68 600 139" fill="none" stroke="#ae845e" stroke-width="17"/><path d="M42 138Q320 67 600 138" fill="none" stroke="#d2a97f" stroke-width="2" stroke-dasharray="7 9"/>' +
    [57,243,396,582].map(x => at(x,104,'<ellipse rx="24" ry="7" fill="#31293c"/>')).join('') +
    actors([150,101],[490,101],i => mole + at(i ? 43 : -43,-33,`<path d="m0 0-13 27" stroke="#e2af77" stroke-width="6"/><rect x="-13" y="-12" width="37" height="18" rx="5" fill="${colors[i]}" stroke="#594153" stroke-width="2"/>`)),
  maze: () => sky('#204846') + hills + turf + forest +
    [0,1].map(side => at(132 + side * 332,43,'<path d="M-7 0h122v82H-7z" fill="#79715a" stroke="#c9b784" stroke-width="3"/><path d="M3 8h92v18H36v19h58v27h12M-3 34h24v31h46M62 44v19m36-19h20" fill="none" stroke="#2e6958" stroke-width="8" stroke-linejoin="round"/>' +
      at(103,72,'<path d="M-7 8V-3a7 7 0 0 1 14 0v11z" fill="#402e43" stroke="#f1cb89" stroke-width="2"/>'))).join('') +
    actors([139,54],[471,54],i => '<circle r="9" fill="' + colors[i] + '" stroke="#26354b" stroke-width="2"/><path d="M-3-4 4 0l-7 4z" fill="#26354b"/>'),
  stack: () => sky('#4b526c') + '<path d="M0 103h42V81h34v21h39V73h39v30h37V86h43v54H0zm400 0h47V87h41v13h46V69h26v31h38V80h42v60H400Z" fill="#343c56"/><path d="M0 123h640v17H0Z" fill="#615664"/><path d="M0 124h640" stroke="#edc784" stroke-width="4" stroke-dasharray="12 8"/>' +
    [76,408].map(x => at(x,126,'<path d="M0 0v-108h96m-96 0 30 27m-30 1 17 14-17 14 17 14-17 14m96-78v14" fill="none" stroke="#ffbf68" stroke-width="4" stroke-linejoin="round"/>')).join('') +
    actors([171,38],[503,38],i => block(colors[i])) +
    [0,1].map(side => Array.from({length:8},(_,i) => `<g data-prop="${side}-${i}" visibility="hidden">${at(171 + side * 332,115 - i * 12,block(i % 2 ? colors[side] : '#9a8cc5'))}</g>`).join('')).join(''),
  blitz: () => sky('#322956') + stars +
    '<path d="M0 110 97 83l76 14 69-17 78 24 86-19 79 14 72-20 83 31v30H0Z" fill="#564178"/><path d="M0 130h640M65 121l-30 19m131-19-19 19m113-19-7 19m127-19 7 19m103-19 19 19m106-19 30 19" stroke="#a16dae" opacity=".6"/>' +
    at(320,62,'<circle r="40" fill="#231e42" stroke="#8e7aca" stroke-width="4"/><circle r="33" fill="none" stroke="#fae5b1" stroke-width="3" stroke-dasharray="2 15"/><path d="M0-21V0l13 8" stroke="#fce6aa" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-8-46H8" stroke="#ead396" stroke-width="6" stroke-linecap="round"/>') +
    actors([153,92],[487,92],i => `<ellipse cy="13" rx="50" ry="14" fill="#221d3d"/><path d="M-50 0v13q50 22 100 0V0" fill="#745592"/><ellipse rx="50" ry="15" fill="${colors[i]}" stroke="#eddaae" stroke-width="3"/><path d="m5-31-21 30h14l-3 24L18-9H4z" fill="#fff4ce" stroke="#9d5c64" stroke-width="2"/>`),
  match: () => sky('#253954') + stars + '<path d="M0 102h640v38H0z" fill="#554060"/><path d="M0 127h640M0 112h640" stroke="#ad818a" stroke-width="2"/><path d="M33 95V53a49 49 0 0 1 98 0v42zm476 0V53a49 49 0 0 1 98 0v42z" fill="#345471" stroke="#799bb0" stroke-width="3"/>' +
    [0,1].map(side => at(141 + side * 355,73,card('#60568b',star))).join('') +
    actors([193,73],[547,73],i => card(i ? '#359f91' : '#b26664',star)) +
    [0,1].map(side => at(270 + side * 142,72,lantern)).join(''),
  board: () => sky('#496b7a') + hills +
    '<path d="M11 108Q148 39 319 100t309-8" fill="none" stroke="#eee1b0" stroke-width="26"/><path d="M11 108Q148 39 319 100t309-8" fill="none" stroke="#b28673" stroke-width="2" stroke-dasharray="5 11"/>' +
    [68,287,453,588].map((x,i) => at(x,i % 2 ? 66 : 45,`<path d="M-15 12v-18h30v18z" fill="#f4d49e"/><path d="m-21-4 21-17L21-4Z" fill="${i % 2 ? '#b57491' : '#d07a67'}"/><path d="M-4 12V2h8v10z" fill="#70485a"/>`)).join('') +
    at(320,57,'<rect x="-16" y="-16" width="32" height="32" rx="6" fill="#fff1cc" stroke="#6c5673" stroke-width="2"/><path d="M-7-7h.1M0 0h.1m7 7h.1" stroke="#77536e" stroke-width="5" stroke-linecap="round"/>') +
    actors([25,99],[345,104],i => token(colors[i])),
  balloon: () => sky('#65537e') + '<path d="M0 55Q30 34 70 55q47-24 75 5m323 18q47-30 77-6 49-25 95-3" fill="none" stroke="#ddd6ed" stroke-opacity=".5" stroke-width="5"/><path d="M0 118q70-36 139 0 84-34 177 0 89-34 172 0 80-35 152 0v22H0Z" fill="#383358"/><path d="M2 84q153 67 318 4 135 59 317-4" fill="none" stroke="#ffe8a4" stroke-width="2" stroke-dasharray="2 14" stroke-linecap="round"/>' +
    [[55,59,'#d4819b'],[245,54,'#849bea'],[399,69,'#c398e3'],[588,56,'#e89199']].map(([x,y,c]) => at(x,y,balloon(c))).join('') +
    actors([147,58],[493,53],i => balloon(colors[i])),
  snake: () => sky('#2d5e56') + hills + turf + forest +
    [0,1].map(side => at(135 + side * 310,26,'<rect width="94" height="94" rx="9" fill="#274844" stroke="#bbca87" stroke-width="2"/><path d="M24 0v94m23-94v94m23-94v94M0 24h94M0 47h94M0 70h94" stroke="#86a76d" stroke-opacity=".32"/>')).join('') +
    [0,1].map(side => Array.from({length:6},(_,i) => `<circle data-prop="${side}-${i}" cx="${147 + side * 310}" cy="38" r="8" fill="${colors[side]}" stroke="#2b584d" stroke-width="2" visibility="hidden"/>`).join('')).join('') +
    actors([147,38],[457,38],i => `<circle r="10" fill="${colors[i]}" stroke="#2a534a" stroke-width="2"/><path d="M3-3h.1m0 6h.1" stroke="#254d4a" stroke-width="2.7" stroke-linecap="round"/>`),
  runner: () => sky('#595078') + stars + '<circle cx="320" cy="44" r="28" fill="#f6bb96"/><path d="M0 100V76h43V53h30v28h25V65h58v19h55V55h25v38h42v47H0zm383 0V78h42V58h40v28h30V64h38v23h29V57h39v22h39v61H383Z" fill="#3b3d60"/><path d="M0 108h640v32H0Z" fill="#684e71"/><path d="M0 119h640" stroke="#e1b1a0" stroke-dasharray="11 9"/>' +
    [105,199,279,408,502,583].map(x => at(x,102,'<path d="M-12 8V-11h24V8" fill="none" stroke="#ffcd9a" stroke-width="3"/><path d="M-14-10h28" stroke="#f08284" stroke-width="5"/>')).join('') +
    actors([39,88],[347,88],i => combatant(colors[i])),
  defense: () => sky('#4a4a70') + stars + hills + '<path d="M0 115h640v25H0Z" fill="#525069"/><path d="M0 126h640" stroke="#b9987b" stroke-dasharray="10 7" stroke-width="6"/>' +
    [59,581].map(x => at(x,96,'<path d="M-43 21v-48h12v9h12v-9h12v9H5v-9h12v9h12v-9h12v48Z" fill="#75758c" stroke="#323550" stroke-width="2"/><path d="M-10 21V2a10 10 0 0 1 20 0v19" fill="#333752"/>')).join('') +
    [282,320,358].map((x,i) => at(x,100 + i % 2 * 7,'<path d="m-13-4-7-17 12 8q8-6 16 0l12-8-7 17q5 14-13 14T-13-4Z" fill="#a36583" stroke="#422d51" stroke-width="2"/><path d="M-5-4h.1m10 0h.1" stroke="#ffdaa4" stroke-width="3" stroke-linecap="round"/>')).join('') +
    actors([146,90],[494,90],i => tower(colors[i])) +
    [0,1].map(side => [0,1,2].map(i => `<g data-prop="${side}-${i}" visibility="hidden">${at((side ? 529 : 111) + (side ? -1 : 1) * i * 35,112,tower('#b6a3c4'))}</g>`).join('')).join(''),
};

export const arcadeMotion = {
  dig:[24,8,'#e6af83'],mole:[0,20,'#ffc68e'],maze:[10,-10,'#c8f59b'],stack:[0,-24,'#ffcb80'],
  blitz:[0,10,'#f5d777'],match:[20,0,'#ffd5df'],board:[24,-10,'#ffe6af'],balloon:[0,-14,'#ffb3dc'],
  snake:[9,0,'#b8f6a6'],runner:[19,-28,'#ff9cae'],defense:[-6,0,'#ffe7a3'],
};

export function arcadeState(mode,{progress,opened,body,head,mazeRoute:route,blocks,towers}) {
  if (mode === 'dig') return {props:Array.from({length:progress},() => ({})),key:opened.length};
  if (mode === 'maze') {
    const [col,row] = progress === 2 && route === 'map' ? mazeBranch : mazeRoute[progress];
    return {x:col * 28,y:row * 20};
  }
  if (mode === 'stack') return {props:blocks.map(({position,width}) => ({x:position * 10,scale:width === 3 ? 1 : .65})),y:-progress * 2};
  if (mode === 'board') {
    const [col,row] = boardRoute[progress];
    return {x:col * 59 + (row ? 15 : 0),y:row * 9 - (col ? 20 : 0)};
  }
  if (mode === 'snake') return {x:head % 4 * 23.4,y:Math.floor(head / 4) * 23.4,
    props:body.slice(1).map(cell => ({x:cell % 4 * 23.4,y:Math.floor(cell / 4) * 23.4}))};
  if (mode === 'runner') return {x:progress * 19};
  if (mode === 'defense') return {props:Array.from({length:towers},() => ({}))};
  return {key:progress};
}
