const node = (id,name,kind,foods = []) => ({id,name,kind,foods});
const producer = (id,name) => node(id,name,'生产者');
const eater = (id,name,...foods) => node(id,name,'消费者',foods);

export const foodWebLevels = {
  easy:{name:'入门 · 接成一条链',sites:[
    {name:'草地午餐',lesson:'草用光能制造有机物；蝗虫吃草，食虫鸟吃蝗虫。从食物画向取食者。',
      nodes:[producer('grass','草'),eater('hopper','食草蝗虫','grass'),eater('bird','食虫鸟','hopper')]},
    {name:'池塘一餐',lesson:'有些淡水浮游藻类可被水蚤滤食；以浮游动物为食的小鱼也会吃水蚤。',
      nodes:[producer('algae','浮游藻类'),eater('flea','水蚤','algae'),eater('fish','食浮游动物的小鱼','flea')]},
    {name:'稻田巡查',lesson:'稻飞虱吸食水稻汁液，部分稻田捕食性蜘蛛会捕食稻飞虱。',
      nodes:[producer('rice','水稻'),eater('hopper','稻飞虱','rice'),eater('spider','稻田捕食性蜘蛛','hopper')]},
  ]},
  medium:{name:'进阶 · 交织成网',sites:[
    {name:'草地双分支',lesson:'草的不同部位能供不同消费者利用。给食虫鸟接上两种猎物。',
      double:'bird',nodes:[producer('grass','草'),eater('hopper','食草蝗虫','grass'),eater('cricket','取食草籽的蟋蟀','grass'),
        eater('bird','食虫鸟','hopper','cricket')]},
    {name:'稻田捕虫网',lesson:'一份水稻支持两个取食分支；这里的蜘蛛会捕食两种小型昆虫。',
      double:'spider',nodes:[producer('rice','水稻'),eater('hopper','稻飞虱','rice'),eater('leaf','稻叶蝉','rice'),
        eater('spider','稻田捕食性蜘蛛','hopper','leaf')]},
    {name:'池塘交汇处',lesson:'记住：这里的箭头表示能量流向，不表示猎物追逐捕食者。',
      double:'fish',nodes:[producer('algae','浮游藻类'),producer('weed','水草'),
        eater('flea','水蚤','algae'),eater('larva','食水草的昆虫幼虫','weed'),eater('fish','食小动物的鱼','flea','larva')]},
  ]},
  hard:{name:'挑战 · 食物中断实验',sites:[
    {name:'草地种子告急',lesson:'先让每个消费者都有食物路径，再撤去草籽。找出能在不靠草籽的情况下支持猫头鹰的路径。',
      remove:'seed',protect:'owl',nodes:[producer('seed','结籽的草'),producer('herbs','结籽的其他草本'),
        eater('mouse','取食草籽的鼠','seed'),eater('vole','取食草本种子的鼠','herbs'),eater('owl','捕鼠猫头鹰','mouse','vole')]},
    {name:'池塘藻类减少',lesson:'试验把浮游藻类视作暂时不可用；寻找来自另一种生产者的路径。',
      remove:'algae',protect:'fish',nodes:[producer('algae','浮游藻类'),producer('weed','水草'),eater('flea','水蚤','algae'),
        eater('larva','食水草的昆虫幼虫','weed'),eater('fish','食小动物的鱼','flea','larva')]},
    {name:'田埂草带收割',lesson:'撤去田埂草后，试试看水稻一侧能否给食虫鸟保留一条食物路径。',
      remove:'grass',protect:'bird',nodes:[producer('rice','水稻'),producer('grass','田埂草'),eater('hopper','食草蝗虫','grass'),
        eater('leaf','稻叶蝉','rice'),eater('spider','捕食性蜘蛛','leaf'),eater('bird','小型食虫鸟','hopper','spider')]},
  ]},
};
