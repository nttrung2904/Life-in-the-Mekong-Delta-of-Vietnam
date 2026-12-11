const BOAT_FEE=25,BOAT_PRICE=180,BOAT_SPEED=140;
let boating = false;

function boatBlocked(x,y){
  return x<RIVER.x+14||x>RIVER.x+RIVER.w-14||y<RIVER.y+20||y>RIVER.y+RIVER.h-20||
    (x<PIER.x+PIER.w+10&&y>PIER.y-12&&y<PIER.y+PIER.h+12);
}

function boatTarget(){
  let target=null, nearest=34;
  const points=marketIsOpen()?[MARKET_MOOR,BOAT_MOOR,...BOAT_SPOTS]:[BOAT_MOOR,...BOAT_SPOTS];
  for(const point of points){
    const distance=Math.hypot(P.x-point.x,P.y-point.y);
    if(distance<nearest){
      nearest=distance;
      target={k:point===BOAT_MOOR?'dockBoat':point===MARKET_MOOR?'market':'fishing',s:point};
    }
  }
  return target;
}

function offerBoatRental(){
  open=true;clearMovement();
  $('boatRental').hidden=false;
  renderBoatShop();
}

function renderBoatShop(){
  $('hireBoat').textContent=S.boatOwned?'Lái ghe của bạn':'Thuê ghe · '+BOAT_FEE+'đ';
  $('hireBoat').disabled=!S.boatOwned&&S.money<BOAT_FEE;
  $('buyBoat').hidden=S.boatOwned;
  $('buyBoat').disabled=S.money<BOAT_PRICE;
  $('buyBoat').textContent='Mua ghe · '+BOAT_PRICE+'đ';
  $('boatInfo').textContent=S.boatOwned?'Ghe của bạn đang neo tại bến. Lái tới phao chợ nổi khi chợ họp.':
    'Mua ghe để dùng lâu dài hoặc thuê theo chuyến. Chợ họp thì lái ghe tới phao chợ nổi để bán hàng.';
}

function canBoardBoat(){
  return started&&open&&!paused&&!boating&&!$('boatRental').hidden&&target()?.k==='rentBoat';
}

function buyBoat(){
  if(!canBoardBoat()||S.boatOwned||S.money<BOAT_PRICE)return;
  S.money-=BOAT_PRICE;S.boatOwned=true;
  sfx('coin');say('Đã mua ghe. Bạn có thể lấy ghe ở bến bất cứ lúc nào.');
  renderBoatShop();hud();save();
}

function hireBoat(){
  if(!canBoardBoat()||(!S.boatOwned&&S.money<BOAT_FEE))return;
  if(!S.boatOwned)S.money-=BOAT_FEE;
  boating=true;pull=false;fish=null;dest=-1;
  P.x=BOAT_MOOR.x;P.y=BOAT_MOOR.y;P.d='d';P.m=0;
  fade=.45;tg=target();
  closeShop();
  say((S.boatOwned?'Đã lên ghe.':'Đã thuê ghe.')+' Dùng phím di chuyển để lái và G để chọn điểm đến.');
  sfx('water');
}

function returnBoat(){
  if(!started||paused||open||!boating)return;
  boating=false;fish=null;dest=-1;clearMovement();
  P.x=BOAT_RENTAL.x;P.y=BOAT_RENTAL.y;P.d='l';P.m=0;
  fade=.45;tg=target();
  say(S.boatOwned?'Đã về bến và neo ghe của bạn.':'Đã về bến và trả ghe.');
  sfx('clack');hud();save();
}
