const PEN_PRODUCTS={
  eggs:['egg','trứng gà'], duck:['duck','trứng vịt'],
  milk:['milk','sữa bò/trâu'], buffaloMilk:['milk','sữa trâu'], goatMilk:['goatMilk','sữa dê'],
};
let livestockPen=null,penStamp='',livestockSaleStamp='';

function openLivestock(id){
  livestockPen=id;penStamp='';open=true;clearMovement();sfx('bell');
  $('livestock').hidden=false;
  $('penTitle').textContent=id==='vit'?'Nhà vịt cạnh ao':'Chuồng '+ANIMALS[id].name.toLowerCase();
  renderLivestockPen();
}

function canCareForPen(){
  return started&&open&&!paused&&!$('livestock').hidden&&Boolean(livestockPen)&&
    (livestockPen==='vit'?!scene&&!boating:scene==='wh');
}

const cartInFarmyard=()=>C.x>T&&C.x<FARM_GATE_SPAN.x&&C.y>T&&C.y<FIELD_PARCEL.y;
const livestockFeedStock=(includeStored=false)=>Math.max(0,S.items.cam||0)+Math.max(0,S.crops.lua||0)+
  (includeStored?Math.max(0,S.store.cam||0)+Math.max(0,S.store.clua||0):0);
const dueForMeal=(animal,meal)=>Boolean(meal&&!animal.onCart&&!retired(animal)&&animal.meal!==meal.id);
const pensDueForMeal=(meal=livestockMeal())=>[...new Set(S.coop.ch.filter(animal=>dueForMeal(animal,meal)).map(animal=>animal.t))];

function feedLivestockPens(ids,includeStored=false){
  const meal=livestockMeal();
  if(!meal)return 0;
  let fed=0;
  for(const id of ids){
    if(livestockFeedStock(includeStored)<1)break;
    const animals=penAnimals(id).filter(animal=>dueForMeal(animal,meal));
    if(!animals.length)continue;
    if(S.items.cam>0)S.items.cam--;
    else if(includeStored&&S.store.cam>0)S.store.cam--;
    else if(S.crops.lua>0)S.crops.lua--;
    else S.store.clua--;
    for(const animal of animals){animal.meal=meal.id;animal.f=meal.end-t}
    fed++;
  }
  return fed;
}

function waterLivestock(animals){
  const thirsty=animals.filter(animal=>!retired(animal)&&animalThirsty(animal));
  for(const animal of thirsty)animal.w=LIVESTOCK_WATER;
  return Boolean(thirsty.length);
}

function canQuickFeed(){
  return started&&!paused&&!taxiTrip&&(!open||canCareForPen());
}

function refreshQuickFeed(){
  const meal=livestockMeal(),needed=pensDueForMeal(meal).length,stock=livestockFeedStock();
  const label=!meal?'Cho cả đàn ăn · Nghỉ tối':!needed?'Cho cả đàn ăn':
    'Cho cả đàn ăn cữ '+meal.name+' · '+(stock<needed?'Thiếu '+(needed-stock)+' phần':needed+' phần');
  for(const id of ['quickFeed','penFeedAll']){
    const button=$(id);
    button.disabled=!needed||stock<needed||!canQuickFeed();
    if(button.textContent!==label)button.textContent=label;
  }
}

function quickFeed(){
  if(!canQuickFeed())return;
  const pens=pensDueForMeal();
  if(!pens.length||livestockFeedStock()<pens.length)return;
  const fed=feedLivestockPens(pens);
  if(fed)finishPenCare('Đã cho '+fed+' chuồng ăn, dùng '+fed+' phần cám hoặc lúa.','cluck');
}

function renderLivestockPen(){
  if(!canCareForPen())return;
  const id=livestockPen,type=ANIMALS[id],ducks=id==='vit',animals=penAnimals(id);
  const {hungry,thirsty,ready}=livestockNeeds(animals);
  const capacity=coopCapacity(id),occupied=occupiedPenSpace(id);
  const food=livestockFeedStock()>0;
  const meal=livestockMeal(),due=animals.some(animal=>dueForMeal(animal,meal));
  const info=animals.length+' con trong chuồng · '+hungry+' đói · '+(ducks?'Tự uống nước ao':thirsty+' khát')+
    (meal?' · Cữ '+meal.name:' · Cho ăn vào sáng và chiều');
  if($('penInfo').textContent!==info)$('penInfo').textContent=info;
  $('penFeed').disabled=!due||!food;
  $('penWater').hidden=ducks;
  $('penWater').disabled=!thirsty;
  $('penCollect').hidden=!type.product;
  $('penCollect').disabled=!S.coop[type.product];
  const feedLabel=!meal?'Hết giờ cho ăn':due&&!food?'Đang thiếu cám hoặc lúa':'Cho ăn cữ '+meal.name;
  if($('penFeed').textContent!==feedLabel)$('penFeed').textContent=feedLabel;
  const release=$('duckRelease');
  release.hidden=!ducks;
  if(ducks){
    const night=isFarmNight(),swimming=ducksSwimming();
    release.disabled=!animals.length||night;
    const label=swimming?'Gọi vịt về chuồng':night?'Vịt nghỉ trong chuồng ban đêm':'Thả vịt xuống ao bơi';
    if(release.textContent!==label)release.textContent=label;
  }
  const readyAnimals=animals.filter(retired),cargo=cartAnimals().filter(animal=>animal.t===id);
  const hasCart=cartInFarmyard(),young=S.items[type.item]||0;
  const stamp=JSON.stringify([id,occupied,capacity,young,hasCart,readyAnimals.map(a=>a.tag),cargo.map(a=>a.tag)]);
  if(stamp===penStamp)return;
  penStamp=stamp;
  const list=$('penRows');list.replaceChildren();
  const penName=ducks?'Nhà vịt':'Dãy chuồng trong kho';
  row(list,type.young,'Đang mang '+young+' con · '+penName+' '+occupied+'/'+capacity+' chỗ',
    'Thả 1 con',!young||occupied>=capacity,stockPen);
  const section=$('penSale');
  section.hidden=!ready&&!cargo.length;
  $('penSaleInfo').textContent=hasCart?
    'Chọn từng con để đưa lên xe hàng, rồi kéo xe đến nhà hàng.':
    'Đưa xe hàng về sân chính để xếp hoặc đưa vật nuôi xuống xe.';
  const rows=$('penSaleRows');rows.replaceChildren();
  for(const animal of readyAnimals){
    row(rows,livestockTag(animal),'Nhà hàng thu mua '+type.price+'đ','Đưa lên xe',!hasCart,()=>transferLivestock(animal,false));
  }
  for(const animal of cargo){
    row(rows,livestockTag(animal),'Đang trên xe hàng','Về chuồng',!hasCart,()=>transferLivestock(animal,true));
  }
}

function stockPen(){
  if(!canCareForPen()||!stockLivestock(livestockPen))return;
  finishPenCare('Đã đưa '+ANIMALS[livestockPen].name.toLowerCase()+' vào chuồng.','cluck');
}

function stockLivestock(id,includeStored=false){
  const item=ANIMALS[id].item;
  if(occupiedPenSpace(id)>=coopCapacity(id)||!consumeFarmSupply(S.items,item,includeStored?item:null))return false;
  S.coop.ch.push({t:id,tag:S.coop.nextTag++,onCart:false,produced:0,f:0,w:0,e:0,meal:0});
  gainFarmXp(2);return true;
}

function transferLivestock(animal,fromCart){
  if(!canCareForPen()||animal.t!==livestockPen||!cartInFarmyard()||
    !S.coop.ch.includes(animal)||!retired(animal)||Boolean(animal.onCart)!==fromCart)return;
  animal.onCart=!fromCart;
  finishPenCare(fromCart?'Đã đưa '+livestockTag(animal)+' về chuồng.':
    'Đã đưa '+livestockTag(animal)+' lên xe. Kéo xe đến nhà hàng để bán.','clack');
}

function feedPen(){
  if(!canCareForPen()||!feedLivestockPens([livestockPen]))return;
  finishPenCare('Đã đổ thức ăn vào máng.','cluck');
}

function waterPen(){
  if(!canCareForPen()||livestockPen==='vit')return;
  if(!waterLivestock(penAnimals(livestockPen)))return;
  finishPenCare('Đã châm nước cho vật nuôi đang khát. Nước đủ dùng 3 ngày.','water');
}

function collectPen(){
  if(!canCareForPen())return;
  const product=ANIMALS[livestockPen].product,count=S.coop[product]||0;
  if(!count)return;
  const [,label]=PEN_PRODUCTS[product];
  collectLivestockProduct(product);
  finishPenCare('Thu được '+count+' '+label+'.','egg');
}

function collectLivestockProduct(product){
  const count=S.coop[product]||0,details=PEN_PRODUCTS[product];
  if(!count||!details)return 0;
  const [item]=details;
  S[item]=(S[item]||0)+count;S.coop[product]=0;
  return count;
}

function collectLivestockProducts(){
  return Object.keys(PEN_PRODUCTS).reduce((total,product)=>total+collectLivestockProduct(product),0);
}

function toggleDuckSwimming(){
  if(!canCareForPen()||livestockPen!=='vit'||isFarmNight()||!penAnimals('vit').length)return;
  const returning=ducksSwimming();
  S.duckReleaseDay=returning?0:gameDay();
  finishPenCare(returning?'Đã gọi đàn vịt về nhà vịt.':
    'Đã thả vịt xuống ao. Đàn vịt tự về chuồng khi trời tối.',returning?'cluck':'water');
}

function finishPenCare(message,sound){
  sfx(sound);say(message);renderLivestockPen();hud();save();
}

function canSellLivestock(){
  return started&&open&&!paused&&scene==='merchant'&&curShop.k==='rest'&&
    !$('shop').hidden&&cartNear(curShop);
}

function renderLivestockSales(){
  const section=$('livestockSales');
  section.hidden=$('shop').hidden||curShop.k!=='rest';
  if(section.hidden){livestockSaleStamp='';return}
  const nearby=canSellLivestock(),cargo=cartAnimals();
  const stamp=JSON.stringify([nearby,cargo.map(animal=>animal.tag)]);
  if(stamp===livestockSaleStamp)return;
  livestockSaleStamp=stamp;
  const list=$('livestockRows');list.replaceChildren();
  $('livestockInfo').textContent=nearby?
    (cargo.length?'Chọn con trên xe mà bạn muốn bán.':'Xe đang trống. Chọn vật nuôi đủ điều kiện tại chuồng trước khi ra nhà hàng.'):
    'Kéo xe chở vật nuôi đến trước nhà hàng để bán.';
  for(const animal of cargo){
    const type=ANIMALS[animal.t];
    row(list,type.icon+' '+livestockTag(animal),type.price+'đ','Bán con này',!nearby,()=>sellLivestock(animal));
  }
}

function sellLivestock(animal){
  if(!canSellLivestock()||!animal.onCart||!retired(animal))return;
  const index=S.coop.ch.indexOf(animal);
  if(index<0)return;
  const {price}=ANIMALS[animal.t];
  S.coop.ch.splice(index,1);S.money+=price;
  sfx('coin');say('Đã bán '+livestockTag(animal)+' cho nhà hàng và nhận '+price+'đ.');
  renderShop();hud();save();
}
