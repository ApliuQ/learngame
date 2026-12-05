import {defineGrade} from './builder.js';
import {mathBank} from './math.js';

export default defineGrade(4,{
  chinese:[
    ["写景与观察","选对应修辞","小草向我点头|拟人;风筝像空中游动的鱼|比喻;楼顶高得快摸到云彩了|夸张;黄的是花，绿的是叶，红的是果|排比","选使用这种修辞的例子"],
  ],
  word:[
    ["The weather and us","选中文意思","sunny|晴朗的;rainy|下雨的;cloudy|多云的;windy|有风的;snowy|下雪的;warm|温暖的;cool|凉爽的;hot|炎热的","选对应英文"],
    ["Farms and us","选中文意思","horse|马;cow|奶牛;sheep|羊;hen|母鸡;tomato|番茄;carrot|胡萝卜;potato|马铃薯;bean|豆","选对应英文"],
    ["Helping at home","选中文意思","clean the floor|清洁地面;wash the dishes|洗碗;make the bed|整理床铺;take out the rubbish|倒垃圾;fold the clothes|叠衣服;water the plants|给植物浇水","选对应的英文表达"],
    ["Places we live in","选中文意思","kitchen|厨房;bedroom|卧室;bathroom|浴室;living room|客厅;garden|花园;door|门","选对应的英文表达"],
    ["Going shopping","选中文意思","price|价格;cheap|便宜的;expensive|昂贵的;size|尺码;cash|现金;change|找零","选对应的英文表达"],
    ["Time for school","选中文意思","classroom|教室;playground|操场;homework|家庭作业;lesson|一节课;clock|时钟;break|课间休息","选对应的英文表达"],
  ],
  civics:[
    ["做文明的消费者","选合适做法","买食品前|查看保质期;付款后|保存购物凭证;商品有缺陷|按规则联系商家;面对广告推荐|比对信息后再选择",""],
  ],
  science:[
    ["声音","选对应现象或量","物体来回运动并发声|振动;描述声音的高低|音调;描述听到的强弱|响度;敲鼓和吹笛易于区分|音色","选符合这个概念的说明"],
  ],
  music:[
    ["民歌与地方戏曲","选与作品相符的类别","凤阳花鼓|安徽民间歌舞;女驸马|黄梅戏;刘三姐的山歌对唱|广西民歌;茉莉花的江苏版本|江苏民歌","选该类别的例子"],
  ],
  art:[
    ["水墨动物","选择对应技法","墨色由浅染到深|渲染;用线条描出动物轮廓|勾勒;水少墨浓留下不均匀的白痕|飞白;将湿笔上两种墨色互相晕开|破墨","选这种技法的效果"],
  ],
  pe:[
    ["速度与平衡","选择适合练习的活动","快速通过短直线|短跑;脚尖脚跟沿线连续移动|走平衡线;两脚连续越过低障碍|双脚跳;同伴传球和协作用跑位接应|传接球游戏","选对应的练习目标"],
  ],
},{math:mathBank(4)});
