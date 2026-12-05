const square = [
  ['large',1,1,0],['large',1,1,3],['small',4,1,1],['slant',1,4,0,true],
  ['small',2,3,2],['square',3,2,0],['medium',3,3,2],
];
const trapezoid = [
  ['large',2,1,0],['medium',0,1,1],['small',0,4,2],['large',0,1,3],
  ['slant',2,1,1,true],['small',3,2,3],['square',1,3,0],
];
const hexagon = [
  ['medium',1,2,0],['small',1,1,2],['square',2,0,0],['slant',4,1,1,true],
  ['small',3,1,1],['large',1,2,1],['large',3,2,3],
];

export const tangramLevels = {
  easy:{name:'入门 · 带缝练习',guides:true,rounds:[
    {name:'菱形徽记',lesson:'让两个小三角的长边紧贴，外轮廓就变成了正方形。',tiles:[['small',2,2,2],['small',2,3,0]]},
    {name:'方形角窗',lesson:'同样的面积可以有不同拼法：两块小三角可以替代一块中三角。',tiles:[
      ['medium',2,2,0],['small',3,2,1],['small',2,3,2],
    ]},
    {name:'倾斜的屋檐',lesson:'平行四边形的斜边朝错方向时，要先翻面；只转动不一定能对齐。',tiles:[
      trapezoid[0],trapezoid[4],trapezoid[5],
    ]},
  ]},
  medium:{name:'进阶 · 只看外形',guides:false,rounds:[
    {name:'折角信封',lesson:'从最长的一条直边着手。',tiles:[square[0],square[2],square[4],square[5]]},
    {name:'阶梯地块',lesson:'比一比，哪些板块能填住直角凹槽？',tiles:[square[2],square[3],square[4],square[5],square[6]]},
    {name:'斜坡码头',lesson:'它有一条很长的斜边，留意哪些拼板能沿着这条边放。',tiles:[
      trapezoid[0],trapezoid[3],trapezoid[4],trapezoid[5],trapezoid[6],
    ]},
  ]},
  hard:{name:'挑战 · 全套七巧板',guides:false,rounds:[
    {name:'回到正方形',lesson:'观察两块大三角是否能共用一条边。',tiles:square},
    {name:'单边坡顶',lesson:'同一块板不一定总在相同的位置；先比较轮廓的长边与短边。',tiles:trapezoid},
    {name:'六角风筝',lesson:'可以从尖角开始，也可以先把两块大板移进外框再找缝。',tiles:hexagon},
  ]},
};
