const DAY_SECONDS = 150;
const MORNING_END = .30;
const NIGHT_START = .55;
const MONTH_DAYS = 30;
const MARKET_SECONDS = 40;
const DRY_DAYS = 3;
const SEASON_CYCLE = 6;
const POST_ORDERS = [
  {item:'clua', amounts:[2,3,4], unitReward:20},
  {item:'wild', amounts:[1,2,2], unitReward:35},
  {item:'egg', amounts:[2,2,3], unitReward:28},
];
const WEIGHT_ORDERS = [
  {species:['ro','tre'], minimum:1000, reward:72},
  {species:['loc','chep'], minimum:2500, reward:118},
  {species:['me','lang','tra'], minimum:4000, reward:168},
];
const WEIGHT_ORDER_ID = 'weighedCatch';
let townPanel = null;
let townPanelStamp = '';

function gameDay(time=t){
  return Math.floor(time/DAY_SECONDS)+1;
}

function isFarmNight(time=t){
  return time%DAY_SECONDS>=DAY_SECONDS*NIGHT_START;
}

function isFloodSeason(time=t){
  return (gameDay(time)-1)%SEASON_CYCLE>=DRY_DAYS;
}

function marketIsOpen(time=t){
  return time%DAY_SECONDS<MARKET_SECONDS&&gameDay(time)===marketDate(time);
}

function gameMonth(time=t){
  return Math.floor((gameDay(time)-1)/MONTH_DAYS)+1;
}

function marketDate(time=t){
  const month=gameMonth(time);
  let value=S.marketSeed^Math.imul(month,0x9e3779b9);
  value=Math.imul(value^(value>>>16),0x7feb352d);
  value=Math.imul(value^(value>>>15),0x846ca68b);
  return (month-1)*MONTH_DAYS+((value^(value>>>16))>>>0)%MONTH_DAYS+1;
}

function marketSchedule(time=t){
  if(gameDay(time)+1===marketDate(time+DAY_SECONDS))return 'Chợ nổi họp sáng mai';
  return gameDay(time)<marketDate(time)?'Chợ nổi chưa họp tháng này':'Chợ nổi tháng này đã tan';
}

function guideToMarket(){
  if(!started||paused||open||taxiTrip||!marketIsOpen())return;
  if(isRentedBoat()){
    if(fish)return say('Hãy thu cần câu rồi nhờ bác lái đò chèo tới chợ nổi.');
    startBoatTrip(MARKET_MOOR,{label:'Ghe chợ nổi'});
    say('Bác lái đò đang chèo đưa bạn tới ghe chợ nổi.');
    sfx('water');hud();
    return;
  }
  dest=DEST.indexOf(boating?MARKET_MOOR:FLOAT_MARKET);
  say(boating?'Lái ghe tới phao chợ nổi rồi bấm E.':'Đến bến chợ nổi hoặc gọi shipper tới bến ghe.');
}

function refreshTownTime(){
  const day=gameDay(), phase=t%DAY_SECONDS, marketOpen=marketIsOpen();
  const season=isFloodSeason()?'Mùa nước nổi':'Mùa nước rút';
  const remaining=Math.ceil(MARKET_SECONDS-phase);
  const market=marketOpen?'Chợ nổi còn '+remaining+' giây':marketSchedule();
  const {period,wet}=anglingConditions();
  const status='Ngày '+day+' · Tháng '+gameMonth()+' · '+ACTIVITY_NAMES[period]+(wet?' có mưa':'')+' · '+season+' · '+market;
  if($('calendar').textContent!==status)$('calendar').textContent=status;
  const alert=$('marketAlert'),guide=$('marketGuide'),notice='🛶 Chợ nổi đang họp · '+remaining+' giây · Chỉ đường';
  alert.hidden=!marketOpen;
  if(marketOpen&&guide.textContent!==notice)guide.textContent=notice;
  if(started&&!paused&&marketOpen&&S.marketAnnouncedDay!==day){
    S.marketAnnouncedDay=day;sfx('bell');say('Chợ nổi đã họp ở bến sông! Mang hàng tới bán trước khi ghe rời bến.');save();
  }
  if(dest>=0&&((DEST[dest].seasonal&&!isFloodSeason())||(DEST[dest].marketOnly&&!marketOpen)))dest=-1;
  if(townPanel&&townPanelStamp!==day+':'+marketOpen)renderTown();
}

function openTown(panel){
  open=true;clearMovement();
  if(panel==='bank'){
    $('bankReceipt').textContent='';
    $('bankAmount').value='';
  }
  townPanel=panel;
  $('town').hidden=false;
  renderTown();
}

function renderTown(){
  const day=gameDay(), marketOpen=marketIsOpen(), list=$('townRows');
  townPanelStamp=day+':'+marketOpen;
  list.replaceChildren();
  $('marketSellAll').hidden=true;
  $('bankControls').hidden=townPanel!=='bank';
  if(TOWN_SERVICES.some(shop=>shop.k===townPanel)){
    $('townTitle').textContent=curShop.n;
    $('townInfo').textContent=MERCHANTS[townPanel].greeting;
    if(townPanel==='police')return renderPolice(list);
    if(townPanel==='fashion')return renderWardrobe(list);
    if(townPanel==='motors')return renderMotorShop(list);
    if(townPanel==='drivingSchool')return renderDrivingSchool(list);
    return refreshBank();
  }
  if(townPanel==='post'){
    const nearby=cartNear(POST);
    $('townTitle').textContent='Đơn hàng bưu điện';
    $('townInfo').textContent=nearby
      ? 'Ngày '+day+' · Đơn theo cân dùng trọng lượng ghi lại lúc câu.'
      : 'Kéo xe hàng đến trước bưu điện để giao nông sản. Các đơn đổi mỗi ngày.';
    for(const order of POST_ORDERS){
      const item=townTradeItem(order.item);
      const amount=order.amounts[(day-1)%order.amounts.length];
      const paid=deliveredToday(day,order.item);
      const reward=amount*order.unitReward;
      row(list,item.t+' ×'+amount,'Đang có '+item.g()+' · Thưởng '+reward+'đ',
        paid?'Đã giao':'Giao hàng',paid||!nearby||item.g()<amount,()=>{
          if(!canDeliver(day,order.item)||item.g()<amount)return;
          item.take(amount);
          recordDelivery(day,order.item);
          completeTrade(reward,'Đã giao '+item.t+' ×'+amount+'.');
        });
    }
    renderWeightOrder(list,day,nearby);
    return;
  }
  $('townTitle').textContent='Chợ nổi';
  $('townInfo').textContent=marketOpen
    ? 'Ghe thu mua rau củ, trứng, sữa và cá bạn mang theo. Giá cao hơn giá bán tại nhà hàng.'
    : marketSchedule()+'. Chợ họp vào sáng sớm một ngày ngẫu nhiên mỗi tháng.';
  if(!marketOpen)return;
  const offers=sells('market');
  $('marketSellAll').hidden=!offers.length;
  if(!offers.length)list.textContent='Bạn chưa mang hàng để bán.';
  for(const item of offers){
    row(list,item.t,item.pr+'đ mỗi món','Bán 1',false,()=>sellAtMarket(item.key));
  }
}

function sellAtMarket(key){
  if(!started||!open||paused||townPanel!=='market'||$('town').hidden||!marketIsOpen()||target()?.k!=='market')return;
  const offers=sells('market');
  if(key){
    const item=offers.find(offer=>offer.key===key);
    if(!item)return renderTown();
    item.take();return completeTrade(item.pr,'Đã bán 1 '+item.name+' ở chợ nổi.');
  }
  if(!offers.length)return renderTown();
  const total=offers.reduce((sum,item)=>sum+item.pr*item.n,0);
  offers.forEach(item=>item.all());
  completeTrade(total,'Đã bán hết hàng mang theo ở chợ nổi.');
}

function deliveredToday(day,id){
  return S.deliveries.day===day&&S.deliveries.ids.includes(id);
}

function canDeliver(day,id){
  return townPanel==='post'&&!paused&&gameDay()===day&&cartNear(POST)&&!deliveredToday(day,id);
}

function recordDelivery(day,id){
  if(S.deliveries.day!==day)S.deliveries={day,ids:[]};
  S.deliveries.ids.push(id);
}

function weighParcel(order){
  const fish=order.species.flatMap(id=>S.angling.weights[id].map(grams=>({id,grams})));
  fish.sort((a,b)=>a.grams-b.grams);
  const total=fish.reduce((sum,entry)=>sum+entry.grams,0);
  if(total<order.minimum)return {total,grams:0,items:[]};
  const single=fish.find(entry=>entry.grams>=order.minimum);
  if(single)return {total,grams:single.grams,items:[single]};
  let grams=0;
  const items=[];
  while(grams<order.minimum){
    const index=fish.findIndex(entry=>grams+entry.grams>=order.minimum);
    const [entry]=fish.splice(index<0?fish.length-1:index,1);
    items.push(entry);grams+=entry.grams;
  }
  return {total,grams,items};
}

function renderWeightOrder(list,day,nearby){
  const order=WEIGHT_ORDERS[(day-1)%WEIGHT_ORDERS.length];
  const parcel=weighParcel(order), paid=deliveredToday(day,WEIGHT_ORDER_ID);
  const names=order.species.map(id=>FISH_SPECIES[id].name).join(', ');
  const title='Đơn cá cân · Tối thiểu '+fishingWeight(order.minimum/1000);
  const weight=parcel.items.length
    ? 'Kiện '+fishingWeight(parcel.grams/1000)+' ('+parcel.items.length+' con)'
    : 'Đang mang '+fishingWeight(parcel.total/1000)+' đã cân';
  row(list,title,names+' · '+weight+' · Thưởng '+order.reward+'đ',
    paid?'Đã giao':'Giao kiện cá',paid||!nearby||!parcel.items.length,()=>{
      if(!canDeliver(day,WEIGHT_ORDER_ID))return;
      const current=weighParcel(order);
      if(!current.items.length)return;
      current.items.forEach(({id,grams})=>removeWeighedFish(id,grams));
      recordDelivery(day,WEIGHT_ORDER_ID);
      completeTrade(order.reward,'Đã giao kiện cá '+fishingWeight(current.grams/1000)+'.');
    });
}

function townTradeItem(id){
  if(id==='wild')return {t:'Cá câu phổ thông (cá rô, cá trê)',g:regularCatchCount,take:takeRegularCatch};
  const item=ITEMS.find(entry=>entry.id===id);
  return {...item,take:quantity=>item.s(item.g()-quantity)};
}

function completeTrade(amount,message){
  S.money+=amount;
  sfx('coin');
  say(message+' Nhận '+amount+'đ.');
  renderTown();
  hud();
  save();
}
