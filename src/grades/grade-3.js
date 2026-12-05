import {defineGrade} from './builder.js';
import {mathBank} from './math.js';

export default defineGrade(3,{
  chinese:[
    ["童话与观察","找对应的词","形容说话接连不断|滔滔不绝;形容十分安静|鸦雀无声;行动前犹豫不定|拿不定主意;仔细观看事物|观察","选这个词的意思"],
  ],
  word:[
    ["Our animal friends","选中文意思","cat|猫;dog|狗;fish|鱼;bird|鸟;rabbit|兔子;duck|鸭;bear|熊;monkey|猴子","选对应的英文单词"],
    ["Useful numbers","选对应数字","one|一;two|二;three|三;four|四;five|五;six|六;seven|七;eight|八;nine|九;ten|十","选对应的英语单词"],
    ["Different families","选中文意思","mother|母亲;father|父亲;sister|姐妹;brother|兄弟;grandmother|祖母;grandfather|祖父","选对应的英文单词"],
    ["Making friends","选中文意思","hello|你好;goodbye|再见;name|名字;friend|朋友;listen|听;say|说","选对应的英文表达"],
    ["Plants around us","选中文意思","tree|树;flower|花;grass|草;leaf|叶子;seed|种子;root|根","选对应的英文表达"],
    ["The colourful world","选中文意思","red|红色;blue|蓝色;green|绿色;yellow|黄色;orange|橙色;purple|紫色;white|白色;black|黑色","选对应的英文表达"],
    ["Tools and senses for learning","选中文意思","pencil|铅笔;book|书;ruler|尺子;ear|耳朵;eye|眼睛;hand|手","选对应的英文表达"],
    ["Healthy food","选中文意思","milk|牛奶;egg|鸡蛋;apple|苹果;rice|米饭;bread|面包;water|水","选对应的英文表达"],
  ],
  science:[
    ["消化与呼吸","选对应的部位","咀嚼食物|牙齿;吸收大部分营养|小肠;交换氧气和二氧化碳|肺;把食物从口送到胃|食管","选对应的功能"],
  ],
  civics:[
    ["做学习的主人","选择合适做法","不懂一道题|先找出卡住的步骤;课前准备|把书和文具备好;开始读课文|先看标题猜内容;小组观点不同|听完对方再解释自己",""],
  ],
  music:[
    ["谢谢您，亲爱的老师","选对应的音乐术语","歌声和伴奏速度保持一致|合拍;一人独立演唱|独唱;全班同唱主旋律|齐唱;两组轮流接着唱|对唱","选这个术语的意思"],
  ],
  art:[
    ["陶器世界","按怎么做选方法","搓成长条后一圈圈盘起|泥条盘筑;按平泥团再切出轮廓|泥板成型;用手直接把泥团捏成形|手捏成型;借助旋转的辘轳成形|拉坯","选这种方法怎样做"],
  ],
  pe:[
    ["中华武术","选对应动作","一腿弯曲向前，后腿蹬直|弓步;双脚左右开立屈膝下蹲|马步;紧握手指|握拳;从腰间把拳向前打出|冲拳","选对应描述"],
  ],
  reader:[
    ["小学低年级读本·扣好人生第一粒扣子","选最符合情境的行为","负责值日|按约定把教室打扫干净;同伴意见不同|耐心听再说明理由;发现有人乱扔垃圾|礼貌提醒对方;参加升旗仪式|保持庄重并按指令站立",""],
  ],
},{math:mathBank(3)});
