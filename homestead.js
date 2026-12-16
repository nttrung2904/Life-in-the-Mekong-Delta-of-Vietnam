const ROOM={x:96,y:64,w:576,h:384};
const roomRect=(x,y,w,h)=>({x:ROOM.x+x,y:ROOM.y+y,w,h});
const HOME_FURNITURE={
  bed:roomRect(37,82,133,104),stand:roomRect(175,84,31,38),wardrobe:roomRect(227,68,72,60),
  kitchen:roomRect(341,71,199,54),table:roomRect(342,182,159,73),
  phone:roomRect(48,264,82,39),
  stools:[roomRect(379,155,34,21),roomRect(452,264,34,21)],
};
const HOME_SOLID=[HOME_FURNITURE.bed,HOME_FURNITURE.stand,HOME_FURNITURE.wardrobe,HOME_FURNITURE.kitchen,
  HOME_FURNITURE.table,HOME_FURNITURE.phone,...HOME_FURNITURE.stools];
const WAREHOUSE_FIXTURES=[
  {...roomRect(350,77,95,120),group:'produce'},
  {...roomRect(455,77,95,120),group:'supplies'},
  {...roomRect(350,206,200,59),group:'cold'},
  {...roomRect(350,280,136,45),group:'all'},
];
const BARN_STALLS=Object.keys(ANIMALS).filter(id=>id!=='vit').map((id,i)=>({
  ...roomRect(22+(i%2)*149,68+Math.floor(i/2)*89,110,80),id,
}));
const WAREHOUSE_GROUPS={all:'Tất cả',produce:'Nông sản',supplies:'Vật tư',cold:'Đồ giữ mát'};
const NEIGHBOR_FURNITURE={
  table:roomRect(209,166,158,62),bench:roomRect(38,108,108,62),cupboard:roomRect(427,77,99,61),
};
const NEIGHBOR_SEATS=[{x:ROOM.x+176,y:ROOM.y+215},{x:ROOM.x+410,y:ROOM.y+215}];
const NEIGHBOR_TRADES={
  ut:{want:'clua',get:[['scarot',2]],lines:[
    'Dì để sẵn hạt cà rốt. Có lúa mới thì đem một phần sang đổi nhé.',
    'Chú Bảy thường qua uống trà với dì vào đầu buổi chiều.',
    'Khi đất khô, nhớ tưới rồi mới bón phân. Luống rau sẽ lên đều hơn.',
  ]},
  bay:{want:'ccarot',get:[['feed',3],['fert',1]],lines:[
    'Chú có thức ăn cá và ít phân hữu cơ. Đổi cho chú một củ cà rốt nhé.',
    'Dì Út hay chia hạt giống cho hàng xóm. Con ghé thăm dì lúc rảnh nha.',
    'Cá trong ao lớn đều khi có thức ăn. Chú thường kiểm tra ao trước khi trời tối.',
  ]},
};
const HOME_MEAL_ENERGY=50;
let homeUse=null,warehouseGroup='all',currentNeighborHome=null,neighborRoster=[],talkingNeighbor=null,neighborLineIndex=0;
let gateSwing=0;

function gateWantsOpen(){
  const {x,y,h}=FARM_GATE_SPAN;
  const passing=(actor,heading,reach=0)=>{
    const across=actor.x-x;
    return actor.y>=y-9&&actor.y<=y+h+9&&
      (Math.abs(across)<14+reach||Math.abs(across)<52+reach&&across*heading<0);
  };
  const playerHeading=open?0:Number(Boolean(K.r))-Number(Boolean(K.l));
  const raid=watchEvent&&t-watchEvent.start>=0&&t-watchEvent.start<5.6;
  const vehicleReach=personalRide?personalRide.spec.length:0;
  return (!scene&&!boating&&!taxiTrip&&passing(P,playerHeading,vehicleReach))||passing(C,pull?P.x-C.x:0)||raid;
}

function updateFarmGate(dt){
  gateSwing=gateWantsOpen()?Math.min(1,gateSwing+dt*6):Math.max(0,gateSwing-dt*3.5);
}

function homeIsOpen(use){
  return !paused&&open&&scene==='home'&&homeUse===use&&!$('home').hidden;
}

function openHome(use){
  open=true;homeUse=use;clearMovement();sfx('bell');$('home').hidden=false;
  const meal=use==='meal';
  $('homeTitle').textContent=meal?'Cơm nhà':'Nghỉ ngơi';
  $('eatHome').hidden=!meal;
  $('restShort').hidden=meal;$('restNight').hidden=meal;
  refreshHomeInfo();
}

function refreshHomeInfo(){
  const night=isFarmNight(),energy=Math.round(S.en??100),meal=homeUse==='meal';
  const eaten=S.homeMealDay===gameDay();
  const info='⚡ Thể lực '+energy+'/100 · '+(night?'Buổi tối':'Ban ngày');
  if($('homeInfo').textContent!==info)$('homeInfo').textContent=info;
  const note=meal?(eaten?'Bạn đã ăn phần cơm hôm nay.':energy>=100?'Bạn đang đầy thể lực.':'Có một phần cơm nhà mỗi ngày.'):
    !night?'Bạn có thể nghỉ một lát. Đến tối mới ngủ được đến sáng.':
    gardenGuardActive()?'Bảo vệ đang tuần tra vườn.':
    S.guardDog?'Chó giữ nhà sẽ trông vườn trong lúc bạn ngủ.':'Rau củ chín có thể bị trộm trong lúc bạn ngủ.';
  if($('homeNote').textContent!==note)$('homeNote').textContent=note;
  $('eatHome').disabled=eaten||energy>=100;
  $('restNight').disabled=!night;
}

function eatAtHome(){
  const day=gameDay();
  if(!homeIsOpen('meal')||S.homeMealDay===day||Math.round(S.en??100)>=100)return;
  const before=S.en??100;
  S.en=Math.min(100,before+HOME_MEAL_ENERGY);
  S.homeMealDay=day;
  sfx('bell');say('Bạn vừa ăn cơm nhà và hồi '+Math.round(S.en-before)+' thể lực.');
  refreshHomeInfo();save();
}

function restAtHome(){
  if(!homeIsOpen('rest'))return;
  S.en=Math.min(100,(S.en??100)+40);
  const report=skipTime(20);
  refreshHomeInfo();say(report||'Bạn nghỉ ngơi một lát và thấy khỏe hơn.');sfx('bell');save();
}

function sleepAtHome(){
  if(!homeIsOpen('rest')||!isFarmNight())return;
  S.en=100;
  const report=skipTime(DAY_SECONDS-t%DAY_SECONDS+.5);
  rain=0;fade=1;closeShop();say(report?'Trời đã sáng. '+report:'Trời đã sáng. Bạn đã hồi đầy thể lực.');
}

function warehouseItemGroup(item){
  if(item.fishId||item.id.startsWith('farmfish_')||['fish','wild','egg','duck','milk','goatMilk'].includes(item.id))return 'cold';
  if(item.id==='guava'||item.id.startsWith('c')&&Object.hasOwn(CROPS,item.id.slice(1)))return 'produce';
  return 'supplies';
}

function openWarehouse(group){
  warehouseGroup=group;open=true;clearMovement();sfx('bell');$('wh').hidden=false;renderWH();
}

function neighborVisitHost(time=t){
  const phase=time%DAY_SECONDS/DAY_SECONDS;
  return phase>=.32&&phase<.44?NEIGHBOR_HOMES[(gameDay(time)-1)%NEIGHBOR_HOMES.length]:null;
}

function enterNeighbor(home){
  const host=neighborVisitHost();
  if(host&&host!==home){
    dest=DEST.indexOf(host);
    say(home.name+' đang sang '+host.n.toLowerCase()+' uống trà. Mũi tên chỉ đường đến đó.');
    return;
  }
  currentNeighborHome=home;
  neighborRoster=host?[host,...NEIGHBOR_HOMES.filter(neighbor=>neighbor!==host)]:[home];
  enter('neighbor');
}

function talkToNeighbor(neighbor){
  talkingNeighbor=neighbor;neighborLineIndex=0;
  open=true;clearMovement();sfx('bell');$('neighbor').hidden=false;
  $('neighborTitle').textContent=neighbor.name;
  $('neighborLine').textContent=neighborRoster.length===2?
    'Mời vào uống trà. '+neighborRoster.find(person=>person!==neighbor).name+' cũng đang ở đây.':
    'Mời vào ngồi chơi. Hôm nay nông trại thế nào rồi?';
  refreshNeighborTrade();
}

function neighborIsOpen(){
  return scene==='neighbor'&&open&&!paused&&!$('neighbor').hidden&&neighborRoster.includes(talkingNeighbor);
}

function neighborTrade(neighbor){
  const trade=NEIGHBOR_TRADES[neighbor.id];
  return {want:ITEMS.find(item=>item.id===trade.want),
    give:trade.get.map(([id,quantity])=>({item:ITEMS.find(entry=>entry.id===id),quantity}))};
}

function refreshNeighborTrade(){
  const {want,give}=neighborTrade(talkingNeighbor);
  const done=S.neighborTrades[talkingNeighbor.id]===gameDay();
  const button=$('neighborTrade');
  const details='Đổi '+want.t+' ×1 lấy '+give.map(({item,quantity})=>item.t+' ×'+quantity).join(' và ')+'.';
  if($('neighborOffer').textContent!==details)$('neighborOffer').textContent=details;
  const label=done?'Đã trao đổi hôm nay':want.g()<1?'Thiếu '+want.t:'Trao đổi';
  if(button.textContent!==label)button.textContent=label;
  button.disabled=done||want.g()<1;
}

function chatWithNeighbor(){
  if(!neighborIsOpen())return;
  const lines=NEIGHBOR_TRADES[talkingNeighbor.id].lines;
  $('neighborLine').textContent=lines[neighborLineIndex++%lines.length];
}

function exchangeWithNeighbor(){
  if(!neighborIsOpen())return;
  const id=talkingNeighbor.id,day=gameDay();
  const {want,give}=neighborTrade(talkingNeighbor);
  if(want.g()<1||S.neighborTrades[id]===day)return;
  want.s(want.g()-1);
  for(const {item,quantity} of give)item.s(item.g()+quantity);
  S.neighborTrades[id]=day;
  $('neighborLine').textContent='Cảm ơn đã mang nông sản qua. Cầm phần của bạn về dùng nhé!';
  sfx('buy');refreshNeighborTrade();hud();save();
}
