import {defineGrade} from './builder.js';
import {mathBank} from './math.js';

export default defineGrade(6,{
  chinese:[
    ["小说人物","选择适合辨认的描写类型","她低头把皮球捡起来|动作描写;“你先进去吧！”他喊|语言描写;他心想，今天一定要找到它|心理描写;远处的天空压着一片黑云|环境描写","选对应的描写例子"],
  ],
  word:[
    ["日常交流","选中文意思","museum|博物馆;library|图书馆;subway|地铁;postcard|明信片;scientist|科学家;police officer|警察;pilot|飞行员;factory|工厂","选对应英文"],
    ["Healthy life","选中文意思","fitness|身体健康;balanced diet|均衡饮食;habit|习惯;energy|能量;rest|休息;fresh air|新鲜空气","选对应的英文表达"],
    ["Managing money well","选中文意思","budget|预算;save money|存钱;spend money|花钱;pocket money|零用钱;cost|价钱;afford|买得起","选对应的英文表达"],
    ["Exploring space","选中文意思","planet|行星;moon|月球;astronaut|航天员;rocket|火箭;solar system|太阳系;space station|空间站","选对应的英文表达"],
    ["Energy, nature and us","选中文意思","electricity|电;energy source|能源;sunlight|阳光;wind power|风能;pollution|污染;recycle|回收利用","选对应的英文表达"],
    ["Last weekend","选中文意思","went hiking|去远足了;read a story|读了一个故事;played chess|下了棋;cooked dinner|做了晚餐;washed clothes|洗了衣服;visited a park|游览了一个公园","选对应的英文表达"],
  ],
  civics:[
    ["公民和法律","选对应的行为或观念","过马路遇红灯|在安全线外等候;网上看见陌生人的隐私|不转发;社区有人法律权利受侵害|向可信机构寻求帮助;发现公共设备破损|告知工作人员",""],
  ],
  science:[
    ["能量与运动","选对应能量变化","手摇发电机带动小灯|机械能转化为电能;太阳能电池板给设备供电|光能转化为电能;电热水壶加热水|电能转化为内能;电动风扇运转|电能转化为机械能","选对应例子"],
  ],
  music:[
    ["音乐表现","选符合说明的演奏形式","小提琴一个人演奏主旋律|小提琴独奏;一台钢琴上两人同时演奏|钢琴四手联弹;两人唱不同声部|二重唱;许多人分声部一起唱|合唱","选对应说明"],
  ],
  art:[
    ["平面设计","选对应设计原则","海报主题字大小与次要信息区别明显|主次分明;上下左右形成镜像排列|对称;图形按规律重复出现|节奏;颜色明暗差异很明显|对比","选最符合的做法"],
  ],
  pe:[
    ["合作球类","选择主要运动技能","篮球用双手从胸前送给队友|胸前传球;排球用前臂击球|正面双手垫球;足球将脚内侧朝向接球队友踢球|脚内侧传球;乒乓球把球抛起后击入对方球台|发球","选对应描述"],
  ],
},{math:mathBank(6)});
