const series = (topic,make) => Array.from({length:30},(_,i) => {
  const [prompt,value,unit] = make(i);
  const answer = value + unit;
  return {kind:'subject',subject:'chemistry',id:'chemistry:' + topic + ':' + i,topic,prompt,answer,
    options:[answer,...[1,2,3].map(step => (value+step) + unit)]};
});

const banks = {
  9:() => [
    ...series('化学反应的定量关系',i => {
      const a = i+15, b = i%8+8;
      return [`在密闭容器内，${a} g 甲和 ${b} g 乙恰好完全反应，仅生成一种物质。该物质的质量是多少？`,a+b,' g'];
    }),
    ...series('溶液',i => {
      const a = i+5, b = 100-a;
      return [`将 ${a} g 蔗糖完全溶解于 ${b} g 水，所得溶液的溶质质量分数是多少？`,a,'%'];
    }),
    ...series('金属和金属材料',i => {
      const a = i+10, b = 100-a;
      return [`由 ${a} g 铜和 ${b} g 锌混合制成合金，无质量损失。铜的质量分数是多少？`,a,'%'];
    }),
  ],
  10:() => [
    ...series('物质的量',i => {
      const n = i+2;
      return [`水的摩尔质量取 18 g/mol。${n} mol 水的质量是多少？`,n*18,' g'];
    }),
    ...series('物质结构　元素周期律',i => {
      const z = i+11, a = 2*z + i%8+1;
      return [`某原子的质子数为 ${z}，质量数为 ${a}。原子核中的中子数是多少？`,a-z,' 个'];
    }),
    ...series('有机化合物',i => {
      const n = i+4;
      return [`某链状烷烃的分子有 ${n} 个碳原子。一个分子有多少个氢原子？`,2*n+2,' 个'];
    }),
  ],
  11:() => [
    ...series('化学反应速率',i => {
      const t = i+5, rate = i%5+1;
      return [`在 ${t} 秒内某反应物的浓度减少 ${t*rate} mmol/L。用该物质浓度变化表示的平均反应速率是多少？`,rate,' mmol/(L·s)'];
    }),
    ...series('化学反应的热效应',i => {
      const n = i+3, q = (i%6+2)*10;
      return [`在一定条件下，反应消耗 1 mol 某物质放出 ${q} kJ 热量。在同样条件下消耗 ${n} mol，放出的热量是多少？`,n*q,' kJ'];
    }),
    ...series('水溶液中的离子反应与平衡',i => {
      const a = i+5;
      return [`用浓度是盐酸两倍的氢氧化钠溶液，将 ${2*a} mL 盐酸完全中和。消耗氢氧化钠溶液多少？`,a,' mL'];
    }),
  ],
  12:() => [
    ...series('有机化合物的结构特点',i => {
      const n = i+3;
      return [`一个链状单烯烃分子有 ${n} 个碳原子。其分子中有多少个氢原子？`,2*n,' 个'];
    }),
    ...series('烃',i => {
      const n = i+4;
      return [`一个链状单炔烃分子有 ${n} 个碳原子。不计同位素时，其分子中氢原子数是多少？`,2*n-2,' 个'];
    }),
    ...series('合成高分子',i => {
      const n = i+12;
      return [`理想情况下，${n} 个乙烯分子通过加聚形成一条链，忽略端基附加的原子。所得聚乙烯链由这些乙烯贡献多少个碳原子？`,2*n,' 个'];
    }),
  ],
};

export function extendChemistry(grade,pack) {
  const extra = banks[grade]();
  pack.chemistry.items.push(...extra);
  pack.chemistry.units = [...new Set([...pack.chemistry.units,...extra.map(item => item.topic)])];
  return pack;
}
