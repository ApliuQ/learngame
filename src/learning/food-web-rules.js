export function linkIssue(site,links,from,to) {
  if (from === to) return 'self';
  if (links.some(([source,target]) => from === source && to === target)) return 'duplicate';
  const source = site.nodes.find(node => node.id === from);
  const target = site.nodes.find(node => node.id === to);
  if (target?.foods.includes(from)) return null;
  return source?.foods.includes(to) ? 'backward' : 'diet';
}

export function traceFood(site,links,removed) {
  const fed = new Set(site.nodes.filter(node => !node.foods.length && node.id !== removed).map(node => node.id));
  const reachable = links.filter(([from,to]) => from !== removed && to !== removed);
  for (let growing = true; growing;) {
    growing = false;
    for (const [from,to] of reachable) {
      if (!fed.has(from) || fed.has(to)) continue;
      fed.add(to);
      growing = true;
    }
  }
  return fed;
}

export function checkWeb(site,links,stress = false) {
  const fed = traceFood(site,links,stress ? site.remove : undefined);
  if (stress) return {fed,passed:fed.has(site.protect)};
  const missing = site.nodes.filter(node => !fed.has(node.id)).map(node => node.id);
  const hasDouble = !site.double || links.filter(([,to]) => to === site.double).length >= 2;
  return {fed,missing,hasDouble,passed:!missing.length && hasDouble};
}
