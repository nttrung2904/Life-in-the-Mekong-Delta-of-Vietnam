const VW=768,VH=512,$=id=>document.getElementById(id);
const cv=$("cv"),ctx=cv.getContext("2d",{alpha:false});
cv.width=VW;cv.height=VH;
let canvasWidth=cv.clientWidth||VW;
new ResizeObserver(([entry])=>{
  const {width,height}=entry.contentRect;
  canvasWidth=Math.min(width,height*VW/VH);
}).observe(cv);

function syncCanvasResolution(){
  if(canvasWidth<1)return;
  const width=Math.max(3,Math.min(4095,Math.round(canvasWidth*(window.devicePixelRatio||1)/3)*3));
  const height=width/3*2;
  if(cv.width===width&&cv.height===height)return;
  cv.width=width;cv.height=height;
  ctx.setTransform(width/VW,0,0,height/VH,0,0);
}

let LI=0,worldScale=1,worldWidth=VW,worldHeight=VH;
const worldScreenX=x=>(x-camX)*worldScale;
const worldScreenY=y=>(y-camY)*worldScale;

function outdoorShade(dayPhase){
  const nightProgress=Math.max(0,(dayPhase-NIGHT_START)/(1-NIGHT_START));
  return .34*Math.sin(nightProgress*Math.PI)+(rain>0?.07:0);
}
const NC=document.createElement('canvas'),nx=NC.getContext('2d');

function drawPed(p){
  const skin=PERSON_COMPLEXIONS[Math.floor(p.phase)%PERSON_COMPLEXIONS.length]||PERSON_COMPLEXIONS[0];
  drawPerson({x:p.x,y:p.y,d:p.f,walk:p.walk,phase:t*10+p.phase,shirt:p.c,hat:p.hat,skin});
}

function drawFarmhand(worker){
  drawPed(worker);
  const side=worker.f==='l'?-1:1,x=worker.x+side*9,y=worker.y-10;
  if(worker.harvesting){
    ctx.fillStyle='#805537';rr(x-6,y-2,12,8,2);
    ctx.fillStyle='#cf9c5a';rr(x-5,y-2,10,5,2);
    ctx.fillStyle='#779048';rr(x-4,y-4,8,3,1);
    return;
  }
  ctx.fillStyle='#496c6d';rr(x-4,y-3,8,6,2);
  ctx.strokeStyle='#6b9390';ctx.lineWidth=1.3;ctx.beginPath();
  ctx.moveTo(x-2,y-3);ctx.quadraticCurveTo(x,y-8,x+2,y-3);
  ctx.moveTo(x+side*3,y+1);ctx.lineTo(x+side*8,y-4);ctx.stroke();
  ctx.fillStyle='#8ab3ab';rr(x-2.8,y-2,5.6,1.3,.65);
  if(worker.watering){
    ctx.fillStyle='#d1f5e9';
    for(let i=0;i<3;i++){
      const p=(t*3+i/3)%1;
      rr(x+side*(8+p*8),y-4+p*10+p*p*9,1.45,1.8,.6);
    }
  }
}
/* ---- drawing ---- */
const rr=(x,y,w,h,r)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()};
const em=(s,x,y,z)=>{ctx.font=z+"px serif";ctx.fillText(s,x,y)};

function visible(x,y,w=0,h=0,padding=48){
  return x+w>=camX-padding&&x<=camX+worldWidth+padding&&y+h>=camY-padding&&y<=camY+worldHeight+padding;
}
const REGION_COLORS = [
  [ORCHARD,'#a8c966'],[FOREST,'#6c9d50'],[DOCK,'#a8b66b'],
  [COCONUT_ISLE,'#a8c477'],[MUD_BANK,'#bca67d'],[LOTUS,'#92b87f'],[MEADOW,'#a7c886'],
  [EAST_FIELD,'#a9bf70'],[SOUTH_WETLAND,'#81a66b'],[MOUNTAIN_RANGE,'#93a37a'],[PINE_FOREST,'#688b5a'],
];
const GRASS_COLORS=['#90b963','#93bc66','#96be69','#8fb862','#99c16b'];
function drawGround(){
  const lastColumn=Math.min(GW,Math.ceil((camX+worldWidth)/T)),lastRow=Math.min(GH,Math.ceil((camY+worldHeight)/T));
  const px=cv.width/worldWidth,py=cv.height/worldHeight;
  ctx.save();ctx.resetTransform();
  ctx.fillStyle=GRASS_COLORS[0];ctx.fillRect(0,0,cv.width,cv.height);
  for(let c=Math.floor(camX/T);c<lastColumn;c++)for(let r=Math.floor(camY/T);r<lastRow;r++){
    ctx.fillStyle=GRASS_COLORS[((c*7919+r*104729)^(c*r*17))%GRASS_COLORS.length];
    const x=Math.round((c*T-camX)*px),y=Math.round((r*T-camY)*py);
    ctx.fillRect(x,y,Math.round(((c+1)*T-camX)*px)-x,Math.round(((r+1)*T-camY)*py)-y);
  }
  ctx.restore();
  const farmLight=ctx.createRadialGradient(7*T,5*T,0,7*T,5*T,13*T);
  farmLight.addColorStop(0,'rgba(248,230,135,.22)');farmLight.addColorStop(1,'rgba(134,167,72,0)');
  ctx.fillStyle=farmLight;ctx.fillRect(T,T,18*T,12*T);
  ctx.fillStyle='#dcc491';
  ctx.fillRect(26*T,4*T,T,2*T);
  for(const {x,y,w,h} of FARM_WALKS)if(visible(x,y,w,h))rr(x,y,w,h,6);
  REGION_COLORS.forEach(([region,color])=>{
    const {x,y,w,h}=region.area;
    if(visible(x,y,w,h)){ctx.fillStyle=color;rr(x,y,w,h,20)}
  });
  ctx.fillStyle='#cbb480';
  DIRT_PATHS.forEach(({x,y,w,h})=>{if(visible(x,y,w,h))ctx.fillRect(x,y,w,h)});
  const dirtWalks=[...FARM_WALKS,...DIRT_PATHS];
  FL.forEach(([x,y],i)=>{
    if(!visible(x,y))return;
    if(x>26*T&&x<27*T&&y>4*T&&y<6*T||
       dirtWalks.some(path=>x>=path.x&&x<path.x+path.w&&y>=path.y&&y<path.y+path.h)){
      ctx.fillStyle='#bca16d';ctx.fillRect(x,y,4,2);return;
    }
    ctx.strokeStyle='#6f9e3b';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-2,y-5);ctx.moveTo(x,y);ctx.lineTo(x+2,y-5);ctx.stroke();
    if(i%4===0){ctx.fillStyle=['#fff','#f6e27a','#f49ac2'][i%3];ctx.beginPath();ctx.arc(x+6,y-2,2.2,0,7);ctx.fill()}});
  drawFloodPlain();

  // Keep paved surfaces above the terrain and dirt trails at intersections.
  drawWalks();
  ROADS.forEach(({x,y,w,h,axis})=>{if(visible(x,y,w,h))drawRoad(x,y,w,h,axis)});
  const layby=DELIVERY_LAYBY;
  if(visible(layby.x,layby.y,layby.w,layby.h)){
    ctx.fillStyle='#535959';rr(layby.x,layby.y,layby.w,layby.h,5);
    ctx.strokeStyle='#e6cb85';ctx.lineWidth=1;ctx.setLineDash([4,3]);
    ctx.strokeRect(layby.x+3,layby.y+4,layby.w-8,layby.h-8);ctx.setLineDash([]);
  }
  const bay=RIDE_DEPOT_BAY;
  if(visible(bay.x,bay.y,bay.w,bay.h)){
    ctx.fillStyle='#676b61';rr(bay.x,bay.y,bay.w,bay.h-7,4);
    ctx.strokeStyle='#ead396';ctx.lineWidth=1;ctx.strokeRect(bay.x+3,bay.y+4,bay.w-6,bay.h-14);
  }
  for(const {x,y,w,h,axis} of [...ROAD_MARKED_CROSSINGS,...CROSSINGS])drawCrosswalk(x,y,w,h,axis);
  ctx.fillStyle='rgba(255,255,255,.85)';for(let q=0;q<2*T;q+=11){ctx.fillRect(22*T,18*T+q+2,1.3*T,6);ctx.fillRect(29.85*T,6*T+q+2,1.3*T,6);ctx.fillRect(20*T+q+2,20*T,6,1.4*T)}
}
function drawFloodPlain(){
  const {x,y,w,h}=FLOOD_PLAIN;
  if(isFloodSeason()&&visible(x,y,w,h)){
    const water=ctx.createLinearGradient(x,y,x,y+h);
    water.addColorStop(0,'#82c2a5');water.addColorStop(1,'#458e96');
    ctx.fillStyle=water;ctx.fillRect(x,y,w,h);
    ctx.strokeStyle='rgba(233,255,248,.48)';ctx.lineWidth=2;ctx.beginPath();
    for(let i=0;i<16;i++){
      const sx=x+12+i*13,sy=y+16+(i*31)%(h-32);
      const wave=Math.sin(t*2+i)*3;
      ctx.moveTo(sx,sy);ctx.quadraticCurveTo(sx+5,sy+wave,sx+10,sy);
    }
    ctx.stroke();
  }
  for(const path of FLOOD_BYPASS){
    if(!visible(path.x,path.y,path.w,path.h))continue;
    const horizontal=path.w>path.h;
    ctx.fillStyle='#896145';ctx.fillRect(path.x,path.y,path.w,path.h);
    ctx.fillStyle='#bd9767';
    if(horizontal){
      for(let a=2;a<path.w-2;a+=8)ctx.fillRect(path.x+a,path.y+4,5,path.h-8);
    }else{
      for(let a=2;a<path.h-2;a+=8)ctx.fillRect(path.x+4,path.y+a,path.w-8,5);
    }
  }
}
function drawFence(){
  for(const {x1:ax,y1:ay,x2:bx,y2:by} of farmFence()){
    if(!visible(ax,ay,bx-ax,by-ay))continue;
    const vertical=ax===bx,length=bx-ax+by-ay;
    ctx.strokeStyle='#3a452c45';ctx.lineWidth=5;ctx.beginPath();
    ctx.moveTo(ax+3,ay+2);ctx.lineTo(bx+3,by+2);ctx.stroke();
    ctx.strokeStyle='#a27348';ctx.lineWidth=3;ctx.beginPath();
    for(const height of [7,13]){ctx.moveTo(ax,ay-height);ctx.lineTo(bx,by-height)}
    ctx.stroke();
    for(let offset=0;offset<=length;offset+=16){
      const px=vertical?ax:ax+offset,py=vertical?ay+offset:ay;
      ctx.fillStyle='#68492c';rr(px-2.5,py-18,5,18,1.5);
      ctx.fillStyle='#c49a5e';ctx.fillRect(px-1.5,py-17,1,14);
    }
  }
  drawGardenGate();
}
function drawHouse(x,y,w,h,c){
  if(!visible(x,y,w,h))return;
  const eave=y+h*.39,base=y+h,mid=x+w/2;
  ctx.fillStyle='#33452b32';rr(x-5,base-9,w+17,20,8);
  const wall=ctx.createLinearGradient(0,eave,0,base);
  wall.addColorStop(0,'#be9469');wall.addColorStop(.24,'#f4dfb4');wall.addColorStop(1,'#e3ba81');
  ctx.fillStyle=wall;rr(x,eave,w,base-eave,4);
  ctx.fillStyle='#8e634b';rr(x,base-5,w,5,2);
  ctx.fillStyle='#634135';rr(mid-12,base-h*.36,24,h*.36,4);
  ctx.fillStyle='#975c40';rr(mid-8,base-h*.36+4,16,h*.36-4,2);
  ctx.fillStyle='#f4cc78';rr(mid+3,base-12,3,3,1);
  for(const wx of [x+12,x+w-30]){
    const wy=y+h*.56;
    ctx.fillStyle='#7b5846';rr(wx-2,wy-2,22,20,3);
    ctx.fillStyle=LI>.05?'#ffd47a':'#8bc7c7';rr(wx,wy,18,15,2);
    ctx.fillStyle='#fff9db88';ctx.fillRect(wx+8,wy,2,15);ctx.fillRect(wx,wy+6,18,2);
    ctx.fillStyle='#9f684a';rr(wx-4,wy+14,26,4,2);
  }
  ctx.save();ctx.beginPath();ctx.moveTo(x-8,eave);ctx.lineTo(mid,y-6);
  ctx.lineTo(x+w+8,eave);ctx.closePath();ctx.clip();
  ctx.fillStyle=c;ctx.fillRect(x-8,y-6,w+16,eave-y+6);
  ctx.fillStyle='#221a2b32';ctx.fillRect(mid,y-6,w/2+8,eave-y+6);
  for(let row=0;y-3+row*7<eave;row++){
    const py=y-3+row*7;
    ctx.fillStyle='#1f252d33';ctx.fillRect(x-8,py+5,w+16,1);
    ctx.fillStyle='#fff2d451';ctx.fillRect(x-8,py+1,w+16,1);
    for(let px=x-8+(row%2)*6;px<x+w+8;px+=12)ctx.fillRect(px,py+2,1,3);
  }
  ctx.restore();
  ctx.strokeStyle='#392c33';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-8,eave);ctx.lineTo(mid,y-6);ctx.lineTo(x+w+8,eave);ctx.stroke();
  ctx.fillStyle='#734d36';rr(x-9,eave-1,w+18,5,2);
  ctx.fillStyle='#ce9d60';rr(mid-15,base-1,30,5,2);
}
function drawRoad(x,y,w,h,axis){
  ctx.fillStyle='#777665';ctx.fillRect(x-4,y-4,w+8,h+8);
  const g=axis==='h'?ctx.createLinearGradient(0,y,0,y+h):ctx.createLinearGradient(x,0,x+w,0);
  g.addColorStop(0,'#686b6a');g.addColorStop(.18,'#555a5c');g.addColorStop(.5,'#4c5153');g.addColorStop(.82,'#555a5c');g.addColorStop(1,'#686b6a');ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.strokeStyle='rgba(227,221,194,.72)';ctx.lineWidth=2;ctx.beginPath();
  if(axis==='h'){ctx.moveTo(x,y+5);ctx.lineTo(x+w,y+5);ctx.moveTo(x,y+h-5);ctx.lineTo(x+w,y+h-5)}else{ctx.moveTo(x+5,y);ctx.lineTo(x+5,y+h);ctx.moveTo(x+w-5,y);ctx.lineTo(x+w-5,y+h)}ctx.stroke();
  ctx.fillStyle='rgba(225,220,190,.7)';if(axis==='h'){for(let q=x+20;q<x+w;q+=42)ctx.fillRect(q,y+h/2-1,20,2)}else{for(let q=y+20;q<y+h;q+=42)ctx.fillRect(x+w/2-1,q,2,20)}
  ctx.globalAlpha=.12;ctx.strokeStyle='#d9d2b6';ctx.lineWidth=1;for(let q=0;q<9;q++){const px=x+(q*83+17)%Math.max(1,w),py=y+(q*47+11)%Math.max(1,h);ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+8,py+((q%3)-1)*2);ctx.stroke()}ctx.restore();
}
function drawCrosswalk(x,y,w,h,axis){
  ctx.save();ctx.fillStyle='rgba(244,240,220,.82)';
  if(axis==='h'){for(let q=x;q<x+w;q+=9)ctx.fillRect(q,y,4,h)}else{for(let q=y;q<y+h;q+=9)ctx.fillRect(x,q,w,4)}ctx.restore();
}
function drawWalks(){
  SW.forEach(([x,y,w,h])=>{if(!visible(x,y,w,h))return;const g=ctx.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#d8d1c1');g.addColorStop(1,'#b9b3a5');ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
    ctx.fillStyle='rgba(255,255,255,.11)';for(let i=0;i<w;i+=32)for(let j=0;j<h;j+=32)if(((i/32|0)+(j/32|0))%2===0)ctx.fillRect(x+i+1,y+j+1,30,30);
    ctx.strokeStyle='rgba(120,112,98,.45)';ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<=w;i+=32){ctx.moveTo(x+i,y);ctx.lineTo(x+i,y+h)}for(let j=0;j<=h;j+=32){ctx.moveTo(x,y+j);ctx.lineTo(x+w,y+j)}ctx.stroke();
    ctx.strokeStyle='rgba(92,85,73,.65)';ctx.lineWidth=2;ctx.strokeRect(x,y,w,h);ctx.strokeStyle='rgba(255,255,255,.32)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+2,y+2);ctx.lineTo(x+w-2,y+2);ctx.stroke()});
}
function drawLamp([x,y]){
  ctx.fillStyle='rgba(0,0,0,.2)';ctx.beginPath();ctx.ellipse(x,y,6,2.5,0,0,7);ctx.fill();
  ctx.fillStyle='#3b3f45';ctx.fillRect(x-4,y-3,8,3);ctx.fillRect(x-1.5,y-38,3,36);ctx.fillRect(x-1.5,y-40,9,3);
  ctx.fillStyle=LI>.05?'#fff2a8':'#9aa0a6';ctx.beginPath();ctx.arc(x+6,y-36,4,0,7);ctx.fill();
}
function nightLayer(shade){
  if(NC.width!==cv.width||NC.height!==cv.height){
    NC.width=cv.width;NC.height=cv.height;
    nx.setTransform(cv.width/VW,0,0,cv.height/VH,0,0);
  }
  const lights=[];
  if(LI>0){
    for(const [x,y] of LAMPS){
      if(visible(x,y,0,0,96))lights.push({x:x+6,y:y-6,r:88,bulb:y-36});
    }
    for(const {x,y} of [HOUSEP,WHP,DUCK_DOOR,REALTY,ARCADE_HALL,...NEIGHBOR_HOMES]){
      if(visible(x,y,0,0,76))lights.push({x,y:y-10,r:74});
    }
  }
  nx.globalCompositeOperation='source-over';nx.clearRect(0,0,VW,VH);
  nx.fillStyle='rgba(12,25,49,'+shade+')';nx.fillRect(0,0,VW,VH);
  nx.globalCompositeOperation='destination-out';
  for(const {x,y,r} of lights){
    const sx=worldScreenX(x),sy=worldScreenY(y),reach=r*worldScale;
    const g=nx.createRadialGradient(sx,sy,reach*.1,sx,sy,reach);
    g.addColorStop(0,'rgba(0,0,0,'+LI*.84+')');g.addColorStop(1,'rgba(0,0,0,0)');
    nx.fillStyle=g;nx.fillRect(sx-reach,sy-reach,reach*2,reach*2);
  }
  nx.globalCompositeOperation='source-over';ctx.drawImage(NC,0,0,VW,VH);
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const {x,y,r,bulb} of lights){
    const sx=worldScreenX(x),sy=worldScreenY(y),reach=r*.8*worldScale;
    const g=ctx.createRadialGradient(sx,sy,2,sx,sy,reach);
    g.addColorStop(0,'rgba(255,185,96,'+.155*LI+')');g.addColorStop(1,'rgba(255,185,96,0)');
    ctx.fillStyle=g;ctx.fillRect(sx-reach,sy-reach,reach*2,reach*2);
    if(bulb!=null){ctx.fillStyle='rgba(255,239,167,'+LI*.7+')';ctx.beginPath();ctx.arc(sx,worldScreenY(bulb),3.5*worldScale,0,7);ctx.fill()}
  }
  ctx.restore();
}

function drawEn(){
  const e=S.en==null?100:S.en;
  ctx.fillStyle='rgba(0,0,0,.45)';rr(38,10,92,14,7);ctx.fillStyle=e>25?'#f0c63c':'#e23b2e';rr(40,12,Math.max(2,88*e/100),10,5);
  ctx.fillStyle='#fff';ctx.font='700 10px "Baloo 2",sans-serif';ctx.fillText('⚡ '+Math.round(e),84,17);
  if(fade>0){ctx.fillStyle='rgba(0,0,0,'+fade+')';ctx.fillRect(0,0,VW,VH)}
}

function drawInterior(){
  if(scene==='home'){drawHomeRoom();return finishInterior('Nhà của bạn')}
  if(scene==='wh'){drawWarehouseRoom();return finishInterior('Kho và chuồng')}
  if(scene==='neighbor'){drawNeighborRoom();return finishInterior(currentNeighborHome.n)}
  const R=ROOM,arcade=scene==='arcade',merchant=MERCHANTS[curShop.k];
  const cx=R.x+R.w/2;
  ctx.fillStyle='#2a1d12';ctx.fillRect(0,0,VW,VH);
  ctx.fillStyle=arcade?'#bea783':'#cda978';ctx.fillRect(R.x,R.y,R.w,R.h);
  ctx.strokeStyle='#00000021';ctx.lineWidth=1;ctx.beginPath();
  for(let x=R.x;x<=R.x+R.w;x+=48){ctx.moveTo(x,R.y);ctx.lineTo(x,R.y+R.h)}
  for(let y=R.y;y<=R.y+R.h;y+=24){ctx.moveTo(R.x,y);ctx.lineTo(R.x+R.w,y)}
  ctx.stroke();
  ctx.fillStyle=arcade?'#30625b':merchant.color;ctx.fillRect(R.x,R.y,R.w,56);
  ctx.fillStyle='#00000038';ctx.fillRect(R.x,R.y+52,R.w,4);
  ctx.strokeStyle='#5a3a1e';ctx.lineWidth=8;ctx.strokeRect(R.x-4,R.y-4,R.w+8,R.h+8);
  ctx.fillStyle='#5a3a1e';rr(cx-30,R.y+R.h-8,60,14,5);
  ctx.fillStyle='#c0392b';rr(cx-24,R.y+R.h-28,48,16,5);
  if(arcade)drawArcadeRoom();else drawMerchantRoom(merchant);
  finishInterior(arcade?ARCADE_HALL.n:curShop.n);
}

function finishInterior(title){
  const cx=ROOM.x+ROOM.w/2;
  drawPlayer();
  if(tg&&!open){
    ctx.strokeStyle='#ffd23f';ctx.lineWidth=2.6;
    if(tg.k==='exit')ctx.strokeRect(cx-39,ROOM.y+ROOM.h-44,78,40);
    else if(tg.k==='neighborTalk'){
      ctx.beginPath();ctx.ellipse(tg.seat.x,tg.seat.y,17,7,0,0,Math.PI*2);ctx.stroke();
    }else{
      const fixture=tg.k==='counter'||tg.k==='arcadeDesk'?SHOP_COUNTER:tg.s;
      ctx.strokeRect(fixture.x-2,fixture.y-2,fixture.w+4,fixture.h+4);
    }
  }
  ctx.font='700 15px "Baloo 2",sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#211a1c';ctx.fillStyle='#fff5dc';
  ctx.strokeText(title,cx,ROOM.y-22);ctx.fillText(title,cx,ROOM.y-22);
  drawEn();
}

function drawMerchantRoom(merchant){
  const {x,y,w,h}=SHOP_COUNTER,mid=x+w/2;
  for(const shelf of SHOP_SHELVES){
    ctx.fillStyle='#523d2c40';rr(shelf.x-4,shelf.y+5,shelf.w+11,shelf.h,6);
    ctx.fillStyle='#704c36';rr(shelf.x,shelf.y,shelf.w,shelf.h,6);
    ctx.fillStyle='#aa8157';rr(shelf.x+6,shelf.y+6,shelf.w-12,shelf.h-12,4);
    merchant.goods.forEach((item,i)=>{
      const level=shelf.y+28+i*49;
      em(item,shelf.x+25,level,23);
      em(merchant.goods[(i+1)%merchant.goods.length],shelf.x+55,level+3,18);
      ctx.fillStyle='#654630';ctx.fillRect(shelf.x+4,level+12,shelf.w-8,5);
    });
  }
  ctx.fillStyle='#60432d36';rr(x-6,y+h-7,w+15,17,7);
  drawPed({x:mid,y:y+11,phase:0,walk:0,f:'d',c:merchant.color,hat:'#72533c'});
  ctx.fillStyle='#744b32';rr(x,y,w,h,5);
  ctx.fillStyle='#c58f59';rr(x-3,y,w+6,12,4);
  ctx.fillStyle='#e5af75';rr(x+3,y+2,w-6,3,1.5);
  ctx.fillStyle=merchant.color;rr(mid-52,y+18,104,19,4);
  ctx.fillStyle='#fff1cd';ctx.font='700 12px "Baloo 2",sans-serif';ctx.fillText(merchant.name,mid,y+28);
  ctx.fillStyle='#f8ecd0';ctx.font='700 11px "Baloo 2",sans-serif';ctx.fillText('CỬA RA',mid,ROOM.y+ROOM.h-20);
}

function drawArcadeRoom(){
  const {x,y,w,h}=SHOP_COUNTER,mid=x+w/2;
  ctx.fillStyle='#204840';rr(mid-123,ROOM.y+13,246,30,7);
  ctx.fillStyle='#f9df9e';ctx.font='700 16px "Baloo 2",sans-serif';ctx.fillText('TRUNG TÂM GIẢI TRÍ',mid,ROOM.y+28);
  for(const offset of [-156,156]){
    ctx.fillStyle='#d0a967';rr(mid+offset-3,ROOM.y+15,6,22,2);
    ctx.fillStyle='#ffdf8c';rr(mid+offset-5,ROOM.y+22,10,9,4);
  }
  const motifs=[['🎡','🎟️','🦀'],['♠','♦','♥']];
  SHOP_SHELVES.forEach((station,i)=>{
    const {x,y,w,h}=station;
    ctx.fillStyle='#553c294f';rr(x-3,y+5,w+10,h,10);
    ctx.fillStyle='#775237';rr(x,y,w,h,9);
    ctx.fillStyle='#37665b';rr(x+5,y+5,w-10,h-11,7);
    motifs[i].forEach((symbol,j)=>{
      const pos=y+28+j*51;
      ctx.fillStyle='#284f49';rr(x+12,pos-18,w-24,36,7);
      ctx.fillStyle='#fae5b6';em(symbol,x+w/2,pos,24);
    });
  });
  drawPed({x:mid,y:y+11,phase:2,walk:0,f:'d',c:'#a86c53',hat:'#513f41'});
  ctx.fillStyle='#72513a';rr(x,y,w,h,6);
  ctx.fillStyle='#b48a59';rr(x-3,y,w+6,13,5);
  ctx.fillStyle='#3a6658';rr(mid-68,y+19,136,18,4);
  ctx.fillStyle='#ffe4ae';ctx.font='700 12px "Baloo 2",sans-serif';ctx.fillText('QUẦY CHỌN TRÒ',mid,y+28);
  ctx.fillStyle='#f8ecd0';ctx.font='700 11px "Baloo 2",sans-serif';ctx.fillText('CỬA RA',mid,ROOM.y+ROOM.h-20);
}
function drawWater({x,y,w,h},radius,colors,river=false){
  if(!visible(x,y,w,h))return;
  ctx.fillStyle='#716344';rr(x-7,y-4,w+14,h+12,radius+4);
  ctx.fillStyle='#b2a47b';rr(x-5,y-5,w+10,h+10,radius+3);
  const water=river?ctx.createLinearGradient(x,y,x+w,y):ctx.createLinearGradient(x,y,x,y+h);
  colors.forEach(([position,color])=>water.addColorStop(position,color));
  ctx.fillStyle=water;rr(x,y,w,h,radius);
  ctx.save();
  ctx.beginPath();ctx.roundRect(x,y,w,h,radius);ctx.clip();
  const start=Math.max(0,Math.floor((camY-y-20)/13));
  const end=Math.min(Math.ceil(h/13),Math.ceil((camY+worldHeight-y+20)/13));
  for(let i=start;i<end;i++){
    const wy=y+i*13+9, wx=x+12+((i*101+37)%(w-25))+Math.sin(t*1.7+i)*9;
    const span=11+(i*13)%26, fade=.13+(1+Math.sin(t*2.1+i))*.12;
    ctx.strokeStyle='rgba(235,255,242,'+fade+')';ctx.lineWidth=i%3===0?2:1;
    ctx.beginPath();ctx.moveTo(wx,wy);ctx.quadraticCurveTo(wx+span*.5,wy-2.6,wx+span,wy);ctx.stroke();
    if(i%3===0){
      ctx.fillStyle='rgba(20,68,83,.16)';rr(wx-25,wy+5,span+30,2,1);
    }
  }
  if(river){
    ctx.strokeStyle='rgba(195,243,207,.34)';ctx.lineWidth=2;
    for(const edge of [x+5,x+w-5]){
      ctx.beginPath();
      for(let i=start;i<end;i++)ctx.lineTo(edge+Math.sin(i*.85+t)*2,y+i*13+5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawFarmParcel(){
  const {x,y,w,h}=FIELD_PARCEL;
  if(!visible(x,y,S.upgrades.field2?18*T:w,h))return;
  const owned=S.upgrades.field;
  ctx.fillStyle=owned?'#8cb65d':'#9fac69';rr(x,y,w,h,owned?0:9);
  if(owned){
    const mid=5*T,front=y-13;
    ctx.save();ctx.lineWidth=20;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#d6ba85';
    ctx.beginPath();ctx.moveTo(6.5*T,front);ctx.lineTo(mid+11,front);
    ctx.quadraticCurveTo(mid,front,mid,front+12);ctx.lineTo(mid,y+22);ctx.stroke();
    ctx.restore();
  }else{
    ctx.strokeStyle='#bfc17a';ctx.lineWidth=2;ctx.setLineDash([5,6]);
    ctx.strokeRect(x+6,y+6,w-12,h-12);ctx.setLineDash([]);
    for(let i=0;i<18;i++){
      const gx=x+10+(i*53)%(w-20),gy=y+10+(i*31)%(h-20);
      ctx.strokeStyle=i%2?'#788b50':'#bec782';ctx.lineWidth=1.5;ctx.beginPath();
      ctx.moveTo(gx,gy);ctx.quadraticCurveTo(gx-4,gy-5,gx-4,gy-9);
      ctx.moveTo(gx,gy);ctx.quadraticCurveTo(gx+4,gy-7,gx+6,gy-10);ctx.stroke();
    }
    ctx.fillStyle='#66482d';rr(x+w/2-3,y+56,6,25,2);rr(x+w/2-48,y+42,96,22,4);
    ctx.fillStyle='#f1d69f';ctx.font='700 11px "Baloo 2",sans-serif';ctx.fillText('ĐẤT PHÍA NAM',x+w/2,y+53);
  }
  if(S.upgrades.field2){
    const extra=tileRect(7.5,13,11.5,4);
    ctx.fillStyle='#8cb65d';ctx.fillRect(extra.x,extra.y,extra.w,extra.h);
    ctx.fillStyle='#d9c99c';ctx.font='700 11px "Baloo 2",sans-serif';
    ctx.fillText('ĐẤT MỞ RỘNG',extra.x+extra.w/2,extra.y+17);
  }
}

function drawCanalFarm(){
  for(const bed of activeFarmBeds().filter(bed=>bed.upgrade==='field3'||bed.upgrade==='field4')){
    const {x,y,w,h}=farmBedArea(bed);
    if(!visible(x,y,w,h))continue;
    const north=bed.upgrade==='field3';
    ctx.fillStyle='#658649';rr(x-4,y-4,w+8,h+8,8);
    ctx.fillStyle='#b8a16d';rr(x-1,y-1,w+2,h+2,6);
    ctx.fillStyle='#dcc491';
    if(north)rr(15*T,5.78*T,.83*T,1.3*T,5);
    else{
      rr(12.8*T,12.68*T,4.03*T,.6*T,5);
      rr(16.13*T,12.76*T,.7*T,.82*T,5);
    }
  }
}

function drawFarmPond(){
  const pond=farmPond(),{x,y,w,h}=pond;
  if(!visible(x,y,w,h))return;
  drawWater(pond,14,[[0,'#a0d9c5'],[.3,'#5caeb1'],[1,'#2d748c']]);
  for(const [fx,fy] of [[.14,.19],[.21,.27],[.85,.72],[.91,.66],[.68,.19]]){
    const lx=x+w*fx,ly=y+h*fy;
    ctx.fillStyle='#4e8e58';ctx.beginPath();ctx.ellipse(lx,ly,9,5,-.18,0,Math.PI*1.82);ctx.lineTo(lx,ly);ctx.fill();
    if(fx<.2||fx>.9){ctx.fillStyle='#f3b0a7';ctx.beginPath();ctx.ellipse(lx,ly-3,5,2.4,0,0,7);ctx.fill()}
  }
  drawPondFish(pond);
  drawSwimmingDucks(pond);
}

function drawKennel(){
  const {x,y}=DOGHOUSE;
  ctx.fillStyle='#46553938';rr(x-15,y-4,32,9,4);
  ctx.fillStyle='#af7750';rr(x-13,y-20,26,20,4);
  ctx.fillStyle='#683f2b';rr(x-5,y-15,10,15,4);
  ctx.fillStyle='#a95134';ctx.beginPath();ctx.moveTo(x-16,y-18);ctx.lineTo(x,y-31);ctx.lineTo(x+16,y-18);ctx.fill();
  ctx.strokeStyle='#e4a069';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#d2b085';rr(x-10,y+1,19,3,1);
  ctx.fillStyle='#406e78';rr(x+12,y+1,9,4,2);ctx.fillStyle='#97d7d5';rr(x+13,y+1,7,2,1);
}

function walkRoute(points,progress){
  const steps=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let distance=Math.max(0,Math.min(1,progress))*steps.reduce((total,len)=>total+len,0);
  for(let i=0;i<steps.length;i++){
    const len=steps[i];
    if(!len)continue;
    if(distance<=len){
      const [ax,ay]=points[i],[bx,by]=points[i+1],fraction=distance/len;
      return {x:ax+(bx-ax)*fraction,y:ay+(by-ay)*fraction,left:bx<ax};
    }
    distance-=len;
  }
  const [x,y]=points.at(-1);
  return {x,y,left:false};
}

function dogPose(eventAge){
  const home=[DOGHOUSE.x,DOGHOUSE.y+7],pathY=7.6*T;
  if(eventAge>=0&&eventAge<5&&watchEvent.protectedFarm){
    const route=[[16.25*T,pathY],[17.65*T,pathY],[18.65*T,pathY],[17.65*T,pathY],[16.25*T,pathY]];
    return {...walkRoute(route,eventAge/5),running:true};
  }
  if(!isFarmNight()){
    const move=Math.sin(t*1.15);
    return {x:home[0]+move*7,y:home[1],left:move<0,running:false};
  }
  const route=[home,[7*T,pathY],[17.4*T,pathY],[7*T,pathY],home];
  return {...walkRoute(route,((t-DAY_SECONDS*NIGHT_START)%DAY_SECONDS)%20/20),running:true};
}

function drawDog({x,y,left,running}){
  ctx.fillStyle='#25362745';ctx.beginPath();ctx.ellipse(x,y,13,4,0,0,7);ctx.fill();
  const step=running?Math.sin(t*22)*3:0;
  ctx.save();ctx.translate(x,y);ctx.scale(left?-1:1,1);
  ctx.strokeStyle='#795034';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();
  ctx.moveTo(-9,-8);ctx.quadraticCurveTo(-16,-8,-17,-13+Math.sin(t*12)*3);
  ctx.moveTo(-7,-5);ctx.lineTo(-7+step,0);ctx.moveTo(5,-5);ctx.lineTo(5-step,0);ctx.stroke();
  ctx.fillStyle='#bb814c';rr(-12,-13,24,10,5);
  ctx.fillStyle='#e4b67a';rr(-9,-7,19,4,2);rr(2,-18,14,12,5);
  ctx.fillStyle='#805233';rr(4,-19,5,9,3);
  ctx.fillStyle='#f5d8a7';rr(9,-11,9,5,3);
  ctx.fillStyle='#30251e';rr(12,-15,2,2,1);rr(16,-11,3,3,1);
  ctx.fillStyle='#336b56';rr(2,-12,3,8,1);ctx.fillStyle='#ffe08b';rr(3,-6,3,3,1);
  ctx.restore();
}

function thiefPose(age){
  const {x,y,protectedFarm}=watchEvent,pathY=FARM_GATE.y;
  const route=[[19.5*T,pathY],[18*T,pathY]];
  if(protectedFarm)route.push([17.8*T,pathY]);
  else if(y>FIELD_PARCEL.y){
    route.push([6.5*T,pathY],[6.5*T,12.4*T],[x,13.4*T],[x,y]);
  }else route.push([x,pathY],[x,y]);
  const leaving=age>=2.8;
  const fraction=Math.min(1,leaving?(age-2.8)/2.8:age/2.8);
  return {...walkRoute(leaving?route.reverse():route,fraction),carrying:leaving&&!protectedFarm};
}

function drawThief({x,y,left,carrying}){
  const step=Math.sin(t*19)*4;
  drawPed({x,y,phase:t*10,walk:1,f:left?'l':'r',c:'#374459',hat:'#252c3f'});
  ctx.fillStyle='#28313f';rr(x-5,y-29,10,4,2);
  ctx.fillStyle='#eedab4';rr(x+(left?-4:2),y-28,2,1,1);
  if(carrying){
    const sx=x+(left?9:-9);
    ctx.fillStyle='#936646';rr(sx-5,y-20+step*.3,10,12,4);
    ctx.fillStyle='#b5b664';rr(sx-3,y-21+step*.3,6,4,2);
  }
}
function drawLotuses(){
  const {x,y,w,h}=LOTUS_POND;
  if(!visible(x,y,w,h))return;
  for(let i=0;i<21;i++){
    const px=x+22+(i*67)%(w-46),py=y+18+(i*53)%(h-38)+Math.sin(t*1.1+i)*1.7;
    ctx.fillStyle=i%2?'#619c54':'#478454';ctx.beginPath();
    ctx.ellipse(px,py,12,7,.16,.1,Math.PI*1.82);ctx.lineTo(px,py);ctx.fill();
    ctx.strokeStyle='rgba(211,239,151,.42)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px-9,py+1);ctx.stroke();
    if(i%3!==0)continue;
    for(let petal=-1;petal<=1;petal++){
      ctx.fillStyle=petal===0?'#ffd9e9':'#e989b1';
      ctx.beginPath();ctx.ellipse(px+petal*4,py-4,3,6,petal*.54,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle='#f5d87e';ctx.beginPath();ctx.arc(px,py-3,2,0,Math.PI*2);ctx.fill();
  }
}
function drawReedBank(){
  const bank=RIVER.x+RIVER.w+5, start=Math.max(0,Math.floor((camY-RIVER.y)/37));
  for(let i=start;i<Math.min(RIVER.h/37, start+16);i++){
    const y=RIVER.y+12+i*37, x=bank+(i%3)*4;
    if(y>PIER.y-12&&y<PIER.y+PIER.h+12||y>BRIDGE.y-12&&y<BRIDGE.y+BRIDGE.h+12)continue;
    if(!visible(x,y))continue;
    ctx.fillStyle='rgba(65,70,41,.2)';ctx.beginPath();ctx.ellipse(x,y,11,3,0,0,Math.PI*2);ctx.fill();
    for(let j=-1;j<=1;j++){
      const tip=x+j*6+Math.sin(t*1.6+i+j)*2;
      ctx.strokeStyle=j===0?'#507b43':'#7b9a53';ctx.lineWidth=2;ctx.beginPath();
      ctx.moveTo(x+j*3,y);ctx.quadraticCurveTo(x+j*6,y-8,tip,y-15-j*3);ctx.stroke();
      ctx.fillStyle='#7c5a3e';rr(tip-1,y-18-j*3,3,7,2);
    }
  }
}
function drawPierDeck({x,y,w,h},rail=false){
  if(!visible(x,y,w,h))return;
  ctx.fillStyle='rgba(32,51,50,.24)';rr(x-2,y+6,w+4,h+6,5);
  ctx.fillStyle='#795337';rr(x,y,w,h,5);
  for(let i=3;i<w-4;i+=9){
    ctx.fillStyle=i%4===0?'#c19964':'#b68e59';ctx.fillRect(x+i,y+3,7,h-6);
    ctx.fillStyle='rgba(66,43,32,.27)';ctx.fillRect(x+i+2,y+9,1,3);ctx.fillRect(x+i+2,y+h-13,1,3);
  }
  if(rail){
    ctx.fillStyle='#705039';rr(x,y-5,w,8,3);rr(x,y+h-5,w,7,3);
    ctx.fillStyle='#b88c5e';
    for(let i=7;i<w;i+=28){rr(x+i,y-8,5,11,2);rr(x+i,y+h-8,5,11,2)}
  }
}
function drawPump(){
  const {x,y}=PUMP;
  if(!visible(x,y,T,T))return;
  ctx.fillStyle='#ae9870';rr(x-17,y-12,34,21,4);
  if(!S.pumpOwned){
    ctx.strokeStyle='#80633c';ctx.lineWidth=1.5;ctx.setLineDash([4,3]);ctx.strokeRect(x-13,y-9,26,15);ctx.setLineDash([]);
    return;
  }
  const running=pumpPulseUntil>t;
  ctx.strokeStyle=running?'#8edffa':'#417688';ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(x+8,y-6);ctx.lineTo(POND.x+4,y-6);ctx.stroke();
  ctx.fillStyle='#234754';rr(x-13,y-12,24,19,6);
  ctx.fillStyle='#4f9cab';rr(x-12,y-10,19,13,5);
  ctx.fillStyle='#577271';ctx.fillRect(x-16,y-11,5,15);
  ctx.fillStyle=running?'#a4ef74':'#fbd05d';ctx.beginPath();ctx.arc(x-3,y-5,3,0,Math.PI*2);ctx.fill();
}
function drawNewRegions(){
  drawMountainRange();
  drawWater(RIVER,0,[[0,'#71b3a6'],[.25,'#408b91'],[.59,'#2d7185'],[1,'#81bdb0']],true);
  drawReedBank();
  drawPierDeck(PIER);
  drawPierDeck(BRIDGE,true);
  drawWater(LOTUS_POND,27,[[0,'#83bea5'],[.37,'#599e93'],[1,'#367e81']]);
  drawWater(SOUTH_LAKE,23,[[0,'#88bd9d'],[.45,'#519a9b'],[1,'#2c657b']]);
  drawSouthLakeReeds();
  drawLotuses();
  if(marketIsOpen()){
    drawMarketBoat(62.45*T,25.75*T,'#b85938','#d59148');
    drawMarketBoat(66.55*T,25.25*T,'#798244','#85ab58');
    drawMarketBoat(64.45*T,29.6*T,'#426e98','#daa45c');
    drawMarketBoat(66.67*T,30.47*T,'#985b78','#97bd9e');
    drawRiverBuoy(MARKET_MOOR,'#efad47');
  }
  const hut=TACKLE_HUT;
  if(visible(hut.x,hut.y,hut.w,hut.h)){
    drawHouse(hut.x,hut.y,hut.w,hut.h,'#226d70');
    ctx.fillStyle='#e7b771';rr(hut.x+6,hut.y+hut.h*.54,hut.w-12,7,3);
    em('🎣',hut.x+hut.w*.8,hut.y+hut.h+9,19);
  }
  const label=(name,x,y)=>{
    if(!visible(x,y))return;
    ctx.fillStyle='#604228';ctx.fillRect(x-2,y,4,17);rr(x-43,y-12,86,20,5);
    ctx.fillStyle='#fff5cf';ctx.font='700 12px "Baloo 2",sans-serif';ctx.fillText(name,x,y-2);
  };
  label('Vườn ổi',ORCHARD.x,ORCHARD.y-15);
  label('Bến câu cá',DOCK.x-2.7*T,DOCK.y-T);
  label(marketIsOpen()?'Chợ nổi':'Bến chợ nổi',FLOAT_MARKET.x,FLOAT_MARKET.y+T);
  label('Hồ lớn',FISHING_SPOTS[0].x-T*.9,FISHING_SPOTS[0].y-T*.7);
  label('Rừng tràm',FOREST.x,FOREST.y-15);
  label(MOUNTAIN_RANGE.label,MOUNTAIN_RANGE.x,MOUNTAIN_RANGE.y-15);
  label(PINE_FOREST.label,PINE_FOREST.x,PINE_FOREST.y-18);
  label(SOUTH_WETLAND.label,SOUTH_WETLAND.x,SOUTH_WETLAND.y-12);
  label('Đồ câu',TACKLE_SHOP.x,TACKLE_SHOP.y-39);
  label('Mua bán ghe',BOAT_RENTAL.x,BOAT_RENTAL.y-14);
  label('Cầu gỗ',BRIDGE.x+26,BRIDGE.y-12);
  for(const region of [COCONUT_ISLE,MUD_BANK,LOTUS,MEADOW])label(region.label,region.x,region.y-18);
  if(isFloodSeason()){
    const spot=FISHING_SPOTS.find(s=>s.seasonal);
    label(spot.n,spot.x,spot.y+T);
  }
  drawRiverBuoy(BOAT_MOOR,'#f2c66b');
  for(const point of BOAT_SPOTS)drawRiverBuoy(point,'#ef8163');
}

function drawMountainRange(){
  const {x,y,w,h}=MOUNTAIN_RANGE.area;
  if(!visible(x,y,w,h))return;
  ctx.save();
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  const base=y+h;
  const ridge=(points,color)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,base);
    points.forEach(([px,py])=>ctx.lineTo(px,py));
    ctx.lineTo(x+w,base);ctx.closePath();ctx.fill();
  };
  ridge([[x+75,base-76],[x+164,base-142],[x+254,base-72],[x+365,base-169],[x+468,base-78],[x+555,base-132],[x+w,base-59]],'#91a687');
  ridge([[x,base-45],[x+103,base-111],[x+211,base-48],[x+326,base-119],[x+431,base-54],[x+533,base-102],[x+w,base-39]],'#6f896d');
  ctx.fillStyle='#e2e8d2';
  for(const [peakX,peakY,size] of [[x+164,base-142,24],[x+365,base-169,30],[x+555,base-132,22]]){
    ctx.beginPath();ctx.moveTo(peakX-size,peakY+20);ctx.lineTo(peakX,peakY);ctx.lineTo(peakX+size,peakY+25);
    ctx.lineTo(peakX+9,peakY+16);ctx.lineTo(peakX,peakY+23);ctx.lineTo(peakX-9,peakY+14);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}

function drawSouthLakeReeds(){
  const {x,y,w,h}=SOUTH_LAKE;
  if(!visible(x,y,w,h))return;
  for(const [side,level] of [[.08,.02],[.24,.02],[.78,.02],[.9,.04],[.13,.98],[.84,.97]]){
    const px=x+w*side,py=y+h*level;
    ctx.strokeStyle='#5d803f';ctx.lineWidth=1.6;ctx.beginPath();
    for(let i=-2;i<=2;i++){
      ctx.moveTo(px+i*3,py);
      ctx.quadraticCurveTo(px+i*4,py-7,px+i*6,py-11+(i+2)%3*3);
    }
    ctx.stroke();
    ctx.fillStyle='#795339';rr(px-1,py-13,2,6,1);
  }
}
function drawRiverBuoy(point,color){
  if(!visible(point.x,point.y))return;
  const x=point.x,y=point.y+Math.sin(t*2.4+point.y)*1.8;
  ctx.fillStyle='rgba(10,42,51,.32)';ctx.beginPath();ctx.ellipse(x,y+5,13,5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#624b37';rr(x-1.5,y-17,3,19,1);
  ctx.fillStyle=color;rr(x-7,y-5,14,11,4);rr(x,y-17,8,5,2);
  ctx.fillStyle='#f8edc9';ctx.fillRect(x-6,y-1,12,3);
  if(!boating)return;
  ctx.font='700 11px "Baloo 2",sans-serif';ctx.strokeStyle='#234b53';ctx.lineWidth=3;
  ctx.strokeText(point.n,x,y-25);ctx.fillText(point.n,x,y-25);
}
function drawMarketBoat(x,y,color,produce){
  if(!visible(x,y,64,30))return;
  const bob=Math.sin(t*3+y)*2;
  ctx.save();ctx.translate(x,y+bob);
  ctx.fillStyle='#4e3526';ctx.beginPath();ctx.moveTo(-31,-5);
  ctx.quadraticCurveTo(-19,19,21,9);ctx.lineTo(34,-7);
  ctx.quadraticCurveTo(0,3,-31,-5);ctx.fill();
  ctx.fillStyle=color;rr(-18,-10,37,13,4);
  ctx.fillStyle='#eed49b';ctx.fillRect(-15,-9,4,11);ctx.fillRect(12,-9,4,11);
  ctx.fillStyle='#f3cb54';rr(-8,-16,17,12,3);
  for(const offset of [-22,12]){
    ctx.fillStyle='#79553c';rr(offset,-5,12,8,2);
    for(let i=0;i<3;i++){ctx.fillStyle=produce;rr(offset+1+i*3.2,-6-(i%2),3.25,3.2,1.3)}
  }
  drawPed({x:-14,y:4,f:'l',phase:2,walk:0,c:color,hat:'#e6c75a'});
  ctx.strokeStyle='#583924';ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(21,0);ctx.lineTo(21,-27);ctx.stroke();
  ctx.strokeStyle='#694e36';ctx.beginPath();ctx.moveTo(21,-23);ctx.lineTo(14,-24);ctx.stroke();
  ctx.fillStyle=produce;rr(12,-24,5,8,2);
  ctx.fillStyle='#d86b44';ctx.beginPath();ctx.moveTo(22,-26);ctx.lineTo(35,-22);ctx.lineTo(22,-17);ctx.fill();
  ctx.restore();
}
function drawMini(){
  const mw=210,mh=mw*GH/GW,mx=VW-mw-10,my=10,k=mw/(GW*T),R=(x,y,w,h)=>ctx.fillRect(mx+x*T*k,my+y*T*k,w*T*k,h*T*k);
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='rgba(20,30,10,.9)';rr(mx-5,my-5,mw+10,mh+10,8);
  ctx.fillStyle='#6fa043';ctx.fillRect(mx,my,mw,mh);ctx.fillStyle='#86bd55';R(1,1,18,12);
  if(S.upgrades.field)R(FIELD_PARCEL.x/T,FIELD_PARCEL.y/T,FIELD_PARCEL.w/T,FIELD_PARCEL.h/T);
  if(S.upgrades.field2)R(7.5,13,11.5,4);
  REGION_COLORS.forEach(([region,color])=>{
    const {x,y,w,h}=region.area;ctx.fillStyle=color;R(x/T,y/T,w/T,h/T);
  });
  ctx.fillStyle='#d9c08f';DIRT_PATHS.forEach(({x,y,w,h})=>R(x/T,y/T,w/T,h/T));
  ctx.fillStyle='#9a9a94';ROADS.forEach(({x,y,w,h})=>R(x/T,y/T,w/T,h/T));
  const pond=farmPond();
  ctx.fillStyle='#3b8fd4';R(pond.x/T,pond.y/T,pond.w/T,pond.h/T);R(3,21,13,8);
  R(RIVER.x/T,RIVER.y/T,RIVER.w/T,RIVER.h/T);
  R(LOTUS_POND.x/T,LOTUS_POND.y/T,LOTUS_POND.w/T,LOTUS_POND.h/T);
  R(SOUTH_LAKE.x/T,SOUTH_LAKE.y/T,SOUTH_LAKE.w/T,SOUTH_LAKE.h/T);
  if(isFloodSeason())R(FLOOD_PLAIN.x/T,FLOOD_PLAIN.y/T,FLOOD_PLAIN.w/T,FLOOD_PLAIN.h/T);
  ctx.fillStyle='#bb9269';R(PIER.x/T,PIER.y/T,PIER.w/T,PIER.h/T);
  R(BRIDGE.x/T,BRIDGE.y/T,BRIDGE.w/T,BRIDGE.h/T);
  ctx.fillStyle='#f5c376';R(TACKLE_HUT.x/T,TACKLE_HUT.y/T,TACKLE_HUT.w/T,TACKLE_HUT.h/T);
  R(BOAT_RENTAL.x/T-.5,BOAT_RENTAL.y/T-.45,1,.9);
  if(boating){
    ctx.fillStyle='#ffd67b';
    for(const p of [BOAT_MOOR,...BOAT_SPOTS])R(p.x/T-.65,p.y/T-.65,1.3,1.3);
  }
  if(marketIsOpen()){ctx.fillStyle='#fff097';R(MARKET_MOOR.x/T-.55,MARKET_MOOR.y/T-.55,1.1,1.1)}
  FLOOD_BYPASS.forEach(({x,y,w,h})=>R(x/T,y/T,w/T,h/T));
  ctx.fillStyle='#8a5a34';activeFarmBeds().forEach(({x,y,start,end})=>R(x,y,5,(end-start)/5));R(DUCK_HUT.x/T,DUCK_HUT.y/T,DUCK_HUT.w/T,DUCK_HUT.h/T);
  BLD.forEach(([x,y,w,h,c,l])=>{ctx.fillStyle=['NHÀ HÀNG','HẠT GIỐNG','THÚ NUÔI','NHÀ','KHO & CHUỒNG','NHÀ ĐẤT','GIẢI TRÍ'].includes(l)?'#e0a21b':'#b9a98a';R(x,y,w,h)});
  ctx.fillStyle='#e0a21b';R(24,1,5,3);
  if(S.pumpOwned){ctx.fillStyle='#59c9dd';R(PUMP.x/T-.45,PUMP.y/T-.45,.9,.9)}
  ctx.strokeStyle='#8a5a34';ctx.lineWidth=1.5;ctx.beginPath();
  for(const {x1,y1,x2,y2} of farmFence()){
    ctx.moveTo(mx+x1*k,my+y1*k);ctx.lineTo(mx+x2*k,my+y2*k);
  }
  if(gateSwing<.83){
    const {x,y,h}=FARM_GATE_SPAN;
    ctx.moveTo(mx+x*k,my+y*k);ctx.lineTo(mx+x*k,my+(y+h)*k);
  }
  ctx.stroke();
  ctx.font='700 9px "Baloo 2",sans-serif';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';ctx.fillStyle='#fff';
  const labels=[
    ['Nhà vườn',9.5,8],['Thị trấn',34,5],['Nhà đất',35,10.4],['Bưu điện',40,16],
    ['Vườn ổi',55,12],['Hồ lớn',9.5,25],['Rừng tràm',37,34],
    ['Chợ nổi',51,21.5],['Đồ câu',56.5,25.5],['Bến sông',57.5,30],
    ['Đầm Sen',77,32],['Cù lao Dừa',76.5,42.5],['Bãi Bồi',75.5,49.5],
    ['Ruộng ven kênh',93,24],['Hồ Tràm Nam',43.5,57],
  ];
  for(const [label,x,y] of labels){
    const inset=ctx.measureText(label).width/2+3;
    const tx=Math.max(mx+inset,Math.min(mx+mw-inset,mx+x*T*k)),ty=my+y*T*k;
    ctx.strokeText(label,tx,ty);ctx.fillText(label,tx,ty);
  }
  ctx.fillStyle='#8a5a34';ctx.beginPath();ctx.arc(mx+C.x*k,my+C.y*k,2.5,0,7);ctx.fill();
  let txt='G / Chỉ đường';
  if(dest>=0){const d=DEST[dest],dx=d.x-P.x,dy=d.y-P.y,dist=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
    ctx.strokeStyle='#ffd23f';ctx.lineWidth=2;ctx.beginPath();ctx.arc(mx+d.x*k,my+d.y*k,5+2*Math.sin(t*6),0,7);ctx.stroke();
    txt='→ '+d.n+' · '+Math.round(dist/T)+' ô';
    if(dist>70){
      ctx.save();ctx.translate(worldScreenX(P.x)+Math.cos(a)*64,worldScreenY(P.y-20)+Math.sin(a)*64);ctx.rotate(a);
      ctx.fillStyle='#ffd23f';ctx.strokeStyle='#333';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(12,0);
      ctx.lineTo(-6,-9);ctx.lineTo(-2,0);ctx.lineTo(-6,9);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    }
  }
  ctx.fillStyle='#ffd23f';ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(mx+P.x*k,my+P.y*k,4,0,7);ctx.fill();ctx.stroke();
  ctx.font='700 11px "Baloo 2",sans-serif';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.8)';ctx.fillStyle='#fff';ctx.strokeText(txt,mx+mw/2,my+mh+16);ctx.fillText(txt,mx+mw/2,my+mh+16);
  ctx.restore();
}
function drawTree(c,r,type){
  const x=c*T+16,y=r*T+T-4;ctx.fillStyle='rgba(0,0,0,.24)';ctx.beginPath();ctx.ellipse(x+3,y,18,6,0,0,Math.PI*2);ctx.fill();
  if(type==='palm')return drawPalm(x,y);
  if(type==='pine'){
    ctx.fillStyle='#674a32';ctx.fillRect(x-2,y-18,4,18);
    for(let tier=0;tier<4;tier++){
      const top=y-52+tier*11,halfWidth=17-tier*2;
      ctx.fillStyle=['#245b3a','#2e7143','#39844a','#4a9852'][tier];
      ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x-halfWidth,top+24);ctx.lineTo(x+halfWidth,top+24);ctx.closePath();ctx.fill();
      ctx.fillStyle='rgba(191,224,153,.28)';ctx.beginPath();ctx.moveTo(x,top+3);ctx.lineTo(x-3,top+18);ctx.lineTo(x+2,top+18);ctx.closePath();ctx.fill();
    }
    return;
  }
  const trunk=ctx.createLinearGradient(x-4,0,x+4,0);trunk.addColorStop(0,'#51391f');trunk.addColorStop(.5,'#8a5b30');trunk.addColorStop(1,'#49351f');ctx.fillStyle=trunk;ctx.beginPath();ctx.moveTo(x-3,y-3);ctx.lineTo(x-4,y-19);ctx.lineTo(x+2,y-22);ctx.lineTo(x+4,y-3);ctx.closePath();ctx.fill();
  const leaf=ctx.createRadialGradient(x-6,y-31,2,x,y-24,23);leaf.addColorStop(0,'#75c866');leaf.addColorStop(.55,'#3d9a4b');leaf.addColorStop(1,'#236b37');ctx.fillStyle=leaf;ctx.beginPath();ctx.arc(x,y-24,18,0,Math.PI*2);ctx.fill();
  [[-10,-21,10],[-12,-29,9],[8,-20,10],[10,-29,9],[0,-37,10]].forEach(([dx,dy,rad],i)=>{ctx.fillStyle=i%2?'#358747':'#4aa854';ctx.beginPath();ctx.arc(x+dx,y+dy,rad,0,Math.PI*2);ctx.fill()});
  ctx.fillStyle='rgba(190,239,133,.3)';[[-9,-31],[1,-40],[9,-27]].forEach(([dx,dy])=>{ctx.beginPath();ctx.ellipse(x+dx,y+dy,4,2,-.45,0,Math.PI*2);ctx.fill()});
  if(type==='guava'){
    ctx.fillStyle=t<S.guavaReadyAt?'#81b368':'#d6e991';
    [[-9,-20],[9,-25],[2,-34]].forEach(([dx,dy])=>{ctx.beginPath();ctx.arc(x+dx,y+dy,3,0,7);ctx.fill()});
  }else if(type==='melaleuca'||type==='orchard'){
    ctx.strokeStyle='#c1b18b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x-1,y-22);ctx.stroke();
    ctx.fillStyle='rgba(228,241,158,.68)';
    [[-10,-34],[2,-40],[12,-31]].forEach(([dx,dy])=>{ctx.beginPath();ctx.ellipse(x+dx,y+dy,4,2,-.4,0,7);ctx.fill()});
  }
}
function drawPalm(x,y){
  const sway=Math.sin(t*1.6+x)*2;
  ctx.strokeStyle='#88654a';ctx.lineWidth=7;ctx.beginPath();
  ctx.moveTo(x,y);ctx.quadraticCurveTo(x-7,y-24,x+4,y-46);ctx.stroke();
  ctx.strokeStyle='#ba9665';ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(x-2,y-1);ctx.quadraticCurveTo(x-10,y-23,x+3,y-46);ctx.stroke();
  for(const [dx,dy,bend,color] of [[-30,-38,-17,'#487c41'],[-24,-53,-12,'#609347'],[0,-64,10,'#87ad59'],[27,-53,7,'#6a9d50'],[31,-39,-7,'#568c46'],[13,-28,10,'#477b46']]){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x+4,y-46);
    ctx.quadraticCurveTo(x+dx*.7,y-49+bend,x+dx+sway,y+dy);
    ctx.quadraticCurveTo(x+dx*.42,y-36+bend*.45,x+4,y-46);ctx.fill();
  }
  ctx.fillStyle='#d9a15b';rr(x-4,y-46,11,6,3);
}
function drawCrop(k,bx,by,r,b){
  const s=.45+Math.min(r,1)*.55,h=by+b;
  ctx.lineWidth=2;ctx.strokeStyle='#3f8f3a';ctx.fillStyle='#4fae4a';
  if(r<.35){[-5,5].forEach(d=>{ctx.beginPath();ctx.ellipse(bx+d,h-4,4,2.5,d>0?-.6:.6,0,7);ctx.fill()});return}
  if(k==='lua'){for(let q=-1;q<=1;q++){ctx.beginPath();ctx.moveTo(bx+q*6,h);ctx.quadraticCurveTo(bx+q*7,h-12*s,bx+q*9+Math.sin(t*2+q)*1.5,h-20*s);ctx.stroke();if(r>=1){ctx.fillStyle='#f0c63c';ctx.beginPath();ctx.ellipse(bx+q*9,h-21*s,2.5,5,0,0,7);ctx.fill()}}}
  else if(k==='carot'){for(let q=-1;q<=1;q++){ctx.beginPath();ctx.moveTo(bx+q*5,h-3);ctx.lineTo(bx+q*8,h-15*s);ctx.stroke()}if(r>=1){ctx.fillStyle='#f08a24';[-6,0,6].forEach(q=>{ctx.beginPath();ctx.moveTo(bx+q-3,h-3);ctx.lineTo(bx+q+3,h-3);ctx.lineTo(bx+q,h+3);ctx.fill()})}}
  else if(k==='cachua'){ctx.beginPath();ctx.arc(bx,h-9*s,9*s,0,7);ctx.fill();if(r>=1){ctx.fillStyle='#e23b2e';[[-5,-6],[5,-9],[0,-2]].forEach(([a,c2])=>{ctx.beginPath();ctx.arc(bx+a,h+c2,3.5,0,7);ctx.fill()})}}
  else if(k!=='dua'){ctx.beginPath();ctx.arc(bx,h-9*s,8*s,0,7);ctx.fill();if(r>=1){ctx.fillStyle=CROPS[k].col;[[-5,-7],[5,-9],[0,-2],[-6,-1],[6,-3]].forEach(([a,c2])=>{ctx.beginPath();ctx.arc(bx+a,h+c2,3.2,0,7);ctx.fill()})}}
  else{ctx.fillStyle=r>=1?'#2f9c4a':'#4fae4a';ctx.beginPath();ctx.ellipse(bx,h-7*s,11*s,8*s,0,0,7);ctx.fill();if(r>=1){ctx.strokeStyle='#1c6e32';ctx.lineWidth=1.5;[-4,0,4].forEach(q=>{ctx.beginPath();ctx.moveTo(bx+q,h-14);ctx.lineTo(bx+q,h);ctx.stroke()})}}
}
function drawPlot(p,i){
  const[cx0,cy0]=pc(i),x=cx0-16,y=cy0-16,wet=p.s===3&&p.w>0;
  if(!visible(x,y,T,T))return;
  ctx.fillStyle='#614125';rr(x+1,y+2,T-2,T-1,6);
  ctx.fillStyle=p.s===1?'#86aa4e':wet?'#67412d':'#a87344';rr(x+2,y+1,T-4,T-4,5);
  if(p.s>1){
    ctx.fillStyle=wet?'#4a3024':'#875737';for(let k=0;k<3;k++)rr(x+5,y+7+k*8,T-10,3,1);
    ctx.fillStyle=wet?'#9b74504f':'#f0c18f66';for(let k=0;k<3;k++)ctx.fillRect(x+7,y+10+k*8,T-14,1);
    ctx.fillStyle='#f6ddad30';ctx.fillRect(x+5,y+3,T-10,2);
  }
  else{ctx.strokeStyle='#5e8f33';ctx.lineWidth=1.5;ctx.beginPath();for(let k=0;k<4;k++){const a=x+6+k*7,b=y+10+(k%2)*10;ctx.moveTo(a,b);ctx.lineTo(a-2,b-5);ctx.moveTo(a,b);ctx.lineTo(a+2,b-5)}ctx.stroke()}
  if(p.s===3){const r=p.p/CROPS[p.c].time,rd=cropReady(p);drawCrop(p.c,x+16,y+T-9,r,rd?Math.sin(t*6)*1.5:0);
    if(!rd){ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(x+5,y+T-6,T-10,3);ctx.fillStyle='#f4e04d';ctx.fillRect(x+5,y+T-6,(T-10)*r,3);
      const needed=cropCareNeeded(p);
      if(needed)em(needed==='spray'?'🐛':'🌿',x+T-8,y+8,12);
      else if(p.w<=0){ctx.fillStyle='#d9534f';ctx.beginPath();ctx.arc(x+T-6,y+6,3,0,7);ctx.fill()}
    }
    else{ctx.fillStyle='rgba(255,240,150,'+(.5+.5*Math.sin(t*5))+')';ctx.beginPath();ctx.arc(x+T-6,y+6,2.5,0,7);ctx.fill()}
    if(p.f){ctx.fillStyle='rgba(255,226,115,'+(.55+.35*Math.sin(t*7+i)+.2)+')';ctx.beginPath();ctx.arc(x+T-7,y+T-7,2.4,0,7);ctx.fill()}}
}
function drawPlayer(){
  drawPerson({x:P.x,y:P.y,d:P.d,walk:P.m?1:0,phase:t*13,shirt:'#276d67',skin:'#e7b792',farmer:true});
}
function drawBoatPlayer(){
  const {x,y,d}=P;
  const angle=d==='r'?0:d==='l'?Math.PI:d==='d'?Math.PI/2:-Math.PI/2;
  const underBridge=y>=BRIDGE.y-4&&y<=BRIDGE.y+BRIDGE.h+4;
  ctx.save();
  if(underBridge)ctx.globalAlpha=.48;
  ctx.translate(x,y);ctx.rotate(angle);
  if(P.m){
    const wake=(t*9)%7;
    ctx.strokeStyle='rgba(228,253,240,.57)';ctx.lineWidth=1.5;ctx.beginPath();
    ctx.moveTo(-13-wake,0);ctx.lineTo(-31-wake,-10);
    ctx.moveTo(-13-wake,0);ctx.lineTo(-31-wake,10);ctx.stroke();
  }
  ctx.fillStyle='#573828';ctx.beginPath();ctx.moveTo(-23,0);
  ctx.quadraticCurveTo(-7,-16,12,-12);ctx.lineTo(24,0);
  ctx.lineTo(12,12);ctx.quadraticCurveTo(-7,16,-23,0);ctx.fill();
  ctx.fillStyle='#b28555';rr(-14,-8,29,16,6);
  ctx.fillStyle='#765236';ctx.fillRect(-8,-9,4,18);ctx.fillRect(6,-9,4,18);
  ctx.strokeStyle='#deb67e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-11,7);ctx.lineTo(12,13);ctx.stroke();
  ctx.restore();
  ctx.save();
  if(underBridge)ctx.globalAlpha=.48;
  ctx.translate(0,-4);drawPlayer();ctx.restore();
}
function draw(){
  syncCanvasResolution();
  ctx.textAlign="center";ctx.textBaseline="middle";
  const dayPhase=(t%DAY_SECONDS)/DAY_SECONDS,shade=outdoorShade(dayPhase);
  LI=Math.min(1,Math.max(0,(shade-.075)/.245));
  if(scene){drawInterior();return}
  worldScale=gameExpanded()?1.12:1;
  worldWidth=VW/worldScale;worldHeight=VH/worldScale;
  const px=cv.width/worldWidth,py=cv.height/worldHeight;
  camX=Math.floor(Math.min(Math.max(P.x-worldWidth/2,0),GW*T-worldWidth)*px)/px;
  camY=Math.floor(Math.min(Math.max(P.y-worldHeight/2,0),GH*T-worldHeight)*py)/py;
  ctx.save();ctx.scale(worldScale,worldScale);ctx.translate(-camX,-camY);drawGround();
  drawNewRegions();
  drawFarmParcel();
  drawCanalFarm();
  drawFarmPond();
  drawPump();
  for(const bed of FARM_BEDS.slice(0,2)){
    const {x,y,w,h}=farmBedArea(bed);
    if(!visible(x,y,w,h))continue;
    ctx.fillStyle='#68834b';rr(x-5,y-5,w+10,h+10,8);
    ctx.fillStyle='#baa16d';rr(x-2,y-2,w+4,h+4,6);
  }
  S.plots.forEach(drawPlot);drawFence();
  BLD.forEach(([x,y,w,h,color,label,style])=>{
    if(!visible(x*T,y*T,w*T,h*T))return;
    const paint=style==='townhouse'?drawTownhouse:style==='villa'?drawGardenVilla:drawHouse;
    paint(x*T,y*T,w*T,h*T,color);
    if(label){
      const mx=(x+w/2)*T,my=(y+h*(style==='townhouse' ? .59 : .44))*T;
      ctx.font='700 11px "Baloo 2",sans-serif';
      const signWidth=Math.max(72,ctx.measureText(label).width+12);
      ctx.fillStyle='#5d382d';rr(mx-signWidth/2,my-9,signWidth,16,4);
      ctx.fillStyle='#fff1d4';ctx.fillText(label,mx,my-1);
    }
  });
  drawWater(LAKE,31,[[0,'#81cabb'],[.46,'#4b9aa6'],[1,'#337f94']]);
  SHOPS.slice(1).forEach((s,i)=>em(['👨‍🍳','🧑‍🌾','👩‍🌾'][i],s.x,s.y,22));
  em('📋',REALTY.x,REALTY.y,20);
  em('🎡',ARCADE_HALL.x,ARCADE_HALL.y,20);
  ctx.fillStyle='#7a2a1c';rr(22.2*T,4.4*T,56,18,4);ctx.fillStyle='#fff';ctx.font='700 11px "Baloo 2",sans-serif';ctx.fillText('THỊ TRẤN',22.2*T+28,4.4*T+10);
  // shop
  ctx.save();ctx.translate(11*T,0);ctx.fillStyle='#f3e2b3';rr(13*T,2*T,5*T,2*T,4);ctx.strokeStyle='rgba(120,80,30,.25)';ctx.lineWidth=1;for(let k=1;k<4;k++){ctx.beginPath();ctx.moveTo(13*T,2*T+k*16);ctx.lineTo(18*T,2*T+k*16);ctx.stroke()}ctx.fillStyle=LI>.05?'#ffe08a':'#9fd3f0';rr(13.4*T,2.4*T,1.2*T,T,3);rr(16.4*T,2.4*T,1.2*T,T,3);
  for(let k=0;k<10;k++){ctx.fillStyle=k%2?'#f4efe0':'#c0392b';ctx.fillRect(13*T-6+k*(5*T+12)/10,T,(5*T+12)/10,T+6)}ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(13*T-6,2*T+2,5*T+12,4);
  ctx.fillStyle='#7a2a1c';rr(14.2*T,1.2*T,2.6*T,.8*T,6);ctx.fillStyle='#fff';ctx.font='700 15px "Baloo 2",sans-serif';ctx.fillText('TẠP HÓA',15.5*T,1.6*T);
  ctx.fillStyle="#6b4a2a";rr(15*T+2,2.6*T,T-4,1.4*T,3);
  em("🧺",13.9*T,3.3*T,18);em("🥬",17.1*T,3.3*T,18);ctx.restore();em("👵",SHOP.x,SHOP.y,24);
  drawDuckHouse();
  if(S.guardDog)drawKennel();
  const tree=([c,r,type])=>drawTree(c,r,type);
  const visibleTrees=TREES.filter(([c,r])=>visible(c*T,r*T,T,T));
  visibleTrees.filter(([c,r])=>(r+1)*T-4<=P.y).forEach(tree);
  LAMPS.filter(([x,y])=>visible(x,y)).forEach(drawLamp);
  const actors=[...VEHICLES.filter(o=>visible(o.x,o.y)).map(o=>({y:o.y+o.spec.width,paint:()=>drawVehicle(o)})),...PEDS.filter(o=>visible(o.x,o.y)).map(o=>({y:o.y,paint:()=>drawPed(o)})),{y:C.y,paint:drawCart}];
  if(!taxiTrip?.passenger)actors.push({y:P.y,paint:boating?drawBoatPlayer:drawPlayer});
  const delivery=deliveryActors();
  for(const vehicle of [...rideRoadVehicles(),delivery.vehicle]){
    if(vehicle&&visible(vehicle.x,vehicle.y))actors.push({y:vehicle.y+vehicle.spec.width,paint:()=>drawVehicle(vehicle)});
  }
  for(const courier of [delivery.courier,rideActors().courier]){
    if(courier&&visible(courier.x,courier.y))actors.push({y:courier.y,paint:()=>drawDeliveryCourier(courier)});
  }
  for(const key of Object.keys(WORKER_ROLES)){
    const worker=farmhandPose(key);
    if(worker&&visible(worker.x,worker.y))actors.push({y:worker.y,paint:()=>drawFarmhand(worker)});
  }
  const eventAge=watchEvent?t-watchEvent.start:-1;
  if(S.guardDog){
    const dog=dogPose(eventAge);
    if(visible(dog.x,dog.y))actors.push({y:dog.y,paint:()=>drawDog(dog)});
  }
  if(eventAge>=0&&eventAge<5.6){
    const thief=thiefPose(eventAge);
    if(visible(thief.x,thief.y))actors.push({y:thief.y,paint:()=>drawThief(thief)});
  }
  actors.sort((a,b)=>a.y-b.y).forEach(o=>o.paint());
  visibleTrees.filter(([c,r])=>(r+1)*T-4>P.y).forEach(tree);
  // highlight
  if(tg&&!open){ctx.strokeStyle="#ffd23f";ctx.lineWidth=3;
    if(tg.k==="plot"){const[cx,cy]=pc(tg.i);ctx.strokeRect(cx-15,cy-15,30,30)}
    else if(tg.k==="pond"){const {x,y,w,h}=tg.s;ctx.strokeRect(x-2,y-2,w+4,h+4)}
    else if(tg.k==="home"||tg.k==="wh"){const p=tg.k==="home"?HOUSEP:WHP;ctx.beginPath();ctx.arc(p.x,p.y,20,0,7);ctx.stroke()}else if(tg.k==="cart"){ctx.beginPath();ctx.arc(C.x,C.y-2,21,0,7);ctx.stroke()}else if(tg.s){ctx.beginPath();ctx.arc(tg.s.x,tg.s.y,22,0,7);ctx.stroke()}}
  if(fish){
    const water=fish.spot.water||fish.spot;
    const bx=fish.spot.cast?.x??Math.min(Math.max(P.x,water.x+20),water.x+water.w-20);
    const by=fish.spot.cast?.y??Math.min(Math.max(P.y,water.y+20),water.y+water.h-20);
    const tug=fish.st!=='wait',bt=tug?Math.sin(t*28)*2+3:Math.sin(t*3);
    if(fish.st==='reel'){
      ctx.save();ctx.beginPath();ctx.rect(water.x,water.y,water.w,water.h);ctx.clip();
      const sweep=t*5.2,heading=Math.atan2(4.1*Math.cos(sweep*.68),-10*Math.sin(sweep));
      const size=.72+Math.min(.44,fish.kg*.063);
      drawFishSprite(fish.id,bx+Math.cos(sweep)*10,by+7+Math.sin(sweep*.68)*6,{heading,size,phase:t*30,alpha:.89});
      ctx.restore();
    }
    const radius=4+(t*(tug?24:9))%14;
    ctx.strokeStyle=tug?'rgba(240,255,237,.72)':'rgba(240,255,237,.34)';
    ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(bx,by+bt,radius,radius*.47,0,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(P.x,P.y-30);ctx.quadraticCurveTo((P.x+bx)/2,Math.min(P.y,by)-(tug?23:45),bx,by+bt);ctx.stroke();ctx.fillStyle='#e23b2e';ctx.beginPath();ctx.arc(bx,by+bt,4,0,7);ctx.fill();if(fish.st==='bite'){ctx.fillStyle='#fff';ctx.font='700 20px "Baloo 2",sans-serif';ctx.fillText('!',bx,by-14)}
  }
  ctx.font='700 14px "Baloo 2",sans-serif';
  for(const effect of fx){
    const {s,x,y,l,fishId}=effect;
    ctx.globalAlpha=Math.min(1,l);
    const textX=fishId?x+13:x;
    if(fishId)drawFishSprite(fishId,textX-ctx.measureText(s).width/2-16,y,{size:.83,phase:t*11});
    ctx.strokeStyle='#333';ctx.lineWidth=3;ctx.strokeText(s,textX,y);ctx.fillStyle='#fff';ctx.fillText(s,textX,y);
  }
  ctx.globalAlpha=1;
  ctx.restore();
  if(shade>0)nightLayer(shade);
  if(rain>0){ctx.strokeStyle="rgba(200,225,255,.6)";ctx.lineWidth=1;ctx.beginPath();for(let k=0;k<80;k++){const x=(k*53)%VW,y=(k*31+t*320)%VH;ctx.moveTo(x,y);ctx.lineTo(x-3,y+10)}ctx.stroke()}
  const barnAlertY=WHP.y-4*T-20;
  if(visible(WHP.x,barnAlertY,0,0,70))drawBarnNeeds(worldScreenX(WHP.x),worldScreenY(barnAlertY));
  drawEn();drawMini();
  em(rain>0?"🌧️":isFarmNight()?"🌙":"☀️",20,20,18);
}

