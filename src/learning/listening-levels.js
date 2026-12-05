export const listeningLevels = {
  easy:{name:'入门 · 听单词',kind:'word',stations:[
    {name:'海湾电台',sounds:['ɪ','iː'],tip:'两种元音的舌位不同：/ɪ/ 较松、舌位稍低；/iː/ 舌位更高，通常更长。',pairs:[
      ['ship','sheep','船','绵羊'],['sit','seat','坐','座位'],['fill','feel','填满','感觉'],
    ]},
    {name:'果园电台',sounds:['æ','ɛ'],tip:'读 /æ/ 时下巴张得比 /ɛ/ 更开，两者的舌头都靠前。',pairs:[
      ['man','men','男人（单数）','男人（复数）'],['pan','pen','平底锅','笔'],['bad','bed','坏的','床'],
    ]},
    {name:'观星电台',sounds:['l','r'],tip:'开头的 /l/ 让舌尖接触上齿龈；英文 /r/ 的舌尖不触到上齿龈。',pairs:[
      ['light','right','光','右边'],['lock','rock','锁','岩石'],['load','road','装载','道路'],
    ]},
  ]},
  medium:{name:'进阶 · 听短句',kind:'phrase',stations:[
    {name:'月台广播',sounds:['ʃ','tʃ'],tip:'/ʃ/ 是连续摩擦音；/tʃ/ 先阻住气流，再放开。',pairs:[
      ['ship','chip','船','薯片'],['share','chair','分享','椅子'],['shop','chop','商店','切'],
    ]},
    {name:'校报广播',sounds:['v','w'],tip:'/v/ 时上齿轻碰下唇，有摩擦声；/w/ 则嘴唇收圆，不碰上齿。',pairs:[
      ['vest','west','背心','西方'],['vine','wine','藤蔓','葡萄酒'],['vet','wet','兽医','湿的'],
    ]},
    {name:'操场广播',sounds:['n','ŋ'],tip:'词尾 /n/ 用舌尖抵住上齿龈；/ŋ/ 则用舌背抵住软腭。',pairs:[
      ['sin','sing','过错','唱歌'],['win','wing','获胜','翅膀'],['ran','rang','跑（过去式）','鸣响（过去式）'],
    ]},
  ]},
  hard:{name:'挑战 · 听先后',kind:'order',stations:[
    {name:'夜航频道',sounds:['s','θ'],tip:'/s/ 像嘶嘶声，舌尖接近齿龈；/θ/ 舌尖轻触上齿或在上下齿之间。',pairs:[
      ['sink','think','下沉','思考'],['sick','thick','生病的','厚的'],['mouse','mouth','老鼠','嘴巴'],
    ]},
    {name:'岸边频道',sounds:['p','b'],tip:'比较起始音：英语 /p/ 在这些词的开头有明显送气，/b/ 送气较弱。',pairs:[
      ['pack','back','打包','背部'],['pear','bear','梨','熊'],['pie','bye','馅饼','再见'],
    ]},
    {name:'山谷频道',sounds:['ɛ','ɪ'],tip:'/ɛ/ 比 /ɪ/ 张口更大、舌位更低。对比时听元音音色，不单靠声音长短。',pairs:[
      ['pen','pin','笔','别针'],['bell','bill','铃','账单'],['set','sit','放置','坐'],
    ]},
  ]},
};

export function listeningSignal(pair,kind,answer) {
  const word = pair[answer];
  return kind === 'order' ? [word,pair[1 - answer]] :
    kind === 'phrase' ? ['The code word is ' + word + '.'] : [word];
}

export function stationSignals(station,random = Math.random) {
  const signals = station.pairs.map(pair => ({pair,answer:Number(random() >= .5)}));
  for (let i = signals.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [signals[i],signals[j]] = [signals[j],signals[i]];
  }
  return signals;
}
