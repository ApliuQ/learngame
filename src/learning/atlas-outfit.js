export const companions = {
  firefly:{name:'萤光狐',description:'每次远征首次答错时，可换一个选项再答一次。',cost:5,unlock:1},
  gull:{name:'折纸鸥',description:'每次成功返航带回 1 颗额外星晶。',cost:7,unlock:2},
  colossus:{name:'壳星兽',description:'答题之前标出前两道题所属的教材单元。',cost:9,unlock:3},
};

export const instruments = {
  prism:{name:'棱镜',description:'每次远征可排除一个错误选项。',cost:6,unlock:2},
  compass:{name:'罗盘',description:'成功远征额外获得 2 点经验。',cost:8,unlock:3},
};

export const outfitSlots = {companion:companions,instrument:instruments};
export const ownedOutfit = (atlas,slot,id) => atlas.outfit?.[slot]?.owned.includes(id) === true;
export const activeOutfit = (atlas,slot) => atlas.outfit?.[slot]?.active ?? '';

export function equipOutfit(atlas,slot,id,available) {
  if (!Object.hasOwn(outfitSlots,slot)) return atlas;
  const entry = Object.hasOwn(outfitSlots[slot],id) && outfitSlots[slot][id];
  const owned = atlas.outfit?.[slot]?.owned ?? [];
  const cost = owned.includes(id) || !id ? 0 : entry?.cost;
  if ((id && !entry) || (cost && (!(entry.unlock <= available) || cost > atlas.crystals)) ||
    activeOutfit(atlas,slot) === id) return atlas;
  return {...atlas,crystals:atlas.crystals - cost,outfit:{...atlas.outfit,[slot]:{
    owned:cost ? owned.concat(id) : owned,active:id,
  }}};
}

export class ExpeditionKit {
  constructor(atlas) {
    this.companion = activeOutfit(atlas,'companion');
    this.instrument = activeOutfit(atlas,'instrument');
    this.rescueUsed = false;
    this.prismUsed = false;
  }
  rescue() {
    if (this.companion !== 'firefly' || this.rescueUsed) return false;
    this.rescueUsed = true;
    return true;
  }
  removeOption(question,blocked = new Set()) {
    if (this.instrument !== 'prism' || this.prismUsed) return -1;
    const index = question.options.findIndex((_,i) => i !== question.answer && !blocked.has(i));
    if (index >= 0) this.prismUsed = true;
    return index;
  }
  get crystals() {return Number(this.companion === 'gull');}
  get xp() {return this.instrument === 'compass' ? 2 : 0;}
  topic(question,turn) {return this.companion === 'colossus' && turn < 2 ? question.word.topic : '';}
}

export function outfitPanel({el,button},atlas,available,equip) {
  return el('section',{class:'atlas-section atlas-outfit'},
    el('h3',null,'远征行囊'),
    el('p',null,'建设营地后可用星晶招募伙伴和解锁仪器。每类只携带一件，已解锁的可随时换用。'),
    Object.entries(outfitSlots).map(([slot,items]) => el('fieldset',null,
      el('legend',null,slot === 'companion' ? '伙伴' : '仪器'),
      el('div',{class:'atlas-outfit-grid'},Object.entries(items).map(([id,item]) => {
        const owned = ownedOutfit(atlas,slot,id), active = activeOutfit(atlas,slot) === id;
        const availableNow = owned || (item.unlock <= available && item.cost <= atlas.crystals);
        return el('article',null,el('h4',null,item.name),el('p',null,item.description),
          el('small',null,owned ? '已解锁' : '营地等级 ' + item.unlock + ' · ' + item.cost + ' 星晶'),
          button(active ? '已携带' : owned ? '携带' : '解锁并携带',() => equip(slot,id),
            {disabled:active || !availableNow,'data-outfit':id,'aria-label':item.name + (active ? '，已携带' : owned ? '，携带' : '，解锁并携带')}));
      })),
      activeOutfit(atlas,slot) ? button('取下' + (slot === 'companion' ? '伙伴' : '仪器'),() => equip(slot,'')) : null)));
}
