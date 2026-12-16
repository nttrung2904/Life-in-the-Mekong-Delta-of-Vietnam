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
const LC=document.createElement('canvas'),lx=LC.getContext('2d');
let nightLayerKey='';
function radialLightSprite(radius,color,innerRadius){
  const canvas=document.createElement('canvas'),size=Math.ceil(radius*2),context=canvas.getContext('2d');
  canvas.width=canvas.height=size;
  const center=size/2,gradient=context.createRadialGradient(center,center,innerRadius,center,center,radius);
  gradient.addColorStop(0,color);gradient.addColorStop(1,'rgba(0,0,0,0)');
  context.fillStyle=gradient;context.fillRect(0,0,size,size);
  return canvas;
}
const NIGHT_LIGHT_SPRITES=new Map([88,74].map(radius=>[radius,{
  mask:radialLightSprite(radius,'rgba(0,0,0,1)',radius*.1),
  glow:radialLightSprite(radius*.8,'rgba(255,185,96,1)',2),
}]));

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
  [EAST_FIELD,'#a9bf70'],[SOUTH_WETLAND,'#81a66b'],[PARK,'#88b875'],[MOUNTAIN_RANGE,'#93a37a'],[PINE_FOREST,'#688b5a'],
  [FISHING_VILLAGE,'#9ab677'],[MANGO_GROVE,'#8ebe68'],[EAST_WETLAND,'#7aa96f'],[SOUTH_RICE_FIELD,'#a6c660'],[SW_PALM_GROVE,'#79ad5c'],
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
  drawFloodBypass();

  // Keep paved surfaces above the terrain and dirt trails at intersections.
  drawWalks();
  ROADS.forEach(({x,y,w,h,axis,fourLane})=>{if(visible(x,y,w,h))drawRoad(x,y,w,h,axis,fourLane)});
  const garageBay=PERSONAL_GARAGE_BAY;
  if(visible(garageBay.x,garageBay.y,garageBay.w,garageBay.h)){
    const {x,y,w}=garageBay,height=5.375*T-y;
    ctx.fillStyle='#626f70';rr(x,y,w,height+3,4);
    ctx.strokeStyle='#edcf80';ctx.lineWidth=1.4;
    ctx.strokeRect(x+6,y+3,w-12,height-8);
    ctx.fillStyle='#f3e8be';ctx.font='700 11px "Baloo 2",sans-serif';ctx.fillText('BÃI NHẬN XE',x+w/2,y+height-11);
  }
  // Clean intersection asphalt boxes and realistic stop bars / corner markings.
  for(const [ix,iy,iw,ih,isMain] of [[19.375*T,5.375*T,3.25*T,3.25*T,true],[19.375*T,17.375*T,3.25*T,3.25*T,true],[89*T,69*T,1.8*T,1.8*T,false]]){
    if(!visible(ix,iy,iw,ih,24))continue;
    ctx.fillStyle='#4b5053';ctx.fillRect(ix,iy,iw,ih);
    ctx.fillStyle='rgba(36,40,42,.18)';ctx.beginPath();ctx.ellipse(ix+iw/2,iy+ih/2,iw*.36,ih*.36,0,0,Math.PI*2);ctx.fill();
    if(isMain){
      ctx.fillStyle='rgba(238,233,213,.76)';
      ctx.fillRect(ix+3,iy-3,iw/2-5,2.5);
      ctx.fillRect(ix+iw/2+2,iy+ih+.5,iw/2-5,2.5);
      ctx.fillRect(ix+iw+.5,iy+3,2.5,ih/2-5);
      if(iy>10*T)ctx.fillRect(ix-3,iy+ih/2+2,2.5,ih/2-5);
    }
  }
  drawFreightNetwork();
  drawOneWayMarkings();
  const layby=DELIVERY_LAYBY;
  if(visible(layby.x,layby.y,layby.w,layby.h)){
    ctx.fillStyle='#535959';rr(layby.x,layby.y,layby.w,layby.h,5);
    ctx.strokeStyle='#e6cb85';ctx.lineWidth=1;ctx.setLineDash([4,3]);
    ctx.strokeRect(layby.x+3,layby.y+4,layby.w-6,layby.h-8);ctx.setLineDash([]);
  }
  const bay=RIDE_DEPOT_BAY;
  if(visible(bay.x,bay.y,bay.w,bay.h)){
    const bayH=Math.min(bay.h,5.375*T-bay.y);
    ctx.fillStyle='#676b61';rr(bay.x,bay.y,bay.w,bayH,4);
    ctx.strokeStyle='#ead396';ctx.lineWidth=1;ctx.strokeRect(bay.x+3,bay.y+3,bay.w-6,bayH-6);
  }
  for(const {x,y,w,h,axis} of [...ROAD_MARKED_CROSSINGS,...CROSSINGS])drawCrosswalk(x,y,w,h,axis);
}
function drawFloodBypass(){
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
function drawRoad(x,y,w,h,axis,fourLane=false){
  const horizontal=axis==='h';
  const vStart=horizontal?Math.max(x,Math.floor(camX/24)*24):Math.max(y,Math.floor(camY/24)*24);
  const vEnd=horizontal?Math.min(x+w,camX+VW+24):Math.min(y+h,camY+VH+24);
  // Raised concrete curb stones and subtle outer shoulder
  ctx.fillStyle='#8c8675';ctx.fillRect(x-4.5,y-4.5,w+9,h+9);
  ctx.fillStyle='#a8a18e';ctx.fillRect(x-3.5,y-3.5,w+7,h+7);
  ctx.fillStyle='#6f6a5c';
  for(let q=vStart;q<vEnd;q+=24){
    if(horizontal){ctx.fillRect(q,y-3.5,1,3.5);ctx.fillRect(q,y+h,1,3.5)}
    else{ctx.fillRect(x-3.5,q,3.5,1);ctx.fillRect(x+w,q,3.5,1)}
  }
  const g=horizontal?ctx.createLinearGradient(0,y,0,y+h):ctx.createLinearGradient(x,0,x+w,0);
  g.addColorStop(0,'#5d6264');g.addColorStop(.12,'#515659');g.addColorStop(.5,'#484d50');g.addColorStop(.88,'#515659');g.addColorStop(1,'#5d6264');
  ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  // Recessed curb shadow / drainage gutter
  ctx.fillStyle='rgba(28,33,35,.38)';
  if(horizontal){ctx.fillRect(x,y,w,2.2);ctx.fillRect(x,y+h-2.2,w,2.2)}
  else{ctx.fillRect(x,y,2.2,h);ctx.fillRect(x+w-2.2,y,2.2,h)}
  if(fourLane){
    // Subtle worn tire tracks along the four lanes
    const cx=x+w/2,cy=y+h/2;
    ctx.fillStyle='rgba(34,38,40,.22)';
    for(const off of [FOUR_LANE_LARGE_OFFSET*T,FOUR_LANE_SMALL_OFFSET*T]){
      for(const s of [-1,1]){
        const pos=(horizontal?cy:cx)+s*off;
        if(horizontal){ctx.fillRect(x,pos-5,w,3.5);ctx.fillRect(x,pos+1.5,w,3.5)}
        else{ctx.fillRect(pos-5,y,3.5,h);ctx.fillRect(pos+1.5,y,3.5,h)}
      }
    }
  }
  // Subtle deterministic asphalt aggregate speckles in visible window
  for(let q=vStart;q<vEnd;q+=18){
    const hash=(q*73+Math.round(horizontal?y:x)*31)&255;
    const span=(horizontal?h:w)-10;
    const cross=(horizontal?y:x)+5+(hash%Math.max(8,Math.floor(span)));
    ctx.fillStyle=hash%2?'rgba(255,252,240,.06)':'rgba(20,24,26,.14)';
    if(horizontal)ctx.fillRect(q+(hash%9),cross,2,1.5);
    else ctx.fillRect(cross,q+(hash%9),1.5,2);
  }
  const edgePad=fourLane?3.5:5;
  ctx.strokeStyle='rgba(236,231,210,.78)';ctx.lineWidth=1.8;ctx.beginPath();
  if(horizontal){ctx.moveTo(x,y+edgePad);ctx.lineTo(x+w,y+edgePad);ctx.moveTo(x,y+h-edgePad);ctx.lineTo(x+w,y+h-edgePad)}
  else{ctx.moveTo(x+edgePad,y);ctx.lineTo(x+edgePad,y+h);ctx.moveTo(x+w-edgePad,y);ctx.lineTo(x+w-edgePad,y+h)}ctx.stroke();
  if(fourLane){
    ctx.fillStyle='rgba(148,113,34,.55)';
    if(horizontal)ctx.fillRect(x,y+h/2-3,w,6);
    else ctx.fillRect(x+w/2-3,y,6,h);
    ctx.fillStyle='rgba(236,196,88,.9)';
    if(horizontal){ctx.fillRect(x,y+h/2-2.2,w,1.5);ctx.fillRect(x,y+h/2+.7,w,1.5)}
    else{ctx.fillRect(x+w/2-2.2,y,1.5,h);ctx.fillRect(x+w/2+.7,y,1.5,h)}
    const split=.88*T;
    ctx.fillStyle='rgba(238,234,214,.76)';
    for(let q=vStart;q<vEnd;q+=36){
      if(horizontal){
        ctx.fillRect(q,y+h/2-split-1,17,1.8);
        ctx.fillRect(q,y+h/2+split-1,17,1.8);
      }else{
        ctx.fillRect(x+w/2-split-1,q,1.8,17);
        ctx.fillRect(x+w/2+split-1,q,1.8,17);
      }
    }
  }else{
    ctx.fillStyle='rgba(232,226,200,.72)';
    for(let q=vStart;q<vEnd;q+=40){
      if(horizontal)ctx.fillRect(q,y+h/2-1,18,2);
      else ctx.fillRect(x+w/2-1,q,2,18);
    }
  }
  ctx.restore();
}
function drawFreightNetwork(){
  for(const {x,y,w,h} of FREIGHT_ROADS){
    if(!visible(x-12,y-12,w+24,h+40))continue;
    const horizontal=w>=h;
    // Draw connector ramps down to main road at both ends of the service lane
    for(const cx of [x,x+w-1.2*T]){
      ctx.fillStyle='#b9b6a8';rr(cx-2,y+h-4,1.2*T+4,.55*T,3);
      ctx.fillStyle='#3f4649';ctx.fillRect(cx+2,y+h-5,1.2*T-4,.55*T);
    }
    ctx.fillStyle='#b9b6a8';rr(x-5,y-5,w+10,h+10,4);
    ctx.fillStyle='#3f4649';rr(x,y,w,h,3);
    ctx.strokeStyle='#d1b86d';ctx.lineWidth=2;ctx.setLineDash([12,9]);
    ctx.beginPath();
    if(horizontal){ctx.moveTo(x+14,y+h/2);ctx.lineTo(x+w-14,y+h/2)}
    else{ctx.moveTo(x+w/2,y+5);ctx.lineTo(x+w/2,y+h-5)}
    ctx.stroke();ctx.setLineDash([]);
    ctx.strokeStyle='rgba(236,231,201,.72)';ctx.lineWidth=1;
    ctx.strokeRect(x+4,y+4,w-8,h-8);
  }
}
function drawFreightOverpasses(){
  for(const {x,y,w,h} of FREIGHT_OVERPASSES){
    if(!visible(x,y,w,h))continue;
    const rampDepth=92,rampWidth=70;
    const drawRamp=(right)=>{
      // The ramps converge toward the service roads below instead of
      // extending away from the overpass ends.
      const topX=right?x+w-22:x+22;
      const bottomX=right?x+w-50:x+72;
      ctx.fillStyle='rgba(24,38,38,.3)';ctx.beginPath();
      ctx.moveTo(topX-18,y+h+4);ctx.lineTo(topX+18,y+h+4);
      ctx.lineTo(bottomX+rampWidth/2,y+h+rampDepth);
      ctx.lineTo(bottomX-rampWidth/2,y+h+rampDepth);ctx.closePath();ctx.fill();
      ctx.fillStyle='#777b78';ctx.beginPath();
      ctx.moveTo(topX-16,y+h-1);ctx.lineTo(topX+16,y+h-1);
      ctx.lineTo(bottomX+rampWidth/2-3,y+h+rampDepth-4);
      ctx.lineTo(bottomX-rampWidth/2+3,y+h+rampDepth-4);ctx.closePath();ctx.fill();
      ctx.fillStyle='#555a5c';ctx.beginPath();
      ctx.moveTo(topX-10,y+h+3);ctx.lineTo(topX+10,y+h+3);
      ctx.lineTo(bottomX+rampWidth/2-11,y+h+rampDepth-8);
      ctx.lineTo(bottomX-rampWidth/2+11,y+h+rampDepth-8);ctx.closePath();ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.07)';
      ctx.beginPath();ctx.moveTo(topX-7,y+h+6);ctx.lineTo(topX+7,y+h+6);
      ctx.lineTo(bottomX+8,y+h+rampDepth-12);ctx.lineTo(bottomX-8,y+h+rampDepth-12);
      ctx.closePath();ctx.fill();
      ctx.strokeStyle='#e7d695';ctx.lineWidth=2;ctx.setLineDash([12,9]);
      ctx.beginPath();ctx.moveTo(topX,y+h+4);ctx.lineTo(bottomX,y+h+rampDepth-8);ctx.stroke();ctx.setLineDash([]);
      ctx.strokeStyle='#49392d';ctx.lineWidth=3;ctx.beginPath();
      ctx.moveTo(topX-16,y+h);ctx.lineTo(bottomX-rampWidth/2+3,y+h+rampDepth-4);
      ctx.moveTo(topX+16,y+h);ctx.lineTo(bottomX+rampWidth/2-3,y+h+rampDepth-4);ctx.stroke();
      ctx.strokeStyle='#b6925d';ctx.lineWidth=2;
      ctx.beginPath();
      ctx.moveTo(topX-20,y+h-1);ctx.lineTo(bottomX-rampWidth/2-1,y+h+rampDepth-5);
      ctx.moveTo(topX+20,y+h-1);ctx.lineTo(bottomX+rampWidth/2+1,y+h+rampDepth-5);
      ctx.stroke();
      for(let mark=20;mark<rampDepth-8;mark+=22){
        const p=mark/rampDepth,px=topX+(bottomX-topX)*p,py=y+h+4+mark;
        ctx.fillStyle='#d5bd79';ctx.fillRect(px-7,py,14,2);
      }
    };
    drawRamp(false);drawRamp(true);
    ctx.fillStyle='rgba(24,38,38,.3)';rr(x-5,y+7,w+10,h+8,4);
    ctx.fillStyle='#777b78';rr(x,y,w,h,3);
    ctx.fillStyle='#555a5c';ctx.fillRect(x+5,y+5,w-10,h-10);
    ctx.strokeStyle='#d5bd79';ctx.lineWidth=2;ctx.setLineDash([14,10]);
    ctx.beginPath();ctx.moveTo(x+7,y+h/2);ctx.lineTo(x+w-7,y+h/2);ctx.stroke();ctx.setLineDash([]);
    ctx.strokeStyle='#49392d';ctx.lineWidth=4;ctx.beginPath();
    ctx.moveTo(x,y+4);ctx.lineTo(x+w,y+4);ctx.moveTo(x,y+h-4);ctx.lineTo(x+w,y+h-4);ctx.stroke();
    ctx.fillStyle='#b88b58';
    for(let post=x+12;post<x+w;post+=28){
      ctx.fillRect(post,y-3,4,10);ctx.fillRect(post,y+h-7,4,10);
    }
    ctx.fillStyle='#f4d57f';
    for(const lightX of [x+14,x+w-14]){
      ctx.beginPath();ctx.arc(lightX,y-7,4,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle='#626967';
    for(const supportX of [x+24,x+w-24]){
      ctx.fillRect(supportX-5,y+h+3,10,26);
      ctx.fillStyle='rgba(27,39,39,.32)';ctx.fillRect(supportX-13,y+h+27,26,5);
      ctx.fillStyle='#626967';
    }
  }
}
function drawRoadArrow(scale,smallLane){
  ctx.fillStyle='rgba(238,233,213,.58)';
  ctx.beginPath();
  ctx.moveTo(-7*scale,-1.6*scale);ctx.lineTo(2*scale,-1.6*scale);ctx.lineTo(2*scale,-4.4*scale);
  ctx.lineTo(8*scale,0);ctx.lineTo(2*scale,4.4*scale);ctx.lineTo(2*scale,1.6*scale);
  ctx.lineTo(-7*scale,1.6*scale);ctx.closePath();ctx.fill();
  if(smallLane){
    ctx.strokeStyle='rgba(238,233,213,.45)';ctx.lineWidth=1.2;
    ctx.beginPath();ctx.arc(-11.5*scale,0,2.2*scale,0,Math.PI*2);ctx.stroke();
  }
}

function drawOneWayMarkings(){
  const breaks=[...TRAFFIC_ZONES,...ROAD_MARKED_CROSSINGS,...SHIPPER_DRIVEWAYS];
  for(let y=T; y<(GH-1)*T; y+=16){
    const x=21*T;
    if(!visible(x,y,8,16)||breaks.some(box=>x>=box.x-4&&x<=box.x+box.w+4&&y+18>box.y&&y-4<box.y+box.h))continue;
    ctx.fillStyle='#5c5749';ctx.fillRect(x-3.2,y,6.4,15);
    ctx.fillStyle='#b9b29d';ctx.fillRect(x-2.4,y+.5,4.8,14);
    ctx.fillStyle='#dfd7bf';ctx.fillRect(x-1.6,y+1,1.3,13);
    if((y/16|0)%3===0){
      ctx.fillStyle='#5d8746';ctx.beginPath();ctx.arc(x,y+7.5,2.7,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#80ad5e';ctx.beginPath();ctx.arc(x-.6,y+7,1.4,0,Math.PI*2);ctx.fill();
    }else if((y/16|0)%6===1){
      ctx.fillStyle='#e8c45e';ctx.fillRect(x-1,y+6.5,2,2);
    }
  }
  for(const {axis,fixed,from,to,heading,roadCenter} of ONE_WAY_ROAD_LANES){
    const vertical=axis==='y';
    const lanePositions=roadCenter!==undefined
      ?[[roadCenter+(vertical?-heading:heading)*FOUR_LANE_LARGE_OFFSET,1,false],
        [roadCenter+(vertical?-heading:heading)*FOUR_LANE_SMALL_OFFSET,.78,true]]
      :[[fixed,.9,false]];
    for(const [pos,scale,smallLane] of lanePositions){
      for(let at=from+2;at<to;at+=5){
        const [x,y]=vertical?[pos*T,at*T]:[at*T,pos*T];
        if(!visible(x,y,24,24)||breaks.some(box=>x+13>box.x&&x-13<box.x+box.w&&y+13>box.y&&y-13<box.y+box.h))continue;
        ctx.save();ctx.translate(x,y);ctx.rotate(vertical?heading*Math.PI/2:heading<0?Math.PI:0);
        drawRoadArrow(scale,smallLane);
        ctx.restore();
      }
    }
  }
}

function drawTrafficOfficer(officer){
  const {x,y,walk,axis,directing}=officer;
  drawPed({x,y,f:axis==='x'?'l':'d',walk,phase:t*(walk?8:2),c:'#c3a754',hat:'#695947'});
  if(walk)return;
  const wave=Math.sin(t*(directing?8:5))*(directing?5:3);
  ctx.strokeStyle='#e6614e';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();
  ctx.moveTo(x-6,y-15);ctx.lineTo(x-13,y-20+wave);ctx.stroke();
  ctx.fillStyle='#f6e6a2';ctx.beginPath();ctx.arc(x-13,y-20+wave,1.8,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#293732';rr(x-15,y-37,30,12,3);
  ctx.fillStyle='#ffdf94';ctx.font='700 9px "Baloo 2",sans-serif';ctx.fillText('CSGT',x,y-31);
}

function drawCrosswalk(x,y,w,h){
  if(!visible(x,y,w,h))return;
  ctx.save();
  // Solid road-gray undercoat prevents dashed lane lines from bleeding through zebra bars
  ctx.fillStyle='#484d50';ctx.fillRect(x,y,w,h);
  if(w>=h){
    for(let q=x+2;q<x+w-3;q+=9){
      ctx.fillStyle='rgba(26,30,32,.32)';ctx.fillRect(q+.8,y+1.8,4.6,h-2);
      ctx.fillStyle='#efe9d2';ctx.fillRect(q,y+1,4.6,h-2.4);
    }
  }else{
    for(let q=y+2;q<y+h-3;q+=9){
      ctx.fillStyle='rgba(26,30,32,.32)';ctx.fillRect(x+1.8,q+.8,w-2,4.6);
      ctx.fillStyle='#efe9d2';ctx.fillRect(x+1,q,w-2.4,4.6);
    }
  }
  ctx.restore();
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
  if(NC.width!==cv.width||NC.height!==cv.height||LC.width!==cv.width||LC.height!==cv.height){
    NC.width=LC.width=cv.width;NC.height=LC.height=cv.height;
    nx.setTransform(cv.width/VW,0,0,cv.height/VH,0,0);
    lx.setTransform(cv.width/VW,0,0,cv.height/VH,0,0);
    nightLayerKey='';
  }
  const shadeLevel=Math.round(shade*40)/40,lightLevel=Math.round(LI*32)/32;
  const key=[cv.width,cv.height,camX,camY,worldScale,shadeLevel,lightLevel].join(':');
  if(key!==nightLayerKey){
    const lights=[];
    if(lightLevel>0){
      for(const [x,y] of LAMPS){
        if(visible(x,y,0,0,96))lights.push({x:x+6,y:y-6,r:88,bulb:y-36});
      }
      for(const {x,y} of [HOUSEP,WHP,DUCK_DOOR,REALTY,ARCADE_HALL,...NEIGHBOR_HOMES]){
        if(visible(x,y,0,0,76))lights.push({x,y:y-10,r:74});
      }
    }
    nx.globalCompositeOperation='source-over';nx.clearRect(0,0,VW,VH);
    nx.fillStyle='rgba(12,25,49,'+shadeLevel+')';nx.fillRect(0,0,VW,VH);
    nx.globalCompositeOperation='destination-out';
    nx.globalAlpha=lightLevel*.84;
    for(const {x,y,r} of lights){
      const sx=worldScreenX(x),sy=worldScreenY(y),reach=r*worldScale,sprite=NIGHT_LIGHT_SPRITES.get(r).mask;
      nx.drawImage(sprite,sx-reach,sy-reach,reach*2,reach*2);
    }
    nx.globalAlpha=1;
    lx.globalCompositeOperation='source-over';lx.clearRect(0,0,VW,VH);lx.drawImage(NC,0,0,VW,VH);
    lx.globalCompositeOperation='lighter';lx.globalAlpha=.155*lightLevel;
    for(const {x,y,r,bulb} of lights){
      const sx=worldScreenX(x),sy=worldScreenY(y),reach=r*.8*worldScale,sprite=NIGHT_LIGHT_SPRITES.get(r).glow;
      lx.drawImage(sprite,sx-reach,sy-reach,reach*2,reach*2);
      if(bulb!=null){
        lx.globalAlpha=lightLevel*.7;lx.fillStyle='#ffefa7';
        lx.beginPath();lx.arc(sx,worldScreenY(bulb),3.5*worldScale,0,7);lx.fill();
        lx.globalAlpha=.155*lightLevel;
      }
    }
    lx.globalAlpha=1;lx.globalCompositeOperation='source-over';
    nightLayerKey=key;
  }
  ctx.drawImage(LC,0,0,VW,VH);
}

function drawEn(){
  const e=S.en==null?100:S.en;
  ctx.fillStyle='rgba(0,0,0,.45)';rr(38,10,92,14,7);ctx.fillStyle=e>25?'#f0c63c':'#e23b2e';rr(40,12,Math.max(2,88*e/100),10,5);
  ctx.fillStyle='#fff';ctx.font='700 10px "Baloo 2",sans-serif';ctx.fillText('⚡ '+Math.round(e),84,17);
  if(fade>0){ctx.fillStyle='rgba(0,0,0,'+fade+')';ctx.fillRect(0,0,VW,VH)}
}

function drawInterior(){
  if(scene==='mountain')return drawMountainInterior();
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

function drawMountainInterior(){
  worldScale=1;worldWidth=VW;worldHeight=VH;
  camX=Math.max(0,Math.min(P.x-VW/2,MOUNTAIN_WORLD.width-VW));
  camY=Math.max(0,Math.min(P.y-VH/2,MOUNTAIN_WORLD.height-VH));
  ctx.save();ctx.translate(-camX,-camY);
  const ground=ctx.createLinearGradient(0,0,0,MOUNTAIN_WORLD.height);
  ground.addColorStop(0,'#426447');ground.addColorStop(.24,'#55764f');
  ground.addColorStop(.48,'#788260');ground.addColorStop(.73,'#74835d');ground.addColorStop(1,'#667d50');
  ctx.fillStyle=ground;ctx.fillRect(camX,camY,VW,VH);
  for(let row=6;row<64;row+=5){
    if(!visible(0,row*T,MOUNTAIN_WORLD.width,26))continue;
    const ridge=row*T;
    ctx.beginPath();ctx.moveTo(0,ridge);
    for(let x=0;x<=MOUNTAIN_WORLD.width;x+=72)
      ctx.lineTo(x,ridge+Math.sin(x*.009+row*1.7)*16+Math.sin(x*.021-row)*5);
    ctx.lineTo(MOUNTAIN_WORLD.width,ridge+36);ctx.lineTo(0,ridge+36);ctx.closePath();
    ctx.fillStyle=row<30?'rgba(34,76,51,.12)':'rgba(211,194,144,.08)';ctx.fill();
    ctx.strokeStyle=row<30?'rgba(179,205,151,.15)':'rgba(229,212,168,.17)';
    ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,ridge+10);
    for(let x=0;x<=MOUNTAIN_WORLD.width;x+=96)
      ctx.lineTo(x,ridge+10+Math.sin(x*.008+row)*9+Math.sin(x*.019+row*2)*3);
    ctx.strokeStyle=row<30?'rgba(194,216,164,.09)':'rgba(239,222,178,.1)';
    ctx.lineWidth=1;ctx.stroke();
  }
  for(let i=0;i<145;i++){
    const x=(i*317+83)%MOUNTAIN_WORLD.width,y=(i*197+41)%MOUNTAIN_WORLD.height;
    if(!visible(x,y,10,8)||SUMMIT_FOREST.x<x&&x<SUMMIT_FOREST.x+SUMMIT_FOREST.w&&y<SUMMIT_FOREST.y+SUMMIT_FOREST.h)continue;
    const radius=1.5+(i%4);
    ctx.fillStyle=i%3?'rgba(48,64,47,.23)':'rgba(216,199,155,.2)';
    ctx.beginPath();ctx.ellipse(x,y,radius*1.5,radius*.72,(i%5)*.24,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='#285b3c';ctx.fillRect(SUMMIT_FOREST.x,SUMMIT_FOREST.y,SUMMIT_FOREST.w,SUMMIT_FOREST.h);
  ctx.fillStyle='rgba(16,54,38,.22)';
  for(let row=2;row<30;row+=4){
    ctx.beginPath();ctx.moveTo(2*T,row*T);
    for(let x=2*T;x<=62*T;x+=80)ctx.lineTo(x,row*T+Math.sin(x*.015+row)*12);
    ctx.lineTo(62*T,(row+1)*T);ctx.lineTo(2*T,(row+1)*T);ctx.closePath();ctx.fill();
  }
  for(const cliff of MOUNTAIN_CLIFFS){
    if(!visible(cliff.x,cliff.y,cliff.w,cliff.h))continue;
    const face=ctx.createLinearGradient(0,cliff.y,0,cliff.y+cliff.h);
    face.addColorStop(0,'#b4a47f');face.addColorStop(.2,'#777363');face.addColorStop(1,'#4e574b');
    ctx.fillStyle='rgba(25,41,33,.3)';ctx.fillRect(cliff.x,cliff.y+7,cliff.w,cliff.h+6);
    ctx.fillStyle=face;ctx.fillRect(cliff.x,cliff.y,cliff.w,cliff.h);
    ctx.strokeStyle='rgba(229,211,167,.62)';ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(cliff.x,cliff.y+2);
    for(let x=cliff.x;x<=cliff.x+cliff.w;x+=24)ctx.lineTo(x,cliff.y+Math.sin(x*.08)*2.5);
    ctx.stroke();
    ctx.strokeStyle='rgba(43,49,43,.38)';ctx.lineWidth=1;
    for(let x=cliff.x+13;x<cliff.x+cliff.w;x+=39){
      ctx.beginPath();ctx.moveTo(x,cliff.y+7);ctx.lineTo(x-5,cliff.y+cliff.h-2);ctx.stroke();
    }
  }
  drawMountainPonds();
  drawMountainStream();
  drawMountainBridges();
  for(const path of MOUNTAIN_PATHS){
    if(!visible(path.x,path.y,path.w,path.h))continue;
    const horizontal=path.w>path.h,length=horizontal?path.w:path.h;
    const center=horizontal?path.y+path.h/2:path.x+path.w/2;
    const pointAt=offset=>{
      const axis=horizontal?path.x+offset:path.y+offset;
      const bend=Math.sin(axis*.016+center*.011)*7+Math.sin(axis*.041)*2.5;
      return horizontal?[axis,center+bend]:[center+bend,axis];
    };
    const trace=()=>{ctx.beginPath();for(let offset=0;offset<=length;offset+=28){
      const [x,y]=pointAt(offset);if(offset===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }const [x,y]=pointAt(length);ctx.lineTo(x,y)};
    ctx.lineCap='round';ctx.lineJoin='round';
    trace();ctx.strokeStyle='rgba(39,43,35,.36)';ctx.lineWidth=39;ctx.stroke();
    trace();
    const trail=ctx.createLinearGradient(path.x,path.y,path.x+path.w,path.y+path.h);
    trail.addColorStop(0,'#927957');trail.addColorStop(.48,'#c5ad7f');trail.addColorStop(1,'#a38a61');
    ctx.strokeStyle=trail;ctx.lineWidth=31;ctx.stroke();
    trace();ctx.strokeStyle='rgba(247,227,185,.3)';ctx.lineWidth=1.5;ctx.setLineDash([6,13]);ctx.stroke();ctx.setLineDash([]);
    for(let pebble=0;pebble<Math.floor(length/70);pebble++){
      const [x,y]=pointAt(pebble*70+31),side=pebble%2?1:-1;
      ctx.fillStyle=pebble%2?'rgba(91,74,51,.48)':'rgba(246,227,188,.56)';
      ctx.beginPath();ctx.ellipse(x+(horizontal?0:side*22),y+(horizontal?side*22:0),2.6,1.7,pebble*.7,0,Math.PI*2);ctx.fill();
    }
  }
  const nearMountainPath=(x,y,padding)=>MOUNTAIN_PATHS.some(path=>path.w>path.h?
    x>path.x-padding&&x<path.x+path.w+padding&&Math.abs(y-(path.y+path.h/2))<padding:
    y>path.y-padding&&y<path.y+path.h+padding&&Math.abs(x-(path.x+path.w/2))<padding);
  for(let i=0;i<132;i++){
    const x=(i*239+127)%MOUNTAIN_WORLD.width,y=(i*181+211)%MOUNTAIN_WORLD.height;
    if(!visible(x-10,y-10,20,20)||nearMountainPath(x,y,27)||
      mountainNearStream(x,y,24)||mountainNearPond(x,y,18))continue;
    const size=2.5+(i%5);
    if(i%4===0){
      const rock=ctx.createLinearGradient(x-size,y-size,x+size,y+size);
      rock.addColorStop(0,'#a49a7d');rock.addColorStop(.52,'#777765');rock.addColorStop(1,'#515b4b');
      ctx.fillStyle='rgba(23,39,29,.28)';ctx.beginPath();ctx.ellipse(x+2,y+3,size*1.35,size*.62,-.1,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=rock;ctx.beginPath();ctx.moveTo(x-size,y+1);ctx.lineTo(x-size*.55,y-size*.72);
      ctx.lineTo(x+size*.22,y-size);ctx.lineTo(x+size,y-size*.15);ctx.lineTo(x+size*.72,y+size*.45);
      ctx.closePath();ctx.fill();
      ctx.strokeStyle='rgba(217,211,182,.42)';ctx.lineWidth=.8;ctx.beginPath();
      ctx.moveTo(x-size*.48,y-size*.42);ctx.lineTo(x+size*.15,y-size*.68);ctx.stroke();
    }else{
      ctx.strokeStyle=i%2?'rgba(62,99,54,.72)':'rgba(159,157,94,.66)';ctx.lineWidth=.9;
      ctx.beginPath();ctx.moveTo(x,y+3);
      ctx.quadraticCurveTo(x-2,y-2-size*.3,x-3,y-size);
      ctx.moveTo(x+2,y+3);ctx.quadraticCurveTo(x+3,y-2-size*.35,x+4,y-size*.8);
      ctx.stroke();
      if(i%3===0){ctx.fillStyle='rgba(235,215,164,.8)';ctx.beginPath();ctx.arc(x-3,y-size,1,0,Math.PI*2);ctx.fill()}
    }
  }
  for(let i=0;i<115;i++){
    const x=(i*173+59)%MOUNTAIN_WORLD.width,y=(i*127+83)%MOUNTAIN_WORLD.height;
    if(!visible(x,y,20,12)||nearMountainPath(x,y,24)||mountainNearStream(x,y,28)||mountainNearPond(x,y,22))continue;
    const shade=i%3,green=['#3c7047','#4a7b49','#608550'][shade],size=4+(i%5);
    ctx.fillStyle='rgba(25,41,31,.24)';ctx.beginPath();ctx.ellipse(x+2,y+4,size*1.6,size*.7,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=green;ctx.beginPath();
    ctx.ellipse(x-size*.55,y,size*.8,size*.65,-.25,0,Math.PI*2);
    ctx.ellipse(x+size*.45,y-size*.25,size*.95,size*.8,.18,0,Math.PI*2);
    ctx.ellipse(x+size,y+1,size*.7,size*.6,-.18,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(189,210,136,.3)';ctx.beginPath();ctx.ellipse(x+size*.25,y-size*.55,size*.35,size*.18,-.25,0,Math.PI*2);ctx.fill();
  }
  const cableRoute=[
    MOUNTAIN_CABLE_BASE,mapPoint('Cáp sườn đông 1',49,54),MOUNTAIN_STATIONS[0],
    mapPoint('Cáp sườn đông 2',49,41),mapPoint('Cáp sườn tây 1',18.5,41),MOUNTAIN_STATIONS[1],
    mapPoint('Cáp sườn tây 2',18.5,29),mapPoint('Cáp sườn đông 3',43.5,29),MOUNTAIN_STATIONS[2],
    mapPoint('Cáp sườn đông 4',43.5,18),mapPoint('Cáp đỉnh 1',14,18),mapPoint('Đỉnh Núi Mây',14,8),
  ]
    .map(point=>({x:point.x,y:point.y-92}));
  for(const station of MOUNTAIN_STATIONS){
    if(!visible(station.x-30,station.y-42,60,54))continue;
    const {x,y}=station;
    ctx.fillStyle='rgba(26,35,27,.32)';ctx.beginPath();ctx.ellipse(x,y+5,31,10,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(190,166,118,.35)';ctx.beginPath();ctx.ellipse(x,y+2,37,20,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#694b31';ctx.fillRect(x-25,y-3,4,22);ctx.fillRect(x+21,y-3,4,22);
    ctx.fillStyle='#a47b4d';ctx.fillRect(x-30,y-7,60,7);
    ctx.fillStyle='#d5b57a';ctx.fillRect(x-28,y-8,56,4);
    ctx.fillStyle='#315844';ctx.fillRect(x-18,y-31,36,19);
    ctx.fillStyle='#a5d6bf';ctx.fillRect(x-14,y-27,10,10);ctx.fillRect(x+4,y-27,10,10);
    ctx.fillStyle='#493c2d';ctx.fillRect(x-21,y-34,42,4);
    ctx.fillStyle='#f8e6b7';ctx.font='700 9px "Baloo 2",sans-serif';
    ctx.fillText('CÁP '+station.altitude+'%',x,y-39);
  }
  const {x:baseX,y:baseY}=MOUNTAIN_CABLE_BASE;
  if(visible(baseX-25,baseY-38,50,45)){
    ctx.fillStyle='#59442f';ctx.fillRect(baseX-24,baseY-7,4,22);ctx.fillRect(baseX+20,baseY-7,4,22);
    ctx.fillStyle='#b18b5c';ctx.fillRect(baseX-29,baseY-12,58,8);
    ctx.fillStyle='#345844';ctx.fillRect(baseX-18,baseY-34,36,21);
    ctx.fillStyle='#c2dfce';ctx.fillRect(baseX-14,baseY-30,10,10);ctx.fillRect(baseX+4,baseY-30,10,10);
    ctx.fillStyle='#f8e6b7';ctx.font='700 9px "Baloo 2",sans-serif';ctx.fillText('CÁP 0%',baseX,baseY-42);
  }
  ctx.fillStyle='rgba(203,225,199,.12)';ctx.fillRect(camX,camY,VW,VH);
  const mist=ctx.createLinearGradient(0,0,0,120);
  mist.addColorStop(0,'rgba(226,237,210,.16)');mist.addColorStop(1,'rgba(226,237,210,0)');
  ctx.fillStyle=mist;ctx.fillRect(camX,camY,VW,120);
  const mountainSign=(x,y,title)=>{
    if(!visible(x-46,y-32,92,36))return;
    ctx.fillStyle='#63452d';ctx.fillRect(x-2,y-3,4,35);
    ctx.fillStyle='#41643c';rr(x-47,y-31,94,26,5);
    ctx.strokeStyle='#d3b978';ctx.lineWidth=2;ctx.strokeRect(x-47,y-31,94,26);
    ctx.fillStyle='#fff0c8';ctx.font='700 11px "Baloo 2",sans-serif';ctx.fillText(title,x,y-18);
  };
  mountainSign(32*T,57*T,'LỐI LÊN ĐỈNH');
  mountainSign(45*T,42*T,'DỐC ĐÁ');
  mountainSign(18*T,8*T,'RỪNG TRÊN ĐỈNH');
  const summitMist=ctx.createLinearGradient(0,0,0,210);
  summitMist.addColorStop(0,'rgba(218,233,206,.2)');summitMist.addColorStop(1,'rgba(218,233,206,0)');
  ctx.fillStyle=summitMist;ctx.fillRect(SUMMIT_FOREST.x,SUMMIT_FOREST.y,SUMMIT_FOREST.w,210);
  const trees=MOUNTAIN_TREES.filter(([c,r])=>visible(c*T,r*T,T,T));
  const animals=mountainWildAnimals().filter(animal=>visible(animal.x-32,animal.y-56,64,58));
  const hikers=mountainHikers().filter(hiker=>visible(hiker.x-12,hiker.y-42,24,46));
  trees.filter(([c,r])=>(r+1)*T-4<=P.y).forEach(([c,r])=>drawTree(c,r,'pine'));
  animals.filter(animal=>animal.y<=P.y).forEach(drawMountainAnimal);
  hikers.filter(hiker=>hiker.y<=P.y).forEach(drawMountainHiker);
  if(tg?.k==='mountainStation'){
    ctx.strokeStyle='#ffd23f';ctx.lineWidth=3;ctx.beginPath();
    ctx.ellipse(tg.s.x,tg.s.y+3,35,20,0,0,Math.PI*2);ctx.stroke();
  }
  drawPlayer();
  animals.filter(animal=>animal.y>P.y).forEach(drawMountainAnimal);
  hikers.filter(hiker=>hiker.y>P.y).forEach(drawMountainHiker);
  trees.filter(([c,r])=>(r+1)*T-4>P.y).forEach(([c,r])=>drawTree(c,r,'pine'));
  drawMountainBirds();
  drawMountainInsects();
  drawMountainCable(cableRoute);
  ctx.restore();
  const altitude=Math.max(0,Math.min(100,Math.round((MOUNTAIN_ENTRY.y-P.y)/(MOUNTAIN_ENTRY.y-8*T)*100)));
  ctx.fillStyle='rgba(35,51,34,.82)';rr(VW/2-145,27,290,32,8);
  ctx.fillStyle='#fff0c8';ctx.font='700 13px "Baloo 2",sans-serif';
  ctx.fillText('NÚI MÂY  ·  ĐỘ CAO '+altitude+'%',VW/2,43);
  drawEn();
}

function drawMountainStream(){
  const points=MOUNTAIN_STREAM_POINTS;
  const trace=()=>{
    ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
    for(let i=1;i<points.length-1;i++){
      const current=points[i],next=points[i+1];
      ctx.quadraticCurveTo(current.x,current.y,(current.x+next.x)/2,(current.y+next.y)/2);
    }
    const last=points[points.length-1];ctx.lineTo(last.x,last.y);
  };
  trace();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='rgba(36,52,43,.48)';ctx.lineWidth=22;ctx.stroke();
  const water=ctx.createLinearGradient(0,0,18,0);
  water.addColorStop(0,'#2d7180');water.addColorStop(.45,'#4eabb1');water.addColorStop(1,'#347f91');
  trace();ctx.strokeStyle=water;ctx.lineWidth=14;ctx.stroke();
  ctx.save();
  trace();ctx.strokeStyle='rgba(199,244,226,.48)';ctx.lineWidth=2;
  ctx.setLineDash([5,19]);ctx.lineDashOffset=-(t*12%24);ctx.stroke();ctx.restore();
}

function drawMountainBridges(){
  MOUNTAIN_BRIDGE_DECKS.forEach(drawFlatBridge);
}

function drawMountainPonds(){
  const pondPath=(x,y,rx,ry,shore=false)=>{
    ctx.beginPath();
    if(shore){
      ctx.moveTo(x-rx*.94,y-ry*.12);
      ctx.bezierCurveTo(x-rx*1.12,y-ry*.72,x-rx*.38,y-ry*1.04,x+rx*.02,y-ry*.77);
      ctx.bezierCurveTo(x+rx*.49,y-ry*1.13,x+rx*1.08,y-ry*.55,x+rx*.78,y-ry*.04);
      ctx.bezierCurveTo(x+rx*1.1,y+ry*.43,x+rx*.42,y+ry*1.05,x+rx*.06,y+ry*.76);
      ctx.bezierCurveTo(x-rx*.45,y+ry*1.14,x-rx*1.08,y+ry*.54,x-rx*.94,y-ry*.12);
    }else{
      ctx.moveTo(x-rx*.82,y-ry*.08);
      ctx.bezierCurveTo(x-rx*1.02,y-ry*.6,x-rx*.44,y-ry*.95,x-rx*.08,y-ry*.72);
      ctx.bezierCurveTo(x+rx*.2,y-ry*.94,x+rx*.62,y-ry*.62,x+rx*.4,y-ry*.22);
      ctx.bezierCurveTo(x+rx*.98,y-ry*.39,x+rx*1.05,y+ry*.22,x+rx*.54,y+ry*.53);
      ctx.bezierCurveTo(x+rx*.32,y+ry*.98,x-rx*.2,y+ry*.82,x-rx*.46,y+ry*.55);
      ctx.bezierCurveTo(x-rx*1.02,y+ry*.48,x-rx*1.05,y+ry*.12,x-rx*.82,y-ry*.08);
    }
    ctx.closePath();
  };
  MOUNTAIN_PONDS.forEach((pond,index)=>{
    const x=pond.x+pond.w/2,y=pond.y+pond.h/2,rx=pond.w/2,ry=pond.h/2;
    if(!visible(x-rx-14,y-ry-14,rx*2+28,ry*2+28))return;
    ctx.fillStyle='rgba(27,39,31,.32)';ctx.beginPath();ctx.ellipse(x+4,y+7,rx+12,ry+7,-.08,0,Math.PI*2);ctx.fill();
    pondPath(x+2,y+2,rx+9,ry+6,true);ctx.fillStyle='#596347';ctx.fill();
    ctx.fillStyle='rgba(118,111,76,.58)';ctx.beginPath();ctx.ellipse(x-rx*.62,y+ry*.63,rx*.28,ry*.18,-.34,0,Math.PI*2);ctx.fill();
    const water=ctx.createLinearGradient(x-rx,y-ry,x+rx,y+ry);
    water.addColorStop(0,'#528b83');water.addColorStop(.48,'#39777a');water.addColorStop(1,'#2b5d65');
    pondPath(x,y,rx,ry);ctx.fillStyle=water;ctx.fill();
    ctx.strokeStyle='rgba(26,61,57,.58)';ctx.lineWidth=1;pondPath(x,y,rx,ry);ctx.stroke();
    ctx.save();pondPath(x,y,rx-2,ry-2);ctx.clip();
    ctx.strokeStyle='rgba(204,236,214,.28)';ctx.lineWidth=1;
    for(let ripple=0;ripple<3;ripple++){
      const drift=Math.sin(t*.35+ripple+index)*2;
      const ryLine=y+(ripple-1)*ry*.27;
      ctx.beginPath();ctx.moveTo(x-rx*.48+drift,ryLine);
      ctx.quadraticCurveTo(x-rx*.12,ryLine-2-ripple%2,x+rx*.1+drift,ryLine-1);
      ctx.quadraticCurveTo(x+rx*.28,ryLine+1,x+rx*.46+drift,ryLine-.5);ctx.stroke();
    }
    ctx.fillStyle='rgba(208,233,196,.2)';ctx.beginPath();
    ctx.ellipse(x-rx*.32,y-ry*.4,rx*.2,ry*.055,-.2,0,Math.PI*2);ctx.fill();
    ctx.restore();
    for(const [sx,sy,size] of [[-.88,.4,3.5],[-.72,.57,2.5],[.9,-.12,2.6],[-.36,-.9,1.8]]){
      const stoneX=x+sx*rx,stoneY=y+sy*ry;
      ctx.fillStyle='rgba(37,44,35,.22)';ctx.beginPath();ctx.ellipse(stoneX+1,stoneY+1,size*1.15,size*.65,-.2,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#817b61';ctx.beginPath();ctx.ellipse(stoneX,stoneY,size,size*.56,-.2,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='rgba(213,205,169,.36)';ctx.beginPath();ctx.ellipse(stoneX-.5,stoneY-.5,size*.48,size*.2,-.2,0,Math.PI*2);ctx.fill();
    }
    for(const [ox,oy,count] of [[-.85,-.32,3],[.62,.62,2],[-.14,-.96,2]]){
      const rxp=x+ox*rx,ryp=y+oy*ry;
      ctx.strokeStyle='#405d3d';ctx.lineWidth=1.2;ctx.beginPath();
      for(let reed=0;reed<count;reed++){
        const base=rxp+(reed-(count-1)/2)*2.3,height=5+(reed%2)*2;
        ctx.moveTo(base,ryp+3);ctx.quadraticCurveTo(base-1,ryp-1,base-2,ryp-height);
      }
      ctx.stroke();
    }
  });
}

const MOUNTAIN_WILD_ANIMALS=[
  {type:'deer',x:28*T,y:8*T,phase:.4,waypoint:0,state:'roam',bounds:{minX:24,maxX:MOUNTAIN_WORLD.width-24,minY:40,maxY:MOUNTAIN_WORLD.height-40},
    route:[[24.5,6],[32.4,6],[32.4,12.3],[29,13],[24,12],[23.7,8]].map(([x,y])=>({x:x*T,y:y*T}))},
  {type:'fox',x:48*T,y:23*T,phase:2.1,waypoint:0,state:'roam',bounds:{minX:24,maxX:MOUNTAIN_WORLD.width-24,minY:40,maxY:MOUNTAIN_WORLD.height-40},
    route:[[44,20],[52,19.5],[52.7,24],[50,27],[44,26],[43.7,22]].map(([x,y])=>({x:x*T,y:y*T}))},
];

function mountainWildlifeBlocked(x,y){
  return MOUNTAIN_TREE_SOLIDS.some(tree=>x+10>tree.x&&x-10<tree.x+tree.w&&y+2>tree.y&&y-4<tree.y+tree.h)||
    MOUNTAIN_CLIFFS.some(cliff=>x+10>cliff.x&&x-10<cliff.x+cliff.w&&y+2>cliff.y&&y-4<cliff.y+cliff.h)||
    mountainStreamBlocked(x,y,10)||
    MOUNTAIN_PONDS.some(pond=>{
      const dx=(x-(pond.x+pond.w/2))/(pond.w/2+8),dy=(y-(pond.y+pond.h/2))/(pond.h/2+6);
      return dx*dx+dy*dy<1;
    });
}

function mountainWildlifePathClear(animal,target){
  const distance=Math.hypot(target.x-animal.x,target.y-animal.y),steps=Math.ceil(distance/12);
  for(let i=1;i<=steps;i++){
    const progress=i/steps,x=animal.x+(target.x-animal.x)*progress,y=animal.y+(target.y-animal.y)*progress;
    if(x<animal.bounds.minX||x>animal.bounds.maxX||y<animal.bounds.minY||y>animal.bounds.maxY||mountainWildlifeBlocked(x,y))return false;
  }
  return true;
}

function mountainWildlifeFleeTarget(animal){
  const away=Math.atan2(animal.y-P.y,animal.x-P.x);
  for(const turn of [0,.48,-.48,.96,-.96,1.44,-1.44,Math.PI]){
    for(const distance of [230,175,120]){
      const angle=away+turn;
      const target={
        x:Math.max(animal.bounds.minX,Math.min(animal.bounds.maxX,animal.x+Math.cos(angle)*distance)),
        y:Math.max(animal.bounds.minY,Math.min(animal.bounds.maxY,animal.y+Math.sin(angle)*distance)),
      };
      if(Math.hypot(target.x-animal.x,target.y-animal.y)>45&&mountainWildlifePathClear(animal,target))return target;
    }
  }
  return animal.route.filter(point=>mountainWildlifePathClear(animal,point)).reduce((farthest,point)=>
    !farthest||Math.hypot(point.x-P.x,point.y-P.y)>Math.hypot(farthest.x-P.x,farthest.y-P.y)?point:farthest,null);
}

function mountainWildlifeRoamTarget(animal){
  const first=(animal.waypoint%2 ? .65 : -.65)+animal.phase;
  for(const turn of [first,first+1.05,first-1.05,first+2.1,first-2.1,first+Math.PI]){
    for(const distance of [95,155,220]){
      const target={
        x:Math.max(animal.bounds.minX,Math.min(animal.bounds.maxX,animal.x+Math.cos(turn)*distance)),
        y:Math.max(animal.bounds.minY,Math.min(animal.bounds.maxY,animal.y+Math.sin(turn)*distance)),
      };
      if(Math.hypot(target.x-animal.x,target.y-animal.y)>45&&mountainWildlifePathClear(animal,target))return target;
    }
  }
  return null;
}

function updateMountainWildAnimals(dt){
  for(const animal of MOUNTAIN_WILD_ANIMALS){
    const playerDistance=Math.hypot(animal.x-P.x,animal.y-P.y);
    if(playerDistance<205&&animal.state!=='flee'){
      animal.state='flee';animal.fleeTimer=2.8;animal.retargetTimer=0;
    }
    if(animal.state==='flee'){
      animal.fleeTimer=Math.max(0,animal.fleeTimer-dt);
      if(playerDistance>310&&animal.fleeTimer===0){
        animal.state='roam';animal.freeRoam=true;animal.target=null;
      }else{
        animal.retargetTimer-=dt;
        if(!animal.target||animal.retargetTimer<=0||
          Math.hypot(animal.target.x-animal.x,animal.target.y-animal.y)<26){
          animal.target=mountainWildlifeFleeTarget(animal);animal.retargetTimer=1.1;
        }
      }
    }else if(!animal.target||Math.hypot(animal.target.x-animal.x,animal.target.y-animal.y)<12){
      animal.waypoint=(animal.waypoint+1)%animal.route.length;
      animal.target=animal.freeRoam?mountainWildlifeRoamTarget(animal):animal.route[animal.waypoint];
    }
    if(animal.state==='roam'&&animal.pause>0){
      animal.pause=Math.max(0,animal.pause-dt);
      continue;
    }
    const target=animal.target;
    if(!target)continue;
    const dx=target.x-animal.x,dy=target.y-animal.y,distance=Math.hypot(dx,dy);
    if(distance<12){
      if(animal.state==='roam')animal.pause=.45+(animal.waypoint%3)*.2;
      animal.target=null;
      continue;
    }
    const step=Math.min(distance,(animal.state==='flee'?165:24)*dt);
    const x=animal.x+dx/distance*step,y=animal.y+dy/distance*step;
    if(mountainWildlifeBlocked(x,y)){
      animal.target=null;
      if(animal.state==='flee')animal.retargetTimer=0;
      continue;
    }
    animal.x=x;animal.y=y;animal.heading=Math.atan2(dy,dx);
    animal.stride=(animal.stride||animal.phase)+dt*(animal.state==='flee'?19:7);
  }
}

function mountainWildAnimals(){return MOUNTAIN_WILD_ANIMALS}

function drawMountainAnimal(animal){
  const {x,y,type}=animal,step=Math.sin(animal.stride||t*7),running=animal.state==='flee';
  const swing=step*(running?5:2),legColor=type==='deer'?'#674735':'#603a2d';
  const heading=animal.heading||0,facing=Math.cos(heading)<0?-1:1,scale=type==='fox' ? .62 : 1;
  ctx.save();ctx.translate(x,y);
  ctx.rotate(Math.atan2(Math.sin(heading)*facing,Math.abs(Math.cos(heading))));
  ctx.scale(facing*scale,scale);
  ctx.fillStyle='rgba(24,37,29,.3)';ctx.beginPath();ctx.ellipse(0,2,18,4,0,0,Math.PI*2);ctx.fill();
  ctx.lineCap='round';ctx.lineJoin='round';
  const deer=type==='deer',legs=deer?[-12,-5,5,12]:[-10,-3,4,10];
  for(let i=0;i<legs.length;i++){
    const offset=(i%2?1:-1)*swing,lx=legs[i],knee=lx+offset*.55,foot=lx+offset;
    ctx.strokeStyle='#49382d';ctx.lineWidth=deer?3.6:3;
    ctx.beginPath();ctx.moveTo(lx,deer?-15:-12);
    ctx.quadraticCurveTo(knee-1,deer?-9:-8,knee,deer?-7:-6.5);
    ctx.lineTo(foot,0);ctx.stroke();
    ctx.strokeStyle=i<2?(deer?'#78583e':'#8c4631'):legColor;ctx.lineWidth=deer?2.1:1.75;
    ctx.beginPath();ctx.moveTo(lx,deer?-15:-12);
    ctx.quadraticCurveTo(knee-1,deer?-9:-8,knee,deer?-7:-6.5);
    ctx.lineTo(foot,0);ctx.stroke();
    ctx.fillStyle='#322b27';ctx.beginPath();ctx.ellipse(foot+1,0,2.4,1.25,-.08,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=deer?'#d8c5a5':'#e3c9a7';ctx.beginPath();ctx.ellipse(knee,-7.2,deer?1.1:.9,1.35,0,0,Math.PI*2);ctx.fill();
  }
  if(deer){
    const coat=ctx.createLinearGradient(0,-29,0,-12);
    coat.addColorStop(0,'#c39462');coat.addColorStop(.48,'#a8754b');coat.addColorStop(1,'#78553a');
    ctx.fillStyle=coat;ctx.strokeStyle='#674a34';ctx.lineWidth=.85;ctx.beginPath();
    ctx.moveTo(-16,-19);ctx.bezierCurveTo(-15,-27,-7,-29,1,-27);
    ctx.bezierCurveTo(8,-27,14,-23,13,-18);ctx.quadraticCurveTo(10,-12,-1,-13);
    ctx.bezierCurveTo(-9,-12,-16,-14,-16,-19);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#b98757';ctx.beginPath();ctx.ellipse(-8,-20,8,6,-.12,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f0dfc0';ctx.beginPath();ctx.ellipse(-14,-18,3.7,3.2,-.25,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f0dfc0';ctx.beginPath();ctx.moveTo(-5,-14);ctx.quadraticCurveTo(1,-17,8,-14);
    ctx.quadraticCurveTo(4,-11,-3,-12);ctx.closePath();ctx.fill();
    for(const [sx,sy] of [[-11,-23],[-8,-25],[-4,-23],[0,-25],[4,-23]]){
      ctx.fillStyle='rgba(255,235,194,.9)';ctx.beginPath();ctx.ellipse(sx,sy,.85,1.15,-.2,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle='#8c603d';ctx.beginPath();ctx.moveTo(7,-24);ctx.quadraticCurveTo(11,-29,12,-37);
    ctx.quadraticCurveTo(15,-40,20,-38);ctx.lineTo(18,-28);ctx.quadraticCurveTo(13,-25,7,-24);ctx.closePath();ctx.fill();
    ctx.fillStyle='#c29361';ctx.beginPath();ctx.ellipse(14,-38,3,2,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#a8784c';ctx.beginPath();ctx.ellipse(19,-39,6,4,.1,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ead9bd';ctx.beginPath();ctx.ellipse(23,-37,3,2,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#332923';ctx.beginPath();ctx.arc(20,-40,1.1,0,Math.PI*2);ctx.arc(25,-37,1,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff0d4';ctx.beginPath();ctx.arc(20.3,-40.3,.35,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#4b392c';ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(15,-42);ctx.lineTo(14,-48);ctx.lineTo(11,-51);ctx.moveTo(14,-47);ctx.lineTo(17,-50);ctx.lineTo(18,-53);
    ctx.moveTo(18,-42);ctx.lineTo(20,-48);ctx.lineTo(23,-51);ctx.moveTo(20,-47);ctx.lineTo(17,-50);ctx.lineTo(17,-53);ctx.stroke();
    ctx.strokeStyle='#b38a5d';ctx.lineWidth=.8;ctx.stroke();
    ctx.fillStyle='#76533b';ctx.beginPath();ctx.ellipse(13,-41,4,1.5,-.5,0,Math.PI*2);ctx.fill();
  }else{
    ctx.strokeStyle='#693b2c';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(-11,-18);
    ctx.quadraticCurveTo(-23,-25-swing*.3,-29,-15);ctx.stroke();
    const tail=ctx.createLinearGradient(-28,-20,-9,-18);
    tail.addColorStop(0,'#f1e6d3');tail.addColorStop(.23,'#d46c40');tail.addColorStop(1,'#a94732');
    ctx.strokeStyle=tail;ctx.lineWidth=9.5;ctx.beginPath();ctx.moveTo(-11,-18);
    ctx.quadraticCurveTo(-23,-25-swing*.3,-29,-15);ctx.stroke();
    const coat=ctx.createLinearGradient(0,-28,0,-12);
    coat.addColorStop(0,'#e28a50');coat.addColorStop(.52,'#c4613e');coat.addColorStop(1,'#87452f');
    ctx.fillStyle=coat;ctx.strokeStyle='#783e2d';ctx.lineWidth=1;ctx.beginPath();
    ctx.moveTo(-15,-19);ctx.quadraticCurveTo(-13,-27,-5,-27);
    ctx.bezierCurveTo(3,-28,12,-24,13,-19);ctx.quadraticCurveTo(12,-13,4,-13);
    ctx.lineTo(-8,-13);ctx.quadraticCurveTo(-15,-14,-15,-19);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#d97a48';ctx.beginPath();ctx.ellipse(-7,-20,7,5,-.12,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f0dfc5';ctx.beginPath();ctx.moveTo(5,-22);ctx.quadraticCurveTo(11,-22,13,-18);
    ctx.lineTo(10,-13);ctx.quadraticCurveTo(6,-15,4,-18);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(255,213,167,.75)';ctx.lineWidth=.75;ctx.beginPath();
    ctx.moveTo(-8,-25);ctx.quadraticCurveTo(-1,-27,5,-24);ctx.stroke();
    ctx.fillStyle='#d47a4a';ctx.beginPath();ctx.ellipse(11,-26,7,6,-.15,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#c05a3a';ctx.beginPath();ctx.moveTo(6,-29);ctx.lineTo(5,-39);ctx.quadraticCurveTo(10,-36,13,-31);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(12,-30);ctx.lineTo(19,-38);ctx.lineTo(18,-27);ctx.closePath();ctx.fill();
    ctx.fillStyle='#55372f';ctx.beginPath();ctx.moveTo(7,-36);ctx.lineTo(8,-32);ctx.lineTo(10,-34);ctx.closePath();
    ctx.moveTo(16,-35);ctx.lineTo(16,-32);ctx.lineTo(17,-34);ctx.closePath();ctx.fill();
    ctx.fillStyle='#f0dfc5';ctx.beginPath();ctx.ellipse(16,-24.5,5.4,3,-.1,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#372822';ctx.beginPath();ctx.arc(14,-28,1.1,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff1d9';ctx.beginPath();ctx.arc(14.3,-28.3,.36,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#302622';ctx.beginPath();ctx.ellipse(21,-24.7,1.3,.95,-.1,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}

function drawMountainBirds(){
  for(let flock=0;flock<3;flock++){
    const progress=(t*.022+flock/3)%1,x=(3+progress*58)*T;
    const y=(5+flock*4+Math.sin(t*.9+flock)*2.5)*T;
    for(let bird=0;bird<3;bird++){
      const bx=x+bird*13,by=y+Math.sin(t*2+bird+flock)*4;
      if(!visible(bx-10,by-8,20,16))continue;
      const flap=Math.sin(t*12+bird+flock)*3;
      ctx.strokeStyle='rgba(34,46,37,.82)';ctx.lineWidth=1.8;ctx.lineCap='round';ctx.beginPath();
      ctx.moveTo(bx-7,by+2);ctx.quadraticCurveTo(bx-4,by-3-flap,bx,by);
      ctx.quadraticCurveTo(bx+4,by-3-flap,bx+7,by+2);ctx.stroke();
    }
  }
}

function drawMountainInsects(){
  for(let i=0;i<24;i++){
    const baseX=(i*173+97)%MOUNTAIN_WORLD.width,baseY=(i*127+51)%MOUNTAIN_WORLD.height;
    const x=baseX+Math.sin(t*1.7+i)*18,y=baseY+Math.cos(t*2.2+i)*12;
    if(!visible(x-7,y-7,14,14))continue;
    const bee=i%4===0,flap=.25+Math.abs(Math.sin(t*18+i))*.65;
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*1.3+i)*.45);
    ctx.globalAlpha=.55+.35*Math.sin(t*2+i)**2;
    ctx.fillStyle='rgba(233,247,218,.8)';
    ctx.beginPath();ctx.ellipse(-3,-3,3,2*flap,-.5,0,Math.PI*2);ctx.ellipse(3,-3,3,2*flap,.5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=bee?'#e7bd45':['#de8c64','#91c9c4','#d895bc'][i%3];
    ctx.beginPath();ctx.ellipse(0,0,2.4,1.5,0,0,Math.PI*2);ctx.fill();
    if(bee){ctx.strokeStyle='#544631';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-.5,-1);ctx.lineTo(-.5,1);ctx.moveTo(1,-1);ctx.lineTo(1,1);ctx.stroke()}
    ctx.restore();
  }
}

function mountainHikers(){
  const lowerTrail=[[32,60],[32,54],[46,54],[46,42],[21,42],[21,30],[41,30],[41,19],[15,19],[15,8],
    [15,19],[41,19],[41,30],[21,30],[21,42],[46,42],[46,54],[32,54],[32,60]];
  const summitTrail=[[15,28],[15,11],[22,11],[22,18],[39,18],[39,11],[39,18],[50,18],[50,25],
    [32,25],[32,18],[22,18],[22,11],[15,11],[15,28]];
  const routes=[
    {tiles:lowerTrail,speed:39,offset:0,shirt:'#d76c4c',pack:'#72513b',hat:'#486648',skin:'#e6b28c'},
    {tiles:lowerTrail,speed:34,offset:1600,shirt:'#d7aa4f',pack:'#554c68',hat:'#765439',skin:'#ba805d'},
    {tiles:summitTrail,speed:29,offset:420,shirt:'#6092a2',pack:'#a04d3c',hat:'#415943',skin:'#e6c19a'},
  ];
  return routes.map(({tiles,speed,offset,...style})=>{
    const points=tiles.map(([x,y])=>({x:x*T,y:y*T}));
    const segments=points.map((point,index)=>{
      const next=points[(index+1)%points.length];
      return {point,next,length:Math.hypot(next.x-point.x,next.y-point.y)};
    });
    const distance=(t*speed+offset)%segments.reduce((sum,segment)=>sum+segment.length,0);
    let remaining=distance,segment=segments[0];
    for(const part of segments){
      segment=part;
      if(remaining<=part.length)break;
      remaining-=part.length;
    }
    const progress=segment.length?remaining/segment.length:0;
    const dx=segment.next.x-segment.point.x,dy=segment.next.y-segment.point.y;
    return {
      ...style,x:segment.point.x+dx*progress,y:segment.point.y+dy*progress,
      d:Math.abs(dx)>Math.abs(dy)?dx>0?'r':'l':dy>0?'d':'u',
      phase:offset/200,
    };
  });
}

function drawMountainHiker(hiker){
  const side=hiker.d==='r'?-1:1;
  ctx.fillStyle=hiker.pack;rr(hiker.x+side*5,hiker.y-26,6,9,2);
  ctx.fillStyle='rgba(243,220,170,.55)';rr(hiker.x+side*6,hiker.y-24,2,4,1);
  drawPerson({
    x:hiker.x,y:hiker.y,d:hiker.d,walk:1,phase:t*14+hiker.phase,
    shirt:hiker.shirt,hat:hiker.hat,skin:hiker.skin,
  });
}

function mountainCablePosition(route,time){
  const segments=route.slice(1).map((next,index)=>{
    const point=route[index];
    return {point,next,length:Math.hypot(next.x-point.x,next.y-point.y)};
  });
  const total=segments.reduce((sum,segment)=>sum+segment.length,0);
  if(!total)return route[0];
  const phase=(time*.016)%2;
  let distance=(phase<=1?phase:2-phase)*total;
  let segment=segments[segments.length-1];
  for(const part of segments){
    segment=part;
    if(distance<=part.length)break;
    distance-=part.length;
  }
  const progress=segment.length?distance/segment.length:0;
  return {
    x:segment.point.x+(segment.next.x-segment.point.x)*progress,
    y:segment.point.y+(segment.next.y-segment.point.y)*progress,
  };
}

function drawMountainCable(route){
  ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();route.forEach((point,index)=>index?ctx.lineTo(point.x,point.y):ctx.moveTo(point.x,point.y));
  ctx.strokeStyle='rgba(30,40,37,.9)';ctx.lineWidth=3;ctx.stroke();
  ctx.beginPath();route.forEach((point,index)=>index?ctx.lineTo(point.x,point.y-2):ctx.moveTo(point.x,point.y-2));
  ctx.strokeStyle='rgba(225,229,205,.85)';ctx.lineWidth=1;ctx.stroke();
  for(const tower of [mapPoint('Cột cáp 1',49,41),mapPoint('Cột cáp 2',18.5,29),mapPoint('Cột cáp 3',43.5,18)]){
    const top=tower.y-92;
    if(!visible(tower.x-24,top-5,48,tower.y-top+8))continue;
    ctx.strokeStyle='rgba(42,49,45,.88)';ctx.lineWidth=3;ctx.beginPath();
    ctx.moveTo(tower.x-18,tower.y);ctx.lineTo(tower.x-6,top);
    ctx.lineTo(tower.x+6,top);ctx.lineTo(tower.x+18,tower.y);
    ctx.moveTo(tower.x-13,tower.y-36);ctx.lineTo(tower.x+13,tower.y-56);
    ctx.moveTo(tower.x+13,tower.y-36);ctx.lineTo(tower.x-13,tower.y-56);ctx.stroke();
    ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(tower.x-12,top);ctx.lineTo(tower.x+12,top);ctx.stroke();
    ctx.fillStyle='#85734c';ctx.beginPath();
    ctx.arc(tower.x-8,top,3,0,Math.PI*2);ctx.arc(tower.x+8,top,3,0,Math.PI*2);ctx.fill();
  }
  const {x,y}=mountainCablePosition(route,t);
  if(!visible(x-16,y-8,32,34))return;
  ctx.strokeStyle='#42483e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y-2);ctx.lineTo(x,y+8);ctx.stroke();
  ctx.fillStyle='rgba(35,42,38,.3)';ctx.beginPath();ctx.ellipse(x,y+23,14,4,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#e7c56e';ctx.beginPath();ctx.roundRect(x-11,y+7,22,17,5);ctx.fill();
  ctx.fillStyle='#75a99b';ctx.fillRect(x-7,y+10,14,7);
  ctx.strokeStyle='rgba(255,244,197,.8)';ctx.lineWidth=1;ctx.strokeRect(x-7,y+10,14,7);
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
function drawWaterBank({x,y,w,h},radius){
  if(!visible(x,y,w,h))return;
  ctx.fillStyle='#716344';rr(x-7,y-4,w+14,h+12,radius+4);
  ctx.fillStyle='#b2a47b';rr(x-5,y-5,w+10,h+10,radius+3);
}
function drawWater({x,y,w,h},radius,colors,river=false,bank=true){
  if(!visible(x,y,w,h))return;
  if(bank)drawWaterBank({x,y,w,h},radius);
  const water=river?ctx.createLinearGradient(0,0,GW*T,0):ctx.createLinearGradient(x,y,x,y+h);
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
  ctx.restore();
}
function drawConnectedWaterways(){
  const riverColors=[[0,'#71b3a6'],[.25,'#408b91'],[.59,'#2d7185'],[1,'#81bdb0']];
  const waterways=[
    [CANAL,0,riverColors],
    [RIVER,0,riverColors],
    ...DELTA_CHANNELS.map(channel=>[channel,0,riverColors]),
    [SOUTH_LAKE,23,riverColors],
    [EAST_CREEK,0,riverColors],
    [EAST_LAGOON,24,riverColors],
  ];
  waterways.forEach(([area,radius])=>drawWaterBank(area,radius));
  waterways.forEach(([area,radius,colors])=>drawWater(area,radius,colors,true,false));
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
    return {x:home[0]+move*7,y:home[1],left:Math.cos(t*1.15)<0,running:false};
  }
  const route=[home,[7*T,pathY],[17.4*T,pathY],[7*T,pathY],home];
  return {...walkRoute(route,((t-DAY_SECONDS*NIGHT_START)%DAY_SECONDS)%20/20),running:true};
}

function drawDog({x,y,left,running,dog=FARM_DOGS[0],bounce:playBounce=0}){
  const gait=t*(running?12:4.5),stride=running?4.7:1.4;
  const bounce=Math.abs(Math.sin(gait))*(running?1.45:.25);
  ctx.fillStyle='#25362742';ctx.beginPath();ctx.ellipse(x,y+1,15,3.4,0,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.translate(x,y-bounce-playBounce);ctx.scale(left?-1:1,dog.id==='mit'?.91:1);
  ctx.lineCap='round';ctx.lineJoin='round';
  function leg(hip,hind,phase,far){
    const swing=Math.sin(phase),toe=hip+swing*stride+(hind?-1:1.5);
    const floor=bounce-Math.max(0,Math.cos(phase))*(running?3.5:.6)-(far?1:0);
    const knee=hip+(hind?2.8:-1.9)+swing*1.8,hock=toe+(hind?-2.5:-.8);
    ctx.beginPath();ctx.moveTo(hip,-11);ctx.quadraticCurveTo(knee,-8.7,knee,-7);
    ctx.lineTo(hock,floor-3.3);ctx.lineTo(toe,floor-.7);
    ctx.strokeStyle=far?'#79543e':'#ae794e';ctx.lineWidth=far?2.6:3.2;ctx.stroke();
    ctx.fillStyle=far?'#70513c':'#e4bf93';ctx.beginPath();ctx.ellipse(toe+1,floor-.6,2.3,1.1,.08,0,7);ctx.fill();
  }
  leg(-8,true,gait+Math.PI,true);leg(6,false,gait,true);
  const wag=Math.sin(t*(running?9:5))*2.2;
  ctx.fillStyle=dog.coat[0];ctx.beginPath();ctx.moveTo(-9,-14);
  ctx.bezierCurveTo(-16,-14,-22,-19+wag,-21,-24+wag);
  ctx.bezierCurveTo(-24,-21+wag,-21,-12,-11,-10);ctx.closePath();ctx.fill();
  const coat=ctx.createLinearGradient(0,-20,0,-6);
  coat.addColorStop(0,dog.coat[0]);coat.addColorStop(.46,dog.coat[1]);coat.addColorStop(1,dog.coat[2]);
  ctx.fillStyle=coat;ctx.beginPath();ctx.moveTo(-12,-13);
  ctx.bezierCurveTo(-12,-19,-6,-19,1,-18);ctx.quadraticCurveTo(6,-19,9,-23);
  ctx.lineTo(13,-20);ctx.quadraticCurveTo(12,-12,7,-8);
  ctx.bezierCurveTo(2,-5,-1,-11,-6,-9);ctx.quadraticCurveTo(-13,-6,-12,-13);ctx.fill();
  leg(-9,true,gait,false);leg(7,false,gait+Math.PI,false);
  ctx.translate(9,-20+Math.cos(gait)*(running?.65:.25));
  ctx.fillStyle='#764a35';ctx.beginPath();ctx.moveTo(1,-3);ctx.lineTo(2,-11);ctx.lineTo(6,-4);ctx.fill();
  ctx.fillStyle=dog.coat[1];ctx.beginPath();ctx.moveTo(-3,-3);ctx.lineTo(-4,-11);
  ctx.quadraticCurveTo(-1,-10,2,-6);ctx.quadraticCurveTo(7,-7,8,-2);
  ctx.lineTo(12,0);ctx.quadraticCurveTo(12,3,8,3);ctx.lineTo(5,3);
  ctx.quadraticCurveTo(1,8,-2,4);ctx.quadraticCurveTo(-4,1,-3,-3);ctx.fill();
  ctx.fillStyle='#946457';ctx.beginPath();ctx.moveTo(-2.8,-8.8);ctx.lineTo(-.1,-5);ctx.lineTo(-2.4,-4);ctx.fill();
  ctx.fillStyle='#f3d9ac';ctx.beginPath();ctx.moveTo(4,1);ctx.quadraticCurveTo(7,1,11,0);
  ctx.quadraticCurveTo(12,4,6,3);ctx.lineTo(2,5);ctx.fill();
  ctx.fillStyle='#302921';ctx.beginPath();ctx.ellipse(11.5,.2,1.5,1.1,-.2,0,7);ctx.fill();
  ctx.beginPath();ctx.arc(5.3,-2.7,1.15,0,7);ctx.fill();
  ctx.fillStyle='#fff1d8';ctx.fillRect(5.3,-3.35,.65,.65);
  ctx.strokeStyle=dog.collar;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-3.4,1.9);ctx.lineTo(1.2,5.4);ctx.stroke();
  ctx.fillStyle='#f1cb77';ctx.beginPath();ctx.arc(.8,6.8,1.15,0,7);ctx.fill();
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
function lotusLeafPosition(index){
  const {x,y,w,h}=LOTUS_POND;
  return {
    x:x+22+(index*67)%(w-46),
    y:y+18+(index*53)%(h-38)+Math.sin(t*1.1+index)*1.7,
  };
}
const LOTUS_FROGS=[
  {id:'leaf-northwest',pad:0,phase:.7,caughtUntil:0,state:'idle',alertAt:0,jumpDelay:.65,jumpStart:0,jumpDuration:.42,fromX:0,fromY:0,toX:0,toY:0,hiddenUntil:0,splashAt:-9,splashX:0,splashY:0},
  {id:'leaf-north',pad:6,phase:2.2,caughtUntil:0,state:'idle',alertAt:0,jumpDelay:.65,jumpStart:0,jumpDuration:.42,fromX:0,fromY:0,toX:0,toY:0,hiddenUntil:0,splashAt:-9,splashX:0,splashY:0},
  {id:'bank-west',x:LOTUS_POND.x-18,y:LOTUS_POND.y+LOTUS_POND.h*.52,phase:1.3,caughtUntil:0,state:'idle',alertAt:0,jumpDelay:.56,jumpStart:0,jumpDuration:.42,fromX:0,fromY:0,toX:0,toY:0,hiddenUntil:0,splashAt:-9,splashX:0,splashY:0},
  {id:'bank-south',x:LOTUS_POND.x+LOTUS_POND.w*.73,y:LOTUS_POND.y+LOTUS_POND.h+14,phase:2.8,caughtUntil:0,state:'idle',alertAt:0,jumpDelay:.56,jumpStart:0,jumpDuration:.42,fromX:0,fromY:0,toX:0,toY:0,hiddenUntil:0,splashAt:-9,splashX:0,splashY:0},
];
function lotusFrogRestSpot(frog){
  const pad=frog.pad===undefined?null:lotusLeafPosition(frog.pad);
  return {
    x:pad?pad.x:frog.x+Math.sin(t*.85+frog.phase)*5,
    y:pad?pad.y-4:frog.y,
  };
}
function lotusFrogPose(frog){
  if(frog.state==='jumping'){
    const p=Math.min(1,Math.max(0,(t-frog.jumpStart)/frog.jumpDuration));
    return {
      x:frog.fromX+(frog.toX-frog.fromX)*p,
      y:frog.fromY+(frog.toY-frog.fromY)*p,
      hop:Math.sin(p*Math.PI)*26,
      flip:frog.toX<frog.fromX,
    };
  }
  const rest=lotusFrogRestSpot(frog);
  const pondCenterX=LOTUS_POND.x+LOTUS_POND.w/2;
  if(frog.state==='alert'){
    return {
      x:rest.x+Math.sin(t*42)*.9,
      y:rest.y,
      hop:0,
      flip:pondCenterX<rest.x,
    };
  }
  return {
    x:rest.x,
    y:rest.y,
    hop:Math.max(0,Math.sin(t*3+frog.phase))*5,
    flip:pondCenterX<rest.x,
  };
}
function nearbyLotusFrog(x,y){
  let nearest=null;
  for(const frog of LOTUS_FROGS){
    if(frog.caughtUntil>t||frog.state==='jumping'||frog.state==='hidden')continue;
    const pose=lotusFrogPose(frog),distance=Math.hypot(x-pose.x,y-pose.y);
    const range=frog.pad===undefined?38:44;
    if(distance<=range&&(!nearest||distance<nearest.distance))nearest={frog,distance};
  }
  return nearest;
}
function drawLotusFrogSplash(frog){
  const age=t-frog.splashAt;
  if(age<0||age>.9)return;
  const p=age/.9,sx=frog.splashX,sy=frog.splashY;
  ctx.save();
  ctx.strokeStyle='rgba(232,253,248,'+((1-p)*.82)+')';ctx.lineWidth=1.8;
  ctx.beginPath();ctx.ellipse(sx,sy,5+p*18,2.5+p*8,0,0,Math.PI*2);ctx.stroke();
  if(age<.5){
    const sp=age/.5;
    ctx.strokeStyle='rgba(210,247,240,'+((1-sp)*.65)+')';
    ctx.beginPath();ctx.ellipse(sx,sy,3+sp*10,1.5+sp*4.5,0,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='rgba(240,255,252,'+((1-sp)*.9)+')';
    for(let i=-2;i<=2;i++){
      const dx=i*5.5*sp,dy=-Math.sin(sp*Math.PI)*(10-Math.abs(i)*2);
      ctx.beginPath();ctx.arc(sx+dx,sy+dy,1.6,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}
function drawLotusFrog(frog){
  drawLotusFrogSplash(frog);
  if(frog.caughtUntil>t||frog.state==='hidden')return;
  const {x,y,hop,flip}=lotusFrogPose(frog),fy=y-hop;
  ctx.fillStyle='rgba(20,54,38,.22)';ctx.beginPath();ctx.ellipse(x,y+3,Math.max(4,7-hop*.14),Math.max(1.3,2.2-hop*.04),0,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.translate(x,fy);if(flip)ctx.scale(-1,1);
  ctx.fillStyle='#347b46';ctx.beginPath();ctx.ellipse(-1,-3,7,4.7,-.08,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#59a957';ctx.beginPath();ctx.ellipse(4,-6,4.5,4,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#d9efb0';ctx.beginPath();ctx.ellipse(1,-2,3.8,2.2,-.12,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#fff5d8';ctx.beginPath();ctx.arc(2,-9,1.8,0,Math.PI*2);ctx.arc(7,-9,1.8,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#26352b';ctx.beginPath();ctx.arc(2.5,-9,.8,0,Math.PI*2);ctx.arc(7.5,-9,.8,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#347b46';ctx.lineWidth=1.7;ctx.lineCap='round';ctx.beginPath();
  if(frog.state==='jumping'){
    ctx.moveTo(-4,-2);ctx.lineTo(-10,1);ctx.moveTo(3,-1);ctx.lineTo(8,-2);
  }else{
    ctx.moveTo(-5,-1);ctx.lineTo(-8,1);ctx.moveTo(3,-1);ctx.lineTo(7,1);
  }
  ctx.stroke();
  ctx.restore();
  if(frog.state==='alert'){
    ctx.fillStyle='#d94e34';rr(x-4.5,fy-24,9,11,3);
    ctx.fillStyle='#fff7d6';ctx.font='700 9px "Baloo 2",sans-serif';ctx.fillText('!',x,fy-18);
  }
}
function drawLotuses(){
  const {x,y,w,h}=LOTUS_POND;
  if(!visible(x,y,w,h))return;
  for(let i=0;i<21;i++){
    const {x:px,y:py}=lotusLeafPosition(i);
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
    if(y>PIER.y-12&&y<PIER.y+PIER.h+12||
      RIVER_BRIDGES.some(bridge=>y>bridge.y-12&&y<bridge.y+bridge.h+12))continue;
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
  for(const py of [y+2,y+h-8]){
    ctx.fillStyle='#5c3d28';rr(x+w-7,py,6,6,2);
    ctx.fillStyle='#a87f4f';rr(x+w-6,py+1,4,3,1);
  }
  if(rail){
    ctx.fillStyle='#705039';rr(x,y-5,w,8,3);rr(x,y+h-5,w,7,3);
    ctx.fillStyle='#b88c5e';
    for(let i=7;i<w;i+=28){rr(x+i,y-8,5,11,2);rr(x+i,y+h-8,5,11,2)}
  }
}
function drawBridgeLamp(px,py){
  if(LI>.1){
    ctx.fillStyle='rgba(255,222,126,.2)';ctx.beginPath();ctx.arc(px,py-16,15,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='#4a4b45';ctx.fillRect(px-1.5,py-15,3,15);
  ctx.fillStyle='#6d5538';rr(px-4,py-17,8,4,1.5);
  ctx.fillStyle=LI>.1?'#ffe798':'#f4dc8a';ctx.beginPath();ctx.arc(px,py-16,3,0,Math.PI*2);ctx.fill();
}
function drawFlatBridge(deck){
  const {x,y,dx,dy,span,width,wooden}=deck;
  const half=span/2,edge=width/2;
  if(!visible(x-Math.abs(dx)*half-Math.abs(dy)*edge-16,y-Math.abs(dy)*half-Math.abs(dx)*edge-24,
    Math.abs(dx)*span+Math.abs(dy)*width+32,Math.abs(dy)*span+Math.abs(dx)*width+56))return;
  const point=(along,across)=>[x+dx*along-dy*across,y+dy*along+dx*across];
  const band=(from,to,left,right,color,offset=0)=>{
    ctx.fillStyle=color;ctx.beginPath();
    for(const [i,[along,across]] of [[from,left],[to,left],[to,right],[from,right]].entries()){
      const [px,py]=point(along,across);
      if(i)ctx.lineTo(px,py+offset);
      else ctx.moveTo(px,py+offset);
    }
    ctx.closePath();ctx.fill();
  };
  const line=(across,color,width,offset=0,trim=0)=>{
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
    const [ax,ay]=point(-half+trim,across),[bx,by]=point(half-trim,across);
    ctx.moveTo(ax,ay+offset);ctx.lineTo(bx,by+offset);ctx.stroke();
  };

  ctx.save();
  band(-half,half,-edge-3,edge+3,'#142d3852',8);
  const front=dx>=0?edge:-edge;
  const piers=deck.piers||[-span*.25,span*.25].map(along=>{
    const [x,y]=point(along,front-2);
    return {x,y};
  });
  for(const {x:px,y:py} of piers){
    const top=py-1;
    ctx.fillStyle='#d1e9dc55';ctx.beginPath();ctx.ellipse(px,py+10,wooden?6:11,3,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=wooden?'#63452d':'#737a73';rr(px-(wooden?3:6),top,wooden?6:12,py-top+9,2);
    ctx.fillStyle=wooden?'#89633d':'#a1a49a';ctx.fillRect(px-4,top+2,3,py-top+5);
  }
  band(-half,half,-edge,edge,wooden?'#533921':'#515c60',7);
  band(-half,half,-edge,edge,wooden?'#795332':'#a8aca3');
  const curb=wooden?3:7;
  if(wooden){
    for(let along=-half+2,i=0;along<half-2;along+=8,i++){
      band(along,Math.min(along+7,half-2),-edge+curb,edge-curb,i%2?'#aa7c4b':'#bb8a53');
    }
    line(0,'#714b3036',width*.22);
  }else{
    band(-half,half,-edge+curb,edge-curb,'#54595b');
    band(-half,half,-edge+curb+3,-edge+curb+7,'#71797b');
    band(-half,half,edge-curb-7,edge-curb-3,'#474f52');
    for(const along of [-span*.3,span*.3]){
      ctx.strokeStyle='#3c4548';ctx.lineWidth=1.5;ctx.beginPath();
      ctx.moveTo(...point(along,-edge+curb));ctx.lineTo(...point(along,edge-curb));ctx.stroke();
    }
    ctx.setLineDash([13,10]);line(0,'#efda91',1.8,0,8);ctx.setLineDash([]);
  }
  for(const across of [-edge+2,edge-2]){
    line(across,wooden?'#734b2c':'#697475',3,-2,4);
    const interval=wooden?21:26;
    for(let along=-half+8;along<half-4;along+=interval){
      const [px,py]=point(along,across);
      ctx.fillStyle=wooden?'#745033':'#697475';rr(px-2,py-9,4,12,1);
    }
    line(across,wooden?'#c69861':'#c3cbc4',2,-8,5);
  }
  if(span>120){
    for(const along of [-half+13,half-13])drawBridgeLamp(...point(along,-edge+2));
  }
  ctx.restore();
}

function liftBoatPart(dx,dy,height,paint){
  ctx.save();ctx.translate(-dy*height,-dx*height);paint();ctx.restore();
}
function drawBoatPerson(x,y,shirt='#d4774f',hat='#e6c46f',skin='#c98b68',dx=1,dy=0,reachX=4,reachY=4){
  liftBoatPart(dx,dy,4,()=>{
    ctx.strokeStyle='#372e28';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();
    ctx.moveTo(x,y-3.5);ctx.lineTo(x+reachX,y-reachY);
    ctx.moveTo(x,y+3.5);ctx.lineTo(x+reachX,y+reachY);ctx.stroke();
    ctx.strokeStyle=skin;ctx.lineWidth=1.9;ctx.stroke();
    ctx.fillStyle='#372e28';ctx.beginPath();ctx.ellipse(x,y,4,5.4,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=shirt;ctx.beginPath();ctx.ellipse(x+.3,y,3.3,4.6,0,0,Math.PI*2);ctx.fill();
  });
  liftBoatPart(dx,dy,6.8,()=>{
    ctx.fillStyle='rgba(30,24,18,.26)';ctx.beginPath();ctx.ellipse(x,y+.8,6.4,6.4,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=hat;ctx.strokeStyle='#6e5133';ctx.lineWidth=.9;
    ctx.beginPath();ctx.arc(x,y,5.9,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.strokeStyle='rgba(128,92,48,.42)';ctx.lineWidth=.7;ctx.beginPath();
    for(let a=0;a<Math.PI*2;a+=Math.PI/2){
      ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*5.3,y+Math.sin(a)*5.3);
    }
    ctx.stroke();
    ctx.fillStyle='#f4dea0';ctx.beginPath();ctx.arc(x,y,1.3,0,Math.PI*2);ctx.fill();
  });
}
function drawBoatWake(halfLen,halfWidth,phase=0,motor=false){
  const drift=(t*16+phase*14)%12;
  ctx.strokeStyle='rgba(232,253,247,.46)';ctx.lineWidth=1.5;ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(halfLen-4,0);ctx.quadraticCurveTo(halfLen-14,halfWidth+3,halfLen-24,halfWidth+6);
  ctx.moveTo(halfLen-4,0);ctx.quadraticCurveTo(halfLen-14,-halfWidth-3,halfLen-24,-halfWidth-6);
  ctx.stroke();
  ctx.strokeStyle='rgba(225,250,244,.34)';ctx.lineWidth=1.4;ctx.beginPath();
  ctx.moveTo(-halfLen+2,-halfWidth*.45);ctx.lineTo(-halfLen-12-drift,-halfWidth-3);
  ctx.moveTo(-halfLen+2,halfWidth*.45);ctx.lineTo(-halfLen-12-drift,halfWidth+3);
  ctx.stroke();
  if(motor){
    ctx.fillStyle='rgba(238,255,250,.55)';
    for(let i=0;i<3;i++){
      const r=2.6-i*.55,ox=-halfLen-4-i*5-(drift%4);
      ctx.beginPath();ctx.ellipse(ox,Math.sin(t*12+i)*1.3,r*1.4,r,0,0,Math.PI*2);ctx.fill();
    }
  }
}
function drawMekongHull(halfLen,halfWidth,trimColor,pointedStern=false){
  const sternX=pointedStern?-halfLen:-halfLen+2;
  const hullPath=()=>{
    ctx.beginPath();
    ctx.moveTo(halfLen,0);
    ctx.quadraticCurveTo(halfLen*.45,-halfWidth,0,-halfWidth);
    if(pointedStern){
      ctx.quadraticCurveTo(-halfLen*.55,-halfWidth,sternX,0);
      ctx.quadraticCurveTo(-halfLen*.55,halfWidth,0,halfWidth);
    }else{
      ctx.quadraticCurveTo(-halfLen*.65,-halfWidth*.92,sternX,-halfWidth*.66);
      ctx.quadraticCurveTo(-halfLen-2,0,sternX,halfWidth*.66);
      ctx.quadraticCurveTo(-halfLen*.65,halfWidth*.92,0,halfWidth);
    }
    ctx.quadraticCurveTo(halfLen*.45,halfWidth,halfLen,0);
    ctx.closePath();
  };
  ctx.fillStyle='rgba(12,42,49,.26)';
  ctx.save();ctx.translate(1.5,3);hullPath();ctx.fill();ctx.restore();
  ctx.fillStyle='#412a1e';hullPath();ctx.fill();
  ctx.save();ctx.scale(.89,.82);
  ctx.fillStyle='#8d5b38';hullPath();ctx.fill();
  ctx.clip();
  ctx.fillStyle=trimColor;
  ctx.fillRect(halfLen*.35,-halfWidth,halfLen*.7,halfWidth*2);
  ctx.strokeStyle='#633d24';ctx.lineWidth=1;
  for(const py of [-halfWidth*.45,0,halfWidth*.45]){
    ctx.beginPath();ctx.moveTo(-halfLen,py);ctx.lineTo(halfLen,py);ctx.stroke();
  }
  for(const rx of [-halfLen*.55,-halfLen*.2,halfLen*.15,halfLen*.48]){
    ctx.beginPath();ctx.moveTo(rx,-halfWidth);ctx.lineTo(rx,halfWidth);ctx.stroke();
  }
  ctx.restore();
  // Traditional Mekong "mat ghe" (boat eyes) on the bow
  for(const side of [-1,1]){
    ctx.fillStyle='#f6f0dc';ctx.beginPath();ctx.ellipse(halfLen*.66,side*halfWidth*.48,2.1,1.1,side*-.3,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#2a201b';ctx.beginPath();ctx.arc(halfLen*.68,side*halfWidth*.48,.7,0,Math.PI*2);ctx.fill();
  }
}
function drawRealisticBoat({x,y,angle=0,kind='gheMui',color='#9e5140',cargo='#e5b34d',person='#d47c51',phase=0,alpha=1,rowing=true}){
  if(!visible(x-46,y-46,92,92))return;
  const dx=Math.cos(angle),dy=Math.sin(angle);
  ctx.save();
  if(alpha<1)ctx.globalAlpha=alpha;
  ctx.translate(x,y);ctx.rotate(angle);ctx.lineCap='round';ctx.lineJoin='round';
  if(kind==='tauGo'){
    if(rowing)drawBoatWake(32,10.5,phase,true);
    drawMekongHull(32,10.5,color,false);
    // Cargo bay forward
    ctx.fillStyle='#6c472c';rr(2,-7,17,14,2);
    ctx.fillStyle=cargo;rr(3.5,-5.5,7,5.2,1.5);rr(11.5,-5.2,6,5.2,1.5);
    ctx.fillStyle='#e4cf98';rr(4,1,6.5,4.8,1.5);
    ctx.fillStyle='#b8824e';rr(11.5,1,5.8,4.6,1.2);
    // Wheelhouse / cabin aft
    liftBoatPart(dx,dy,4.2,()=>{
      ctx.fillStyle='#463428';rr(-19,-7.5,18,15,3);
      ctx.fillStyle='#ead8b2';rr(-18,-6.5,16,13,2.5);
      ctx.fillStyle='#487180';rr(-4.5,-5.3,3.5,10.6,1.2);
      ctx.strokeStyle='#b4e0e6';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(-3.4,-3.5);ctx.lineTo(-2.3,1.5);ctx.stroke();
      ctx.fillStyle=color;rr(-17,-5.5,11.5,11,2);
      ctx.fillStyle='rgba(255,244,210,.28)';rr(-16,-4.5,9.5,2.2,1);
      ctx.fillStyle='#5c4f49';ctx.beginPath();ctx.arc(-13.5,3.2,1.5,0,Math.PI*2);ctx.fill();
    });
    drawBoatPerson(-24,0,person,'#ebd084','#c98b68',dx,dy,3.5,3);
  }else if(kind==='gheCheo'){
    if(rowing)drawBoatWake(25,7.2,phase,false);
    const swing=rowing?Math.sin(t*4.5+phase)*.55:0;
    for(const side of [-1,1]){
      const tipX=rowing?-7-Math.sin(swing)*8:-12,tipY=side*(rowing?15+Math.cos(swing)*2:9);
      ctx.strokeStyle='#6d492d';ctx.lineWidth=2;ctx.beginPath();
      ctx.moveTo(-4,side*5);ctx.lineTo(tipX,tipY);ctx.stroke();
      ctx.fillStyle='#c99d62';ctx.beginPath();ctx.ellipse(tipX,tipY,3.2,1.4,side*swing,0,Math.PI*2);ctx.fill();
    }
    drawMekongHull(25,7.4,color,true);
    ctx.fillStyle='#724c2e';ctx.fillRect(-13,-5.8,3.2,11.6);ctx.fillRect(10,-5.2,3,10.4);
    ctx.fillStyle='#c59656';ctx.beginPath();ctx.arc(4,-2,3.4,0,Math.PI*2);ctx.arc(5,2.4,3.1,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=cargo;ctx.beginPath();ctx.arc(4,-2,2.2,0,Math.PI*2);ctx.arc(5,2.4,1.9,0,Math.PI*2);ctx.fill();
    drawBoatPerson(-10,0,person,'#e9cb7a','#c98b68',dx,dy,rowing?-2-Math.sin(swing)*3:2,rowing?4.5:3.5);
  }else{
    // Default: gheMui (covered Mekong cargo boat)
    if(rowing)drawBoatWake(29,9.6,phase,true);
    drawMekongHull(29,9.6,color,false);
    ctx.fillStyle='#724c2d';rr(6,-6.5,12.5,13,2);
    ctx.fillStyle=cargo;rr(7.5,-5,5,4.6,1.6);rr(13,-4.4,4.5,4.3,1.5);
    ctx.fillStyle='#ead8aa';rr(7.5,.8,5.5,4.4,1.6);
    ctx.fillStyle='#86a85c';rr(13.5,.8,4,4.2,1.4);
    ctx.strokeStyle='#4e3322';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-24,0);ctx.lineTo(-33,rowing?Math.sin(t*3+phase)*1.6:0);ctx.stroke();
    liftBoatPart(dx,dy,3.6,()=>{
      ctx.fillStyle='#4b3425';rr(-16.5,-8.3,22,16.6,4);
      const canopy=ctx.createLinearGradient(0,-8,0,8);
      canopy.addColorStop(0,'#f2db9f');canopy.addColorStop(.5,'#d9aa63');canopy.addColorStop(1,'#a7733e');
      ctx.fillStyle=canopy;rr(-15.5,-7.3,20,14.6,3.4);
      ctx.fillStyle=color;ctx.fillRect(-15.5,-7.3,20,2.4);ctx.fillRect(-15.5,4.9,20,2.4);
      ctx.strokeStyle='rgba(104,70,38,.42)';ctx.lineWidth=1;
      for(let rx=-12;rx<=1;rx+=4.3){
        ctx.beginPath();ctx.moveTo(rx,-6.8);ctx.lineTo(rx,6.8);ctx.stroke();
      }
    });
    drawBoatPerson(-21,0,person,'#e9cb7a','#c98b68',dx,dy,-3.2,2.4);
  }
  ctx.restore();
}
function drawRiverTraffic(){
  ctx.save();ctx.beginPath();ctx.rect(RIVER.x,RIVER.y,RIVER.w,RIVER.h);ctx.clip();
  for(const boat of NPC_BOATS){
    if(boat.waterway!=='river')continue;
    if(!visible(boat.x-46,boat.y-48,92,96))continue;
    const edgeFade=Math.min(1,Math.max(0,Math.min(boat.y-RIVER.y+12,RIVER.y+RIVER.h-boat.y+12)/34));
    drawRealisticBoat({
      x:boat.x,y:boat.y,angle:boat.angle,
      kind:boat.kind,color:boat.color,cargo:boat.cargo,person:boat.person,
      phase:boat.phase,alpha:edgeFade,rowing:boat.speed>2,
    });
  }
  ctx.restore();
}
function drawCanalTraffic(){
  ctx.save();ctx.beginPath();ctx.rect(CANAL.x,CANAL.y,CANAL.w,CANAL.h);ctx.clip();
  for(const boat of NPC_BOATS){
    if(boat.waterway!=='canal')continue;
    if(!visible(boat.x-48,boat.y-46,96,92))continue;
    const edgeFade=Math.min(1,Math.max(0,Math.min(boat.x-CANAL.x+12,CANAL.x+CANAL.w-boat.x+12)/34));
    drawRealisticBoat({
      x:boat.x,y:boat.y,angle:boat.angle,
      kind:boat.kind,color:boat.color,cargo:boat.cargo,person:boat.person,
      phase:boat.phase,alpha:edgeFade,rowing:boat.speed>2,
    });
  }
  ctx.restore();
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
  drawConnectedWaterways();
  drawCanalTraffic();
  drawRiverTraffic();
  drawReedBank();
  drawPierDeck(PIER);
  if(boating&&!taxiTrip?.passenger)drawBoatPlayer();
  for(const deck of OVERWORLD_BRIDGE_DECKS.values())drawFlatBridge(deck);
  drawWater(LOTUS_POND,27,[[0,'#83bea5'],[.37,'#599e93'],[1,'#367e81']]);
  drawSouthLakeReeds();
  drawWildDucks(SOUTH_LAKE,[[.27,.42],[.53,.61],[.76,.39],[.7,.72]]);
  drawEastLagoonProps();
  drawWildDucks(EAST_LAGOON,[[.28,.35],[.58,.62],[.78,.42]]);
  drawSouthLakeAmenities();
  drawSouthLakeLookout();
  drawSouthRiceFields();
  drawFishingVillageProps();
  drawLotuses();
  if(marketIsOpen()){
    drawMarketBoat(62.1*T,25.4*T,'#b85938','#d59148');
    drawMarketBoat(67.0*T,25.25*T,'#798244','#85ab58');
    drawMarketBoat(62.2*T,30.45*T,'#426e98','#daa45c');
    drawMarketBoat(67.0*T,30.5*T,'#985b78','#97bd9e');
    drawRiverBuoy(MARKET_MOOR,'#efad47');
  }
  drawDockFoodStall();
  drawSeafoodStall();
  drawPicnicGarden();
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
  label('Kênh chính',18*T,CANAL.y-12);
  label(marketIsOpen()?'Chợ nổi':'Bến chợ nổi',FLOAT_MARKET.x,FLOAT_MARKET.y+T);
  label('Hồ lớn',FISHING_SPOTS[0].x-T*.9,FISHING_SPOTS[0].y-T*.7);
  label('Rừng tràm',FOREST.x,FOREST.y-15);
  label(MOUNTAIN_RANGE.label,MOUNTAIN_RANGE.x,MOUNTAIN_RANGE.y-15);
  label(PINE_FOREST.label,PINE_FOREST.x,PINE_FOREST.y-18);
  label(SOUTH_WETLAND.label,SOUTH_LAKE.x+SOUTH_LAKE.w*.48,SOUTH_LAKE.y-12);
  label(PARK.label,PARK.x,PARK.y-18);
  label('Đồ câu',TACKLE_SHOP.x,TACKLE_SHOP.y-39);
  label('Thủy sản',SEAFOOD_VENDOR.x,SEAFOOD_STALL.y-10);
  label('Mua bán ghe',BOAT_RENTAL.x,BOAT_RENTAL.y-14);
  label('Cầu gỗ',BRIDGE.x+26,BRIDGE.y-12);
  label('Cầu Tràm Nam',SOUTH_BRIDGE.x+SOUTH_BRIDGE.w/2,SOUTH_BRIDGE.y-12);
  label('Cầu Đồng Lúa Nam',SOUTH_RICE_BRIDGE.x+SOUTH_RICE_BRIDGE.w/2,SOUTH_RICE_BRIDGE.y-12);
  label('Cầu Bông Súng',EAST_BRIDGE.x+EAST_BRIDGE.w/2,EAST_BRIDGE.y-12);
  label(FISHING_SPOTS[6].n,FISHING_SPOTS[6].x+18,FISHING_SPOTS[6].y+22);
  for(const region of [COCONUT_ISLE,MUD_BANK,LOTUS,MEADOW,FISHING_VILLAGE,MANGO_GROVE,EAST_WETLAND,SOUTH_RICE_FIELD,SW_PALM_GROVE])label(region.label,region.x,region.y-18);
  drawMountainKiosk();
  drawMountainGate();
  drawRiverBuoy(BOAT_MOOR,'#f2c66b');
  for(const point of BOAT_SPOTS)drawRiverBuoy(point,'#ef8163');
}

function drawSouthLakeAmenities(){
  const {x,y,w,h}=SOUTH_LAKE_SHELTER;
  if(visible(x-8,y-18,w+16,h+22)){
    const center=x+w/2,base=y+h;
    ctx.fillStyle='rgba(40,38,28,.25)';ctx.beginPath();ctx.ellipse(center,base+3,w*.72,5,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#775637';rr(x+3,base-8,w-6,7,2);
    ctx.fillStyle='#b88b54';rr(x+7,base-7,w-14,3,1);
    ctx.fillStyle='#62472f';ctx.fillRect(x+8,y+10,4,base-y-18);ctx.fillRect(x+w-12,y+10,4,base-y-18);
    ctx.fillStyle='#9b7144';ctx.beginPath();
    ctx.moveTo(x-3,y+13);ctx.lineTo(center,y-2);ctx.lineTo(x+w+3,y+13);
    ctx.lineTo(x+w-1,y+15);ctx.lineTo(x+2,y+15);ctx.closePath();ctx.fill();
    ctx.fillStyle='#d2a864';ctx.fillRect(x+2,y+12,w-4,3);
    ctx.fillStyle='#62472f';ctx.fillRect(center-1.5,y+13,3,base-y-21);
  }
  for(const {x:lampX,y:lampY} of SOUTH_LAKE_LIGHTS){
    if(!visible(lampX-6,lampY-40,12,44))continue;
    if(LI>.1){
      ctx.fillStyle='rgba(255,215,112,.14)';ctx.beginPath();ctx.arc(lampX,lampY-30,15,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle='rgba(45,42,30,.24)';ctx.beginPath();ctx.ellipse(lampX+3,lampY+2,8,3,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#4b4d43';rr(lampX-1.6,lampY-30,3.2,31,1.2);
    ctx.fillStyle='#756344';rr(lampX-5,lampY-34,10,5,2);
    ctx.fillStyle=LI>.1?'#ffe09a':'#ead9a2';rr(lampX-3.1,lampY-33,6.2,3,1.5);
  }
}

function drawSouthLakeLookout(){
  const {x,y,w,h}=SOUTH_LAKE_LOOKOUT;
  if(!visible(x-8,y-30,w+16,h+34))return;
  const center=x+w/2,base=y+h;
  ctx.fillStyle='rgba(40,38,28,.26)';ctx.beginPath();ctx.ellipse(center,base+4,w*.78,5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#745136';rr(x+2,base-10,w-4,9,2);
  ctx.fillStyle='#b88a52';
  for(let plank=0;plank<5;plank++)ctx.fillRect(x+4,base-9+plank*1.4,w-8,1);
  ctx.fillStyle='#66472f';
  for(const postX of [x+5,x+w-8])for(const postY of [y+8,base-10])ctx.fillRect(postX,postY,3,base-postY);
  ctx.strokeStyle='#9b7145';ctx.lineWidth=3;ctx.beginPath();
  ctx.moveTo(x+6,y+8);ctx.lineTo(x+w-7,y+8);ctx.moveTo(x+6,y+8);ctx.lineTo(x+6,base-10);
  ctx.moveTo(x+w-7,y+8);ctx.lineTo(x+w-7,base-10);ctx.stroke();
  ctx.fillStyle='#62452f';rr(center-25,y-1,50,12,2);
  ctx.fillStyle='#f2e3bf';ctx.font='700 7px "Baloo 2",sans-serif';ctx.fillText('ĐÀI NGẮM CHIM',center,y+5);
  const scopeX=x+w*.62,scopeY=y+24;
  ctx.fillStyle='#536351';ctx.fillRect(scopeX-1.5,scopeY,3,base-scopeY-9);
  ctx.strokeStyle='#344b43';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();
  ctx.moveTo(scopeX-7,scopeY);ctx.lineTo(scopeX+7,scopeY-6);
  ctx.moveTo(scopeX+4,scopeY-7);ctx.lineTo(scopeX+11,scopeY-5);ctx.stroke();
  ctx.fillStyle='#b6c8a4';ctx.beginPath();ctx.arc(scopeX-7,scopeY,2.4,0,Math.PI*2);ctx.arc(scopeX+7,scopeY-6,2.4,0,Math.PI*2);ctx.fill();
  ctx.lineCap='butt';
  ctx.strokeStyle='#445348';ctx.lineWidth=1.5;ctx.beginPath();
  ctx.moveTo(x-7,y+18);ctx.quadraticCurveTo(x-2,y+12,x+3,y+18);
  ctx.moveTo(x+9,y+22);ctx.quadraticCurveTo(x+14,y+16,x+19,y+22);ctx.stroke();
}

function drawDockFoodStall(){
  const {x,y,w,h}=DOCK_FOOD_STALL;
  if(!visible(x-10,y-32,w+20,h+38))return;
  const center=x+w/2,base=y+h;
  ctx.fillStyle='rgba(40,38,28,.25)';ctx.beginPath();ctx.ellipse(center,base+3,w*.78,5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#6e4b31';ctx.fillRect(x+5,y+14,4,base-y-15);ctx.fillRect(x+w-9,y+14,4,base-y-15);
  ctx.fillStyle='#b94f3f';rr(x+1,y+3,w-2,13,3);
  for(let i=0;i<6;i++){
    const stripeX=x+2+i*(w-4)/6;
    ctx.fillStyle=i%2?'#f0d7a2':'#cf6049';
    ctx.beginPath();ctx.moveTo(stripeX,y+5);ctx.lineTo(stripeX+(w-4)/6,y+5);
    ctx.lineTo(stripeX+(w-4)/6-2,y+16);ctx.lineTo(stripeX+2,y+16);ctx.closePath();ctx.fill();
  }
  ctx.fillStyle='#6a3d2c';rr(center-22,y+5,44,9,2);
  ctx.fillStyle='#fff0c8';ctx.font='700 7px "Baloo 2",sans-serif';ctx.fillText('ĂN UỐNG',center,y+10);
  drawPerson({x:DOCK_FOOD_VENDOR.x,y:DOCK_FOOD_VENDOR.y,d:'d',walk:0,phase:t,shirt:'#b45d47',hat:'#d7b76f',skin:'#e7b792'});
  ctx.fillStyle='#67472f';rr(x+1,y+h*.57,w-2,h*.34,2);
  ctx.fillStyle='#b8854d';rr(x-2,y+h*.51,w+4,5,2);
  ctx.fillStyle='#f0d8a5';ctx.fillRect(x+5,y+h*.58,w-10,2);
  for(let i=0;i<3;i++){
    const plateX=x+11+i*12;
    ctx.fillStyle=i===1?'#e7aa55':'#f1dfba';ctx.beginPath();ctx.ellipse(plateX,y+h*.49,4,2,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=i===1?'#57914e':'#c96a43';ctx.beginPath();ctx.arc(plateX,y+h*.48,1.5,0,Math.PI*2);ctx.fill();
  }
  const seat=DOCK_FOOD_SEAT;
  ctx.fillStyle='rgba(40,38,28,.2)';ctx.beginPath();ctx.ellipse(seat.x+seat.w/2,seat.y+seat.h+2,seat.w*.7,2.5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#694831';rr(seat.x+2,seat.y+seat.h*.3,seat.w-4,4,2);
  ctx.fillStyle='#b8854d';rr(seat.x+3,seat.y,seat.w-6,3,1.5);
  ctx.fillStyle='#59412e';ctx.fillRect(seat.x+5,seat.y+4,2,seat.h-3);ctx.fillRect(seat.x+seat.w-7,seat.y+4,2,seat.h-3);
}

function drawSeafoodStall(){
  const {x,y,w,h}=SEAFOOD_STALL;
  if(!visible(x-10,y-32,w+24,h+42))return;
  const center=x+w/2,base=y+h;
  ctx.fillStyle='rgba(34,42,40,.25)';ctx.beginPath();ctx.ellipse(center,base+3,w*.72,5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#5d432e';ctx.fillRect(x+6,y+15,4,base-y-16);ctx.fillRect(x+w-10,y+15,4,base-y-16);
  ctx.fillStyle='#2a7f8a';rr(x+1,y+2,w-2,14,3);
  for(let i=0;i<6;i++){
    const stripeX=x+2+i*(w-4)/6;
    ctx.fillStyle=i%2?'#e7f3ee':'#2f8f9b';
    ctx.beginPath();ctx.moveTo(stripeX,y+4);ctx.lineTo(stripeX+(w-4)/6,y+4);
    ctx.lineTo(stripeX+(w-4)/6-2,y+16);ctx.lineTo(stripeX+2,y+16);ctx.closePath();ctx.fill();
  }
  ctx.fillStyle='#1f525a';rr(center-26,y+4,52,10,2);
  ctx.fillStyle='#f4fff9';ctx.font='700 7px "Baloo 2",sans-serif';ctx.fillText('THỦY SẢN',center,y+9.5);
  drawPerson({x:SEAFOOD_VENDOR.x,y:SEAFOOD_VENDOR.y-14,d:'d',walk:0,phase:t,shirt:'#2d7f88',hat:'#dfbf77',skin:'#d6a178'});
  ctx.fillStyle='#5c4531';rr(x+1,y+h*.56,w-2,h*.36,2);
  ctx.fillStyle='#8fc9cf';rr(x-2,y+h*.5,w+4,6,2);
  ctx.fillStyle='#dceef0';ctx.fillRect(x+5,y+h*.58,w-10,2);
  for(let i=0;i<3;i++){
    const trayX=x+13+i*18,trayY=y+h*.49;
    ctx.fillStyle='#72b7c2';rr(trayX-7,trayY-3,14,6,2);
    ctx.fillStyle='#d2e5ea';ctx.beginPath();ctx.ellipse(trayX,trayY,4.5,1.8,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=i===1?'#cf7d4b':'#8ba2ae';ctx.fillRect(trayX-3,trayY-1,6,1.6);
  }
}

function drawSouthRiceFields(){
  const {x,y,w,h}=SOUTH_RICE_FIELD.area;
  if(!visible(x,y,w,h))return;
  const paddies=[
    [25.5,89.4,15,4.1],[43.3,89.4,14.2,4.1],
    [25.5,95.9,15,4.1],[43.3,95.9,14.2,4.1],
  ];
  for(let idx=0;idx<paddies.length;idx++){
    const [px,py,pw,ph]=paddies[idx];
    const rx=px*T,ry=py*T,rw=pw*T,rh=ph*T;
    if(!visible(rx,ry,rw,rh))continue;
    ctx.fillStyle='#7c6e46';rr(rx-4,ry-4,rw+8,rh+8,5);
    ctx.fillStyle=idx%2?'#89ba4a':'#b7c94c';rr(rx,ry,rw,rh,3);
    ctx.fillStyle='rgba(120,185,180,.22)';ctx.fillRect(rx+6,ry+5,rw-12,rh-10);
    for(let row=ry+12;row<ry+rh-8;row+=14){
      for(let col=rx+10;col<rx+rw-10;col+=16){
        const sway=Math.sin(t*2.1+col*.05)*1.8;
        ctx.strokeStyle=idx%2?'#5b8f35':'#d8bd4f';ctx.lineWidth=1.5;ctx.beginPath();
        ctx.moveTo(col,row+4);ctx.lineTo(col+sway,row-4);
        ctx.moveTo(col+4,row+4);ctx.lineTo(col+4+sway,row-5);ctx.stroke();
      }
    }
  }
}

function drawFishingVillageProps(){
  const {x,y,w,h}=FISHING_VILLAGE.area;
  if(!visible(x,y,w,h))return;
  for(const [rx,ry] of [[78.5,63.2],[82.5,63.2]]){
    const bx=rx*T,by=ry*T;
    if(!visible(bx,by,56,28))continue;
    ctx.fillStyle='rgba(36,34,24,.22)';ctx.fillRect(bx+3,by+20,48,4);
    ctx.fillStyle='#765336';ctx.fillRect(bx+2,by+2,3,20);ctx.fillRect(bx+45,by+2,3,20);
    ctx.fillStyle='#c49b5a';ctx.fillRect(bx,by+4,50,12);
    for(let i=0;i<5;i++){
      ctx.fillStyle='#b6c7ce';ctx.beginPath();ctx.ellipse(bx+7+i*9,by+10,3.2,1.6,0,0,Math.PI*2);ctx.fill();
    }
  }
}

function drawEastLagoonProps(){
  const {x,y,w,h}=EAST_LAGOON;
  if(!visible(x,y,w,h))return;
  for(const [fx,fy,c] of [[.18,.28,'#e88ca8'],[.34,.72,'#cf78b8'],[.68,.24,'#f09ab2'],[.82,.68,'#d784c0']]){
    const px=x+w*fx,py=y+h*fy;
    ctx.fillStyle='#468d52';ctx.beginPath();ctx.ellipse(px,py,9,6,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(px,py-2,3.4,0,Math.PI*2);ctx.fill();
  }
}

function drawPicnicGarden(){
  const {x,y,w,h}=PICNIC_GARDEN_AREA;
  if(!visible(x,y,w,h))return;
  const trail=PICNIC_GARDEN_PATHS[0];
  if(visible(trail.x,trail.y,trail.w,trail.h)){
    ctx.fillStyle='#d8c99e';
    ctx.strokeStyle='rgba(117,94,58,.55)';ctx.lineWidth=.8;
    for(let i=0,stoneY=trail.y+4;stoneY<trail.y+trail.h-2;i++,stoneY+=14){
      const stoneX=trail.x+trail.w/2-7+(i%2?3:-3);
      rr(stoneX,stoneY,14,8,2);ctx.strokeRect(stoneX,stoneY,14,8);
    }
  }
  ctx.fillStyle='rgba(40,38,28,.2)';rr(x+3,y+4,w,h,10);
  ctx.fillStyle='#83a365';rr(x,y,w,h,10);
  ctx.strokeStyle='#e3d29b';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(x+2,y+2,w-4,h-4,8);ctx.stroke();
  ctx.fillStyle='#fff1cf';ctx.font='700 9px "Baloo 2",sans-serif';
  ctx.fillText('VƯỜN DÃ NGOẠI',x+w/2,y+13);
  for(const table of PICNIC_GARDEN_TABLES){
    const center=table.x+table.w/2,base=table.y+table.h;
    ctx.fillStyle='rgba(40,38,28,.22)';ctx.beginPath();ctx.ellipse(center,base+4,table.w*.72,3,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#765033';ctx.fillRect(table.x+table.w*.2,base-2,3,11);ctx.fillRect(table.x+table.w*.75,base-2,3,11);
    ctx.fillStyle='#a97742';rr(table.x,table.y,table.w,7,2);
    ctx.fillStyle='#d3a66a';ctx.fillRect(table.x+3,table.y+2,table.w-6,2);
    ctx.fillStyle='#69472f';ctx.fillRect(table.x+table.w*.16,table.y+table.h*.5,table.w*.68,3);
    ctx.fillStyle='#8c6038';rr(table.x-3,table.y+table.h*.62,table.w*.27,4,2);
    rr(table.x+table.w*.76,table.y+table.h*.62,table.w*.27,4,2);
  }
  {
    const {x:matX,y:matY,w:matW,h:matH}=PICNIC_GARDEN_MAT;
    ctx.fillStyle='#b85d4d';rr(matX,matY,matW,matH,4);
    ctx.fillStyle='#f0d7a2';
    for(let i=1;i<4;i++)ctx.fillRect(matX+i*matW/4,matY+3,2,matH-6);
    ctx.fillStyle='#815739';rr(matX+matW-1,matY+matH*.4,9,8,2);
    ctx.fillStyle='#c39855';ctx.fillRect(matX+matW+1,matY+matH*.35,5,2);
  }
}

function drawParkPlayground(){
  const {x,y,w,h}=PARK_PLAYGROUND_AREA;
  if(!visible(x,y,w,h))return;
  ctx.fillStyle='rgba(48,43,29,.22)';rr(x+3,y+5,w,h,12);
  ctx.fillStyle='#b95f46';rr(x,y,w,h,12);
  const rubber=ctx.createLinearGradient(x,y,x+w,y+h);
  rubber.addColorStop(0,'#e7ae72');rubber.addColorStop(.7,'#d4865f');rubber.addColorStop(1,'#c97862');
  ctx.fillStyle=rubber;rr(x+3,y+3,w-6,h-6,9);
  ctx.strokeStyle='#ffdcb1';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(x+6,y+6,w-12,h-12,8);ctx.stroke();
  ctx.fillStyle='#5f392b';ctx.font='700 11px "Baloo 2",sans-serif';
  ctx.fillText('SÂN CHƠI TRẺ EM',x+w/2,y+12);
  for(const equipment of PARK_PLAYGROUND_EQUIPMENT){
    if(!visible(equipment.x,equipment.y-48,equipment.w,equipment.h+48))continue;
    const cx=equipment.x+equipment.w/2,base=equipment.y+equipment.h;
    ctx.fillStyle='rgba(38,42,32,.24)';ctx.beginPath();ctx.ellipse(cx,base+2,equipment.w*.72,3,0,0,Math.PI*2);ctx.fill();
    if(equipment.kind==='swings'){
      const left=equipment.x+4,right=equipment.x+equipment.w-4,top=base-48;
      ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#47736a';ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(left,base);ctx.lineTo(left+4,top);ctx.lineTo(right-4,top);ctx.lineTo(right,base);ctx.stroke();
      ctx.strokeStyle='#dbc47c';ctx.lineWidth=1.5;
      for(const side of [-1,1]){
        const {x:seatX,y:seatY}=parkSwingSeat(equipment,side);
        ctx.beginPath();ctx.moveTo(seatX-3,top+2);ctx.lineTo(seatX-3,seatY);ctx.moveTo(seatX+3,top+2);ctx.lineTo(seatX+3,seatY);ctx.stroke();
        ctx.fillStyle='#c85b49';rr(seatX-6,seatY,12,3,1.2);
      }
      ctx.fillStyle='#d5bd70';rr(left-3,base-2,6,3,1);rr(right-3,base-2,6,3,1);
    }else if(equipment.kind==='slide'){
      const towerX=equipment.x+5,towerY=base-31,slideEndX=equipment.x+equipment.w-2;
      ctx.fillStyle='#47736a';ctx.fillRect(towerX,towerY,3,base-towerY);
      ctx.fillRect(towerX+16,towerY,3,base-towerY);
      ctx.fillStyle='#d2a64e';rr(towerX-1,towerY-3,22,4,1.5);
      ctx.fillStyle='#285f5c';ctx.beginPath();ctx.moveTo(towerX-5,towerY-17);ctx.lineTo(towerX+10,towerY-29);
      ctx.lineTo(towerX+25,towerY-17);ctx.closePath();ctx.fill();
      ctx.strokeStyle='#47736a';ctx.lineWidth=2;
      for(let step=0;step<4;step++){
        const stepY=base-5-step*6;
        ctx.beginPath();ctx.moveTo(towerX+3,stepY);ctx.lineTo(towerX+14,stepY);ctx.stroke();
      }
      ctx.fillStyle='#d55f4d';ctx.beginPath();ctx.moveTo(towerX+19,towerY+1);
      ctx.lineTo(slideEndX,base-3);ctx.lineTo(slideEndX-5,base-2);
      ctx.lineTo(towerX+15,towerY+5);ctx.closePath();ctx.fill();
      ctx.strokeStyle='#f0a08a';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(towerX+19,towerY+2);ctx.lineTo(slideEndX-2,base-4);ctx.stroke();
    }else{
      const angle=parkSeesawAngle();
      ctx.fillStyle='#47736a';ctx.beginPath();ctx.moveTo(cx,base-18);ctx.lineTo(cx-8,base-2);ctx.lineTo(cx+8,base-2);ctx.closePath();ctx.fill();
      ctx.save();ctx.translate(cx,base-18);ctx.rotate(angle);
      ctx.fillStyle='#594d43';rr(-27,-3,54,7,3);
      ctx.fillStyle='#f7d46e';rr(-25,-3,50,3,1);
      ctx.fillStyle='#49786e';ctx.fillRect(-21,-7,3,7);ctx.fillRect(18,-7,3,7);
      ctx.restore();
    }
    ctx.lineCap='butt';
  }
  ctx.save();ctx.strokeStyle='#ffe7ba';ctx.fillStyle='#693c31';ctx.lineWidth=1.4;
  ctx.font='700 8px "Baloo 2",sans-serif';
  for(let index=0;index<5;index++){
    const row=Math.floor(index/2),px=PARK_HOPSCOTCH.x+(index%2?7:-7),py=PARK_HOPSCOTCH.y-row*15;
    ctx.strokeRect(px-7,py-7,14,14);ctx.fillText(String(index+1),px,py);
  }
  ctx.restore();
}

function drawParkFitness(){
  const {x,y,w,h}=PARK_GYM_AREA;
  if(!visible(x,y,w,h))return;
  ctx.fillStyle='rgba(48,43,29,.22)';rr(x+3,y+5,w,h,12);
  ctx.fillStyle='#4f7975';rr(x,y,w,h,12);
  ctx.strokeStyle='#d2c49a';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(x+2,y+2,w-4,h-4,10);ctx.stroke();
  ctx.fillStyle='#f0e2bd';ctx.font='700 11px "Baloo 2",sans-serif';
  ctx.fillText('GÓC TẬP THỂ DỤC',x+w/2,y+13);
  for(const equipment of PARK_FITNESS_EQUIPMENT){
    if(!visible(equipment.x,equipment.y-54,equipment.w,equipment.h+54))continue;
    const cx=equipment.x+equipment.w/2,base=equipment.y+equipment.h;
    ctx.fillStyle='rgba(38,42,32,.25)';ctx.beginPath();ctx.ellipse(cx,base+2,equipment.w*.72,3,0,0,Math.PI*2);ctx.fill();
    if(equipment.kind==='pullup'){
      const left=equipment.x+5,right=equipment.x+equipment.w-5,top=base-50;
      ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#344b55';ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(left,base);ctx.lineTo(left,top);ctx.lineTo(right,top);ctx.lineTo(right,base);ctx.stroke();
      ctx.strokeStyle='#b8d0bb';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(left+2,top+2);ctx.lineTo(right-2,top+2);ctx.stroke();
      ctx.fillStyle='#d7bd70';rr(left-3,base-2,6,3,1);rr(right-3,base-2,6,3,1);
    }else if(equipment.kind==='bike'){
      const wheelY=base-8;
      ctx.strokeStyle='#344b55';ctx.lineWidth=2.5;ctx.beginPath();
      ctx.arc(cx-9,wheelY,6,0,Math.PI*2);ctx.moveTo(cx-9,wheelY);ctx.lineTo(cx+4,wheelY);
      ctx.lineTo(cx,base-24);ctx.lineTo(cx-9,wheelY);ctx.moveTo(cx+4,wheelY);ctx.lineTo(cx+10,base-23);
      ctx.moveTo(cx-5,base-25);ctx.lineTo(cx+2,base-25);ctx.moveTo(cx+8,base-23);ctx.lineTo(cx+13,base-26);ctx.stroke();
      ctx.fillStyle='#d7bd70';rr(cx-7,base-29,9,3,1.5);
      ctx.fillStyle='#476f68';rr(cx-2,base-15,5,4,1);
    }else{
      ctx.strokeStyle='#344b55';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();
      ctx.moveTo(cx,base);ctx.lineTo(cx,base-22);ctx.moveTo(cx-12,base-19);ctx.lineTo(cx+12,base-19);
      ctx.moveTo(cx-10,base-19);ctx.lineTo(cx-14,base-24);ctx.moveTo(cx+10,base-19);ctx.lineTo(cx+14,base-24);ctx.stroke();
      ctx.fillStyle='#d7bd70';ctx.beginPath();ctx.ellipse(cx,base-8,9,3,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#fff0c8';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(cx,base-8,5,1.5,0,0,Math.PI*2);ctx.stroke();
    }
    ctx.lineCap='butt';
  }
}

function drawParkBadminton(){
  const {x,y,w,h}=PARK_BADMINTON_COURT;
  if(!visible(x,y,w,h))return;
  const centerX=x+w/2;
  ctx.fillStyle='rgba(40,38,28,.22)';rr(x+3,y+5,w,h,7);
  ctx.fillStyle='#2c6066';rr(x,y,w,h,7);
  ctx.fillStyle='#458983';rr(x+6,y+6,w-12,h-12,5);
  ctx.strokeStyle='#e8f0d7';ctx.lineWidth=2;ctx.strokeRect(x+7,y+7,w-14,h-14);
  ctx.beginPath();
  ctx.moveTo(x+25,y+7);ctx.lineTo(x+25,y+h-7);
  ctx.moveTo(x+w-25,y+7);ctx.lineTo(x+w-25,y+h-7);
  ctx.moveTo(x+7,y+h*.28);ctx.lineTo(x+w-7,y+h*.28);
  ctx.moveTo(x+7,y+h*.72);ctx.lineTo(x+w-7,y+h*.72);ctx.stroke();
  ctx.fillStyle='#374d45';rr(centerX-3,y+1,6,15,2);rr(centerX-3,y+h-15,6,15,2);
  ctx.fillStyle='#243c4855';ctx.fillRect(centerX-5,y+8,10,h-16);
  ctx.strokeStyle='#e5ead6';ctx.lineWidth=1;ctx.beginPath();
  ctx.moveTo(centerX-5,y+8);ctx.lineTo(centerX-5,y+h-8);
  ctx.moveTo(centerX+5,y+8);ctx.lineTo(centerX+5,y+h-8);
  for(let netY=y+8;netY<y+h-8;netY+=6){ctx.moveTo(centerX-5,netY);ctx.lineTo(centerX+5,netY)}
  ctx.stroke();
}

function drawPark(){
  const {x:parkX,y:parkY,w:parkW,h:parkH}=PARK.area;
  if(!visible(parkX,parkY,parkW,parkH))return;
  ctx.fillStyle='#426f4960';rr(parkX+12,parkY+14,parkW-24,parkH-18,36);
  const lawn=ctx.createLinearGradient(parkX,parkY,parkX,parkY+parkH);
  lawn.addColorStop(0,'#94b879');lawn.addColorStop(1,'#719b65');
  ctx.fillStyle=lawn;rr(parkX+12,parkY+8,parkW-24,parkH-18,36);
  for(const {x,y,w,h} of PARK_PATHS){
    if(!visible(x,y,w,h))continue;
    ctx.fillStyle='#b3a380';rr(x-1,y-1,w+2,h+2,8);
    ctx.fillStyle='#dfcba2';rr(x,y,w,h,7);
    ctx.strokeStyle='#c2ae88';ctx.lineWidth=.75;ctx.beginPath();
    if(w>h)for(let brick=x+24;brick<x+w-10;brick+=26) {
      ctx.moveTo(brick,y+4);ctx.lineTo(brick,y+h-4);
    }
    else for(let brick=y+24;brick<y+h-10;brick+=26){
      ctx.moveTo(x+4,brick);ctx.lineTo(x+w-4,brick);
    }
    ctx.stroke();
  }
  const gateX=42*T,gateY=66.35*T;
  if(visible(gateX-55,gateY-55,110,65)){
    ctx.fillStyle='#4d604e';rr(gateX-45,gateY-34,7,40,2);rr(gateX+38,gateY-34,7,40,2);
    ctx.fillStyle='#eacda2';rr(gateX-49,gateY+1,15,8,2);rr(gateX+34,gateY+1,15,8,2);
    ctx.fillStyle='#285b50';rr(gateX-57,gateY-44,114,22,6);
    ctx.strokeStyle='#e1be78';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(gateX-54,gateY-41,108,16,4);ctx.stroke();
    ctx.fillStyle='#fff0cc';ctx.font='700 11px "Baloo 2",sans-serif';ctx.fillText('CÔNG VIÊN',gateX,gateY-33);
  }
  const plazaX=PARK_FOUNTAIN.x+PARK_FOUNTAIN.w/2,plazaY=PARK_FOUNTAIN.y+PARK_FOUNTAIN.h/2;
  ctx.fillStyle='#dccca8';ctx.beginPath();ctx.ellipse(plazaX,plazaY,70,54,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#b8a782';ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();ctx.ellipse(plazaX,plazaY,60,45,0,0,Math.PI*2);ctx.stroke();
  drawParkBadminton();
  drawParkPlayground();
  drawParkFitness();
  for(const {x,y,w,h} of PARK_FLOWER_BEDS){
    if(!visible(x,y,w,h))continue;
    ctx.fillStyle='#75543a';rr(x,y,w,h,4);
    ctx.fillStyle='#543f2e';rr(x+3,y+3,w-6,h-6,3);
    const colors=['#f1cb62','#e889a4','#f4e3b1','#b58bd1'];
    for(let i=0;i<8;i++){
      const px=x+7+i*(w-14)/7,py=y+h*.52+Math.sin(i*2.4)*2;
      ctx.strokeStyle='#6b9b4b';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(px,py+3);ctx.lineTo(px,py-2);ctx.stroke();
      ctx.fillStyle=colors[i%colors.length];ctx.beginPath();ctx.arc(px,py-3,2,0,Math.PI*2);ctx.fill();
    }
  }
  for(const lamp of PARK_LIGHTS){
    const {x,y}=lamp;
    if(!visible(x-5,y-40,10,44))continue;
    ctx.fillStyle='rgba(45,42,30,.24)';ctx.beginPath();ctx.ellipse(x+3,y+2,8,3,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#4b4d43';rr(x-1.6,y-30,3.2,31,1.2);
    ctx.fillStyle='#756344';rr(x-5,y-34,10,5,2);
    ctx.fillStyle=LI>.1?'#ffe09a':'#ead9a2';rr(x-3.1,y-33,6.2,3,1.5);
  }
  {
    const {x,y,w,h}=PARK_PICNIC_TABLE;
    if(visible(x,y,w,h,12)){
      ctx.fillStyle='#c09b69';ctx.beginPath();ctx.ellipse(x+w/2,y+h*.65,w*.74,h*1.32,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='rgba(48,43,29,.25)';ctx.beginPath();ctx.ellipse(x+w/2,y+h+4,w*.7,3,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#765033';rr(x+w*.08,y+h*.13,w*.84,h*.4,3);
      ctx.fillStyle='#be8b51';rr(x+w*.13,y+h*.18,w*.74,h*.2,2);
      ctx.fillStyle='#59412e';ctx.fillRect(x+w*.27,y+h*.48,3,h*.48);ctx.fillRect(x+w*.7,y+h*.48,3,h*.48);
      ctx.fillStyle='#9f7041';rr(x-2,y+h*.62,w*.25,4,2);rr(x+w*.75,y+h*.62,w*.25,4,2);
      ctx.fillStyle='#fff0d0';rr(x+w*.3,y+5,w*.4,6,2);
      ctx.fillStyle='#c56a4b';rr(x+w*.39,y+5,4,5,1);rr(x+w*.55,y+5,4,5,1);
    }
  }
  {
    const {x,y,w,h}=PARK_BIN;
    if(visible(x,y,w,h,8)){
      ctx.fillStyle='#3d5f57';rr(x,y,w,h,3);
      ctx.fillStyle='#6f9c82';rr(x+2,y+2,w-4,4,2);
      ctx.fillStyle='#dad3ae';ctx.fillRect(x+w*.28,y+h*.35,w*.44,2);
    }
  }
  for(const {x,y,w,h} of PARK_BENCHES){
    if(!visible(x,y,w,h,12))continue;
    ctx.fillStyle='rgba(48,43,29,.28)';ctx.beginPath();ctx.ellipse(x+w/2,y+h+3,w*.7,3,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#67452d';rr(x+w*.12,y+h*.4,w*.76,h*.42,2);
    ctx.fillStyle='#b88750';rr(x+w*.16,y+h*.08,w*.68,h*.34,2);
    ctx.fillStyle='#513a28';
    for(const legX of [x+w*.25,x+w*.7])ctx.fillRect(legX,y+h*.72,2,7);
  }
  const {x,y,w,h}=PARK_FOUNTAIN;
  if(!visible(x,y,w,h,18))return;
  const cx=x+w/2,cy=y+h/2;
  ctx.fillStyle='rgba(48,43,29,.25)';ctx.beginPath();ctx.ellipse(cx,cy+h*.36,w*.72,5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#bba77d';ctx.beginPath();ctx.ellipse(cx,cy,w*.48,h*.42,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#e2d3a9';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#4b9294';ctx.beginPath();ctx.ellipse(cx,cy,w*.34,h*.29,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#b4dfd080';ctx.lineWidth=1;
  for(let ring=0;ring<3;ring++){
    const radius=4+((t*9+ring*7)%21);
    ctx.beginPath();ctx.ellipse(cx,cy,radius,radius*.62,0,0,Math.PI*2);ctx.stroke();
  }
  ctx.strokeStyle='#c9e6d5';ctx.lineWidth=1.5;ctx.beginPath();
  ctx.moveTo(cx,cy-3);ctx.quadraticCurveTo(cx-4,cy-12-Math.sin(t*4)*2,cx,cy-15);
  ctx.quadraticCurveTo(cx+4,cy-12-Math.sin(t*4)*2,cx,cy-3);ctx.stroke();
  ctx.fillStyle='#d5eee0';ctx.beginPath();ctx.arc(cx,cy-15,1.8,0,Math.PI*2);ctx.fill();
}

function parkIsActive(){
  return !isFarmNight();
}

function parkSwingSeat(equipment,side){
  const swing=parkIsActive()?Math.sin(t*2.6+side*.8):0;
  return {x:equipment.x+equipment.w/2+side*14+swing*4,y:equipment.y+equipment.h-17+swing*5};
}

function parkSeesawAngle(){
  return parkIsActive()?Math.sin(t*2.4)*.24:0;
}

const PARK_CHILDREN=[
  {shirt:'#fee091',hat:'#ce554c',skin:'#cb956a'},
  {shirt:'#77dcca',hat:'#517cba',skin:'#e8b590'},
  {shirt:'#f4a3be',hat:'#9466a4',skin:'#a6714d'},
  {shirt:'#8dcced',hat:'#29617a',skin:'#d8a47b'},
  {shirt:'#edbc57',hat:'#bd7847',skin:'#e7bc9a'},
];

function drawParkChild(index,x,y,d,walk,phase,seated=false){
  const child=PARK_CHILDREN[index];
  if(seated){
    ctx.save();ctx.translate(x,y);ctx.scale(.58,.58);
    drawSeatedPerson({...child,x:0,y:0,phase});
    ctx.restore();
  }else drawPerson({...child,x,y,d,walk,phase,scale:.63});
}

function parkActivityActors(){
  if(!parkIsActive()||!visible(PARK.area.x,PARK.area.y,PARK.area.w,PARK.area.h))return [];
  const actors=[];
  const add=(x,y,paint,depth=y)=>{
    if(visible(x-24,y-48,48,58))actors.push({y:depth,paint});
  };
  const [swings,slide,seesaw]=PARK_PLAYGROUND_EQUIPMENT;
  const seat=parkSwingSeat(swings,-1);
  add(seat.x,seat.y,()=>drawParkChild(0,seat.x,seat.y+1,'d',0,t*2,true),swings.y+swings.h);
  const slidePhase=(t%7)/7,base=slide.y+slide.h,top=base-31;
  const slideX=slidePhase<.45?slide.x+13:slidePhase<.78?
    slide.x+22+(slide.w-27)*(slidePhase-.45)/.33:slide.x+slide.w-5-(slide.w-18)*(slidePhase-.78)/.22;
  const slideY=slidePhase<.45?base-(base-top)*slidePhase/.45:
    slidePhase<.78?top+(base-top)*(slidePhase-.45)/.33:base+9*Math.sin((slidePhase-.78)/.22*Math.PI);
  add(slideX,slideY,()=>drawParkChild(1,slideX,slideY,slidePhase<.45?'u':slidePhase<.78?'r':'l',.65,t*8,
    slidePhase>=.45&&slidePhase<.78),base);
  for(const [index,side] of [-1,1].entries()){
    const angle=parkSeesawAngle(),x=seesaw.x+seesaw.w/2+side*20*Math.cos(angle);
    const y=seesaw.y+seesaw.h-17+side*20*Math.sin(angle);
    add(x,y,()=>drawParkChild(index+2,x,y,side<0?'r':'l',0,t*2,true),seesaw.y+seesaw.h);
  }
  const hop=(t*1.6)%8,index=Math.floor(hop),square=index<5?index:8-index;
  const hopX=PARK_HOPSCOTCH.x+(square%2?7:-7),hopY=PARK_HOPSCOTCH.y-Math.floor(square/2)*15;
  add(hopX,hopY,()=>drawParkChild(4,hopX,hopY-Math.sin(Math.PI*(hop-index))*11,'d',.65,t*10));

  const [bar,bike,twister]=PARK_FITNESS_EQUIPMENT;
  const barX=bar.x+bar.w/2,barY=bar.y+bar.h,barTop=barY-50;
  add(barX,barY,()=>{
    const bodyY=barY-7-(1+Math.sin(t*3))*5;
    drawPerson({x:barX,y:bodyY,d:'u',walk:0,phase:0,shirt:'#edaf70',hat:'#b47c52',skin:'#d4a078',scale:.87});
    personLimb('#d4a078',2.3,[barX-5,bodyY-19,barX-9,barTop+8,barX-7,barTop+2]);
    personLimb('#d4a078',2.3,[barX+5,bodyY-19,barX+9,barTop+8,barX+7,barTop+2]);
  });
  const bikeX=bike.x+bike.w/2,bikeY=bike.y+bike.h;
  add(bikeX,bikeY,()=>{
    drawSeatedPerson({x:bikeX,y:bikeY-20,phase:t*5,shirt:'#e4b758',hat:'#47675e',skin:'#d7a687'});
    const pedal=Math.sin(t*10)*5;
    personLimb('#44535c',2.3,[bikeX-2,bikeY-20,bikeX+6,bikeY-15,bikeX+pedal,bikeY-7]);
    personLimb('#56636a',2.3,[bikeX-4,bikeY-20,bikeX-3,bikeY-13,bikeX-pedal,bikeY-8]);
  });
  const twistX=twister.x+twister.w/2,twistY=twister.y+twister.h;
  add(twistX,twistY,()=>drawPerson({x:twistX+Math.sin(t*4)*4,y:twistY-7,d:'d',walk:.27,
    phase:t*4,shirt:'#da8e8e',hat:'#666d98',skin:'#e8bc97',scale:.83}));

  const table=PARK_PICNIC_TABLE,tableX=table.x+table.w/2,tableY=table.y+table.h;
  for(const side of [-1,1]){
    const x=tableX+side*38,y=tableY+6;
    add(x,y,()=>drawSeatedPerson({x,y,phase:t+side,shirt:side>0?'#d88458':'#61948b',hat:'#d7b27e',skin:'#dbad85'}));
  }

  const court=PARK_BADMINTON_COURT,play=(t*.36)%1;
  const playerY=court.y+court.h*.62;
  for(const side of [-1,1]){
    const x=court.x+court.w*(side<0?.23:.77),y=playerY+Math.sin(t*2+side)*10;
    add(x,y,()=>{
      drawPerson({x,y,d:side<0?'r':'l',walk:.45,phase:t*6,shirt:side<0?'#e88169':'#e6bd61',hat:'#d4c3a2',skin:'#e1ad85'});
      const reach=(side<0?-1:1)*(5+Math.sin(t*3)*9);
      ctx.strokeStyle='#e4d4a3';ctx.lineWidth=1.3;ctx.beginPath();
      ctx.moveTo(x-side*6,y-13);ctx.lineTo(x-side*13,y-24+reach);
      ctx.ellipse(x-side*15,y-28+reach,3.5,6,-side*.35,0,Math.PI*2);ctx.stroke();
    });
  }
  const shuttleX=court.x+court.w*(.24+.52*(1-Math.abs(play*2-1)));
  const shuttleY=playerY-22-Math.sin((play*2%1)*Math.PI)*44;
  add(shuttleX,shuttleY,()=>{
    ctx.fillStyle='#fff4ce';ctx.beginPath();ctx.arc(shuttleX,shuttleY,2.6,0,Math.PI*2);ctx.fill();
  },playerY+22);
  return actors;
}

function updateParkVisitors(dt){
  if(dt<=0||!parkIsActive())return;
  for(const visitor of PARK_VISITORS){
    if(parkConversation?.walker===visitor&&!$('parkChat').hidden)continue;
    const [tx,ty]=visitor.route[visitor.wp];
    const dx=tx*T-visitor.x,dy=ty*T-visitor.y,dist=Math.hypot(dx,dy);
    if(dist<=visitor.pace*dt){
      visitor.x=tx*T;visitor.y=ty*T;
      visitor.wp=(visitor.wp+1)%visitor.route.length;
      continue;
    }
    const ux=dx/dist,uy=dy/dist,step=visitor.pace*dt;
    const x=visitor.x+ux*step,y=visitor.y+uy*step;
    const clear=(px,py)=>!blockedOutside(px,py)&&
      (scene||boating||Math.hypot(P.x-px,P.y-py)>18)&&
      PARK_VISITORS.every(other=>other===visitor||Math.hypot(other.x-px,other.y-py)>17);
    if(clear(x,y)){visitor.x=x;visitor.y=y;visitor.walk=1}
    else if(clear(x-uy*step,y+ux*step)){visitor.x=x-uy*step;visitor.y=y+ux*step;visitor.walk=.75}
    else visitor.walk=0;
    visitor.d=Math.abs(dx)>=Math.abs(dy)?(dx>0?'r':'l'):(dy>0?'d':'u');
  }
}

function drawParkVisitor(visitor,index){
  const walk=visitor.walk||0;
  drawPerson({
    x:visitor.x,y:visitor.y,d:visitor.d,
    walk,phase:t*(walk>.2?visitor.pace*.24:1.6)+index*1.9,
    shirt:visitor.shirt,hat:visitor.hat,skin:visitor.skin,
  });
}

function drawParkSeatedVisitor(visitor,index){
  const bench=PARK_BENCHES[visitor.bench];
  drawSeatedPerson({
    x:bench.x+bench.w/2,y:bench.y+8,phase:t*1.2+index,
    shirt:visitor.shirt,hat:visitor.hat,skin:visitor.skin,
  });
}

function drawFisher(fisher,index){
  const {x,y,d}=fisher,horizontal=d==='l'||d==='r',direction=d==='l'?-1:1;
  drawPerson({x,y,d,walk:0,phase:t*1.3+index,shirt:fisher.shirt,hat:fisher.hat,skin:fisher.skin});
  const handX=x+(d==='l'?-5:6),handY=y-18;
  const tipX=horizontal?x+direction*28:x+8,tipY=y-44;
  const floatX=horizontal?x+direction*54:x+12;
  const floatY=y+(horizontal?-8:d==='d'?36:-36)+Math.sin(t*2+index)*1.3;
  ctx.strokeStyle='#755033';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();
  ctx.moveTo(handX,handY);ctx.quadraticCurveTo(x+direction*15,y-32,tipX,tipY);ctx.stroke();
  ctx.strokeStyle='rgba(55,57,51,.72)';ctx.lineWidth=.85;ctx.beginPath();
  ctx.moveTo(tipX,tipY);ctx.quadraticCurveTo((tipX+floatX)/2,tipY+18,floatX,floatY);ctx.stroke();
  ctx.strokeStyle='rgba(225,248,232,.55)';ctx.lineWidth=1;
  ctx.beginPath();ctx.ellipse(floatX,floatY+2,5+Math.sin(t*3+index),1.8,0,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='#d95d46';rr(floatX-1.6,floatY-3,3.2,5,1.4);
  ctx.lineCap='butt';
}

function drawMountainKiosk(){
  const {x,y}=MOUNTAIN_KIOSK;
  if(!visible(x-42,y-52,84,66))return;
  ctx.fillStyle='rgba(35,40,31,.22)';ctx.beginPath();ctx.ellipse(x,y+3,31,8,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#67472f';ctx.fillRect(x-19,y-21,4,24);ctx.fillRect(x+15,y-21,4,24);
  ctx.fillStyle='#f2d89e';ctx.fillRect(x-25,y-24,50,5);
  for(let i=0;i<5;i++){
    ctx.fillStyle=i%2?'#e8e1c4':'#c84d3e';
    ctx.beginPath();ctx.moveTo(x-25+i*10,y-24);ctx.lineTo(x-15+i*10,y-24);ctx.lineTo(x-17+i*10,y-15);ctx.lineTo(x-23+i*10,y-15);ctx.closePath();ctx.fill();
  }
  ctx.fillStyle='#7a5a3c';ctx.fillRect(x-22,y-15,44,12);
  ctx.fillStyle='#79b9a2';ctx.fillRect(x-14,y-12,8,7);ctx.fillRect(x+2,y-12,8,7);
  ctx.fillStyle='#fff2ca';ctx.font='700 10px "Baloo 2",sans-serif';ctx.fillText('NƯỚC · 30đ',x,y-35);
  drawPerson({x:x+29,y:y+1,d:'d',walk:0,phase:t*2,shirt:'#d88947',skin:'#e7b792'});
  em('🥤',x-24,y-5,13);em('🥤',x+21,y-4,13);
}

function drawMountainGate(){
  const {x,y}=MOUNTAIN_GATE;
  if(!visible(x-42,y-34,84,38))return;
  ctx.fillStyle='#66513c';rr(x-4,y-24,8,35,4);
  ctx.fillStyle='#9a7951';rr(x-38,y-37,76,21,5);
  ctx.strokeStyle='#e2c689';ctx.lineWidth=2;ctx.strokeRect(x-38,y-37,76,21);
  ctx.fillStyle='#fff0c8';ctx.font='700 10px "Baloo 2",sans-serif';
  ctx.fillText('LÊN ĐỈNH ↑',x,y-26);
}

function drawRoadSigns(){
  for(const sign of ROAD_SIGNS){
    if(!visible(sign.x-42,sign.y-35,84,40))continue;
    ctx.fillStyle='rgba(37,44,31,.25)';ctx.beginPath();ctx.ellipse(sign.x+4,sign.y+3,17,5,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#63452d';ctx.fillRect(sign.x-2,sign.y-5,4,31);
    ctx.fillStyle=sign.kind==='warning'?'#d9b552':'#416b40';rr(sign.x-42,sign.y-35,84,25,4);
    ctx.strokeStyle=sign.kind==='warning'?'#785a31':'#d7c18a';ctx.lineWidth=2;ctx.strokeRect(sign.x-42,sign.y-35,84,25);
    ctx.fillStyle=sign.kind==='warning'?'#352b1e':'#fff0c8';ctx.font='700 10px "Baloo 2",sans-serif';
    ctx.fillText(sign.label,sign.x,sign.y-22);
  }
}

function drawPedestrianSignal(x,y,aspect){
  const color=aspect==='green'?'#54d982':'#f25449';
  ctx.fillStyle='#252b2d';rr(x,y,13,18,3);
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x+6.5,y+4,1.8,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.lineCap='round';ctx.beginPath();
  ctx.moveTo(x+6.5,y+6);ctx.lineTo(x+6.5,y+11);
  if(aspect==='green'){
    ctx.moveTo(x+6.5,y+8);ctx.lineTo(x+3.5,y+10);
    ctx.moveTo(x+6.5,y+8);ctx.lineTo(x+9.5,y+7);
    ctx.moveTo(x+6.5,y+11);ctx.lineTo(x+3.5,y+15);
    ctx.moveTo(x+6.5,y+11);ctx.lineTo(x+10,y+14);
  }else{
    ctx.moveTo(x+6.5,y+8);ctx.lineTo(x+3.5,y+10);
    ctx.moveTo(x+6.5,y+8);ctx.lineTo(x+9.5,y+10);
    ctx.moveTo(x+6.5,y+11);ctx.lineTo(x+4.5,y+15);
    ctx.moveTo(x+6.5,y+11);ctx.lineTo(x+8.5,y+15);
  }
  ctx.stroke();
}

function drawTrafficLights(){
  const bulbColors={red:'#f25449',yellow:'#f8d358',green:'#54d982'};
  const glowColors={red:'rgba(242,84,73,.3)',yellow:'rgba(248,211,88,.28)',green:'rgba(84,217,130,.3)'};
  for(const light of TRAFFIC_LIGHTS){
    if(!visible(light.postX-22,light.postY-14,48,62))continue;
    const {postX:x,postY:y}=light;
    ctx.fillStyle='rgba(20,25,24,.26)';ctx.beginPath();ctx.ellipse(x+2,y+38,8,3.2,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#3c4246';ctx.fillRect(x-2,y+6,4,33);
    ctx.fillRect(x-13,y+5,26,3);
    for(const [index,[axis,dirIcon]] of [['x','↔'],['y','↕']].entries()){
      const bx=x-15+index*17,aspect=trafficLightAspect(light,axis);
      ctx.fillStyle='#2b3135';rr(bx,y-6,13,28,4);
      rr(bx+1,y-15,11,8,2);
      ctx.fillStyle='#f0e7c8';ctx.font='700 8px "Baloo 2",sans-serif';ctx.fillText(dirIcon,bx+6.5,y-11);
      for(const [position,color] of ['red','yellow','green'].entries()){
        const active=aspect===color,cy=y+position*7.8;
        if(active){
          ctx.fillStyle=glowColors[color];ctx.beginPath();ctx.arc(bx+6.5,cy,5.2,0,Math.PI*2);ctx.fill();
        }
        ctx.fillStyle=active?bulbColors[color]:'#4c5454';
        ctx.beginPath();ctx.arc(bx+6.5,cy,2.3,0,Math.PI*2);ctx.fill();
      }
      drawPedestrianSignal(bx,y+24,pedestrianSignalAspect(light,axis));
    }
  }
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
  if(!visible(x-40,y-34,80,58))return;
  const bob=Math.sin(t*3+y)*1.8;
  ctx.save();ctx.translate(x,y+bob);
  ctx.strokeStyle='rgba(226,251,245,.3)';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.ellipse(0,4,33,10.5,0,0,Math.PI*2);ctx.stroke();
  drawMekongHull(30,9.5,color,false);
  // Two woven produce baskets fore and aft
  for(const offset of [-18,12]){
    ctx.fillStyle='#79553c';rr(offset,-4.5,11,9,3);
    for(let i=0;i<3;i++){ctx.fillStyle=produce;ctx.beginPath();ctx.arc(offset+2.5+i*3,-1+(i%2)*1.6,2.1,0,Math.PI*2);ctx.fill()}
  }
  // Curved market awning
  ctx.fillStyle='#5c3d26';rr(-10,-9.5,20,16,3.5);
  ctx.fillStyle=color;rr(-9,-8.5,18,14,3);
  ctx.fillStyle='#f3d89b';ctx.fillRect(-7,-8.5,3,14);ctx.fillRect(4,-8.5,3,14);
  drawBoatPerson(-12,0,color,'#e6c75a','#d6a178',1,0,3,2.5);
  // Traditional "cay beo" bamboo display pole with sample produce
  ctx.strokeStyle='#583924';ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(21,0);ctx.lineTo(21,-26);ctx.stroke();
  ctx.strokeStyle='#694e36';ctx.beginPath();ctx.moveTo(21,-22);ctx.lineTo(14,-23);ctx.stroke();
  ctx.fillStyle=produce;rr(12,-23,5,7,2);
  ctx.fillStyle='#d86b44';ctx.beginPath();ctx.moveTo(22,-25);ctx.lineTo(34,-21);ctx.lineTo(22,-17);ctx.fill();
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
  ctx.fillStyle='#3f4649';FREIGHT_ROADS.forEach(({x,y,w,h})=>R(x/T,y/T,w/T,h/T));
  const pond=farmPond();
  ctx.fillStyle='#3b8fd4';R(pond.x/T,pond.y/T,pond.w/T,pond.h/T);R(3,21,13,8);
  ctx.fillStyle='#438e93';R(CANAL.x/T,CANAL.y/T,CANAL.w/T,CANAL.h/T);
  R(RIVER.x/T,RIVER.y/T,RIVER.w/T,RIVER.h/T);
  DELTA_CHANNELS.forEach(({x,y,w,h})=>R(x/T,y/T,w/T,h/T));
  R(EAST_CREEK.x/T,EAST_CREEK.y/T,EAST_CREEK.w/T,EAST_CREEK.h/T);
  R(EAST_LAGOON.x/T,EAST_LAGOON.y/T,EAST_LAGOON.w/T,EAST_LAGOON.h/T);
  R(LOTUS_POND.x/T,LOTUS_POND.y/T,LOTUS_POND.w/T,LOTUS_POND.h/T);
  R(SOUTH_LAKE.x/T,SOUTH_LAKE.y/T,SOUTH_LAKE.w/T,SOUTH_LAKE.h/T);
  ctx.fillStyle='#bb9269';R(PIER.x/T,PIER.y/T,PIER.w/T,PIER.h/T);
  ctx.fillStyle='#777b78';R(CANAL_BRIDGE.x/T,CANAL_BRIDGE.y/T,CANAL_BRIDGE.w/T,CANAL_BRIDGE.h/T);
  R(EAST_BRIDGE.x/T,EAST_BRIDGE.y/T,EAST_BRIDGE.w/T,EAST_BRIDGE.h/T);
  R(BRIDGE.x/T,BRIDGE.y/T,BRIDGE.w/T,BRIDGE.h/T);
  R(SOUTH_BRIDGE.x/T,SOUTH_BRIDGE.y/T,SOUTH_BRIDGE.w/T,SOUTH_BRIDGE.h/T);
  R(SOUTH_RICE_BRIDGE.x/T,SOUTH_RICE_BRIDGE.y/T,SOUTH_RICE_BRIDGE.w/T,SOUTH_RICE_BRIDGE.h/T);
  DELTA_BRIDGES.forEach(({x,y,w,h})=>R(x/T,y/T,w/T,h/T));
  ctx.fillStyle='#f5c376';R(TACKLE_HUT.x/T,TACKLE_HUT.y/T,TACKLE_HUT.w/T,TACKLE_HUT.h/T);
  ctx.fillStyle='#6ad0d6';R(SEAFOOD_STALL.x/T,SEAFOOD_STALL.y/T,SEAFOOD_STALL.w/T,SEAFOOD_STALL.h/T);
  ctx.fillStyle='#f5c376';R(BOAT_RENTAL.x/T-.5,BOAT_RENTAL.y/T-.45,1,.9);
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
    ['Chợ nổi',51,21.5],['Thủy sản',52.5,24],['Đồ câu',56.5,25.5],['Bến sông',57.5,30],
    ['Đầm Sen',77,32],['Cù lao Dừa',76.5,42.5],['Bãi Bồi',75.5,49.5],
    ['Núi Mây',96,4],['Rừng thông',96,15],
    ['Ruộng ven kênh',94,25],['Vườn xoài',105,44.5],['Làng chài',78.5,61],
    ['Hồ Bông Súng',104,76.5],['Hồ Tràm Nam',43.5,57],['Công viên',41,74],
    ['Đồng lúa Nam',41.5,93.5],['Rừng dừa',10,51],
  ];
  for(const [label,x,y] of labels){
    const inset=ctx.measureText(label).width/2+3;
    const tx=Math.max(mx+inset,Math.min(mx+mw-inset,mx+x*T*k)),ty=my+y*T*k;
    ctx.strokeText(label,tx,ty);ctx.fillText(label,tx,ty);
  }
  ctx.fillStyle='#8a5a34';ctx.beginPath();ctx.arc(mx+C.x*k,my+C.y*k,2.5,0,7);ctx.fill();
  ctx.fillStyle='#ffe18b';ctx.beginPath();ctx.arc(mx+MOUNTAIN_GATE.x*k,my+MOUNTAIN_GATE.y*k,2.6,0,7);ctx.fill();
  const shippers=[taxiTrip,...rideReturns].filter(Boolean);
  const shipment=activeShipment();
  if(shipment){
    const motion=shipmentMotion(shipment);
    if(motion.dockedAt===null){
      const route=deliveryRoadActor?.shipment===shipment?deliveryRoadActor.route:shipmentRoute(shipment);
      shippers.push(trafficPoint(route,deliveryRoadActor?.shipment===shipment?deliveryRoadActor.at:motion.roadAt));
    }else{
      const {courier}=deliveryActors();
      if(courier)shippers.push(courier);
    }
  }else if(deliveryDeparture){
    const delivery=deliveryActors(),shipper=delivery.vehicle&&!delivery.vehicle.parked?delivery.vehicle:delivery.courier;
    if(shipper)shippers.push(shipper);
  }
  for(const shipper of shippers){
    ctx.fillStyle='#e23b2e';ctx.strokeStyle='#fff';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(mx+shipper.x*k,my+shipper.y*k,3.2,0,7);ctx.fill();ctx.stroke();
  }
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
    const seed=Math.abs(Math.sin(c*12.9898+r*78.233)),scale=.78+seed*.46;
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    const bark=ctx.createLinearGradient(-4,0,4,0);
    bark.addColorStop(0,'#463727');bark.addColorStop(.48,'#806044');bark.addColorStop(1,'#42362c');
    ctx.fillStyle=bark;ctx.fillRect(-2.5,-22,5,22);
    const greens=[['#214e36','#34724a'],['#285d3d','#3d8050'],['#2d6742','#468a50'],['#36734a','#559353']];
    for(let tier=0;tier<5;tier++){
      const top=-60+tier*11.5,halfWidth=12+tier*2.4+(seed-.5)*5;
      const [dark,light]=greens[tier%greens.length],foliage=ctx.createLinearGradient(-halfWidth,0,halfWidth,0);
      foliage.addColorStop(0,dark);foliage.addColorStop(.55,light);foliage.addColorStop(1,dark);
      ctx.fillStyle=foliage;ctx.beginPath();ctx.moveTo((seed-.5)*4,top);
      ctx.quadraticCurveTo(-halfWidth*.35,top+9,-halfWidth,top+25);
      ctx.quadraticCurveTo(-halfWidth*.25,top+22,0,top+25+(seed-.5)*3);
      ctx.quadraticCurveTo(halfWidth*.35,top+22,halfWidth,top+25);
      ctx.quadraticCurveTo(halfWidth*.25,top+8,(seed-.5)*4,top);ctx.closePath();ctx.fill();
      ctx.strokeStyle='rgba(200,225,164,.22)';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo((seed-.5)*3,top+4);ctx.lineTo(-halfWidth*.44,top+18);
      ctx.moveTo((seed-.5)*3,top+4);ctx.lineTo(halfWidth*.38,top+17);ctx.stroke();
    }
    ctx.restore();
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
  drawPerson({x:P.x,y:P.y,d:P.d,walk:P.m?1:0,phase:t*13,shirt:wornItem('shirt').color,hat:wornItem('hat').color,skin:'#e7b792',farmer:true});
}
function drawSeatedBoatFarmer(x,y,dx=1,dy=0,reachX=3.5,reachY=3.2){
  // Knees tucked inside the hull onto the boat floorboard
  ctx.fillStyle='#4d4438';
  rr(x+1.5,y-3.4,5.5,2.5,1.1);
  rr(x+1.5,y+.9,5.5,2.5,1.1);
  liftBoatPart(dx,dy,3.8,()=>{
    ctx.strokeStyle='#372e28';ctx.lineWidth=3.1;ctx.lineCap='round';ctx.beginPath();
    ctx.moveTo(x,y-3.8);ctx.lineTo(x+reachX,y-reachY);
    ctx.moveTo(x,y+3.8);ctx.lineTo(x+reachX,y+reachY);ctx.stroke();
    ctx.strokeStyle='#e7b792';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#372e28';ctx.beginPath();ctx.ellipse(x,y,4.3,5.8,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=wornItem('shirt').color;ctx.beginPath();ctx.ellipse(x+.3,y,3.6,5,0,0,Math.PI*2);ctx.fill();
    // Farmer cross-body satchel & collar accent
    ctx.strokeStyle='#744a31';ctx.lineWidth=1.4;ctx.beginPath();
    ctx.moveTo(x-1.2,y-4.2);ctx.lineTo(x+1.4,y+4.4);ctx.stroke();
    ctx.fillStyle='#b88350';rr(x-2.4,y+3.2,3.4,2.8,.8);
    ctx.fillStyle='#93c4ae';rr(x+1.2,y-2,1.6,2,.6);
  });
  liftBoatPart(dx,dy,6.7,()=>{
    if(S.services.hat!=='straw'){
      ctx.fillStyle=wornItem('hat').color;rr(x-4,y-4.3,10,8.6,3);
      ctx.fillStyle='#ffffff40';rr(x+3,y-3,3,6,1);
      return;
    }
    ctx.fillStyle='rgba(30,24,18,.26)';ctx.beginPath();ctx.ellipse(x,y+.8,7,6.8,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#d5b27c';ctx.strokeStyle='#6a5337';ctx.lineWidth=.95;
    ctx.beginPath();ctx.ellipse(x,y,6.5,6.1,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#7d4c3d';ctx.beginPath();ctx.arc(x,y,4.1,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#c99e68';ctx.beginPath();ctx.arc(x,y,3.3,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f2dba4';ctx.beginPath();ctx.ellipse(x-.5,y-.8,1.8,1,-.3,0,Math.PI*2);ctx.fill();
  });
}
function drawBoatPlayer(){
  const {x,y,d}=P;
  const angle=d==='r'?0:d==='l'?Math.PI:d==='d'?Math.PI/2:-Math.PI/2;
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const rented=isRentedBoat();
  const halfLen=rented?30:27,halfWidth=rented?10:9.2;
  const trim=rented?'#a84f39':'#2f7a73';
  const moving=P.m>0;
  const rowSwing=moving?Math.sin(t*7)*.55:0;
  const oarPivotX=rented?-9:-3;
  ctx.save();
  ctx.translate(x,y);ctx.rotate(angle);ctx.lineCap='round';ctx.lineJoin='round';
  if(moving){
    drawBoatWake(halfLen,halfWidth,0,false);
  }else{
    ctx.strokeStyle='rgba(226,251,245,.28)';ctx.lineWidth=1.3;
    ctx.beginPath();ctx.ellipse(0,2,halfLen+2,halfWidth+1,0,0,Math.PI*2);ctx.stroke();
  }
  for(const side of [-1,1]){
    const tipX=moving?oarPivotX-4-Math.sin(rowSwing)*8:oarPivotX-10;
    const tipY=side*(moving?halfWidth+6.5+Math.cos(rowSwing)*2:halfWidth+1.2);
    ctx.strokeStyle='#6e492c';ctx.lineWidth=2.1;ctx.beginPath();
    ctx.moveTo(oarPivotX,side*(halfWidth-2.5));ctx.lineTo(tipX,tipY);ctx.stroke();
    ctx.fillStyle='#cfa467';ctx.beginPath();ctx.ellipse(tipX,tipY,3.4,1.5,side*rowSwing,0,Math.PI*2);ctx.fill();
  }
  drawMekongHull(halfLen,halfWidth,trim,true);
  if(rented){
    ctx.fillStyle='#6f4a2e';ctx.fillRect(-15,-7.5,4,15);ctx.fillRect(5,-7.5,4,15);
    const reachX=moving?-2-Math.sin(rowSwing)*3.5:2.5,reachY=moving?6.8:4.2;
    drawBoatPerson(-13,0,'#9e623f','#e9cb7a','#c98b68',dx,dy,reachX,reachY);
    drawSeatedBoatFarmer(7,0,dx,dy,3.2,3.4);
  }else{
    ctx.fillStyle='#6f4a2e';ctx.fillRect(-8,-7.2,4,14.4);ctx.fillRect(7,-6.5,4,13);
    if(S.boatOwned){
      ctx.fillStyle=LI>.12?'#ffe38e':'#f4cb66';
      ctx.beginPath();ctx.arc(21,0,2.2,0,Math.PI*2);ctx.fill();
    }
    const reachX=moving?-2-Math.sin(rowSwing)*3.5:2.5,reachY=moving?6.8:4.2;
    drawSeatedBoatFarmer(-5,0,dx,dy,reachX,reachY);
  }
  ctx.restore();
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
  drawPark();
  drawRoadSigns();
  drawTrafficLights();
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
  drawWildDucks(LAKE,[[.27,.34],[.68,.38],[.49,.68]]);
  SHOPS.slice(1).forEach((s,i)=>em(['👨‍🍳','🧑‍🌾','👩‍🌾'][i],s.x,s.y,22));
  em('📋',REALTY.x,REALTY.y,20);
  em('🎡',ARCADE_HALL.x,ARCADE_HALL.y,20);
  ctx.fillStyle='#7a2a1c';rr(22.2*T,3.55*T,56,18,4);ctx.fillStyle='#fff';ctx.font='700 11px "Baloo 2",sans-serif';ctx.fillText('THỊ TRẤN',22.2*T+28,3.55*T+10);
  // shop
  ctx.save();ctx.translate(11*T,0);ctx.fillStyle='#f3e2b3';rr(13*T,2*T,5*T,2*T,4);ctx.strokeStyle='rgba(120,80,30,.25)';ctx.lineWidth=1;for(let k=1;k<4;k++){ctx.beginPath();ctx.moveTo(13*T,2*T+k*16);ctx.lineTo(18*T,2*T+k*16);ctx.stroke()}ctx.fillStyle=LI>.05?'#ffe08a':'#9fd3f0';rr(13.4*T,2.4*T,1.2*T,T,3);rr(16.4*T,2.4*T,1.2*T,T,3);
  for(let k=0;k<10;k++){ctx.fillStyle=k%2?'#f4efe0':'#c0392b';ctx.fillRect(13*T-6+k*(5*T+12)/10,T,(5*T+12)/10,T+6)}ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(13*T-6,2*T+2,5*T+12,4);
  ctx.fillStyle='#7a2a1c';rr(14.2*T,1.2*T,2.6*T,.8*T,6);ctx.fillStyle='#fff';ctx.font='700 15px "Baloo 2",sans-serif';ctx.fillText('TẠP HÓA',15.5*T,1.6*T);
  ctx.fillStyle="#6b4a2a";rr(15*T+2,2.6*T,T-4,1.4*T,3);
  em("🧺",13.9*T,3.3*T,18);em("🥬",17.1*T,3.3*T,18);ctx.restore();em("👵",SHOP.x,SHOP.y,24);
  drawDuckHouse();
  if(S.guardDog)drawKennel();
  const tree=([c,r,type])=>drawTree(c,r,type);
  const visibleTrees=[...TREES,...PARK_TREES].filter(([c,r])=>visible(c*T,r*T,T,T));
  visibleTrees.filter(([c,r])=>(r+1)*T-4<=P.y).forEach(tree);
  LAMPS.filter(([x,y])=>visible(x,y)).forEach(drawLamp);
  const actors=[...VEHICLES.filter(o=>visible(o.x,o.y)).map(o=>({y:o.y+o.spec.width,elevated:o.elevated,paint:()=>drawVehicle(o)})),...PEDS.filter(o=>visible(o.x,o.y)).map(o=>({y:o.y,elevated:o.elevated,paint:()=>drawPed(o)})),{y:C.y,paint:drawCart}];
  for(const frog of LOTUS_FROGS){
    const hasSplash=t-frog.splashAt>=0&&t-frog.splashAt<.9;
    if((frog.caughtUntil>t||frog.state==='hidden')&&!hasSplash)continue;
    const pose=lotusFrogPose(frog);
    const drawY=frog.state==='hidden'?frog.splashY:pose.y;
    const drawX=frog.state==='hidden'?frog.splashX:pose.x;
    if(visible(drawX-24,drawY-34,48,52))actors.push({y:drawY,paint:()=>drawLotusFrog(frog)});
  }
  for(const [index,fisher] of LAKE_FISHERS.entries()){
    if(visible(fisher.x-60,fisher.y-52,120,90))actors.push({y:fisher.y,paint:()=>drawFisher(fisher,index)});
  }
  actors.push(...parkActivityActors());
  if(parkIsActive())for(const [index,visitor] of PARK_VISITORS.entries()){
    if(visible(visitor.x-30,visitor.y-45,60,55))actors.push({y:visitor.y,paint:()=>drawParkVisitor(visitor,index)});
  }
  if(parkIsActive())for(const [index,visitor] of PARK_SEATED_VISITORS.entries()){
    const bench=PARK_BENCHES[visitor.bench],x=bench.x+bench.w/2,y=bench.y+8;
    if(visible(x-14,y-42,28,55))actors.push({y,paint:()=>drawParkSeatedVisitor(visitor,index)});
  }
  if(personalRide)actors.push({y:P.y+personalRide.spec.width,paint:()=>drawVehicle(personalRide)});
  else if(!taxiTrip?.passenger){
    if(restingBench)actors.push({y:P.y,paint:()=>drawSeatedPerson({
      x:P.x,y:P.y,phase:t*1.2,shirt:wornItem('shirt').color,hat:wornItem('hat').color,skin:'#e7b792',
    })});
    else if(!boating)actors.push({y:P.y,paint:drawPlayer});
  }
  for(const officer of trafficOfficers()){
    if(visible(officer.x,officer.y))actors.push({y:officer.y,paint:()=>drawTrafficOfficer(officer)});
  }
  const delivery=deliveryActors();
  for(const vehicle of [...rideRoadVehicles(),delivery.vehicle]){
    if(vehicle&&visible(vehicle.x,vehicle.y))actors.push({y:vehicle.y+vehicle.spec.width,elevated:vehicle.elevated,paint:()=>drawVehicle(vehicle)});
  }
  for(const courier of [delivery.courier,rideActors().courier]){
    if(courier&&visible(courier.x,courier.y))actors.push({y:courier.y,paint:()=>drawDeliveryCourier(courier)});
  }
  for(const key of Object.keys(WORKER_ROLES)){
    const worker=farmhandPose(key);
    if(worker&&visible(worker.x,worker.y))actors.push({y:worker.y,paint:()=>drawFarmhand(worker)});
  }
  const eventAge=watchEvent?t-watchEvent.start:-1;
  if(gardenGuardActive()&&isFarmNight()){
    const phase=t*.24,x=(12+4.7*Math.sin(phase))*T,y=7.35*T;
    if(visible(x,y))actors.push({y,paint:()=>drawPed({x,y,walk:.8,phase:2,f:Math.cos(phase)>0?'r':'l',c:'#405f86',hat:'#30465d'})});
  }
  for(const dog of petWorldPoses()){
    if(visible(dog.x,dog.y))actors.push({y:dog.y,paint:()=>drawDog(dog)});
  }
  if(dogWalk){
    const handY=P.y-14;
    ctx.strokeStyle='#503a28';ctx.lineWidth=1.35;
    for(const dog of dogWalk.dogs){
      if(Math.hypot(dog.x-P.x,dog.y-P.y)>84)continue;
      const endY=dog.y-15;
      ctx.beginPath();ctx.moveTo(P.x+5,handY);
      ctx.quadraticCurveTo((P.x+dog.x)/2,(handY+endY)/2+7,dog.x+(dog.left?-7:7),endY);ctx.stroke();
    }
  }
  if(eventAge>=0&&eventAge<5.6){
    const thief=thiefPose(eventAge);
    if(visible(thief.x,thief.y))actors.push({y:thief.y,paint:()=>drawThief(thief)});
  }
  actors.filter(actor=>!actor.elevated).sort((a,b)=>a.y-b.y).forEach(o=>o.paint());
  drawFreightOverpasses();
  actors.filter(actor=>actor.elevated).sort((a,b)=>a.y-b.y).forEach(o=>o.paint());
  visibleTrees.filter(([c,r])=>(r+1)*T-4>P.y).forEach(tree);
  // highlight
  if(tg&&!open){ctx.strokeStyle="#ffd23f";ctx.lineWidth=3;
    if(tg.k==="plot"){const[cx,cy]=pc(tg.i);ctx.strokeRect(cx-15,cy-15,30,30)}
    else if(tg.k==="pond"){const {x,y,w,h}=tg.s;ctx.strokeRect(x-2,y-2,w+4,h+4)}
    else if(tg.k==="home"||tg.k==="wh"){const p=tg.k==="home"?HOUSEP:WHP;ctx.beginPath();ctx.arc(p.x,p.y,20,0,7);ctx.stroke()}else if(tg.k==="cart"){ctx.beginPath();ctx.arc(C.x,C.y-2,21,0,7);ctx.stroke()}else if(tg.k==="lotusFrog"){const p=lotusFrogPose(tg.s);ctx.beginPath();ctx.arc(p.x,p.y,22,0,7);ctx.stroke()}else if(tg.s){ctx.beginPath();ctx.arc(tg.s.x,tg.s.y,22,0,7);ctx.stroke()}}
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

