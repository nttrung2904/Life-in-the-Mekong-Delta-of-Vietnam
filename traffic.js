const CROSSINGS = [
  {...tileRect(19.375,12.25,3.25,.65), axis:'h', crossing:true},
  {...tileRect(32.2,17.375,.65,3.25), axis:'v', crossing:true},
];
const DRIVEWAY_CROSSINGS=[tileRect(34.13,5.375,.74,3.6),tileRect(42.13,5.375,.74,3.6)];
const TRAFFIC_ZONES = [
  tileRect(19.375,5.375,4.0,3.25),tileRect(19.375,17.375,3.25,3.25),...CROSSINGS,...COURIER_TURNAROUNDS,
  tileRect(56.65,17.375,.7,3.25),tileRect(75.55,17.375,.9,3.25),
  ...DRIVEWAY_CROSSINGS,
  tileRect(19.375,52.2,3.25,1.6),tileRect(42.9,52.2,1.2,1.9),tileRect(68.15,52.2,1.15,1.9),
];
const TRAFFIC_LIGHTS=[
  {x:21*T,y:7*T,postX:22.92*T,postY:4.25*T,offset:0},
  {x:21*T,y:19*T,postX:22.92*T,postY:16.25*T,offset:12},
];
const TRAFFIC_LIGHT_CYCLE=24,TRAFFIC_LIGHT_GREEN=10,TRAFFIC_LIGHT_YELLOW=2;
TRAFFIC_LIGHTS.forEach((light,index)=>{light.zone=TRAFFIC_ZONES[index];light.zone.light=light});
function normalTrafficLightAspect(light,axis,time=t){
  const phase=(time+light.offset)%TRAFFIC_LIGHT_CYCLE;
  if(axis==='x')return phase<TRAFFIC_LIGHT_GREEN?'green':
    phase<TRAFFIC_LIGHT_GREEN+TRAFFIC_LIGHT_YELLOW?'yellow':'red';
  return phase<TRAFFIC_LIGHT_GREEN+TRAFFIC_LIGHT_YELLOW?'red':
    phase<TRAFFIC_LIGHT_GREEN*2+TRAFFIC_LIGHT_YELLOW?'green':'yellow';
}
function trafficLightAspect(light,axis,time=t){
  const zone=light.zone;
  if(officerOnDuty(zone))return zone.owner&&!zone.owner.ped&&trafficAxis(zone.owner)===axis?'green':'red';
  return normalTrafficLightAspect(light,axis,time);
}
function pedestrianSignalAspect(light,vehicleAxis,time=t){
  return trafficLightAspect(light,vehicleAxis,time)==='red'?'green':'red';
}
const ROAD_MARKED_CROSSINGS=[
  {x:22.625*T+6,y:5.375*T+4,w:24,h:3.25*T-8,axis:'v'},
  {x:22.625*T+6,y:17.375*T+4,w:24,h:3.25*T-8,axis:'v'},
  {x:19.375*T+4,y:8.625*T+4,w:3.25*T-8,h:22,axis:'h'},
  {x:19.375*T+4,y:20.625*T+4,w:3.25*T-8,h:22,axis:'h'},
  {x:29.85*T,y:5.375*T+4,w:24,h:3.25*T-8,axis:'v'},
  {x:19.375*T+4,y:35.65*T,w:3.25*T-8,h:22,axis:'h'},
];
const COLORS=['#d9534f','#3d7ea6','#e0a21b','#2f9c4a','#f4efe0','#7a5a9a','#e8743b'];
const VEHICLE_SPECS={
  car:{length:20,width:10,pace:68,accel:48,brake:120},
  truck:{length:28,width:12,pace:56,accel:38,brake:105},
  bicycle:{length:15,width:6,pace:35,accel:38,brake:92},
  motorbike:{length:16,width:7,pace:79,accel:65,brake:135},
  cyclo:{length:20,width:10,pace:28,accel:34,brake:88},
};
const isLargeVehicleKind=kind=>kind==='car'||kind==='truck';
const FLEET=[
  ['car',0,.23],['motorbike',1,.82],['cyclo',2,.34],['car',3,.53],['bicycle',4,.58],
  ['truck',5,.34],['motorbike',6,.57],['bicycle',7,.27],['car',8,.44],
  ['bicycle',0,.48],['cyclo',3,.38],['motorbike',2,.57],['truck',1,.64],['car',6,.28],
];
const VEHICLES=[], PEDS=[];

function trafficRoute(tiles,pedestrian=false,smooth=true,includeDriveways=true){
  const points=tiles.map(([x,y])=>({x:x*T,y:y*T}));
  const corners=[points[0]];
  for(let i=1;i<points.length-1;i++){
    const a=points[i-1],b=points[i],c=points[i+1];
    if(!smooth){corners.push(b);continue}
    const before=Math.hypot(a.x-b.x,a.y-b.y),after=Math.hypot(c.x-b.x,c.y-b.y);
    const radius=Math.min(pedestrian?8:21,before/3,after/3);
    const from={x:b.x+(a.x-b.x)*radius/before,y:b.y+(a.y-b.y)*radius/before};
    const to={x:b.x+(c.x-b.x)*radius/after,y:b.y+(c.y-b.y)*radius/after};
    for(let step=0;step<=6;step++){
      const u=step/6,v=1-u;
      corners.push({
        x:v*v*from.x+2*u*v*b.x+u*u*to.x,
        y:v*v*from.y+2*u*v*b.y+u*u*to.y,
      });
    }
  }
  corners.push(points.at(-1));
  let length=0;
  const legs=[];
  corners.slice(1).forEach((b,i)=>{
    const a=corners[i], dx=b.x-a.x,dy=b.y-a.y, span=Math.hypot(dx,dy);
    if(!span)return;
    legs.push({x:a.x,y:a.y,dx:dx/span,dy:dy/span,start:length,end:length+span});
    length+=span;
  });
  const route={legs,length,zones:[]};
  const zoneList=pedestrian?[...CROSSINGS,...DRIVEWAY_CROSSINGS]:
    includeDriveways?TRAFFIC_ZONES:TRAFFIC_ZONES.filter(z=>!DRIVEWAY_CROSSINGS.includes(z));
  for(const zone of zoneList){
    // Keep the longest vehicle's nose outside a crossing while it waits.
    // Stage walkers before the sidewalk bend so they leave room for people exiting.
    let entry=null,reachedZone=false,exited=false;
    for(let distance=0;distance<route.length;distance+=3){
      const {x,y}=trafficPoint(route,distance);
      const inOuter=x>=zone.x-42&&x<=zone.x+zone.w+42&&y>=zone.y-42&&y<=zone.y+zone.h+42;
      const inInner=x>=zone.x-30&&x<=zone.x+zone.w+30&&y>=zone.y-30&&y<=zone.y+zone.h+30;
      if(entry===null){
        if(inOuter&&!exited){entry=distance;reachedZone=inInner}
        else if(!inOuter)exited=false;
      }else{
        reachedZone||=inInner;
        const pad=reachedZone&&!pedestrian?30:42;
        const inside=pad===30?inInner:inOuter;
        if(!inside){
          route.zones.push({zone,entry,exit:distance});
          entry=null;reachedZone=false;exited=inOuter;
        }
      }
    }
    if(entry!==null)route.zones.push({zone,entry,exit:route.length});
  }
  route.zones.sort((a,b)=>a.entry-b.entry);
  return route;
}

function trafficPoint(route,distance){
  const leg=route.legs.find(part=>distance<part.end)||route.legs.at(-1);
  const along=Math.min(distance,route.length)-leg.start;
  return {x:leg.x+leg.dx*along,y:leg.y+leg.dy*along,dx:leg.dx,dy:leg.dy};
}

function trafficRouteOnPublicRoad(route,allowServiceRoads=false){
  if(!route?.legs.length||!Number.isFinite(route.length))return false;
  for(let distance=0;distance<route.length;distance+=8){
    const {x,y}=trafficPoint(route,distance);
    if(!vehicleOnDriveSurface(x,y,0,allowServiceRoads))return false;
  }
  const {x,y}=trafficPoint(route,route.length);
  return vehicleOnDriveSurface(x,y,0,allowServiceRoads);
}

const PUBLIC_DRIVE_SURFACES=[...ROADS,...FREIGHT_ROADS];
const SERVICE_DRIVE_SURFACES=[...PUBLIC_DRIVE_SURFACES,...SHIPPER_DRIVEWAYS,DELIVERY_ACCESS];
function buildClassTrafficRoutes(offset){
  const xS=21-offset,xN=21+offset,y7W=7-offset,y7E=7+offset,y19W=19-offset,y19E=19+offset;
  return [
    [[xS,-2],[xS,GH+2]], [[xN,GH+2],[xN,-2]],
    [[-2,y19E],[GW+2,y19E]], [[GW+2,y19W],[-2,y19W]],
    [[GW+2,y7W],[xS,y7W],[xS,GH+2]],
    [[xS,-2],[xS,y7E],[GW+2,y7E]],
    [[xN,GH+2],[xN,y7E],[GW+2,y7E]],
    [[xS,-2],[xS,y19E],[GW+2,y19E]],
    [[GW+2,y19W],[xN,y19W],[xN,-2]],
  ].map(points=>trafficRoute(points,false,true,false));
}
const LARGE_TRAFFIC_ROUTES=buildClassTrafficRoutes(FOUR_LANE_LARGE_OFFSET);
const SMALL_TRAFFIC_ROUTES=buildClassTrafficRoutes(FOUR_LANE_SMALL_OFFSET);
const TRAFFIC_ROUTES=LARGE_TRAFFIC_ROUTES;
const ROAD_ONLY_LARGE_ROUTES=LARGE_TRAFFIC_ROUTES.filter(route=>trafficRouteOnPublicRoad(route));
const ROAD_ONLY_SMALL_ROUTES=SMALL_TRAFFIC_ROUTES.filter(route=>trafficRouteOnPublicRoad(route));
const ROAD_ONLY_TRAFFIC_ROUTES=ROAD_ONLY_LARGE_ROUTES;
const routesForVehicle=vehicle=>isLargeVehicleKind(vehicle.kind)?ROAD_ONLY_LARGE_ROUTES:ROAD_ONLY_SMALL_ROUTES;

// Keep the arrival and departure sides distinct even when two walkers turn around.
function sidewalkRoute(points){
  const segments=points.slice(1).map(([x,y],i)=>({dx:Math.sign(x-points[i][0]),dy:Math.sign(y-points[i][1])}));
  const side=6/T;
  const lane=points.map(([x,y],i)=>{
    const before=segments[i-1],after=segments[i];
    const dx=after?.dx||before?.dx||0,dy=after?.dy||before?.dy||0;
    return [x-dy*side,y+dx*side];
  });
  const path=trafficRoute(lane,true);
  const tiles=path.legs.map(leg=>[leg.x/T,leg.y/T]);
  const [x,y]=points.at(-1),{dx,dy}=segments.at(-1);
  for(let i=0;i<=12;i++){
    const angle=Math.PI*i/12;
    tiles.push([x+side*(dx*Math.sin(angle)-dy*Math.cos(angle)),y+side*(dy*Math.sin(angle)+dx*Math.cos(angle))]);
  }
  return {...trafficRoute(tiles,true,false),turnaroundAt:path.length};
}

const WALK_ROUTES = [
  [[19.25,10.75],[19.25,12.575],[22.81,12.575],[22.81,16.55]],
  [[24.5,17.19],[32.525,17.19],[32.525,20.81],[44.5,20.81]],
  [[44.5,17.19],[32.525,17.19],[32.525,20.81],[24.5,20.81]],
  [[25.8,5.05],[46,5.05]],
  [[24,8.81],[46,8.81]],
  [[4.5,20.81],[15.5,20.81]],
  [[54.9,21],[54.9,24.5],[55.9,24.5],[55.9,28.5]],
].map(points=>[sidewalkRoute(points),sidewalkRoute([...points].reverse())]);

function trafficPose(actor){
  const {x,y,dx,dy}=trafficActorPoint(actor,actor.at);
  actor.x=x;actor.y=y;actor.dx=dx;actor.dy=dy;
  if(actor.ped)actor.f=Math.abs(dx)>Math.abs(dy)?(dx>0?'r':'l'):(dy>0?'d':'u');
}

function initTraffic(){
  for(const [i,[kind,routeIndex,preferred]] of FLEET.entries()){
    const pool=isLargeVehicleKind(kind)?LARGE_TRAFFIC_ROUTES:SMALL_TRAFFIC_ROUTES;
    const route=pool[routeIndex],spec=VEHICLE_SPECS[kind];
    if(!route||!trafficRouteOnPublicRoad(route))continue;
    const spots=[preferred,.25,.46,.66,.83,.12].map(fraction=>fraction*route.length);
    const at=spots.find(distance=>{
      if(route.zones.some(zone=>distance>=zone.entry-32&&distance<=zone.exit+32))return false;
      const point=trafficPoint(route,distance);
      return VEHICLES.every(other=>Math.hypot(other.x-point.x,other.y-point.y)>spec.length+other.spec.length+30);
    });
    if(at===undefined)continue;
    const vehicle={kind,spec,route,at,pace:spec.pace+(i%3-1)*3,speed:0,travel:0,
      c:COLORS[i%COLORS.length],braking:false,turn:0,waitForPlayer:0,elevated:Boolean(route.elevated),
      model:kind==='truck'&&i%2?{bed:'flat'}:undefined};
    trafficPose(vehicle);VEHICLES.push(vehicle);
  }
  for(const [i,routes] of WALK_ROUTES.entries()){
    for(const [j,route] of routes.entries()){
      const ped={ped:true,routes,route,at:0,pace:29+(i+j)%4*4,speed:0,idle:.4+j,
        c:COLORS[(i+j+2)%COLORS.length],hat:j?'#3a3a5a':'#e6c75a',phase:i+j,walk:0,
        elevated:Boolean(route.elevated)};
      trafficPose(ped);PEDS.push(ped);
    }
  }
}

function nextTrafficZone(actor){
  return actor.route.zones.find(span=>actor.at<span.exit);
}

function trafficGap(actor,obstacles){
  let gap=Infinity;
  const passing=!actor.ped&&actor.overtake&&Math.abs(actor.overtake.lateral??actor.overtake.offset??0)>8;
  for(const other of obstacles){
    if(other===actor)continue;
    const x=other.x-actor.x,y=other.y-actor.y;
    const ahead=x*actor.dx+y*actor.dy, lateral=Math.abs(x*actor.dy-y*actor.dx);
    const sameKind=other.route&&Boolean(other.ped)===Boolean(actor.ped);
    if(sameKind&&actor.dx*other.dx+actor.dy*other.dy<.55)continue;
    const merging=!actor.ped&&other.overtake&&ahead>0&&other.at>=other.overtake.merge&&
      Math.sign((x*actor.dy-y*actor.dx)*(other.overtake.offset||0))>=0;
    const otherWidth=other.spec?other.spec.width:pedestrianFootprint.width;
    const side=merging?actor.spec.width+otherWidth+8:actor.ped?11:
      passing?actor.spec.width+otherWidth+2:actor.spec.width+(other.spec?other.spec.width-3:otherWidth+2);
    if(ahead<=0||lateral>=side)continue;
    const clearance=actor.ped?16:actor.spec.length+(other.spec?other.spec.length+9:14)+(merging?18:0);
    gap=Math.min(gap,Math.max(0,ahead-clearance));
  }
  return gap;
}

function moveTraffic(actor,limit,dt,acceleration,brake,obstacles=[]){
  const safeSpeed=Math.min(actor.pace,Math.sqrt(2*brake*limit));
  const next=Math.max(actor.speed-brake*dt,Math.min(actor.speed+acceleration*dt,safeSpeed));
  let step=Math.min(limit,actor.route.length-actor.at,next*dt);
  if(step>0){
    const nextPoint=trafficActorPoint(actor,actor.at+step);
    if((actor.roadMeeting&&!meetingPointClear(actor,nextPoint,actor.roadMeeting.meeting.room))||
      obstacles.some(other=>trafficMoveBlocked(actor,nextPoint,other)))step=0;
  }
  actor.braking=safeSpeed<actor.speed-2||safeSpeed<5;
  actor.speed=step/dt;
  actor.at+=step;
  if(actor.spec)actor.travel+=step;
  trafficPose(actor);
}

const pedestrianFootprint={length:5,width:5};
function trafficHalfSize(point,spec=pedestrianFootprint){
  const x=Math.abs(point.dx??1),y=Math.abs(point.dy??0);
  return {x:x*spec.length+y*spec.width,y:y*spec.length+x*spec.width};
}

function trafficOverlapDepth(point,spec=pedestrianFootprint,obstacle){
  const target=obstacle.spec||pedestrianFootprint;
  if(spec===pedestrianFootprint&&target===pedestrianFootprint){
    return 12-Math.hypot(obstacle.x-point.x,obstacle.y-point.y);
  }
  const a=trafficHalfSize(point,spec),b=trafficHalfSize(obstacle,target);
  const dx=obstacle.x-point.x,dy=obstacle.y-point.y;
  const box=Math.min(a.x+b.x+3-Math.abs(dx),a.y+b.y+3-Math.abs(dy));
  if(box<=0)return box;
  const ax=point.dx??1,ay=point.dy??0,bx=obstacle.dx??1,by=obstacle.dy??0;
  if((!ax||!ay)&&(!bx||!by))return box;
  const parallel=Math.abs(ax*bx+ay*by),cross=Math.abs(ax*by-ay*bx);
  return Math.min(box,
    spec.length+parallel*target.length+cross*target.width+3-Math.abs(dx*ax+dy*ay),
    spec.width+cross*target.length+parallel*target.width+3-Math.abs(-dx*ay+dy*ax),
    target.length+parallel*spec.length+cross*spec.width+3-Math.abs(dx*bx+dy*by),
    target.width+cross*spec.length+parallel*spec.width+3-Math.abs(-dx*by+dy*bx));
}
const trafficOverlaps=(point,spec,obstacle)=>trafficOverlapDepth(point,spec,obstacle)>0;

function trafficMoveBlocked(actor,point,other){
  if(!other||other===actor)return false;
  const depth=trafficOverlapDepth(point,actor.spec,other);
  return depth>0&&depth>=trafficOverlapDepth(actor,actor.spec,other)-1e-6;
}

function roadVehicles(){
  return [...VEHICLES,...rideRoadVehicles(),deliveryActors().vehicle].filter(Boolean);
}

function playerBlockedByVehicle(x,y,vehicles=roadVehicles()){
  const foot={x,y};
  return vehicles.some(vehicle=>trafficOverlaps(foot,pedestrianFootprint,vehicle));
}

function serviceVehicleClear(point,spec){
  const delivery=deliveryActors();
  return ![C,...PEDS,...VEHICLES,...rideRoadVehicles(),personalRide,delivery.vehicle,delivery.courier,farmhandPose(),farmhandPose('planter')].some(other=>
    other&&other!==point&&trafficOverlaps(point,spec,other));
}

function trafficClearDistance(actor,obstacles){
  const horizon=Math.min(actor.route.length-actor.at,Math.max(12,actor.speed*actor.speed/180+9));
  const nearby=obstacles.filter(other=>other&&other!==actor&&
    Math.abs(actor.x-other.x)<horizon+65&&Math.abs(actor.y-other.y)<horizon+65);
  if(!nearby.length)return Infinity;
  for(let distance=Math.min(2,horizon),previous=0;distance>0;){
    const point=trafficActorPoint(actor,actor.at+distance);
    if(nearby.some(other=>trafficMoveBlocked(actor,point,other)))return previous;
    if(distance===horizon)break;
    previous=distance;distance=Math.min(horizon,distance+2);
  }
  return Infinity;
}

function vehicleOnDriveSurface(x,y,pad=4,allowServiceRoads=false){
  if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  if(x>1*T&&x<19*T&&y>T&&y<17*T)return false;
  if(x<0||y<0||x>GW*T||y>GH*T)return true;
  const surfaces=allowServiceRoads?SERVICE_DRIVE_SURFACES:PUBLIC_DRIVE_SURFACES;
  return surfaces.some(r=>x-pad>=r.x&&x+pad<=r.x+r.w&&y-pad>=r.y&&y+pad<=r.y+r.h);
}

function routeQueueCost(route,at,spec,nearby){
  let cost=0;
  const end=Math.min(route.length,at+9*T);
  for(let along=at+14;along<=end;along+=14){
    const point=trafficPoint(route,along);
    if(nearby.some(other=>trafficOverlaps(point,spec,other)))cost+=1-(along-at)/(12*T);
  }
  return cost;
}

function chooseOpenTrafficRoute(actor,obstacles){
  if(actor.overtake||actor.speed>actor.pace*.6||t<(actor.checkRouteAt||0)||nearRoadBridge(actor.x,actor.y))return;
  actor.checkRouteAt=t+.6;
  const span=nextTrafficZone(actor);
  if(!span||span.entry<actor.at-.01||span.entry-actor.at>8*T)return;
  const nearby=obstacles.filter(other=>other&&other!==actor&&(other.speed||0)<12&&Math.hypot(other.x-actor.x,other.y-actor.y)<10*T);
  if(!nearby.length)return;
  let best=routeQueueCost(actor.route,actor.at,actor.spec,nearby);
  if(best<1)return;
  for(const route of routesForVehicle(actor)){
    if(route===actor.route)continue;
    for(const leg of route.legs){
      if(leg.dx!==actor.dx||leg.dy!==actor.dy)continue;
      const x=actor.x-leg.x,y=actor.y-leg.y,along=x*leg.dx+y*leg.dy;
      if(Math.abs(x*leg.dy-y*leg.dx)>1e-5||along<0||along>=leg.end-leg.start)continue;
      const at=leg.start+along;
      if(route.zones.some(s=>at>s.entry+.01&&at<s.exit))continue;
      const cost=routeQueueCost(route,at,actor.spec,nearby);
      if(cost+1>=best)continue;
      actor.route=route;actor.at=at;actor.checkRouteAt=t+4;best=cost;
    }
  }
}

const pedOnRoad=ped=>PED_CROSSING_SURFACES.some(r=>pointInRect(ped,r,0))||
  ROADS.some(r=>ped.x>r.x+4&&ped.x<r.x+r.w-4&&ped.y>r.y+4&&ped.y<r.y+r.h-4);

function updateTraffic(dt){
  if(dt<=0)return;
  const delivery=deliveryActors(),serviceVehicles=[...rideRoadVehicles(),delivery.vehicle].filter(Boolean);
  const onFoot=!scene&&!boating&&!taxiTrip?.passenger&&!personalRide;
  const people=onFoot?[P,C]:[C];
  const movingVehicles=[...VEHICLES,...serviceVehicles.filter(actor=>!actor.parked)];
  const roadObstacles=[...VEHICLES,...serviceVehicles,...(personalRide?[personalRide]:[])];
  const roadPeds=PEDS.filter(pedOnRoad);
  const sidewalkObstacles=[...people,...PEDS,delivery.courier].filter(Boolean);
  const fullPedObstacles=[...sidewalkObstacles,...roadObstacles];
  const obstacles=[...people,...roadPeds,...roadObstacles,delivery.courier].filter(Boolean);
  updateTrafficControl([...movingVehicles,...PEDS],obstacles,dt);
  planRoadMeetings(serviceVehicles.filter(actor=>!actor.parked),obstacles);
  for(const ped of PEDS){
    ped.idle=Math.max(0,ped.idle-dt);
    if(!ped.idle){
      const pedObs=pedOnRoad(ped)?fullPedObstacles:sidewalkObstacles;
      const permission=reservationGap(ped);
      let space=trafficClearDistance(ped,pedObs);
      if(space<10&&permission>8&&trySidewalkDetour(ped,pedObs))space=trafficClearDistance(ped,pedObs);
      if(!stepSidewalkDetour(ped,dt,pedObs))moveTraffic(ped,Math.min(permission,space),dt,95,110,pedObs);
      if(ped.detour&&ped.at>=ped.detour.end)ped.detour=null;
      if(ped.at>=ped.route.length){
        ped.route=ped.routes.find(route=>route!==ped.route);
        ped.elevated=Boolean(ped.route.elevated);
        ped.at=0;ped.speed=0;ped.idle=1+(ped.phase%3)*.6;
        trafficPose(ped);
      }
    }
    ped.walk=ped.speed/ped.pace;
  }
  for(const vehicle of VEHICLES){
    if(vehicle.at>=vehicle.route.length){
      const pool=routesForVehicle(vehicle);
      const route=pool[Math.floor(Math.random()*pool.length)];
      if(!route)continue;
      const point=trafficPoint(route,0);
      if(VEHICLES.some(other=>other!==vehicle&&Math.hypot(other.x-point.x,other.y-point.y)<vehicle.spec.length+other.spec.length+30)||
        roadObstacles.some(other=>trafficOverlaps(point,vehicle.spec,other)))continue;
      vehicle.route=route;vehicle.elevated=Boolean(route.elevated);vehicle.at=0;vehicle.speed=0;vehicle.overtake=null;vehicle.jamTime=0;trafficPose(vehicle);
    }
    chooseOpenTrafficRoute(vehicle,obstacles);
    updateOvertake(vehicle,obstacles,dt);
    stepOvertakePullout(vehicle,obstacles,dt);
    const gap=trafficGap(vehicle,obstacles);
    const limit=Math.min(gap,reservationGap(vehicle),trafficClearDistance(vehicle,obstacles));
    moveTraffic(vehicle,limit,dt,vehicle.spec.accel,vehicle.spec.brake,obstacles);
    finishOvertakeStep(vehicle,obstacles);
    if(!scene&&vehicle.speed<2&&trafficGap(vehicle,[P])<2){
      if(vehicle.waitForPlayer<2.5&&vehicle.waitForPlayer+dt>=2.5){
        sfx(vehicle.kind==='bicycle'||vehicle.kind==='cyclo'?'bell':'honk');
      }
      vehicle.waitForPlayer+=dt;
    }else vehicle.waitForPlayer=0;
    if(!vehicle.overtake){
      const ahead=trafficPoint(vehicle.route,vehicle.at+39);
      const direction=vehicle.dx*ahead.dy-vehicle.dy*ahead.dx;
      vehicle.turn=Math.abs(direction)>.25?Math.sign(direction):0;
    }
  }
  const workers=[farmhandPose(),farmhandPose('planter')];
  for(const service of serviceVehicles){
    if(!service||service.parked)continue;
    const blockers=service===taxiTrip?obstacles.filter(other=>other!==P):obstacles;
    const nearby=[...blockers,delivery.courier,...workers];
    updateOvertake(service,nearby,dt);
    stepOvertakePullout(service,nearby,dt);
    const limit=Math.min(reservationGap(service),trafficClearDistance(service,nearby));
    if(!stepRoadMeeting(service,serviceVehicles,nearby,dt)){
      moveTraffic(service,limit,dt,service.spec.accel,service.spec.brake,nearby);
    }
    finishOvertakeStep(service,nearby);
    replanServiceRoad(service,[...blockers,delivery.courier],dt);
    if(service.shipment)recordShipmentRoad(service);
  }
}
