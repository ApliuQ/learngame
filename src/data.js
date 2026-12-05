const lists = [
  ['animals','动物','小学','cat:猫:🐈|dog:狗:🐕|bird:鸟:🐦|fish:鱼:🐟|horse:马:🐎|sheep:羊:🐑|cow:牛:🐄|pig:猪:🐖|duck:鸭:🦆|rabbit:兔子:🐇|monkey:猴子:🐒|tiger:老虎:🐅|lion:狮子:🦁|elephant:大象:🐘|bear:熊:🐻|snake:蛇:🐍'],
  ['colors-numbers','颜色和数字','小学','red:红色:🔴|blue:蓝色:🔵|green:绿色:🟢|yellow:黄色:🟡|black:黑色:⚫|white:白色:⚪|orange:橙色:🟠|purple:紫色:🟣|pink:粉色:🩷|one:一:1️⃣|two:二:2️⃣|three:三:3️⃣|four:四:4️⃣|five:五:5️⃣|ten:十:🔟|hundred:一百:💯'],
  ['food','水果和食物','小学','apple:苹果:🍎|banana:香蕉:🍌|grape:葡萄:🍇|watermelon:西瓜:🍉|pear:梨:🍐|peach:桃子:🍑|orange:橙子:🍊|rice:米饭:🍚|bread:面包:🍞|milk:牛奶:🥛|egg:鸡蛋:🥚|chicken:鸡肉:🍗|noodle:面条:🍜|cake:蛋糕:🍰|water:水:💧|juice:果汁:🧃'],
  ['school','学校和文具','小学','school:学校:🏫|teacher:教师:🧑‍🏫|student:学生:🧑‍🎓|classroom:教室:|book:书:📕|pencil:铅笔:✏️|pen:钢笔:🖋️|eraser:橡皮:|ruler:尺子:📏|bag:书包:🎒|desk:课桌:|chair:椅子:🪑|paper:纸:📄|notebook:笔记本:📓|dictionary:词典:📚|blackboard:黑板:'],
  ['body-family','身体和家人','小学','father:爸爸:👨|mother:妈妈:👩|brother:兄弟:👦|sister:姐妹:👧|grandfather:爷爷:👴|grandmother:奶奶:👵|head:头:|eye:眼睛:👁️|ear:耳朵:👂|nose:鼻子:👃|mouth:嘴巴:👄|hand:手:✋|foot:脚:🦶|arm:胳膊:💪|leg:腿:🦵'],
  ['nature','大自然','小学','sun:太阳:☀️|moon:月亮:🌙|star:星星:⭐|tree:树:🌳|flower:花:🌼|cloud:云:☁️|rain:雨:🌧️|snow:雪:❄️|rainbow:彩虹:🌈|mountain:山:⛰️|river:河流:|sea:大海:🌊|grass:草:🌱|leaf:叶子:🍃|fire:火:🔥|stone:石头:🪨'],
  ['adverbs','频率副词和日常','初中','always:总是|usually:通常|often:经常|sometimes:有时|seldom:很少|hardly ever:几乎从不|never:从不|ever:曾经|once:一次|twice:两次|daily:每日|already:已经|early:早|late:晚|finally:最终|soon:很快'],
  ['phrasal','常用动词短语','初中','get up:起床|wake up:醒来|look after:照顾|look for:寻找|turn on:打开|turn off:关掉|pick up:捡起|put on:穿上|take off:脱下|give up:放弃|find out:查明|run out of:用完|take care of:照料|come back:回来|grow up:长大|sit down:坐下'],
  ['adjectives','常用形容词','初中','happy:高兴的|sad:伤心的|easy:容易的|difficult:困难的|kind:友善的|brave:勇敢的|careful:仔细的|quiet:安静的|noisy:吵闹的|strong:强壮的|weak:虚弱的|excited:兴奋的|tired:疲惫的|important:重要的|hungry:饥饿的|thirsty:口渴的'],
];

export const builtins = lists.map(([id,name,grade,content]) => ({
  id:'builtin-' + id, name, grade, unit:'示例词表', builtin:true, createdAt:0, updatedAt:0,
  words:content.split('|').map(line => {
    const [en,zh] = line.split(':');
    return {en,zh,...(line === 'orange:橙色:🟠' ? {pic:'color-orange'} : {})};
  }),
}));
const pictures = new Map(lists.flatMap(([, , ,content]) => content.split('|').flatMap(line => {
  const [en,zh,icon] = line.split(':');
  return icon ? [[zh === '橙色' ? 'color-orange' : en, icon]] : [];
})));
export const pictogram = word => pictures.get(word.pic || word.en.trim().toLowerCase()) || '';

const teams = [
  ['烈焰学院','#ff745b','焰:🔥|小椒:🌶️|花火:🎆|赤狐:🦊|凤羽:🪭|赤龙:🐲|星舰:🚀|灌篮:🏀|锻星:🔨|提灯:🏮'],
  ['冰霜学院','#6fdfff','雪球:⛄|冰舞:⛸️|泡泡:🫧|企鹅:🐧|水花:💦|霜:❄️|海浪:🌊|冰锋:🏒|甜筒:🍦|潜星:🤿'],
  ['雷霆学院','#ffd961','电音:🎸|快闪:🏃|雷鼓:🥁|流星:☄️|羽翼:🏸|阿雷:⚡|滑板:🛹|火花:💡|远飞:🛸|云雀:🪁'],
  ['钢铁学院','#b9acff','机甲:🤖|齿轮:⚙️|磁星:🧲|路标:🚧|疾驰:🚂|熔钢:🦾|巨岩:🗿|棱镜:💎|砖砖:🧱|装甲:🛡️'],
  ['森林学院','#83e7aa','橡果:🌰|春花:🌸|蜜糖:🐝|风笛:🪈|青苗:🌱|青叶:🍃|岩熊:🐻|松果:🌲|风兔:🐇|蘑菇:🍄'],
];
export const academies = teams.map(([label]) => label);
export const heroes = teams.flatMap(([academy,color,entries], group) =>
  entries.split('|').map((entry, i) => {
    const [name,icon] = entry.split(':');
    return {id:group * 10 + i, name, icon, academy, color};
  }));
export const rewardHeroes = [['星猫','🐱',20],['月兔','🌙',50],['云龙','🐉',100],['星航员','🧑‍🚀',200]]
  .map(([name,icon,cost],i) => ({id:50 + i,name,icon,cost,academy:'星光学院',color:'#ffd88b'}));
export const difficulties = [
  ['xuezha','学渣','答得慢，错一半',.45,3500,6000,800],
  ['xuedi','学弟','偶尔蒙对',.60,2800,5000,650],
  ['tongzhuo','同桌','和你差不多',.72,2200,4000,520],
  ['kedaibiao','课代表','很少出错',.85,1600,3000,400],
  ['xueba','学霸','又快又准',.95,1200,2200,280],
].map(([id,name,description,accuracy,minMs,maxMs,superDelayMs]) => ({id,name,description,accuracy,minMs,maxMs,superDelayMs}));
export const defaultConfig = {maxHp:2000,timePerQuestion:10,questionLimit:0,roundSeconds:0,mode:'picture',speakInBattle:false,
  damageLadder:[100,150,220],wrongHeal:100,shields:1,superCharge:3,superDamage:300,feedbackMs:650,retryWrong:true};
export const modeLabels = {picture:'看图',en2zh:'看英文选中文',zh2en:'看中文选英文',mixed:'混合'};
export const grades = ['小学','初中','高中','其他'];
