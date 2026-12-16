const GUARD_NIGHTS=7, GUARD_PRICE=84;
const WARDROBE=[
  {id:'workshirt',slot:'shirt',name:'Áo làm vườn',color:'#276d67',price:0},
  {id:'plum',slot:'shirt',name:'Áo bà ba tím mận',color:'#985283',price:32},
  {id:'indigo',slot:'shirt',name:'Áo bà ba xanh chàm',color:'#466bb0',price:32},
  {id:'ochre',slot:'shirt',name:'Áo sơ mi vàng nghệ',color:'#d59c37',price:40},
  {id:'straw',slot:'hat',name:'Mũ đi vườn',color:'#d5b27c',price:0},
  {id:'bluecap',slot:'hat',name:'Mũ lưỡi trai xanh biển',color:'#448aaa',price:18},
  {id:'redcap',slot:'hat',name:'Mũ lưỡi trai đỏ gạch',color:'#b45b48',price:18},
  {id:'whiteba',slot:'shirt',name:'Áo bà ba kem',color:'#ddc7a0',price:46},
  {id:'denim',slot:'shirt',name:'Áo khoác denim',color:'#537a9d',price:88},
  {id:'roseba',slot:'shirt',name:'Áo bà ba hồng sen',color:'#d3819e',price:64},
  {id:'linen',slot:'shirt',name:'Áo linen xanh rêu',color:'#758862',price:106},
  {id:'palmhat',slot:'hat',name:'Nón lá mây',color:'#d7bb7e',price:35,shape:'cone'},
  {id:'bucket',slot:'hat',name:'Mũ vải tai bèo xanh rêu',color:'#697e5c',price:44},
  {id:'beret',slot:'hat',name:'Mũ nồi đỏ rượu',color:'#874451',price:68},
  {id:'roundsilver',slot:'glasses',name:'Kính tròn gọng bạc',color:'#d9dedf',lens:'#cde6ed64',shape:'round',price:25},
  {id:'squareblack',slot:'glasses',name:'Kính vuông gọng đen',color:'#34313b',lens:'#dee3ee40',price:35},
  {id:'shades',slot:'glasses',name:'Kính râm nâu hổ phách',color:'#68432b',lens:'#653b31bf',shape:'round',price:48},
  {id:'aviator',slot:'glasses',name:'Kính phi công ánh vàng',color:'#ebc26c',lens:'#645452ad',shape:'round',price:85},
  {id:'jadeglass',slot:'glasses',name:'Kính vuông xanh ngọc',color:'#6cc3af',lens:'#549c9e94',price:72},
  {id:'pinkglass',slot:'glasses',name:'Kính mắt mèo hồng',color:'#ed93ab',lens:'#a8649599',shape:'cat',price:94},
  {id:'checkscarf',slot:'scarf',name:'Khăn rằn nâu',color:'#976048',pattern:'#e8cba4',price:22},
  {id:'riverwrap',slot:'scarf',name:'Khăn rằn xanh sông',color:'#467b83',pattern:'#e3ecdd',price:34},
  {id:'sunscarf',slot:'scarf',name:'Khăn choàng vàng nghệ',color:'#ebb948',price:40},
  {id:'rosesilk',slot:'scarf',name:'Khăn lụa hồng sen',color:'#e48da9',price:68},
  {id:'indigosilk',slot:'scarf',name:'Khăn choàng lụa chàm',color:'#605fa1',pattern:'#e5c0d9',price:95},
  {id:'botanical',slot:'scarf',name:'Khăn choàng họa tiết lá',color:'#8d9b68',pattern:'#ebdd8f',price:112},
  {id:'silverchain',slot:'jewelry',name:'Dây chuyền bạc',color:'#d9dedb',gem:'#a8d4de',shape:'chain',price:45},
  {id:'jadering',slot:'jewelry',name:'Nhẫn ngọc xanh',color:'#efcc74',gem:'#51ab82',shape:'ring',price:65},
  {id:'pearls',slot:'jewelry',name:'Hoa tai ngọc trai',color:'#eed7ad',gem:'#fff5e3',shape:'ear',price:92},
  {id:'beadbracelet',slot:'jewelry',name:'Vòng tay hạt gỗ',color:'#a46e48',gem:'#dfb974',shape:'bracelet',price:38},
  {id:'ruby',slot:'jewelry',name:'Mặt dây pha lê đỏ',color:'#edb854',gem:'#e75964',shape:'chain',price:142},
  {id:'goldhoops',slot:'jewelry',name:'Hoa tai vòng ánh vàng',color:'#f4c978',gem:'#f4c978',shape:'ear',price:118},
  {id:'jadebracelet',slot:'jewelry',name:'Vòng tay cẩm thạch',color:'#7ab995',gem:'#c1e1a4',shape:'bracelet',price:136},
];
const WARDROBE_SLOTS={shirt:'Áo',hat:'Mũ',glasses:'Mắt kính',scarf:'Khăn choàng',jewelry:'Trang sức'};
let wardrobeSlot='shirt';

function loadTownServices(raw){
  const count=value=>Number.isSafeInteger(value)&&value>0?value:0;
  const crops=stock=>Object.fromEntries(KEYS.filter(id=>count(stock?.[id])).map(id=>[id,stock[id]]));
  const owned=WARDROBE.filter(item=>!item.price||(Array.isArray(raw?.owned)&&raw.owned.includes(item.id))).map(item=>item.id);
  const equipped=slot=>WARDROBE.find(item=>item.slot===slot&&item.id===raw?.[slot]&&owned.includes(item.id))?.id
    ??WARDROBE.find(item=>item.slot===slot&&!item.price)?.id??null;
  const goods=crops(raw?.caseFile?.goods),readyDay=count(raw?.caseFile?.readyDay);
  return {balance:count(raw?.balance),guardUntil:count(raw?.guardUntil),missing:crops(raw?.missing),
    caseFile:readyDay&&Object.keys(goods).length?{goods,readyDay}:null,owned,
    ...Object.fromEntries(Object.keys(WARDROBE_SLOTS).map(slot=>[slot,equipped(slot)]))};
}

function wornItem(slot){
  return WARDROBE.find(item=>item.id===S.services[slot]);
}

function atService(kind){
  return started&&!paused&&open&&scene==='merchant'&&curShop.k===kind&&townPanel===kind&&!$('town').hidden;
}

function renderWardrobe(list){
  const tabs=document.createElement('div');tabs.className='warehouse-tabs';
  for(const [slot,label] of Object.entries(WARDROBE_SLOTS)){
    const button=document.createElement('button');button.type='button';
    button.className='b'+(slot===wardrobeSlot?' on':'');button.textContent=label;
    button.setAttribute('aria-pressed',String(slot===wardrobeSlot));
    button.onclick=()=>{wardrobeSlot=slot;renderTown()};tabs.append(button);
  }
  list.append(tabs);
  const equipped=wornItem(wardrobeSlot);
  if(equipped?.price&&wardrobeSlot!=='hat'&&wardrobeSlot!=='shirt'){
    row(list,'Đang đeo '+equipped.name,'Giữ món này trong tủ','Tháo ra',false,()=>{
      if(!atService('fashion'))return;
      S.services[wardrobeSlot]=null;renderTown();save();
    });
  }
  for(const item of WARDROBE.filter(item=>item.slot===wardrobeSlot)){
    if(!S.services.owned.includes(item.id)){
      purchaseRow(list,'town',{name:item.name,price:item.price,detail:item.price+'đ · Mua và mặc ngay',
        available:()=>!S.services.owned.includes(item.id),give:()=>{
          S.services.owned.push(item.id);
          S.services[item.slot]=item.id;
        }});
      continue;
    }
    const wearing=S.services[item.slot]===item.id;
    row(list,item.name,'Trong tủ đồ',wearing?'Đang mặc':'Mặc',wearing,()=>{
      if(!atService('fashion'))return;
      S.services[item.slot]=item.id;
      renderTown();save();
    });
  }
}

function gardenGuardActive(){
  return gameDay()<=S.services.guardUntil;
}

function missingGoodsText(goods){
  return Object.entries(goods).map(([id,n])=>CROPS[id].n+' ×'+n).join(', ');
}

function renderPolice(list){
  const services=S.services;
  const active=gardenGuardActive();
  purchaseRow(list,'town',{name:'Thuê bảo vệ vườn',price:GUARD_PRICE,
    detail:active?'Đang trực đến hết đêm ngày '+services.guardUntil:GUARD_PRICE+'đ cho '+GUARD_NIGHTS+' đêm tuần tra',
    owned:gardenGuardActive,ownedLabel:'Đã thuê',available:()=>!gardenGuardActive(),
    give:()=>{services.guardUntil=gameDay(nextRaidTime(t))+GUARD_NIGHTS-1}});
  const missing=Object.keys(services.missing).length>0,caseFile=services.caseFile;
  const reportDetail=missing?missingGoodsText(services.missing)+(caseFile?' · Nhận lại hàng của đơn trước để báo vụ mới.':'')
    :'Chưa có nông sản mất trộm cần trình báo.';
  row(list,'Trình báo mất trộm',reportDetail,
    'Báo án',!missing||!!caseFile,()=>{
      if(!atService('police')||services.caseFile||!Object.keys(services.missing).length)return;
      services.caseFile={goods:services.missing,readyDay:gameDay()+1};
      services.missing={};
      renderTown();save();
    });
  if(!caseFile)return;
  const ready=gameDay()>=caseFile.readyDay;
  row(list,ready?'Đã tìm lại nông sản':'Công an đã tiếp nhận đơn',
    missingGoodsText(caseFile.goods)+' · Hẹn nhận từ ngày '+caseFile.readyDay,
    ready?'Nhận lại':'Đang xác minh',!ready,()=>{
      if(!atService('police')||services.caseFile!==caseFile||gameDay()<caseFile.readyDay)return;
      for(const [id,n] of Object.entries(caseFile.goods))S.crops[id]=(S.crops[id]||0)+n;
      services.caseFile=null;
      say('Đã nhận lại '+missingGoodsText(caseFile.goods)+'.');
      renderTown();hud();save();
    });
}

function bankTransferAllowed(deposit,amount){
  const from=deposit?S.money:S.services.balance,to=deposit?S.services.balance:S.money;
  return Number.isSafeInteger(amount)&&amount>0&&amount<=from&&Number.isSafeInteger(to+amount);
}

function refreshBank(){
  const amount=$('bankAmount').valueAsNumber;
  $('bankBalance').textContent='Tiền mặt '+S.money+'đ · Tiền đã gửi '+S.services.balance+'đ';
  $('bankDeposit').disabled=!bankTransferAllowed(true,amount);
  $('bankWithdraw').disabled=!bankTransferAllowed(false,amount);
}

function transferBankMoney(deposit){
  const amount=$('bankAmount').valueAsNumber;
  if(!atService('bank')||!bankTransferAllowed(deposit,amount))return;
  const change=deposit?amount:-amount;
  S.money-=change;
  S.services.balance+=change;
  $('bankReceipt').textContent=(deposit?'Đã gửi ':'Đã rút ')+amount+'đ.';
  $('bankAmount').value='';
  refreshBank();sfx('coin');hud();save();
}
