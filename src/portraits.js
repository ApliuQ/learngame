const shapes = [
  'M14 40 12 16l18 10L44 9l8 30Z',
  'M12 37 15 23l13 2 4-15 8 15 13-2 2 15Z',
  'M13 36 23 13l12 7 12-11-2 19 10 7Z',
  'M12 38V22l8-7h23l9 7v16Z',
  'M13 39 8 17l17 9 7-14 8 14 16-9-5 22Z',
  'M13 39a19 19 0 0 1 38 0Z',
];
const crests = [
  'M33 51c1 4 7 7 7 11a8 8 0 0 1-16 0c0-3 5-5 4-9 2 1 3 3 4 5 1-3 1-5 1-7Z',
  'M32 53v14m-6-11 12 8m0-8-12 8',
  'm35 51-10 11h7l-3 8 10-11h-7Z',
  'm32 53 8 3v5l-8 7-8-7v-5Z',
  'M25 66c0-9 9-12 14-13 1 6-4 13-14 13Zm0 0 8-7',
  'm32 52 3 5 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1Z',
];
const svgNs = 'http://www.w3.org/2000/svg';
function shape(tag,attrs) {
  const node = document.createElementNS(svgNs,tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  return node;
}
export function portrait(id) {
  const group = Math.floor(id / 10), variant = id % 10;
  const svg = shape('svg',{class:'hero-portrait',viewBox:'0 0 64 76',focusable:'false'});
  svg.append(shape('path',{d:'M9 67q2-15 23-16 21 1 23 16v4H9Z',fill:'var(--hero)',opacity:'.8'}),
    shape('path',{d:shapes[group],fill:'var(--hero)',stroke:'#0f1629','stroke-width':'2','stroke-linejoin':'round'}),
    shape('rect',{x:14,y:28,width:36,height:27,rx:8 + variant,fill:'#19213a',stroke:'var(--hero)','stroke-width':'2'}),
    shape('path',{d:`M${21 - variant % 3} 39h6m10 0h${6 + variant % 3}M29 47q3 ${variant % 2 ? 3 : 0} 6 0`,
      stroke:'#f8f7ff','stroke-width':'2.7','stroke-linecap':'round',fill:'none'}),
    shape('path',{d:crests[group],fill:group === 1 || group === 4 ? 'none' : '#19213a',stroke:'#19213a',
      'stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round'}));
  return svg;
}
