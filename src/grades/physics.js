const series = (topic,count,make) => Array.from({length:count},(_,i) => {
  const [prompt,result,unit] = make(i);
  const answer = result + ' ' + unit;
  return {kind:'subject',subject:'physics',id:'physics:' + topic + ':' + i,topic,prompt,answer,
    options:[answer,...[1,2,3].map(n => (result+n) + ' ' + unit)]};
});

const banks = {
  8:() => [
    ...series('机械运动',30,i => {
      const v = i + 3, t = i % 8 + 4;
      return [`物体匀速行进 ${v*t} 米，用时 ${t} 秒。速度是多少？`,v,'m/s'];
    }),
    ...series('光现象',30,i => {
      const angle = i + 15;
      return [`光线与平面镜的夹角为 ${angle}°。反射角是多少？`,90-angle,'°'];
    }),
    ...series('功和机械能',30,i => {
      const f = i + 15, s = i % 9 + 2;
      return [`水平推力为 ${f} 牛，物体沿力的方向移动 ${s} 米。推力做了多少功？`,f*s,'J'];
    }),
  ],
  9:() => [
    ...series('欧姆定律',30,i => {
      const r = i + 2, a = i % 4 + 1;
      return [`电阻为 ${r} 欧，通过它的电流为 ${a} 安。电阻两端的电压是多少？`,r*a,'V'];
    }),
    ...series('电功率',30,i => {
      const u = i + 9, a = i % 5 + 1;
      return [`用电器接在 ${u} 伏电源上，电流为 ${a} 安。电功率是多少？`,u*a,'W'];
    }),
    ...series('内能的利用',30,i => {
      const total = (i + 8)*10, useful = total*(i%5+2)/10;
      return [`热机吸收的热量为 ${total} 千焦，输出的有用机械能为 ${useful} 千焦。效率是多少？`,100*useful/total,'%'];
    }),
  ],
  10:() => [
    ...series('匀变速直线运动的研究',30,i => {
      const a = i % 5 + 1, v = i + 2, t = i % 4 + 2;
      return [`汽车的初速度为 ${v} m/s，加速度恒为 ${a} m/s²，且方向与速度相同。${t} 秒后速度大小是多少？`,v+a*t,'m/s'];
    }),
    ...series('运动和力的关系',30,i => {
      const m = i + 4, a = i % 4 + 1;
      return [`质量为 ${m} 千克的物体，加速度大小为 ${a} m/s²。合力大小是多少？`,m*a,'N'];
    }),
    ...series('机械能守恒定律',30,i => {
      const m = i + 1, h = i % 7 + 3;
      return [`取重力加速度为 10 m/s²。质量为 ${m} 千克的物体相对参考面升高 ${h} 米，重力势能增加多少？`,m*h*10,'J'];
    }),
  ],
  11:() => [
    ...series('动量守恒定律',30,i => {
      const m = i + 1, v = i % 6 + 2;
      return [`质量为 ${m} 千克的滑块以 ${v} m/s 运动。它的动量大小是多少？`,m*v,'kg·m/s'];
    }),
    ...series('机械振动',30,i => {
      const f = i + 3,t = i % 6 + 2;
      return [`简谐振动的频率为 ${f} 赫兹。${t} 秒内完成了多少次全振动？`,f*t,'次'];
    }),
    ...series('机械波',30,i => {
      const f = i + 3,w = i % 5 + 2;
      return [`一列机械波的频率为 ${f} 赫兹、波长为 ${w} 米。波速是多少？`,f*w,'m/s'];
    }),
    ...series('光',20,i => {
      const a = i+20;
      return [`光线与平面界面的法线成 ${a}° 角；反射光线与入射光线的夹角是多少？`,2*a,'°'];
    }),
  ],
  12:() => [
    ...series('电磁感应',30,i => {
      const n = (i + 3)*10, flux = i % 6 + 1;
      return [`在 2 秒内，穿过 ${n} 匝线圈每匝的磁通量均匀改变 ${flux} 韦伯。感应电动势大小是多少？`,n*flux/2,'V'];
    }),
    ...series('交变电流',30,i => {
      const n = i + 4, v = (i % 5 + 2)*10;
      return [`理想变压器的原线圈匝数是副线圈的 ${n} 倍。副线圈电压有效值为 ${v} 伏，原线圈电压有效值是多少？`,n*v,'V'];
    }),
    ...series('气体、固体和液体',30,i => {
      const t = i + 260, p = i%5+2;
      return [`密闭刚性容器内有一定量理想气体，在 ${t} 开时压强为 ${p} kPa。温度升至 ${t*2} 开，压强是多少？`,p*2,'kPa'];
    }),
    ...series('热力学定律',20,i => {
      const q = i+55, w = i%8+20;
      return [`某气体吸收 ${q} 焦耳热量，同时对外做功 ${w} 焦耳。其内能增加了多少？`,q-w,'J'];
    }),
  ],
};

export function extendPhysics(grade,pack) {
  const extra = banks[grade]();
  pack.physics.items.push(...extra);
  pack.physics.units = [...new Set([...pack.physics.units,...extra.map(item => item.topic)])];
  return pack;
}
