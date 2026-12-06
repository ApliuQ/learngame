const distance = (a,b) => Math.hypot(a[0] - b[0],a[1] - b[1]);

function sample(path,count) {
  const cumulative = [0];
  for (let i = 1; i < path.length; i++) cumulative.push(cumulative.at(-1) + distance(path[i-1],path[i]));
  const length = cumulative.at(-1);
  if (!length) return {points:[],length};
  let segment = 1;
  const points = Array.from({length:count},(_,i) => {
    const at = i * length / (count - 1);
    while (segment < path.length - 1 && cumulative[segment] <= at) segment++;
    const [x,y] = path[segment-1], [endX,endY] = path[segment];
    const ratio = (at - cumulative[segment-1]) / (cumulative[segment] - cumulative[segment-1] || 1);
    return [x + (endX - x) * ratio,y + (endY - y) * ratio];
  });
  return {points,length};
}

export function strokeIssue(input,target,tolerance) {
  const actual = sample(input,24), expected = sample(target,24);
  if (actual.length < expected.length * .65) return 'short';
  if (distance(input[0],target.at(-1)) < tolerance && distance(input.at(-1),target[0]) < tolerance) return 'reverse';
  if (distance(input[0],target[0]) > tolerance) return 'start';
  if (distance(input.at(-1),target.at(-1)) > tolerance || actual.length > expected.length * 1.7) return 'shape';
  if (actual.points.some((point,i) => distance(point,expected.points[i]) > tolerance * 1.25)) return 'shape';
  return null;
}

export function strokeChoices(strokes,from) {
  return strokes.map(([name,points],index) => ({name,points,index})).slice(from).sort((a,b) =>
    a.points[0][0] - b.points[0][0] || a.points[0][1] - b.points[0][1] || a.points.length - b.points.length);
}
