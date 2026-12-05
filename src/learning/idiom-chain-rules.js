export function chainTail(route,path) {
  return (path.at(-1) ?? route.start).at(-1);
}

export function chainProgress(route,path) {
  let passed = 0;
  for (const word of path) if (route.stops[passed]?.accepts.includes(word)) passed++;
  return passed;
}

export function chainOptions(route,path) {
  const tail = chainTail(route,path);
  return route.cards.filter(([word]) => word[0] === tail && !path.includes(word)).map(([word]) => word);
}

export function canFinish(route,path) {
  return chainTail(route,path) === route.finish[0] && chainProgress(route,path) === route.stops.length;
}

export function nextHint(route,path) {
  if (canFinish(route,path)) return route.finish;
  const queue = [[path,null]];
  for (const [used,first] of queue) {
    for (const word of chainOptions(route,used)) {
      const next = [...used,word];
      if (canFinish(route,next)) return first ?? word;
      queue.push([next,first ?? word]);
    }
  }
  return null;
}
