const FISH_SPECIES = {
  linh:{name:'Cá linh', icon:'🐟', kg:[.1,.45], price:36, fryPrice:24, affinity:{morning:1.35}},
  ro:{name:'Cá rô', icon:'🐟', kg:[.25,.75], price:17, fryPrice:15, affinity:{morning:1.7}},
  tre:{name:'Cá trê', icon:'🐟', kg:[.65,1.7], price:27, fryPrice:22, affinity:{night:1.7,rain:1.65}},
  loc:{name:'Cá lóc', icon:'🐟', kg:[1,2.7], price:36, fryPrice:26, affinity:{afternoon:1.5,rain:1.55}},
  chep:{name:'Cá chép', icon:'🐠', kg:[1.4,3.7], price:49, fryPrice:32, affinity:{morning:1.7}},
  me:{name:'Cá mè', icon:'🐟', kg:[2,4.5], price:60, fryPrice:38, affinity:{afternoon:1.8}},
  lang:{name:'Cá lăng', icon:'🐟', kg:[3.5,6.5], price:85, fryPrice:55, affinity:{night:1.8}},
  tra:{name:'Cá tra', icon:'🐟', kg:[5.5,9.5], price:120, fryPrice:70, affinity:{night:1.35,rain:1.8}},
};
const POND_POOL = {ro:63,tre:26,loc:11};
const RODS = {
  basic:{name:'Cần tre', assist:0, power:0, desc:'Cần có sẵn để câu cá nhỏ.'},
  glass:{name:'Cần sợi thủy tinh', assist:1, power:1, price:110, desc:'Vùng kéo rộng hơn, bớt một nhịp kéo.'},
  carbon:{name:'Cần carbon', assist:2, power:2, price:250, desc:'Dễ canh nhịp và giữ được cá lớn hơn.'},
};
const BAITS = {
  none:{name:'Không mồi', bonus:0, rare:1, desc:'Vẫn câu được, cá ít cắn hơn.'},
  worm:{name:'Trùn đất', bonus:.22, rare:.80, price:18, count:6, desc:'Tăng tỉ lệ cá cắn, dễ gặp cá phổ thông.'},
  shrimp:{name:'Tôm mồi', bonus:.29, rare:1.85, price:36, count:6, desc:'Dễ dụ cá lớn hơn.'},
};
const FROG_NET_PRICE=35;

const emptyWeightBook=()=>Object.fromEntries(Object.keys(FISH_SPECIES).map(id=>[id,[]]));
const fishItemId=id=>id==='linh'?'caLinh':'catch_'+id;
const fishFryItemId=id=>id==='ro'?'fry':'fry_'+id;
const farmFishItemId=id=>'farmfish_'+id;
const ACTIVITY_NAMES={morning:'buổi sáng',afternoon:'buổi chiều',night:'ban đêm',rain:'trời mưa'};

function freshAngling(){
  return {rod:'basic',owned:['basic'],bait:'worm',stock:{worm:6,shrimp:0},catches:{},records:{},
    weights:emptyWeightBook(), storedWeights:emptyWeightBook()};
}

function loadAngling(saved,store={},linhCount=0){
  const kit=freshAngling();
  if(!saved||typeof saved!=='object')return kit;
  for(const id of Object.keys(RODS)){
    if(id!=='basic'&&Array.isArray(saved.owned)&&saved.owned.includes(id))kit.owned.push(id);
  }
  if(kit.owned.includes(saved.rod))kit.rod=saved.rod;
  if(Object.hasOwn(BAITS,saved.bait))kit.bait=saved.bait;
  for(const id of ['worm','shrimp']){
    const count=saved.stock?.[id];
    if(Number.isSafeInteger(count)&&count>=0)kit.stock[id]=count;
  }
  for(const id of Object.keys(FISH_SPECIES)){
    const count=saved.catches?.[id], record=saved.records?.[id];
    if(Number.isSafeInteger(count)&&count>0)kit.catches[id]=count;
    if(Number.isFinite(record)&&record>0)kit.records[id]=record;
    const stored=store[fishItemId(id)], maxStored=Number.isSafeInteger(stored)&&stored>0?stored:0;
    const maxCarried=id==='linh'?linhCount:kit.catches[id]||0;
    const [min,max]=FISH_SPECIES[id].kg;
    for(const [book,capacity] of [['weights',maxCarried],['storedWeights',maxStored]]){
      const weights=saved[book]?.[id];
      if(Array.isArray(weights))kit[book][id]=weights
        .filter(g=>Number.isSafeInteger(g)&&g>=min*1000&&g<=max*1000)
        .slice(0,capacity).sort((a,b)=>a-b);
    }
  }
  return kit;
}

function fishCount(id){
  return id==='linh'?S.caLinh:S.angling.catches[id]||0;
}

function setFishCount(id,count){
  const weights=S.angling.weights[id];
  if(weights.length>count)weights.splice(0,weights.length-count);
  if(id==='linh')S.caLinh=count;
  else S.angling.catches[id]=count;
}

function transferFishWeight(id,quantity,storedCount){
  const depositing=quantity>0, kit=S.angling;
  const from=depositing?kit.weights[id]:kit.storedWeights[id];
  const to=depositing?kit.storedWeights[id]:kit.weights[id];
  const available=depositing?fishCount(id):storedCount;
  const weighed=Math.max(0,Math.abs(quantity)-(available-from.length));
  to.push(...from.splice(0,weighed));
  to.sort((a,b)=>a-b);
}

function removeWeighedFish(id,grams){
  const weights=S.angling.weights[id], index=weights.indexOf(grams);
  if(index<0)return;
  weights.splice(index,1);
  setFishCount(id,fishCount(id)-1);
}

function regularCatchCount(){
  return S.wild+fishCount('ro')+fishCount('tre');
}

function takeRegularCatch(quantity){
  const legacy=Math.min(quantity,S.wild);
  S.wild-=legacy;
  let remaining=quantity-legacy;
  for(const id of ['ro','tre']){
    const available=fishCount(id), used=Math.min(remaining,available);
    setFishCount(id,available-used);
    remaining-=used;
  }
}

const fishingWeight=kg=>kg.toFixed(2).replace('.',',')+' kg';
const activeBait=()=>S.angling.stock[S.angling.bait]>0?S.angling.bait:'none';

function anglingConditions(time=t,wet=rain>0){
  const phase=(time%DAY_SECONDS)/DAY_SECONDS;
  return {period:isFarmNight(time)?'night':phase<MORNING_END?'morning':'afternoon',wet};
}
function fishAffinity(id,conditions){
  const habits=FISH_SPECIES[id].affinity;
  return (habits[conditions.period]||1)*(conditions.wet?habits.rain||1:1);
}
function rollCatch(pool,bait,conditions=anglingConditions()){
  const choices=Object.entries(pool).map(([id,weight])=>[
    id,weight*(FISH_SPECIES[id].kg[1]>=2.5?bait.rare:1)*fishAffinity(id,conditions),
  ]);
  let roll=Math.random()*choices.reduce((sum,[,weight])=>sum+weight,0);
  for(const [id,weight] of choices){
    roll-=weight;
    if(roll<0)return id;
  }
  return choices.at(-1)[0];
}

function reelState(cast){
  const cycle=cast.elapsed*cast.speed*2;
  const pass=Math.floor(cycle), fraction=cycle-pass;
  const marker=pass%2?1-fraction:fraction;
  const center=.5+Math.min(.10,cast.kg*.014)*Math.sin(cast.elapsed*1.65);
  return {pass,marker,left:center-cast.width/2,right:center+cast.width/2};
}

function fishAct(spot){
  if(fish?.spot!==spot){
    const gear=S.angling, baitId=activeBait(), bait=BAITS[baitId], rod=RODS[gear.rod];
    const conditions=anglingConditions();
    const id=rollCatch(spot.pool||POND_POOL,bait,conditions), [min,max]=FISH_SPECIES[id].kg;
    const kg=Math.round((min+(max-min)*Math.random())*100)/100;
    if(baitId!=='none')gear.stock[baitId]--;
    fish={spot,id,kg,bait,rod,st:'wait',t:2.3+Math.random()*3.6,
      bite:Math.random()<Math.min(.90,.59+bait.bonus+rod.assist*.035-kg*.04+(fishAffinity(id,conditions)-1)*.055)};
    sfx('cast');say('Đã quăng cần. Đợi phao chìm rồi giật cần.');
    hud();save();
    return;
  }
  if(fish.st==='wait')return finishFishing('Kéo sớm quá. Cá đã chạy mất.');
  if(fish.st==='bite'){
    const {kg,rod}=fish, needed=Math.max(1,Math.min(6,Math.ceil(kg/1.55)-rod.power));
    Object.assign(fish,{st:'reel',needed,elapsed:0,hits:0,misses:0,lastPass:-1,
      width:Math.max(.16,.47-kg*.029+rod.assist*.077),
      speed:.46+kg*.067-rod.assist*.045,t:5+needed*.8});
    say('Đã mắc cá! Bấm Hành động khi kim nằm trong vùng xanh.');
    return;
  }
  const {pass,marker,left,right}=reelState(fish);
  if(pass===fish.lastPass)return;
  fish.lastPass=pass;
  if(marker>=left&&marker<=right){
    fish.hits++;
    if(fish.hits===fish.needed)return landFish();
    sfx('clack');
    say('Giữ đều tay. Canh nhịp kế tiếp.');
  }else{
    fish.misses++;
    if(fish.misses>=2)return finishFishing('Cá giật mạnh và thoát dây.');
    say('Lệch nhịp! Còn một lần sai trước khi cá thoát.');
  }
}

function tickFishing(dt,spot){
  if(!fish)return;
  if(spot!==fish.spot){fish=null;return}
  fish.t-=dt;
  if(fish.st==='reel')fish.elapsed+=dt;
  if(fish.t>0)return;
  if(fish.st==='wait'&&fish.bite){
    fish.st='bite';
    fish.t=Math.max(.55,1.35-fish.kg*.084+fish.rod.assist*.11);
    sfx('bite');
    return;
  }
  if(fish.st==='wait')return finishFishing('Lượt này cá không cắn. Bạn có thể thử lại hoặc đổi mồi.');
  finishFishing(fish.st==='bite'?'Cá nhả mồi vì giật cần chậm.':'Không kéo cá lên kịp. Cá đã thoát.');
}

function landFish(){
  const {id,kg}=fish, species=FISH_SPECIES[id];
  setFishCount(id,fishCount(id)+1);
  S.angling.weights[id].push(Math.round(kg*1000));
  S.angling.weights[id].sort((a,b)=>a-b);
  S.angling.records[id]=Math.max(kg,S.angling.records[id]||0);
  pop(species.name+' +1',id);
  finishFishing('Câu được '+species.name.toLowerCase()+' nặng '+fishingWeight(kg)+'.');
  hud();save();
}

function finishFishing(message){
  fish=null;
  say(message);
}

function fishingHint(){
  if(fish.st==='bite')return '[E] GIẬT CẦN!';
  if(fish.st==='reel')return '[E] Kéo khi kim vào vùng xanh';
  return 'Chờ phao chìm · '+fish.bait.name;
}

function renderFishingHud(){
  $('fishingHud').hidden=!fish;
  $('gearBtn').disabled=Boolean(fish||taxiTrip);
  if(!fish)return;
  const reeling=fish.st==='reel', hooking=fish.st==='bite';
  let text=hooking?'Phao chìm · Giật cần!':'Đang chờ cá · '+fish.bait.name;
  $('reelTrack').hidden=!reeling;
  if(reeling){
    const {marker,left,right}=reelState(fish);
    $('reelNeedle').style.left=marker*100+'%';
    $('reelZone').style.left=left*100+'%';
    $('reelZone').style.width=(right-left)*100+'%';
    text='Cá '+fishingWeight(fish.kg)+' · Nhịp '+fish.hits+'/'+fish.needed+' · '+Math.ceil(fish.t)+' giây';
  }
  const caption=$('fishingStatus');
  caption.classList.toggle('bite',hooking);
  if(caption.textContent!==text)caption.textContent=text;
}

function atTackleShop(){
  return scene==='merchant'&&curShop===TACKLE_SHOP;
}

function openTackle(){
  if(!started||paused||open||fish||taxiTrip)return;
  open=true;clearMovement();$('tackle').hidden=false;renderTackle();
  if(atTackleShop())sfx('bell');
}

function refreshFishConditions(){
  const {period,wet}=anglingConditions();
  const label='Hiện tại: '+ACTIVITY_NAMES[period]+' · '+(wet?'trời mưa':'không mưa');
  if($('fishConditions').textContent!==label)$('fishConditions').textContent=label;
}

function rodShopOffer(id,rod){
  return {id:'rod_'+id,delivery:'equipment',name:rod.name,detail:rod.desc,price:rod.price,ownedLabel:'Đã sở hữu',
    available:()=>!S.angling.owned.includes(id),give:()=>{S.angling.owned.push(id);S.angling.rod=id}};
}

function baitShopOffer(id,bait){
  return {id:'bait_'+id,delivery:'supplies',name:'Gói '+bait.name.toLowerCase()+' ('+bait.count+' mồi)',
    detail:bait.desc,price:bait.price,stackable:true,give:count=>S.angling.stock[id]+=bait.count*count};
}

function frogNetShopOffer(){
  return {id:'frog_net',delivery:'equipment',name:'🥅 Vợt bắt ếch',
    detail:'Dùng E khi đứng gần ếch ở đầm sen.',price:FROG_NET_PRICE,
    available:()=>!S.items.frogNet,ownedLabel:'Đã sở hữu',give:()=>S.items.frogNet=1};
}

function renderTackle(){
  const kit=S.angling, shop=atTackleShop(), rods=$('rodRows'), baits=$('baitRows'),
    frogGear=$('frogGearRows'), book=$('fishRecords');
  $('tackleTitle').textContent=shop?'Quầy đồ câu':'Đồ câu';
  $('tackleMerchant').hidden=!shop;
  $('frogGearSection').hidden=!shop&&!S.items.frogNet;
  $('closeTackle').textContent=shop?'Rời quầy':'Đóng';
  if(shop)merchantLine('tackle',MERCHANTS.tackle.greeting);
  refreshFishConditions();frogGear.replaceChildren();
  rods.replaceChildren();baits.replaceChildren();book.replaceChildren();
  for(const [id,rod] of Object.entries(RODS)){
    const owned=kit.owned.includes(id), used=id===kit.rod;
    if(!owned&&!shop)continue;
    if(owned){
      row(rods,rod.name,rod.desc,used?'Đang dùng':'Trang bị',used,()=>{
        kit.rod=id;hud();save();renderTackle();
      });
    }else purchaseRow(rods,'tackle',rodShopOffer(id,rod));
  }
  for(const [id,bait] of Object.entries(BAITS)){
    const bought=kit.stock[id]||0, selected=id===kit.bait;
    if(id==='none'||bought){
      row(baits,bait.name,bait.desc+(id==='none'?'':' · Còn '+bought),
        selected?'Đã chọn':'Dùng',selected,()=>{
          kit.bait=id;hud();save();renderTackle();
        });
    }
    if(id!=='none'&&shop){
      purchaseRow(baits,'tackle',{...baitShopOffer(id,bait),detail:'Đang có '+bought});
    }
  }
  if(shop)purchaseRow(frogGear,'tackle',frogNetShopOffer());
  else if(S.items.frogNet)row(frogGear,'Vợt bắt ếch','Bắt ếch bên bờ và trên lá sen.','Đã sở hữu',true,()=>{});
  for(const [id,species] of Object.entries(FISH_SPECIES)){
    const li=document.createElement('li');
    const habits=Object.keys(species.affinity).map(key=>ACTIVITY_NAMES[key]);
    if(id==='linh')habits.unshift('mùa nước nổi');
    li.textContent=species.icon+' '+species.name+' · '+habits.join(', ')+' · '+
      (kit.records[id]?'Kỷ lục '+fishingWeight(kit.records[id]):'Chưa ghi nhận');
    book.appendChild(li);
  }
}
