import {defineGrade} from './builder.js';
import {mathBank} from './math.js';

export default defineGrade(5,{
  chinese:[
    ["民间故事","选最合适的方法","快速复述完整故事|按事件顺序说出主要情节;突出人物特点|抓住典型言行;交代故事从哪里开始|交代时间地点和人物;让口头讲述更生动|在不改变主要情节时补充细节",""],
  ],
  word:[
    ["Keeping Healthy","选中文意思","exercise|锻炼;healthy|健康的;vegetable|蔬菜;tooth|牙齿;doctor|医生;hospital|医院;breakfast|早餐;sleep|睡眠","选对应英文"],
    ["Different friends","选中文意思","helpful|乐于助人的;polite|有礼貌的;quiet|安静的;clever|聪明的;brave|勇敢的;patient|有耐心的","选对应的英文表达"],
    ["My feelings","选中文意思","happy|高兴的;sad|伤心的;worried|担心的;angry|生气的;excited|兴奋的;proud|自豪的","选对应的英文表达"],
    ["Our community","选中文意思","community|社区;library|图书馆;hospital|医院;post office|邮局;fire station|消防站;market|市场","选对应的英文表达"],
    ["Making a travel plan","选中文意思","ticket|车票;hotel|旅馆;luggage|行李;schedule|日程表;map|地图;suitcase|手提箱","选对应的英文表达"],
    ["Food we eat","选中文意思","noodles|面条;dumplings|饺子;soup|汤;chicken|鸡肉;tofu|豆腐;tea|茶","选对应的英文表达"],
  ],
  civics:[
    ["我们神圣的国土","选和描述对应的地理名称","我国首都|北京;我国面积最大的岛|台湾岛;我国陆地面积最大的省级行政区|新疆维吾尔自治区;我国长江入海相接的海域|东海","选对应说明"],
  ],
  science:[
    ["光","选择对应现象","镜面反回入射光|反射;筷子斜插入水中看起来弯折|折射;不透明物体挡住光形成暗区|影子;白光经三棱镜分出色带|色散","选符合这个现象的例子"],
  ],
  music:[
    ["速度与力度","选择正确的简谱表情术语","轻柔较弱|p;力度较强|f;声音逐渐变响|渐强;声音逐渐变轻|渐弱","选术语的意思"],
  ],
  art:[
    ["色彩练习","选用最贴切的术语","同一种红色分别加不同量的白|明度变化;红色与绿色相互衬托|补色对比;用橙、红等色营造温暖感|暖色;以蓝、青等色营造清凉感|冷色","选符合这名词的例子"],
  ],
  pe:[
    ["体能与运动","选择主要训练能力","持续匀速慢跑|耐力;短时间全速冲刺|速度;摆臂与跨步配合练习|协调性;适度拉伸大腿后侧|柔韧性","选一个适合该能力的练习"],
  ],
  reader:[
    ["小学高年级读本·成长与责任","选最符合情境的做法","组织班级劳动|提前分工并互相协助;了解家乡的变化|访谈居民并核实资料;参与公共讨论|说明依据并尊重意见;照顾社区公共设施|遵守规则并提醒同伴",""],
  ],
},{math:mathBank(5)});
