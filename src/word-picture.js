export const englishPictureIds = Object.freeze({
  cat:'1f408',dog:'1f415',fish:'1f41f',bird:'1f426',rabbit:'1f407',duck:'1f986',bear:'1f43b',monkey:'1f412',
  horse:'1f40e',cow:'1f404',sheep:'1f411',hen:'1f414',elephant:'1f418',tiger:'1f405',panda:'1f43c',
  lion:'1f981',giraffe:'1f992',zebra:'1f993',
  mother:'1f469',father:'1f468',sister:'1f467',brother:'1f466',grandmother:'1f475',grandfather:'1f474',
  tree:'1f333',flower:'1f33c',leaf:'1f343',red:'1f534',blue:'1f535',green:'1f7e2',yellow:'1f7e1',
  'orange:橙色':'1f7e0',purple:'1f7e3',white:'26aa',black:'26ab',
  pencil:'270f',book:'1f4d5',ruler:'1f4cf',ear:'1f442',eye:'1f441',hand:'270b',tooth:'1f9b7',
  milk:'1f95b',egg:'1f95a',apple:'1f34e',rice:'1f35a',bread:'1f35e',water:'1f4a7',tomato:'1f345',
  carrot:'1f955',potato:'1f954',bean:'1fad8',vegetable:'1f96c',noodles:'1f35c',dumplings:'1f95f',
  soup:'1f963',chicken:'1f357',tea:'1f375',
  sunny:'2600',rainy:'1f327',cloudy:'2601',windy:'1f32c',snowy:'1f328',storm:'26c8',lightning:'26a1',
  'clean the floor':'1f9f9','make the bed':'1f6cf','take a shower':'1f6bf',swim:'1f3ca',dance:'1f483',
  sing:'1f3a4',draw:'1f3a8','play chess':'265f','play the guitar':'1f3b8',recycle:'267b',
  door:'1f6aa',cash:'1f4b5',clock:'1f550',doctor:'1f9d1-200d-2695-fe0f',hospital:'1f3e5',
  happy:'1f604',sad:'1f622',worried:'1f61f',angry:'1f620',
  'post office':'1f3e4',ticket:'1f3ab',hotel:'1f3e8',map:'1f5fa',suitcase:'1f9f3',subway:'1f687',
  scientist:'1f9d1-200d-1f52c','police officer':'1f46e',pilot:'1f9d1-200d-2708-fe0f',factory:'1f3ed',
  moon:'1f315',astronaut:'1f9d1-200d-1f680',rocket:'1f680',uniform:'1f454',bank:'1f3e6',
  'turn left':'2b05',dictionary:'1f4da',bandage:'1fa79',airport:'1f6eb',island:'1f3dd',
  museum:'1f3db',medal:'1f3c5',stadium:'1f3df',lantern:'1f3ee',experiment:'1f9ea',sculpture:'1f5ff',robot:'1f916',
});

const imageFor = ({en,zh}) => englishPictureIds[en + ':' + zh] ??
  (Object.hasOwn(englishPictureIds,en) ? englishPictureIds[en] : '');

export function englishPictureQuestion(word,pool,rng) {
  const meaning = word.vocabulary;
  const id = meaning && imageFor(meaning);
  if (!id) return null;
  const shown = new Set(pool.filter(item => item.en !== meaning.en && item.zh !== meaning.zh).map(imageFor).filter(Boolean));
  shown.delete(id);
  const fromPicture = rng() < .5 || shown.size < 3;
  const label = ({en,zh}) => fromPicture ? en : zh;
  const candidates = pool.filter(item => item !== meaning &&
    item.en !== meaning.en && item.zh !== meaning.zh && (fromPicture || imageFor(item)));
  const selected = [meaning];
  const seen = new Set([fromPicture ? meaning.en : id]);
  const labels = new Set([label(meaning)]);
  for (const group of [candidates.filter(item => item.topic === word.topic),candidates]) {
    while (group.length && selected.length < 4) {
      const [item] = group.splice(Math.floor(rng() * group.length),1);
      const key = fromPicture ? item.en : imageFor(item);
      if (seen.has(key) || labels.has(label(item))) continue;
      seen.add(key);
      labels.add(label(item));
      selected.push(item);
    }
  }
  if (selected.length < 4) return null;
  for (let i = selected.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [selected[i],selected[j]] = [selected[j],selected[i]];
  }
  return {mode:fromPicture ? 'pic2en' : 'en2pic',prompt:meaning.en,
    promptImage:fromPicture ? {id,alt:meaning.zh} : null,
    options:selected.map(label),optionImages:fromPicture ? null : selected.map(item => ({id:imageFor(item),alt:item.zh})),
    answer:selected.indexOf(meaning)};
}
