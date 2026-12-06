import {calculationOptions} from '../practice.js';

const series = (topic,make) => Array.from({length:30},(_,i) => {
  const [prompt,value,unit,steps] = make(i);
  const format = n => String(n) + unit;
  const answer = format(value);
  return {kind:'subject',subject:'it',id:'it:' + topic + ':' + i,topic,prompt,answer,
    explanation:steps + '；答案是 ' + answer + '。',options:calculationOptions(value,format)};
});

const exercises = {
  10:() => [
    ...series('数字化与编码',i => {
      const n = i+16;
      return [`二进制数 ${n.toString(2)} 转换为十进制是多少？`,n,'','从右往左，各位的权值依次为 1、2、4、8……，把数字为 1 的位的权值加起来'];
    }),
    ...series('算法与程序实现',i => {
      const count = i+2, step = i%6+2;
      return [`变量 total 从 0 开始。循环执行 ${count} 次，每次增加 ${step}。循环结束后 total 是多少？`,count*step,'','初值是 0，所以用循环次数乘以每次增加量'];
    }),
    ...series('信息系统中的硬件',i => {
      const rate = i%8+1, count = (i+2)*rate;
      return [`传感器每秒采集 ${rate} 条记录。按恒定速率采集了 ${count} 条记录，共用时多少秒？`,count/rate,' 秒','用记录总数除以每秒采集的记录数'];
    }),
  ],
  11:() => [
    ...series('数据与数据结构',i => {
      const a = i+3, b = a+1, c = a+2, d = a+3;
      return [`依次将 ${a}、${b}、${c}、${d} 压入空栈，再弹出两项。第二次弹出的数是多少？`,c,'','栈后进先出，所以第二次弹出的是倒数第二个压入的数'];
    }),
    ...series('网络通信基础',i => {
      const rate = i%8+1, size = (i+2)*rate;
      return [`文件大小为 ${size} MB，传输速率恒为 ${rate} MB/s。不计额外开销，传完需要多少秒？`,size/rate,' 秒','用文件大小除以每秒传输的数据量'];
    }),
    ...series('数据分析',i => {
      const a = i+10, step = i%7+1;
      return [`某传感器三次读数分别为 ${a}、${a+step}、${a+2*step}，三次读数的算术平均值是多少？`,a+step,'','把三次读数相加再除以 3'];
    }),
  ],
  12:() => [
    ...series('人工智能初步',i => {
      const correct = i+65;
      return [`分类模型在 100 个测试样本中判对 ${correct} 个。正确样本占全部测试样本的百分比是多少？`,correct,'%','用判对的个数除以 100 再乘 100%'];
    }),
    ...series('三维设计基础',i => {
      const x = i+2, delta = i%5+1;
      return [`三维模型上的某点 x 坐标为 ${x}。把模型沿 x 轴正方向平移 ${delta} 个单位后，该点的 x 坐标是多少？`,x+delta,'','沿 x 轴正方向平移，用原 x 坐标加上位移'];
    }),
    ...series('开源硬件项目设计',i => {
      const interval = (i % 9 + 1) * 100, cycles = i+5;
      return [`开发板每隔 ${interval} 毫秒从传感器采样一次。第一次采样到第 ${cycles+1} 次采样间隔多久？`,interval*cycles,' 毫秒','间隔数比采样次数少 1，用间隔数乘以每次采样间隔'];
    }),
  ],
};

export function extendInformation(grade,pack) {
  const bank = pack.it;
  const extra = exercises[grade]();
  bank.items.push(...extra);
  bank.units = [...new Set([...bank.units,...extra.map(item => item.topic)])];
  return pack;
}
