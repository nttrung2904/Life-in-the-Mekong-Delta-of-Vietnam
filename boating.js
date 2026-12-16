const BOAT_FEE=25,BOAT_PRICE=180,BOAT_SPEED=140;
let boating = false, boatTrip = null, boatCharterMode = false, lastBoatSteerHint = -Infinity;
const NPC_BOAT_SPECS={
  gheMui:{halfLen:29,halfWidth:9.6},
  tauGo:{halfLen:32,halfWidth:10.5},
  gheCheo:{halfLen:25,halfWidth:7.4},
};
const NPC_BOATS=[];

function initBoatTraffic(){
  NPC_BOATS.length=0;
  const riverWestX=PIER.x+PIER.w+34,riverEastX=RIVER.x+RIVER.w*.71;
  const specs=[
    {waterway:'river',baseLane:riverWestX,frac:.06,dir:1,baseSpeed:22,kind:'gheMui',color:'#b85b42',cargo:'#e4b54e',person:'#d4774f'},
    {waterway:'river',baseLane:riverWestX,frac:.56,dir:1,baseSpeed:20,kind:'gheCheo',color:'#8b6b46',cargo:'#83ad65',person:'#c27c4f'},
    {waterway:'river',baseLane:riverEastX,frac:.28,dir:-1,baseSpeed:19,kind:'tauGo',color:'#3f768c',cargo:'#d99b58',person:'#5b8d78'},
    {waterway:'river',baseLane:riverEastX,frac:.78,dir:-1,baseSpeed:18,kind:'gheMui',color:'#5c7c4f',cargo:'#e7c667',person:'#c6684f'},
    {waterway:'canal',baseLane:CANAL.y+CANAL.h*.32,frac:.18,dir:1,baseSpeed:23,kind:'gheCheo',color:'#9e5140',cargo:'#e5b34d',person:'#d47c51'},
    {waterway:'canal',baseLane:CANAL.y+CANAL.h*.69,frac:.66,dir:-1,baseSpeed:19,kind:'gheMui',color:'#4b7182',cargo:'#d39c5d',person:'#5d9275'},
  ];
  for(const spec of specs){
    const span=spec.waterway==='river'?RIVER.h+76:CANAL.w+76;
    const start=spec.waterway==='river'?RIVER.y-38:CANAL.x-38;
    const along=start+spec.frac*span;
    const x=spec.waterway==='river'?spec.baseLane:along;
    const y=spec.waterway==='river'?along:spec.baseLane;
    const angle=spec.waterway==='river'?(spec.dir<0?-Math.PI/2:Math.PI/2):(spec.dir<0?Math.PI:0);
    NPC_BOATS.push({
      ...spec,
      ...NPC_BOAT_SPECS[spec.kind],
      along,lat:spec.baseLane,x,y,angle,
      speed:spec.baseSpeed,phase:spec.frac*6,
    });
  }
}

function isRentedBoat(){
  return boating&&Boolean(S.boatRented||!S.boatOwned);
}

function boatBlocked(x,y){
  const inWater=BOAT_WATERWAYS.some(({x:wx,y:wy,w,h})=>
    x>=wx+14&&x<=wx+w-14&&y>=wy+14&&y<=wy+h-14);
  if(!inWater)return true;
  // Keep the boat hull completely clear of the wooden pier deck.
  return (x<PIER.x+PIER.w+24&&y>PIER.y-20&&y<PIER.y+PIER.h+20)||
    boatHitsPier(boatFootprint(x,y,playerBoatAngle(),isRentedBoat()?30:27,isRentedBoat()?10:9.2));
}

function boatFootprint(x,y,angle,halfLen,halfWidth){
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
  return {x,y,hx:c*halfLen+s*halfWidth,hy:s*halfLen+c*halfWidth};
}

function boatsOverlap(a,b,pad=4){
  return Math.abs(a.x-b.x)<a.hx+b.hx+pad&&Math.abs(a.y-b.y)<a.hy+b.hy+pad;
}

function boatHitsPier(box){
  return BOAT_BRIDGE_CHANNELS.some(({piers})=>piers.some(pier=>boatsOverlap(box,pier,2)));
}

function boatBridgeLane(channel,dir){
  return channel.center+(channel.axis==='x'?dir:-dir)*18;
}

function upcomingBoatBridge(boat){
  const axis=boat.waterway==='river'?'y':'x';
  return BOAT_BRIDGE_CHANNELS.find(channel=>{
    if(channel.axis!==axis||(axis==='x'&&channel.deck.x!==CANAL_BRIDGE.x+CANAL_BRIDGE.w/2))return false;
    if(axis==='y'&&Math.abs(channel.center-boat.baseLane)>RIVER.w/2)return false;
    const distance=(channel.along-boat.along)*boat.dir;
    return distance>=-channel.deck.width/2-boat.halfLen-8&&distance<150;
  });
}

function withinBoatBridgeChannel(x,y){
  return BOAT_BRIDGE_CHANNELS.some(({axis,along,center,deck})=>{
    const position=axis==='x'?x:y,lateral=axis==='x'?y:x;
    return Math.abs(position-along)<deck.width/2+36&&Math.abs(lateral-center)<deck.span/2;
  });
}

function playerBoatAngle(){
  return P.d==='r'?0:P.d==='l'?Math.PI:P.d==='d'?Math.PI/2:-Math.PI/2;
}

function boatHitsNpc(nx,ny,curX=P.x,curY=P.y){
  const rented=isRentedBoat();
  const nextBox=boatFootprint(nx,ny,playerBoatAngle(),rented?30:27,rented?10:9.2);
  const curBox=boatFootprint(curX,curY,playerBoatAngle(),rented?30:27,rented?10:9.2);
  return boatHitsPier(nextBox)||NPC_BOATS.some(npc=>{
    const npcBox=boatFootprint(npc.x,npc.y,npc.angle,npc.halfLen,npc.halfWidth);
    if(!boatsOverlap(nextBox,npcBox,3))return false;
    // Allow steering out if an NPC is already touching
    return !boatsOverlap(curBox,npcBox,3)||
      Math.hypot(nx-npc.x,ny-npc.y)<Math.hypot(curX-npc.x,curY-npc.y);
  });
}

function boatObstaclesFor(boat){
  const list=[];
  if(boating){
    const rented=isRentedBoat();
    list.push({...boatFootprint(P.x,P.y,playerBoatAngle(),rented?30:27,rented?10:9.2),isPlayer:true});
  }
  for(const other of NPC_BOATS){
    if(other===boat)continue;
    list.push({...boatFootprint(other.x,other.y,other.angle,other.halfLen,other.halfWidth),dir:other.dir});
  }
  if(boat.waterway==='river'&&marketIsOpen()){
    for(const [mx,my] of [[62.1*T,25.4*T],[67.0*T,25.25*T],[62.2*T,30.45*T],[67.0*T,30.5*T]]){
      list.push({x:mx,y:my,hx:30,hy:10.5,stationary:true});
    }
  }
  return list;
}

function boatClearLat(boat,candLat,along,obstacles){
  const river=boat.waterway==='river';
  const minBound=river?(along>PIER.y-52&&along<PIER.y+PIER.h+52?PIER.x+PIER.w+boat.halfWidth+8:RIVER.x+boat.halfWidth+10):CANAL.y+boat.halfWidth+6;
  const maxBound=river?RIVER.x+RIVER.w-boat.halfWidth-10:CANAL.y+CANAL.h-boat.halfWidth-6;
  if(candLat<minBound||candLat>maxBound)return false;
  for(const obs of obstacles){
    const obsAlong=river?obs.y:obs.x,obsLat=river?obs.x:obs.y;
    const obsHalfAlong=river?obs.hy:obs.hx;
    const obsHalfLat=river?obs.hx:obs.hy;
    const ahead=(obsAlong-along)*boat.dir;
    if(ahead<-boat.halfLen-obsHalfAlong-14||ahead>110+obsHalfAlong)continue;
    if(Math.abs(candLat-obsLat)<boat.halfWidth+obsHalfLat+7)return false;
  }
  return true;
}

function updateBoatTraffic(dt){
  if(dt<=0)return;
  if(!NPC_BOATS.length)initBoatTraffic();
  for(const boat of NPC_BOATS){
    const river=boat.waterway==='river';
    const minAlong=river?RIVER.y-38:CANAL.x-38;
    const maxAlong=river?RIVER.y+RIVER.h+38:CANAL.x+CANAL.w+38;
    const span=maxAlong-minAlong;
    const obstacles=boatObstaclesFor(boat);
    const bridge=upcomingBoatBridge(boat);
    let nearestAhead=Infinity,blocker=null;
    for(const obs of obstacles){
      const obsAlong=river?obs.y:obs.x,obsLat=river?obs.x:obs.y;
      const obsHalfAlong=river?obs.hy:obs.hx;
      const obsHalfLat=river?obs.hx:obs.hy;
      let ahead=(obsAlong-boat.along)*boat.dir;
      if(ahead<-span/2)ahead+=span;
      if(ahead>span/2)ahead-=span;
      const gap=ahead-boat.halfLen-obsHalfAlong;
      if(ahead>0&&gap<115&&Math.abs(obsLat-boat.lat)<boat.halfWidth+obsHalfLat+11){
        if(gap<nearestAhead){nearestAhead=gap;blocker={obsAlong,obsLat,obsHalfAlong,obsHalfLat,gap,obs}}
      }
    }
    let targetLat=boat.baseLane,targetSpeed=boat.baseSpeed;
    if(blocker){
      const safeSep=boat.halfWidth+blocker.obsHalfLat+9;
      const candA=blocker.obsLat-safeSep,candB=blocker.obsLat+safeSep;
      const options=[candA,candB]
        .filter(c=>boatClearLat(boat,c,boat.along,obstacles))
        .sort((a,b)=>Math.abs(a-boat.baseLane)-Math.abs(b-boat.baseLane));
      if(options.length){
        targetLat=options[0];
        targetSpeed=blocker.gap<10?boat.baseSpeed*.45:boat.baseSpeed*.84;
      }else{
        targetSpeed=blocker.gap<16?0:boat.baseSpeed*Math.min(.75,Math.max(.18,(blocker.gap-12)/65));
      }
    }else if(Math.abs(boat.lat-boat.baseLane)>.5){
      if(boatClearLat(boat,boat.baseLane,boat.along,obstacles))targetLat=boat.baseLane;
      else targetLat=boat.lat;
    }
    if(bridge){
      targetLat=boatBridgeLane(bridge,boat.dir);
      const remain=(bridge.along-boat.along)*boat.dir-bridge.deck.width/2-boat.halfLen;
      if(remain<34&&Math.abs(boat.lat-targetLat)>3)targetSpeed=0;
      else if(blocker){
        const obs=blocker.obs;
        const obsLat=river?obs.x:obs.y,obsWidth=river?obs.hx:obs.hy;
        targetSpeed=Math.abs(targetLat-obsLat)<boat.halfWidth+obsWidth+5?
          Math.min(boat.baseSpeed,Math.max(0,(blocker.gap-6)*.6)):boat.baseSpeed;
      }
    }
    if(boat.speed<targetSpeed)boat.speed=Math.min(targetSpeed,boat.speed+24*dt);
    else boat.speed=Math.max(targetSpeed,boat.speed-44*dt);

    const forwardStep=boat.dir*boat.speed*dt;
    const latDiff=targetLat-boat.lat;
    const steerRate=30*(.25+.75*(boat.speed/Math.max(1,boat.baseSpeed)));
    const latStep=Math.sign(latDiff)*Math.min(Math.abs(latDiff),steerRate*dt);
    let nextAlong=boat.along+forwardStep;
    let nextLat=boat.lat+latStep;
    let wrapped=false;
    if(nextAlong>maxAlong){nextAlong-=span;wrapped=true}
    else if(nextAlong<minAlong){nextAlong+=span;wrapped=true}
    if(wrapped){
      nextLat=boat.baseLane;
      const entryX=river?nextLat:nextAlong,entryY=river?nextAlong:nextLat;
      const entryBox=boatFootprint(entryX,entryY,boat.angle,boat.halfLen,boat.halfWidth);
      const blockedEntry=obstacles.some(obs=>boatsOverlap(entryBox,obs,8));
      if(blockedEntry){boat.speed=0;continue}
    }
    const nextX=river?nextLat:nextAlong,nextY=river?nextAlong:nextLat;
    const vx=river?latStep:forwardStep,vy=river?forwardStep:latStep;
    const nominalAngle=river?(boat.dir<0?-Math.PI/2:Math.PI/2):(boat.dir<0?Math.PI:0);
    let desiredAngle=nominalAngle;
    if(!bridge&&Math.hypot(vx,vy)>.05){
      const raw=Math.atan2(vy,vx);
      let diff=raw-nominalAngle;
      while(diff>Math.PI)diff-=Math.PI*2;
      while(diff<-Math.PI)diff+=Math.PI*2;
      desiredAngle=nominalAngle+Math.max(-.42,Math.min(.42,diff));
    }
    let ad=desiredAngle-boat.angle;
    while(ad>Math.PI)ad-=Math.PI*2;
    while(ad<-Math.PI)ad+=Math.PI*2;
    const nextAngle=boat.angle+Math.sign(ad)*Math.min(Math.abs(ad),2.6*dt);
    if(!wrapped){
      const nextBox=boatFootprint(nextX,nextY,nextAngle,boat.halfLen,boat.halfWidth);
      const curBox=boatFootprint(boat.x,boat.y,boat.angle,boat.halfLen,boat.halfWidth);
      const hit=boatHitsPier(nextBox)||obstacles.some(obs=>{
        if(!boatsOverlap(nextBox,obs,2))return false;
        return !boatsOverlap(curBox,obs,2)||
          Math.hypot(nextX-obs.x,nextY-obs.y)<Math.hypot(boat.x-obs.x,boat.y-obs.y);
      });
      if(hit){
        boat.speed=0;
        const sideX=river?nextLat:boat.x,sideY=river?boat.y:nextLat;
        const sideBox=boatFootprint(sideX,sideY,nextAngle,boat.halfLen,boat.halfWidth);
        if(!boatHitsPier(sideBox)&&!obstacles.some(obs=>boatsOverlap(sideBox,obs,2))){
          boat.lat=nextLat;boat.x=sideX;boat.y=sideY;boat.angle=nextAngle;
        }
        continue;
      }
    }
    boat.along=nextAlong;boat.lat=nextLat;boat.x=nextX;boat.y=nextY;boat.angle=nextAngle;
  }
}

function boatTarget(){
  if(boatTrip)return null;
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

function boatDestinations(includeDock=false){
  const spots=[];
  if(marketIsOpen()){
    spots.push({point:MARKET_MOOR,name:'Ghe chợ nổi',detail:'Bán nông sản, cá, trứng trên sông'});
  }
  const details=[
    'Câu cá lăng, cá chép, cá mè',
    'Câu cá tra, cá lăng, cá mè',
    'Câu cá rô, cá lóc, cá trê',
    'Câu cá chép, cá lóc, cá tra',
  ];
  BOAT_SPOTS.forEach((point,i)=>{
    spots.push({point,name:point.n,detail:details[i]||'Ngư trường trên sông'});
  });
  if(includeDock){
    spots.push({point:BOAT_MOOR,name:'Về bến ghe',detail:'Chèo về bến để lên bờ',dockOnArrive:true});
  }
  return spots;
}

function waterwayOf(p){
  if(p.x<RIVER.x&&p.y>=CANAL.y-6&&p.y<=CANAL.y+CANAL.h+6)return 'canal';
  if(p.y>=SOUTH_LAKE.y-6&&p.x<=SOUTH_LAKE.x+SOUTH_LAKE.w+6)return 'southLake';
  if(p.x>RIVER.x+RIVER.w-6&&p.y>=EAST_LAGOON.y-6)return 'eastWater';
  if(p.x>=DELTA_CHANNEL_SOUTH.x-6&&p.x<=DELTA_CHANNEL_SOUTH.x+DELTA_CHANNEL_SOUTH.w+6&&
    p.y>DELTA_CHANNEL_MAIN.y+DELTA_CHANNEL_MAIN.h)return 'deltaSouth';
  if(p.x<RIVER.x)return 'deltaMain';
  return 'river';
}

function boatRoute(from,to){
  const spineX=64.6*T,canalY=CANAL.y+CANAL.h/2;
  const deltaY=DELTA_CHANNEL_MAIN.y+DELTA_CHANNEL_MAIN.h/2;
  const southX=DELTA_CHANNEL_SOUTH.x+DELTA_CHANNEL_SOUTH.w/2;
  const eastY=EAST_CREEK.y+EAST_CREEK.h/2,eastMouthX=95*T;
  const fromZone=waterwayOf(from),toZone=waterwayOf(to);
  const raw=[];
  if(fromZone===toZone){
    if(fromZone==='river'&&(from.x<63.8*T||to.x<63.8*T)){
      if(from.x<63.8*T)raw.push({x:spineX,y:from.y});
      if(to.x<63.8*T)raw.push({x:spineX,y:to.y});
    }else if(fromZone==='eastWater'){
      if(from.x<eastMouthX)raw.push({x:from.x,y:eastY});
      if(to.x<eastMouthX)raw.push({x:to.x,y:eastY});
    }
    raw.push({x:to.x,y:to.y});
  }else{
    if(fromZone==='canal')raw.push({x:spineX,y:canalY});
    else if(fromZone==='southLake')raw.push({x:southX,y:56*T},{x:southX,y:deltaY},{x:spineX,y:deltaY});
    else if(fromZone==='deltaSouth')raw.push({x:southX,y:deltaY},{x:spineX,y:deltaY});
    else if(fromZone==='deltaMain')raw.push({x:spineX,y:deltaY});
    else if(fromZone==='eastWater'){
      if(from.x>=eastMouthX)raw.push({x:eastMouthX,y:eastY});
      raw.push({x:spineX,y:eastY});
    }
    else if(from.x<63.8*T)raw.push({x:spineX,y:from.y});

    if(toZone==='canal')raw.push({x:spineX,y:canalY});
    else if(toZone==='deltaMain')raw.push({x:spineX,y:deltaY});
    else if(toZone==='deltaSouth')raw.push({x:spineX,y:deltaY},{x:southX,y:deltaY});
    else if(toZone==='southLake')raw.push({x:spineX,y:deltaY},{x:southX,y:deltaY},{x:southX,y:56*T});
    else if(toZone==='eastWater'){
      raw.push({x:spineX,y:eastY});
      if(to.x>=eastMouthX)raw.push({x:eastMouthX,y:eastY});
    }
    else if(to.x<63.8*T)raw.push({x:spineX,y:to.y});
    raw.push({x:to.x,y:to.y});
  }
  const waypoints=[];
  for(const point of raw){
    const prev=waypoints.at(-1)||{x:from.x,y:from.y};
    if(Math.hypot(point.x-prev.x,point.y-prev.y)<=4)continue;
    const crossings=BOAT_BRIDGE_CHANNELS.flatMap(channel=>{
      const {axis,along,center,deck}=channel,cross=axis==='x'?'y':'x';
      const change=point[axis]-prev[axis],ratio=(along-prev[axis])/change;
      const lateral=prev[cross]+(point[cross]-prev[cross])*ratio;
      if(!(ratio>0&&ratio<1)||Math.abs(lateral-center)>deck.span/2)return [];
      const dir=Math.sign(change),lane=boatBridgeLane(channel,dir);
      const clearance=deck.width/2+48;
      const entry=along-clearance*dir,exit=along+clearance*dir;
      return [{ratio,points:[
        {[axis]:dir>0?Math.max(prev[axis],entry):Math.min(prev[axis],entry),[cross]:lane},
        {[axis]:dir>0?Math.min(point[axis],exit):Math.max(point[axis],exit),[cross]:lane},
      ]}];
    }).sort((a,b)=>a.ratio-b.ratio);
    for(const crossing of crossings)waypoints.push(...crossing.points);
    waypoints.push(point);
  }
  return waypoints.length?waypoints:[{x:to.x,y:to.y}];
}

function startBoatTrip(destPoint,{dockOnArrive=false,label=destPoint.n}={}){
  boatTrip={
    waypoints:boatRoute({x:P.x,y:P.y},destPoint),
    index:0,
    label,
    dockOnArrive,
  };
  fish=null;dest=-1;tg=null;clearMovement();
}

function saveBoatTrip(){
  if(!boating||!isRentedBoat()||!boatTrip)return null;
  return {
    waypoints:boatTrip.waypoints.slice(boatTrip.index).map(({x,y})=>({x,y})),
    label:boatTrip.label,
    dockOnArrive:Boolean(boatTrip.dockOnArrive),
  };
}

function loadBoatTrip(saved){
  if(!saved||!Array.isArray(saved.waypoints)||!saved.waypoints.length)return null;
  const waypoints=saved.waypoints.filter(pt=>pt&&Number.isFinite(pt.x)&&Number.isFinite(pt.y))
    .map(pt=>({x:pt.x,y:pt.y}));
  if(!waypoints.length)return null;
  return {waypoints,index:0,label:String(saved.label||'Điểm đến'),dockOnArrive:saved.dockOnArrive===true};
}

function updateBoatTrip(dt){
  if(!boating||!boatTrip)return;
  const waypoint=boatTrip.waypoints[boatTrip.index];
  if(!waypoint){boatTrip=null;return}
  const dx=waypoint.x-P.x,dy=waypoint.y-P.y,dist=Math.hypot(dx,dy);
  let speedScale=1,steerX=0,steerY=0;
  const headingX=dist>0?dx/dist:0,headingY=dist>0?dy/dist:0;
  const withinBridge=withinBoatBridgeChannel(P.x,P.y);
  for(const npc of NPC_BOATS){
    const ox=npc.x-P.x,oy=npc.y-P.y;
    const ahead=ox*headingX+oy*headingY;
    const lat=ox*(-headingY)+oy*headingX;
    if(ahead>0&&ahead<92&&Math.abs(lat)<npc.halfWidth+22){
      const side=lat>=0?-1:1;
      const sx=-headingY*side*24*dt,sy=headingX*side*24*dt;
      if(!withinBridge&&!boatBlocked(P.x+sx,P.y+sy)&&!boatHitsNpc(P.x+sx,P.y+sy)){steerX=sx;steerY=sy}
      speedScale=ahead<46?.35:.7;
      break;
    }
  }
  const step=BOAT_SPEED*.92*speedScale*dt;
  if(dist<=Math.max(3,step)){
    if(!boatBlocked(waypoint.x,waypoint.y)&&!boatHitsNpc(waypoint.x,waypoint.y)){
      P.x=waypoint.x;P.y=waypoint.y;
      boatTrip.index++;
      if(boatTrip.index>=boatTrip.waypoints.length){
        const finished=boatTrip;
        boatTrip=null;P.m=0;
        if(finished.dockOnArrive)return finishReturnBoat();
        tg=target();
        say('Bác lái đò đã chèo tới '+finished.label.toLowerCase()+'. Bấm E để tương tác.');
        hud();save();
        return;
      }
    }
  }else{
    const nx=P.x+headingX*step+steerX,ny=P.y+headingY*step+steerY;
    if(!boatBlocked(nx,ny)&&!boatHitsNpc(nx,ny)){P.x=nx;P.y=ny}
    else if(!boatBlocked(P.x+headingX*step,P.y+headingY*step)&&!boatHitsNpc(P.x+headingX*step,P.y+headingY*step)){
      P.x+=headingX*step;P.y+=headingY*step;
    }
    P.d=Math.abs(dx)>=Math.abs(dy)?(dx>0?'r':'l'):(dy>0?'d':'u');
  }
  P.m+=dt;stepT-=dt;
  if(stepT<=0){stepT=.9;sfx('water')}
}

function offerBoatRental(){
  boatCharterMode=false;
  open=true;clearMovement();
  $('boatRental').hidden=false;
  renderBoatShop();
}

function openBoatCharter(){
  if(!started||paused||open||!isRentedBoat())return;
  if(fish)return say('Hãy thu cần câu trước khi nhờ bác lái đò chèo đi.');
  if(boatTrip)return say('Bác lái đò đang chèo đến '+boatTrip.label.toLowerCase()+'.');
  boatCharterMode=true;
  open=true;clearMovement();
  $('boatRental').hidden=false;
  renderBoatShop();
}

function renderBoatShop(){
  const stops=$('boatStops');
  stops.replaceChildren();
  if(boatCharterMode&&isRentedBoat()){
    $('boatTitle').textContent='Nhờ bác lái đò chèo đi';
    $('boatInfo').textContent='Bạn đang ngồi trên ghe thuê. Chọn điểm đến để bác lái đò chèo đưa đi:';
    $('hireBoat').hidden=true;
    $('buyBoat').hidden=true;
    stops.hidden=false;
    for(const entry of boatDestinations(true)){
      const atSpot=Math.hypot(P.x-entry.point.x,P.y-entry.point.y)<28;
      const button=document.createElement('button');
      button.type='button';
      button.className='b ride-choice';
      button.disabled=atSpot&&!entry.dockOnArrive;
      button.innerHTML='<strong>'+entry.name+'</strong><span>'+(atSpot&&!entry.dockOnArrive?'Đang neo tại đây':entry.detail)+'</span>';
      button.onclick=()=>{
        if(!isRentedBoat())return;
        closeShop();
        if(entry.dockOnArrive&&atSpot)return finishReturnBoat();
        startBoatTrip(entry.point,{dockOnArrive:Boolean(entry.dockOnArrive),label:entry.name});
        say('Bác lái đò đang chèo đưa bạn tới '+entry.name.toLowerCase()+'.');
        sfx('water');hud();
      };
      stops.appendChild(button);
    }
    return;
  }
  if(S.boatOwned){
    $('boatTitle').textContent='Bến ghe của bạn';
    $('hireBoat').hidden=false;
    $('hireBoat').textContent='Lái ghe của bạn';
    $('hireBoat').disabled=false;
    $('buyBoat').hidden=true;
    stops.hidden=true;
    $('boatInfo').textContent='Ghe của bạn đang neo tại bến. Bạn có thể tự chèo đi câu hoặc tới phao chợ nổi khi chợ họp.';
    return;
  }
  $('boatTitle').textContent='Thuê ghe có người chèo';
  $('hireBoat').hidden=true;
  $('buyBoat').hidden=false;
  $('buyBoat').disabled=S.money<BOAT_PRICE;
  $('buyBoat').textContent='Mua ghe riêng (tự lái) · '+BOAT_PRICE+'đ';
  stops.hidden=false;
  $('boatInfo').textContent='Dịch vụ thuê ghe có bác lái đò chèo đưa tận nơi ('+BOAT_FEE+'đ/chuyến). Chỉ có thể tự lái khi mua ghe riêng:';
  for(const entry of boatDestinations(false)){
    const button=document.createElement('button');
    button.type='button';
    button.className='b ride-choice';
    button.disabled=S.money<BOAT_FEE;
    button.innerHTML='<strong>Chèo tới '+entry.name+' · '+BOAT_FEE+'đ</strong><span>'+entry.detail+'</span>';
    button.onclick=()=>hireBoat(entry);
    stops.appendChild(button);
  }
}

function canBoardBoat(){
  return started&&open&&!paused&&!boating&&!$('boatRental').hidden&&target()?.k==='rentBoat';
}

function buyBoat(){
  if(!canBoardBoat()||S.boatOwned||S.money<BOAT_PRICE)return;
  S.money-=BOAT_PRICE;S.boatOwned=true;
  sfx('coin');say('Đã mua ghe riêng! Từ giờ bạn có thể tự chèo ghe bất cứ lúc nào.');
  renderBoatShop();hud();save();
}

function hireBoat(destEntry=null){
  if(S.boatOwned){
    if(!canBoardBoat())return;
    boating=true;S.boatRented=false;boatTrip=null;pull=false;fish=null;dest=-1;
    P.x=BOAT_MOOR.x;P.y=BOAT_MOOR.y;P.d='d';P.m=0;
    fade=.45;tg=target();
    closeShop();
    say('Đã lên ghe của bạn. Dùng phím di chuyển để tự chèo và G để chọn điểm đến.');
    sfx('water');hud();save();
    return;
  }
  if(!canBoardBoat()||S.money<BOAT_FEE||!destEntry)return;
  S.money-=BOAT_FEE;
  boating=true;S.boatRented=true;pull=false;fish=null;dest=-1;
  P.x=BOAT_MOOR.x;P.y=BOAT_MOOR.y;P.d='d';P.m=0;
  fade=.45;
  closeShop();
  startBoatTrip(destEntry.point,{label:destEntry.name});
  say('Đã thuê ghe! Bác lái đò đang chèo đưa bạn tới '+destEntry.name.toLowerCase()+'.');
  sfx('water');hud();save();
}

function returnBoat(){
  if(!started||paused||open||!boating)return;
  if(fish)return say('Hãy thu cần câu trước khi về bến.');
  if(isRentedBoat()){
    if(boatTrip?.dockOnArrive)return say('Bác lái đò đang chèo ghe về bến.');
    if(Math.hypot(P.x-BOAT_MOOR.x,P.y-BOAT_MOOR.y)<34)return finishReturnBoat();
    startBoatTrip(BOAT_MOOR,{dockOnArrive:true,label:'Bến ghe'});
    say('Bác lái đò đang chèo ghe đưa bạn quay về bến.');
    sfx('water');hud();
    return;
  }
  finishReturnBoat();
}

function finishReturnBoat(){
  boating=false;S.boatRented=false;boatTrip=null;fish=null;dest=-1;clearMovement();
  P.x=BOAT_RENTAL.x;P.y=BOAT_RENTAL.y;P.d='l';P.m=0;
  fade=.45;tg=target();
  say(S.boatOwned?'Đã về bến và neo ghe của bạn.':'Đã cập bến và trả ghe.');
  sfx('clack');hud();save();
}
