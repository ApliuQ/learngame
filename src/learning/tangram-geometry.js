export const boardSize = 7;
export const shapes = {
  large:{name:'大三角',points:[[0,0],[4,0],[2,2]]},
  medium:{name:'中三角',points:[[0,0],[2,0],[0,2]]},
  small:{name:'小三角',points:[[0,0],[2,0],[1,1]]},
  square:{name:'正方形',points:[[1,0],[2,1],[1,2],[0,1]]},
  slant:{name:'平行四边形',points:[[0,0],[2,0],[3,1],[1,1]]},
};

export function vertices(shape,{x,y,turn = 0,flip = false}) {
  const oriented = shapes[shape].points.map(([a,b]) => {
    if (flip) a = -a;
    for (let i = 0; i < turn; i++) [a,b] = [-b,a];
    return [a,b];
  });
  const left = Math.min(...oriented.map(([a]) => a)), top = Math.min(...oriented.map(([,b]) => b));
  return oriented.map(([a,b]) => [x + a - left,y + b - top]);
}

const subcells = [[3,1],[5,3],[3,5],[1,3]];
const edge = ([a,b],[c,d],x,y) => (c - a) * (y - b * 6) - (d - b) * (x - a * 6);

export function coverage(points) {
  const cells = [];
  const left = Math.min(...points.map(([x]) => x)), right = Math.max(...points.map(([x]) => x));
  const top = Math.min(...points.map(([,y]) => y)), bottom = Math.max(...points.map(([,y]) => y));
  for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
    subcells.forEach(([a,b],i) => {
      const signs = points.map((p,j) => edge(p,points[(j + 1) % points.length],x * 6 + a,y * 6 + b));
      if (signs.every(n => n >= 0) || signs.every(n => n <= 0)) cells.push([x,y,i].join(','));
    });
  }
  return cells;
}

export function tileCells(shape,pose) {
  return coverage(vertices(shape,pose));
}

export function placementError(cells,target,occupied) {
  if (cells.some(cell => !target.has(cell))) return 'outside';
  if (cells.some(cell => occupied.has(cell))) return 'overlap';
  return null;
}

export function silhouette(tiles) {
  return new Set(tiles.flatMap(([shape,x,y,turn,flip]) => tileCells(shape,{x,y,turn,flip})));
}

export function traceSilhouette(cells) {
  const edges = new Map();
  for (const cell of cells) {
    const [a,b,side] = cell.split(',').map(Number);
    const x = 2 * a, y = 2 * b;
    const corners = [[x,y],[x + 2,y],[x + 2,y + 2],[x,y + 2]];
    const triangle = [corners[side],corners[(side + 1) % 4],[x + 1,y + 1]];
    triangle.forEach((start,i) => {
      const end = triangle[(i + 1) % 3];
      if (!edges.delete(end + '/' + start)) edges.set(start + '/' + end,[start,end]);
    });
  }
  return [...edges.values()].map(([start,end]) => 'M' + start.map(n => n / 2).join(' ') +
    'L' + end.map(n => n / 2).join(' ')).join('');
}

export function maskPath(cells) {
  return [...cells].map(cell => {
    const [x,y,side] = cell.split(',').map(Number);
    const corners = [[x,y],[x + 1,y],[x + 1,y + 1],[x,y + 1]];
    return 'M' + corners[side].join(' ') + 'L' + corners[(side + 1) % 4].join(' ') +
      'L' + (x + .5) + ' ' + (y + .5) + 'Z';
  }).join('');
}
