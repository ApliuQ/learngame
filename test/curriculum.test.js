import assert from 'node:assert/strict';
import test from 'node:test';
import {gradeStages, gradeSubjects, loadCurriculum, loadGrade} from '../src/curriculum.js';
import {Battle} from '../src/engine.js';
import {SideGame, games} from '../src/games.js';
import {questionKey} from '../src/practice.js';
import {getProgress, getRecords, getWrongBook, recordSolo} from '../src/storage.js';

test('12 个年级的每个学科都有可答题库，并兼容所有玩法',async () => {
  assert.deepEqual(gradeStages.flatMap(([,entries]) => entries),Array.from({length:12},(_,i) => i + 1));
  for (const [grade,subjects] of Object.entries(gradeSubjects)) {
    const pack = await loadGrade(grade);
    assert.deepEqual(Object.keys(pack).sort(),[...subjects].sort(),grade);
    for (const subject of subjects) {
      const {items,units} = pack[subject];
      assert.ok(items.length >= 100,grade + '.' + subject + ' 只有 ' + items.length + ' 题');
      const unitCounts = new Map();
      for (const item of items) unitCounts.set(item.topic,(unitCounts.get(item.topic) || 0) + 1);
      for (const unit of units) assert.ok(unitCounts.get(unit) >= 12,grade + '.' + subject + ' ' + unit);
      assert.equal(new Set(items.map(questionKey)).size,items.length,grade + '.' + subject);
      for (const item of items) {
        assert.ok(units.includes(item.topic));
        if (item.kind !== 'subject') continue;
        assert.equal(new Set(item.options).size,4,item.prompt);
        assert.ok(item.options.includes(item.answer),item.prompt);
      }
      const selected = await loadCurriculum(grade,subject,50);
      for (const mode of Object.keys(games)) {
        const config = {curriculum:true,mathFormat:'choice'};
        const engine = mode === 'arena' ? new Battle(selected.items,config) : new SideGame(selected.items,config,null,mode);
        engine.start(0);
        assert.equal(engine.players[0].question.options.length,4);
        assert.equal(engine.answer(0,engine.players[0].question.answer,100).type,'correct');
      }
    }
  }
  assert.equal(gradeSubjects[1].includes('word'),false);
  assert.equal(gradeSubjects[2].includes('word'),false);
  assert.equal(gradeSubjects[3].includes('word'),true);
  await assert.rejects(loadCurriculum(2,'word'),/学科/);
});

test('显式选单元时不混入其他单元，包括二年级数学闯关',async () => {
  const {items,units} = await loadCurriculum(2,'math',1,'表内除法');
  assert.deepEqual(units,['表内除法']);
  assert.equal(items.length,81);
  assert.ok(items.every(item => item.operation === '÷'));
  await assert.rejects(loadCurriculum(2,'math',undefined,'不存在的单元'),/单元不存在/);
});

test('抽检后的消费情境、古诗、地理和法律题保留准确答案及解析',async () => {
  for (const [grade,subject,prompt,answer,reason] of [
    [4,'civics','包装标明的保质期','查看生产日期和保质期','生产日期'],
    [4,'chinese','洛阳亲友如相问','亲友所在的洛阳','不是这次送别的地点'],
    [8,'geography','岷江等河流冲积','成都平原','冲积'],
    [8,'civics','就国家机关工作人员的履职问题','依法行使监督权','第四十一条'],
    [11,'chinese','其文“约”，其辞微','简约','文辞简练'],
    [11,'politics','与愿担任监护人的人协商','意定监护','第三十三条'],
  ]) {
    const {items} = await loadCurriculum(grade,subject);
    const item = items.find(q => q.prompt.includes(prompt) && q.answer === answer);
    assert.ok(item?.explanation?.includes(reason),prompt);
  }
});

test('二年级数学保留两位数加减并在后段加入表内乘除',async () => {
  const early = await loadCurriculum(2,'math',1);
  const middle = await loadCurriculum(2,'math',11);
  const later = await loadCurriculum(2,'math',31);
  const regroup = ({operation,terms:[a,b]}) => operation === '+' ? a % 10 + b % 10 >= 10 : a % 10 < b % 10;
  assert.ok(early.items.every(item => item.terms.every(n => n >= 10 && n <= 99) && !regroup(item)));
  assert.ok(middle.items.every(regroup));
  assert.deepEqual(new Set(later.items.map(item => item.operation)),new Set(['+','−','×','÷']));
});

test('一年级语文包含按识字课文组织的拼音和汉字结构练习',async () => {
  const {units,items} = await loadCurriculum(1,'chinese');
  assert.ok(items.length >= 100);
  for (const unit of ['金木水火土','口耳目手足','日月山川','四季','日月明'])
    assert.ok(units.includes(unit),unit);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  const compose = items.find(item => item.prompt.endsWith('左边日，右边月'));
  assert.equal(compose.answer,'明');
});

test('一年级道德与法治、科学与美术包含至少百题，按教材主题组织',async () => {
  const samples = [
    ['civics','平平安安回家来','过街指示灯为红色','留在人行道上等待通行信号'],
    ['science','我们的感觉器官','闻切开的橙子有什么气味','鼻子'],
    ['art','生肖大家庭','没有四肢，身体细长','蛇'],
  ];
  for (const [subject,topic,clue,answer] of samples) {
    const {items,units} = await loadCurriculum(1,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt.endsWith('：' + clue))?.answer,answer);
  }
});

test('低年级音乐和体育题库包含至少百题，覆盖乐理、技能和规则',async () => {
  const samples = [
    [1,'music','节奏密码·音符与休止符','简谱里写着数字 0','休止'],
    [1,'pe','跳跃与落地','脚落到垫上时膝盖自然弯曲','屈膝缓冲'],
    [2,'pe','初识奥运','奥林匹克旗的主要图案','五个互相套连的环'],
  ];
  for (const [grade,subject,topic,clue,answer] of samples) {
    const {items,units} = await loadCurriculum(grade,subject);
    assert.ok(items.length >= 100,grade + '.' + subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt.endsWith('：' + clue))?.answer,answer);
  }
});

test('三年级补编题库各有至少百题，覆盖本年级核心主题',async () => {
  const samples = [
    ['chinese','标点与对话','“你准备好了吗”的句末','问号'],
    ['science','有趣的磁铁','条形磁铁的两个北极相互靠近后分开','同名磁极相斥'],
    ['civics','安全记心上','发现户外积水旁有破损电线','离开积水和电线，告诉成人来处理'],
    ['music','音程的半音距离','C 到同组的降 E','三个半音'],
    ['art','定格动画','让橡皮泥人物在画面里向前走','每移动一小步就拍一张照片'],
    ['pe','选择新鲜卫生的食物','想查包装食品是否超过保质期','核对包装上的日期和保质期'],
    ['reader','光荣的少先队','系在少先队员颈前的三角形标志','红领巾'],
  ];
  for (const [subject,topic,clue,answer] of samples) {
    const {items,units} = await loadCurriculum(3,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt.endsWith('：' + clue))?.answer,answer);
  }
});

test('四年级科学有至少百题，覆盖天气观测等教材主题',async () => {
  const {items,units} = await loadCurriculum(4,'science');
  assert.ok(items.length >= 100);
  assert.ok(units.includes('种子的萌发'));
  assert.equal(items.find(item => item.topic === '天气与气候' &&
    item.prompt.endsWith('：想记录一次降雨的总量'))?.answer,'用放在开阔平坦处的雨量器记录');
});

test('四年级语文有至少百题，覆盖转述与习作等教材主题',async () => {
  const {items,units} = await loadCurriculum(4,'chinese');
  assert.ok(items.length >= 100);
  assert.ok(units.includes('习作·我的动物朋友'));
  assert.equal(items.find(item => item.topic === '口语交际·转述' && item.prompt ===
    '选能把原话的信息完整传达给听话人的说法：班长对小禾说：“今天的值日换到午饭后。”小禾转告另一位值日生')?.answer,
    '班长说，今天的值日改到午饭后。');
});

test('四年级道德与法治有至少百题，覆盖班集体和自我保护等主题',async () => {
  const {items,units} = await loadCurriculum(4,'civics');
  assert.ok(items.length >= 100);
  assert.ok(units.includes('自我保护，免受伤害'));
  assert.equal(items.find(item => item.topic === '选举班委会' && item.prompt ===
    '选能解决这一选举问题的办法：开票后有同学担心票数被算错')?.answer,
    '按公开约定当场唱票并复核票数');
});

test('四年级音乐有至少百题，覆盖民间音乐与读谱',async () => {
  const {items,units} = await loadCurriculum(4,'music');
  assert.ok(items.length >= 100);
  assert.ok(units.includes('江南水乡丝竹声'));
  assert.equal(items.find(item => item.topic === '音程度数' && item.prompt ===
    '把起止音和中间音都算在内，选两个音的度数：同组的 C 和 F')?.answer,'四度');
});

test('四年级美术和体育与健康各有至少百题，覆盖教材主题',async () => {
  const samples = [
    ['art','古代青铜艺术','选适合记录这个观察结果的词语：器物里面铸有可辨认的古代文字','铭文'],
    ['pe','奥林匹克圣火传友谊','选与线索相符的地点或名称：北京2022年冬奥会火炬的名称','飞扬'],
  ];
  for (const [subject,topic,prompt,answer] of samples) {
    const {items,units} = await loadCurriculum(4,subject);
    assert.ok(items.length >= 100,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt === prompt)?.answer,answer);
  }
});

test('五年级科学有至少百题，覆盖热传递和简单机械等主题',async () => {
  const {items,units} = await loadCurriculum(5,'science');
  assert.ok(items.length >= 100);
  assert.ok(units.includes('制作省力装置'));
  assert.equal(items.find(item => item.topic === '烧水中的热传递' && item.prompt ===
    '选最直接解释所述传热现象的原理：水在锅底受热后向上运动，较冷的水下沉')?.answer,
    '水通过流动产生热对流');
});

test('五年级语文有至少百题，覆盖说明文与人物描写等主题',async () => {
  const {items,units} = await loadCurriculum(5,'chinese');
  assert.ok(items.length >= 100);
  assert.ok(units.includes('汉字真有趣'));
  assert.equal(items.find(item => item.topic === '说明性文章' && item.prompt ===
    '选括号内主要使用的说明方法：松鼠的尾巴张开时（像一把毛茸茸的小伞）')?.answer,'打比方');
});

test('五年级道德与法治有至少百题，覆盖公共生活与历史主题',async () => {
  const {items,units} = await loadCurriculum(5,'civics');
  assert.ok(items.length >= 100);
  assert.ok(units.includes('改革开放展宏图'));
  assert.equal(items.find(item => item.topic === '我们的公共生活' && item.prompt ===
    '选能满足所述需要的公共设施：让视障人士通过脚下的触感辨认通行方向')?.answer,'盲道');
});

test('五年级音乐有至少百题，覆盖民间音乐与合奏等主题',async () => {
  const {items,units} = await loadCurriculum(5,'music');
  assert.ok(items.length >= 100);
  assert.ok(units.includes('岭南之声'));
  assert.equal(items.find(item => item.topic === '港澳之声' && item.prompt ===
    '根据演唱形式和伴奏选相应术语：两段演唱之间插入没有人声的器乐段落')?.answer,'间奏');
});

test('五年级美术有至少百题，覆盖印章、书籍和数字图像设计',async () => {
  const {items,units} = await loadCurriculum(5,'art');
  assert.ok(items.length >= 100);
  assert.ok(units.includes('学习制作立体书'));
  assert.equal(items.find(item => item.topic === '金石方寸间' && item.prompt ===
    '选印章术语与线索的正确对应：文字刻成凸起，盖印后字呈红色')?.answer,'朱文');
});

test('五年级体育与健康和学生读本各有至少百题，覆盖教材主题',async () => {
  const samples = [
    ['pe','中华传统健身方法','选与描述相符的传统体育活动：模仿虎、鹿、熊、猿、鸟的动作编成一套练习','五禽戏'],
    ['reader','做友谊的小使者','选能帮助两地同学相互了解的行动：对方分享了一个自己不了解的节日','请对方介绍节日的来历和家中怎样过节'],
  ];
  for (const [subject,topic,prompt,answer] of samples) {
    const {items,units} = await loadCurriculum(5,subject);
    assert.ok(items.length >= 100,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt === prompt)?.answer,answer);
  }
});

test('六年级科学有至少百题，覆盖栖息地与地表变化等主题',async () => {
  const {items,units} = await loadCurriculum(6,'science');
  assert.ok(items.length >= 100);
  assert.ok(units.includes('生物的栖息地'));
  assert.equal(items.find(item => item.topic === '流水对地表形态的影响' && item.prompt ===
    '选与场景相符的主要过程或结果：携带泥沙的水流进入较平静的湖泊，泥沙落到底部')?.answer,'泥沙沉积');
});

test('六年级语文有至少百题，涵盖小说阅读与梗概写作',async () => {
  const {items,units} = await loadCurriculum(6,'chinese');
  assert.ok(items.length >= 100);
  assert.ok(units.includes('口语交际·辩论'));
  assert.equal(items.find(item => item.topic === '习作·写作品梗概' && item.prompt ===
    '选最适合解决这一概括问题的方法：把同一追赶过程中的多个动作逐一抄了下来')?.answer,
    '用一句话概括追赶过程，保留结果');
});

test('六年级道德与法治有至少百题，覆盖国家机构和未成年人保护',async () => {
  const {items,units} = await loadCurriculum(6,'civics');
  assert.ok(items.length >= 100);
  assert.ok(units.includes('未成年人需特殊保护'));
  assert.equal(items.find(item => item.topic === '了解国家机构' && item.prompt ===
    '选依法承担这一职责的国家机关：依法审理案件，作出判决或裁定')?.answer,'人民法院');
});

test('六年级音乐有至少百题，覆盖听赏、配乐与演出',async () => {
  const {items,units} = await loadCurriculum(6,'music');
  assert.ok(items.length >= 100);
  assert.ok(units.includes('毕业音乐会'));
  assert.equal(items.find(item => item.topic === '舞蹈配乐工作坊' && item.prompt ===
    '选与舞蹈需要直接相符的配乐安排：整组舞者需要在同一时刻开始第一步')?.answer,
    '用清楚的预备拍提示开始');
});

test('六年级美术和体育与健康各有至少百题，覆盖教材主题',async () => {
  const samples = [
    ['art','影片筹拍','选能解决所述筹备问题的工具或办法：想在拍摄前画出每个镜头的大致构图','画分镜稿'],
    ['pe','公平竞争','选能维护公平的比赛做法：自己最后碰到球，裁判却误以为是对方触球出界','向裁判如实说明自己碰到了球'],
  ];
  for (const [subject,topic,prompt,answer] of samples) {
    const {items,units} = await loadCurriculum(6,subject);
    assert.ok(items.length >= 100,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt === prompt)?.answer,answer);
  }
});

test('七年级的补编题库各有至少百题，覆盖本年级核心主题',async () => {
  const samples = [
    ['history','秦汉统一国家','秦朝用于统一全国书写的规范字形','小篆'],
    ['geography','经纬网','经度为 0° 的经线','本初子午线'],
    ['biology','植物根、茎和叶','叶内制造的有机物运往其他部分的结构','筛管'],
    ['chinese','文言词语积累','“学而时习之”中的“时”','按时'],
    ['civics','正确认识自我','同一件事收到同学和老师不同的意见','听取双方的看法，再结合事实判断'],
    ['japanese','平假名与片假名','か','カ'],
    ['music','速度术语','渐慢','ritardando'],
    ['russian','在哪里与去哪里','Анна идёт (в школу).','去学校'],
    ['art','校园艺术节设计','让来到校园的观众从校门找到演出场地','布置导向标识'],
    ['pe','北京双奥','2008年承办游泳比赛，2022年改造后承办冰壶比赛','国家游泳中心（水立方）'],
  ];
  for (const [subject,topic,clue,answer] of samples) {
    const {items,units} = await loadCurriculum(7,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt.endsWith('：' + clue))?.answer,answer);
  }
});

test('八年级补编题库各有至少百题，覆盖本年级核心主题',async () => {
  const samples = [
    ['geography','中国的疆域','辽东半岛与山东半岛所围隔出的内海','渤海'],
    ['civics','权利和义务','完成国家规定年限的学校教育','接受义务教育的义务'],
    ['russian','运动与爱好','играть на гитаре','弹吉他'],
    ['history','近代不平等条约','第一次鸦片战争后签订，规定割香港岛给英国','《南京条约》'],
    ['biology','人体对外界环境的感知','耳中接收空气振动并随之振动的薄膜','鼓膜'],
    ['chinese','新闻阅读','正文开头用一两句交代事件的主要事实','导语'],
    ['music','走进歌剧','歌剧开幕前由乐队演奏的开场音乐','序曲'],
    ['art','中国园林艺术','把园墙外的远山纳入园内观景构图','借景'],
    ['pe','丰富多彩的中华传统体育','在规定距离外把箭投向壶口','投壶'],
    ['japanese','文化传承·汉字','書道','しょどう'],
    ['film','给运动插上数字翅膀','希望观众看清投掷物飞过的路径','在重放画面叠加轨迹线'],
    ['drama','打开剧本的钥匙','告诉演员某句说完后要慢慢坐下','舞台动作提示'],
    ['dance','沉浸时空','音乐速度不变，但想让最后一段的脚步比前面更密集','从每拍一步改成每拍两步'],
  ];
  for (const [subject,topic,clue,answer] of samples) {
    const {items,units} = await loadCurriculum(8,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt.endsWith('：' + clue))?.answer,answer);
  }
});

test('九年级语文有至少百题，覆盖诗歌、议论与小说',async () => {
  const {items,units} = await loadCurriculum(9,'chinese');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('学写小小说'));
  assert.equal(items.find(item => item.topic === '辨析论证' && item.prompt ===
    '选能指出该论证问题的分析：只因路灯更换后下了雨，就认定换灯导致降雨')?.answer,
    '不能仅按时间先后认定因果');
});

test('九年级道德与法治有至少百题，涵盖发展理念与国际合作',async () => {
  const {items,units} = await loadCurriculum(9,'civics');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('世界舞台上的中国'));
  assert.equal(items.find(item => item.topic === '实现高质量发展' && item.prompt ===
    '选材料最直接体现的新发展理念：园区改用循环水系统，减少用水和排污')?.answer,'绿色');
});

test('九年级历史有至少百题，覆盖多个时期的世界历史',async () => {
  const {items,units} = await loadCurriculum(9,'history');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('古代文明'));
  assert.equal(items.find(item => item.topic === '两次世界大战与国际秩序' && item.prompt ===
    '选与这一战后安排或国际行动相符的名称：1945年成立，以维护国际和平与安全为主要宗旨之一')?.answer,'联合国');
});

test('九年级音乐有至少百题，涵盖数字制作与戏曲品鉴',async () => {
  const {items,units} = await loadCurriculum(9,'music');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('音乐的数字化'));
  assert.equal(items.find(item => item.topic === '戏曲唱段听赏' && item.prompt ===
    '选戏曲唱段或剧目对应的剧种：《天仙配》选段《夫妻双双把家还》')?.answer,'黄梅戏');
});

test('九年级美术有至少百题，涵盖世界美术、动画和遗产保护',async () => {
  const {items,units} = await loadCurriculum(9,'art');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('保护世界遗产'));
  assert.equal(items.find(item => item.topic === '故宫建筑艺术' && item.prompt ===
    '选与所述宫殿布局或构造线索相符的术语：主要建筑依南北方向排列在一条共同的线上')?.answer,'中轴线布局');
});

test('九年级体育与健康有至少百题，覆盖锻炼计划与空气污染防护',async () => {
  const {items,units} = await loadCurriculum(9,'pe');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('锻炼计划与记录'));
  assert.equal(items.find(item => item.topic === '空气污染与防护' && item.prompt ===
    '选与所述空气状况对应的运动安排：想知道明天是否适合安排校外长跑')?.answer,
    '查看当地官方空气质量预报和运动防护提示');
});

test('九年级俄语有至少百题，覆盖媒体、习俗与实际交流',async () => {
  const {items,units} = await loadCurriculum(9,'russian');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('媒体与消息来源'));
  assert.equal(items.find(item => item.topic === '读懂通知' && item.prompt ===
    '选通知所传达的实际要求或变化：Вход только по билетам.')?.answer,'入场须凭票。');
});

test('九年级日语有至少百题，覆盖文化交流、环境与科技',async () => {
  const {items,units} = await loadCurriculum(9,'japanese');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('文化体验'));
  assert.equal(items.find(item => item.topic === '关注现实·用水调查' && item.prompt ===
    '选调查报告中的日语句子表达的信息：先月より水の使用量が減りました。')?.answer,
    '用水量比上个月减少了。');
});

test('九年级影视、戏剧和舞蹈各有至少百题并覆盖编创实践',async () => {
  const samples = [
    ['film','叙事蒙太奇','只拍出发时的校门和抵达后的山顶','省略途中过程，压缩叙事时间'],
    ['drama','协作的魅力','演员一说关键词灯光就需要变化，但每场念词速度不同','用该句台词而非固定秒数作为灯光提示'],
    ['dance','动作密码','把原来朝右的动作换成对称的左侧动作','左右镜像'],
  ];
  for (const [subject,topic,clue,answer] of samples) {
    const {items,units} = await loadCurriculum(9,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt.endsWith('：' + clue))?.answer,answer);
  }
});

test('初高中物理、化学题库包含多个计算主题与正确的数值和单位',async () => {
  for (const [subject,start] of [['physics',8],['chemistry',9]]) {
    for (let grade = start; grade <= 12; grade++) {
      const {units,items} = await loadCurriculum(grade,subject);
      assert.ok(units.length >= 4);
      assert.ok(items.length >= 100);
      assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
    }
  }
  const {items:physics} = await loadCurriculum(8,'physics');
  assert.equal(physics.find(item => item.id === 'physics:光现象:0').answer,'75 °');
  const {items:chemistry} = await loadCurriculum(11,'chemistry');
  assert.equal(chemistry.find(item => item.id === 'chemistry:水溶液中的离子反应与平衡:0').answer,'5 mL');
});

test('高一语文有至少百题，涵盖古文与整本书阅读',async () => {
  const {items,units} = await loadCurriculum(10,'chinese');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('红楼梦整本书阅读'));
  assert.equal(items.find(item => item.topic === '乡土中国' && item.prompt ===
    '选最能概括例子所体现的概念：社会关系像水面波纹，以个人为中心逐层推开')?.answer,'差序格局');
});

test('高一思想政治有至少百题，涵盖必修各册知识点',async () => {
  const {items,units} = await loadCurriculum(10,'politics');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  for (const topic of ['中国特色社会主义的发展','个人收入分配与社会保障','全面依法治国','探索认识的奥秘']) {
    assert.ok(units.includes(topic),topic);
  }
  assert.equal(items.find(item => item.topic === '全面依法治国' && item.prompt ===
    '选材料主要体现的法治要求：市场监管部门按法定权限和程序处理违法经营行为')?.answer,'严格执法');
});

test('高一历史有至少百题，涵盖中外历史纲要两册',async () => {
  const {items,units} = await loadCurriculum(10,'history');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('中华文明的起源与早期国家'));
  assert.equal(items.find(item => item.topic === '欧洲的思想解放运动' && item.prompt ===
    '选与材料对应的思想主张：孟德斯鸠主张不同权力应相互制约')?.answer,'权力分立');
});

test('高一地理有至少百题，涵盖自然地理和人文地理',async () => {
  const {items,units} = await loadCurriculum(10,'geography');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('城镇化'));
  assert.equal(items.find(item => item.topic === '水循环' && item.prompt ===
    '选与水移动过程对应的环节：盛行风把海洋上空的水汽带向内陆')?.answer,'水汽输送');
});

test('高一生物学有至少百题，覆盖分子与细胞及遗传与进化',async () => {
  const {items,units} = await loadCurriculum(10,'biology');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('孟德尔遗传规律'));
  assert.equal(items.find(item => item.topic === '物质进出细胞' && item.prompt ===
    '选该物质进出膜的方式：细胞膜上的钠钾泵消耗 ATP，将钠离子逆浓度梯度运出')?.answer,'主动运输');
});

test('高一通用技术有至少百题，涵盖技术与设计必修两册',async () => {
  const {items,units} = await loadCurriculum(10,'tech');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('人机关系'));
  assert.equal(items.find(item => item.topic === '控制与设计' && item.prompt ===
    '选与所述控制环节对应的元件或信号：浇水后再次测得湿度并将结果送回控制器')?.answer,'反馈信号');
});

test('高一美术和艺术各有至少百题，区分作品鉴赏与综合艺术',async () => {
  const samples = [
    ['art','中国古代绘画','长卷中可见汴河、虹桥和城中街市','《清明上河图》'],
    ['arts','艺术与科学的融合','两张略有差异的图像被分别送到双眼，观者形成深度感','双眼视差'],
  ];
  for (const [subject,topic,clue,answer] of samples) {
    const {items,units} = await loadCurriculum(10,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt.endsWith('：' + clue))?.answer,answer);
  }
});

test('高一体育与健康有至少百题，涵盖运动技能与安全',async () => {
  const {items,units} = await loadCurriculum(10,'pe');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('比赛战术的制订与运用'));
  assert.equal(items.find(item => item.topic === '运动强度的监测' && item.prompt ===
    '选符合所述监测需要的记录方法：想知道一次持续练习时是否还能说完整句子')?.answer,
    '在不影响安全的情况下进行交谈测试');
});

test('高一俄语和日语各有至少百题，练习语法和校园交流',async () => {
  const samples = [
    ['russian','句子成分','选加方括号成分在句中的作用：[Вчера] мы были в музее.','时间状语'],
    ['japanese','连体修饰','选与所给意思相符的日语短语：朋友借给我的书','友達が貸してくれた本'],
  ];
  for (const [subject,topic,prompt,answer] of samples) {
    const {items,units} = await loadCurriculum(10,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt === prompt)?.answer,answer);
  }
});

test('高二历史和地理各有至少百题，包含史料推断和自然地理解释',async () => {
  const samples = [
    ['history','交通与社会变迁','选最能支持这一交通史判断的资料：大运河对都城的粮食供应有实际作用','历年漕粮沿运河运输及抵达京师的记录'],
    ['geography','构造地貌的形成','选与示意图特征最相符的构造：断层之间的中间岩块相对两侧下降','地堑'],
  ];
  for (const [subject,topic,prompt,answer] of samples) {
    const {items,units} = await loadCurriculum(11,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt === prompt)?.answer,answer);
  }
});

test('高二语文和思想政治各有至少百题，覆盖选修课文和国际组织',async () => {
  const samples = [
    ['chinese','记述与见证','选与所给内容线索相符的篇目：鲁迅回忆柔石等左翼作家遇害','《为了忘却的记念》'],
    ['politics','国际组织','选与职能线索相符的国际组织：对全球公共卫生风险开展监测并提供技术指导','世界卫生组织'],
  ];
  for (const [subject,topic,prompt,answer] of samples) {
    const {items,units} = await loadCurriculum(11,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt === prompt)?.answer,answer);
  }
});

test('高二生物学和通用技术各有至少百题，涵盖稳态、生态和工程验证',async () => {
  const samples = [
    ['biology','内环境的稳态','选与所在位置或走向相符的液体：一部分组织液进入毛细淋巴管后形成','淋巴液'],
    ['tech','工程试验与测量','选对应该试验目标的测量办法：比较不同板厚对模型梁挠度的影响','保持材料、跨度和加载方式一致，只改变板厚'],
  ];
  for (const [subject,topic,prompt,answer] of samples) {
    const {items,units} = await loadCurriculum(11,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt === prompt)?.answer,answer);
  }
});

test('高二美术和艺术各有至少百题，涵盖绘画实践和跨学科创作',async () => {
  const samples = [
    ['art','绘画媒介','选最适合制作该效果的媒介或手法：需要保持薄涂的透明性，让白纸参与亮部表现','透明水彩'],
    ['arts','声音与空间','选与听觉现象直接对应的物理或工程概念：硬墙多次反射使大厅的声音停止后仍有延续','混响'],
  ];
  for (const [subject,topic,prompt,answer] of samples) {
    const {items,units} = await loadCurriculum(11,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt === prompt)?.answer,answer);
  }
});

test('高二体育与健康有至少百题，涵盖专项技能和练习评价',async () => {
  const {items,units} = await loadCurriculum(11,'pe');
  assert.ok(items.length >= 100);
  assert.equal(new Set(items.map(item => item.prompt)).size,items.length);
  assert.ok(units.includes('体操类运动'));
  assert.equal(items.find(item => item.topic === '专项练习评价' && item.prompt ===
    '选最适合记录所述进步的指标：篮球定点投篮的命中表现是否提高')?.answer,
    '相同距离和出手次数下的命中率');
});

test('高二俄语和日语各有至少百题，练习钟点和调查表达',async () => {
  const samples = [
    ['russian','钟点表示法','选与俄语口语对应的时间：половина восьмого утра','早上七点半'],
    ['japanese','报告小组调查结果','选与中文数据结论相符的日语：调查涵盖了三所学校。','三つの学校を対象に調査を行いました。'],
  ];
  for (const [subject,topic,prompt,answer] of samples) {
    const {items,units} = await loadCurriculum(11,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt === prompt)?.answer,answer);
  }
});

test('高三历史和地理各有至少百题，涵盖文化传播与资源环境安全',async () => {
  const samples = [
    ['history','欧洲文化的形成','选与文化贡献相符的人物：把几何学命题按定义、公理和证明组织起来','欧几里得'],
    ['geography','自然环境的服务功能','选该情境直接体现的生态系统服务类型：湿地暂时储存涨水，减弱下游洪峰','调节服务'],
  ];
  for (const [subject,topic,prompt,answer] of samples) {
    const {items,units} = await loadCurriculum(12,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt === prompt)?.answer,answer);
  }
});

test('高三语文和思想政治各有至少百题，涵盖文学阅读与逻辑推理',async () => {
  const samples = [
    ['chinese','茶馆','选与人物经历或身份相符的人物：维持裕泰茶馆经营的掌柜','王利发'],
    ['politics','掌握演绎推理方法','选按给出的条件一定能推出的结论：只有预约才可参观，小何可参观','小何已预约'],
  ];
  for (const [subject,topic,prompt,answer] of samples) {
    const {items,units} = await loadCurriculum(12,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt === prompt)?.answer,answer);
  }
});

test('高三生物和通用技术各有至少百题，涵盖食品发酵和电子控制',async () => {
  for (const [subject,topic,prompt,answer] of [
    ['biology','传统发酵食品','选与生物学情境相符的选项：使面团内出现气泡而膨松的微生物','面包酵母'],
    ['tech','开关与逻辑','选与控制情境相符的选项：两个开关都闭合才亮的串联指示灯','与逻辑'],
  ]) {
    const {items,units} = await loadCurriculum(12,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt === prompt)?.answer,answer);
  }
});

test('高三美术和艺术涵盖影像创作与舞台排演，各有至少百题',async () => {
  for (const [subject,topic,answer] of [
    ['art','镜头的衔接','动作匹配'],
    ['arts','戏剧表演','比较潜台词'],
  ]) {
    const {items,units} = await loadCurriculum(12,subject);
    assert.ok(items.length >= 100,subject);
    assert.equal(new Set(items.map(item => item.prompt)).size,items.length,subject);
    assert.ok(units.includes(topic));
    assert.ok(items.some(item => item.topic === topic && item.answer === answer));
  }
});

test('高三体育、俄语和日语涵盖赛事组织、复合句和海洋保护',async () => {
  for (const [subject,topic,clue,answer] of [
    ['pe','赛事组织','打平后有不同说法，裁判无法决定续赛方式','赛前公布并确认平局处理规则'],
    ['russian','带关联词的复合句','请告诉我最近的地铁站在哪里。','Скажите, где находится ближайшая станция метро.'],
    ['japanese','海洋保护','我们调查了海边捡到的垃圾种类。','海岸で拾ったごみの種類を調べました。'],
  ]) {
    const {items,units} = await loadCurriculum(12,subject);
    assert.ok(units.includes(topic));
    assert.equal(items.find(item => item.topic === topic && item.prompt.endsWith('：' + clue))?.answer,answer);
  }
});

test('高中信息技术按教材主题提供编码、数据结构和硬件采样练习',async () => {
  const samples = [
    [10,'数字化与编码','16'],
    [11,'数据与数据结构','5'],
    [12,'开源硬件项目设计','500 毫秒'],
  ];
  for (const [grade,topic,answer] of samples) {
    const {units,items} = await loadCurriculum(grade,'it');
    assert.ok(items.length >= 100);
    assert.ok(units.includes(topic),topic);
    assert.equal(items.find(item => item.id === 'it:' + topic + ':0').answer,answer);
  }
});

test('二年级旧存档迁移，不与别的年级或学科串档，平局单独统计',async () => {
  const {items:[word]} = await loadGrade(2).then(pack => pack.chinese);
  const bot = {id:'test'};
  const summary = {winner:0,players:[{missed:[word]}]};
  recordSolo({arena:'chinese',kind:'campaign',level:3},summary,2);
  recordSolo({arena:'chinese',kind:'bot',bot},summary,0);
  assert.deepEqual(getProgress('2.chinese'),{unlocked:4,stars:{3:2}});
  assert.equal(getWrongBook('2.chinese')[0].wrong,2);
  assert.deepEqual(getRecords('2.chinese').test,{wins:1,losses:0});
  recordSolo({saveKey:'2.chinese',kind:'bot',bot},{...summary,winner:null},0);
  assert.deepEqual(getRecords('2.chinese').test,{wins:1,losses:0,ties:1});
  assert.equal(getRecords('chinese').test.ties,undefined);
  assert.equal(getProgress('1.chinese').unlocked,1);
  assert.equal(getProgress('2.math').unlocked,1);
});
