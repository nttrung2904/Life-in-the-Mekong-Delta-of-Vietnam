const CROSSINGS = [
  {...tileRect(20,12.25,2,.65), axis:'v', crossing:true},
  {...tileRect(32.2,18,.65,2), axis:'h', crossing:true},
];
const TRAFFIC_ZONES = [tileRect(20,6,2,2),tileRect(20,18,2,2),...CROSSINGS,...COURIER_TURNAROUNDS];
const ROAD_MARKED_CROSSINGS=[
  {x:22*T+8,y:6*T+4,w:2*T-16,h:2*T-8,axis:'v'},
  {x:22*T+8,y:18*T+4,w:2*T-16,h:2*T-8,axis:'v'},
  {x:20*T+4,y:8*T+8,w:2*T-8,h:2*T-16,axis:'h'},
  {x:20*T+4,y:18*T+8,w:2*T-8,h:2*T-16,axis:'h'},
  {x:20*T+5,y:33.25*T,w:2*T-10,h:1.5*T,axis:'v'},
];
const COLORS=['#d9534f','#3d7ea6','#e0a21b','#2f9c4a','#f4efe0','#7a5a9a','#e8743b'];
const VEHICLE_SPECS={
  car:{length:20,width:10,pace:68,accel:48,brake:120},
  bicycle:{length:15,width:6,pace:35,accel:38,brake:92},
  motorbike:{length:16,width:7,pace:79,accel:65,brake:135},
  cyclo:{length:20,width:10,pace:28,accel:34,brake:88},
};
const FLEET=[
  ['car',0,.23],['motorbike',1,.82],['cyclo',2,.34],['car',3,.53],['bicycle',4,.58],
  ['car',5,.34],['motorbike',6,.57],['bicycle',7,.27],['car',8,.44],
  ['bicycle',0,.48],['cyclo',3,.38],['motorbike',2,.57],
];
const VEHICLES=[], PEDS=[];

function trafficRoute(tiles,pedestrian=false,smooth=true){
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
  const legs=corners.slice(1).map((b,i)=>{
    const a=corners[i], dx=b.x-a.x,dy=b.y-a.y, span=Math.hypot(dx,dy);
    const leg={x:a.x,y:a.y,dx:dx/span,dy:dy/span,start:length,end:length+span};
    length+=span;
    return leg;
  });
  const route={legs,length,zones:[]};
  for(const zone of pedestrian?CROSSINGS:TRAFFIC_ZONES){
    const pad=pedestrian?6:24;
    let entry=null;
    for(let distance=0;distance<route.length;distance+=3){
      const {x,y}=trafficPoint(route,distance);
      const inside=x>=zone.x-pad&&x<=zone.x+zone.w+pad&&y>=zone.y-pad&&y<=zone.y+zone.h+pad;
      if(inside)entry??=distance;
      else if(entry!==null){
        route.zones.push({zone,entry,exit:distance});
        entry=null;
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

const TRAFFIC_ROUTES = [
  [[20.5,-2],[20.5,GH+2]], [[21.5,GH+2],[21.5,-2]],
  [[-2,19.5],[GW+2,19.5]], [[GW+2,18.5],[-2,18.5]],
  [[GW+2,6.5],[21.5,6.5],[21.5,-2]], [[GW+2,6.5],[20.5,6.5],[20.5,GH+2]],
  [[21.5,GH+2],[21.5,7.5],[GW+2,7.5]],
  [[20.5,-2],[20.5,19.5],[GW+2,19.5]],
  [[GW+2,18.5],[21.5,18.5],[21.5,-2]],
].map(points=>trafficRoute(points));

const WALK_ROUTES = [
  [[19.55,11.94],[19.55,12.575],[22.55,12.575],[22.55,16.55]],
  [[24.5,17.5],[32.525,17.5],[32.525,20.5],[44.5,20.5]],
  [[44.5,17.5],[32.525,17.5],[32.525,20.5],[24.5,20.5]],
  [[25.8,5.5],[46,5.5]],
  [[24,8.5],[46,8.5]],
  [[4.5,20.55],[15.5,20.55]],
  [[54.9,21],[54.9,24.5],[57.8,24.5],[57.8,28.5]],
].map(points=>[trafficRoute(points,true),trafficRoute([...points].reverse(),true)]);

function trafficPose(actor){
  const {x,y,dx,dy}=trafficActorPoint(actor,actor.at);
  actor.x=x;actor.y=y;actor.dx=dx;actor.dy=dy;
  if(actor.ped)actor.f=Math.abs(dx)>Math.abs(dy)?(dx>0?'r':'l'):(dy>0?'d':'u');
}

function initTraffic(){
  for(const [i,[kind,routeIndex,preferred]] of FLEET.entries()){
    const route=TRAFFIC_ROUTES[routeIndex],spec=VEHICLE_SPECS[kind];
    const spots=[preferred,.25,.46,.66,.83,.12].map(fraction=>fraction*route.length);
    const at=spots.find(distance=>{
      if(route.zones.some(zone=>distance>=zone.entry-32&&distance<=zone.exit+32))return false;
      const point=trafficPoint(route,distance);
      return VEHICLES.every(other=>Math.hypot(other.x-point.x,other.y-point.y)>spec.length+other.spec.length+30);
    });
    if(at===undefined)continue;
    const vehicle={kind,spec,route,at,pace:spec.pace+(i%3-1)*3,speed:0,travel:0,
      c:COLORS[i%COLORS.length],braking:false,turn:0,waitForPlayer:0};
    trafficPose(vehicle);VEHICLES.push(vehicle);
  }
  for(const [i,routes] of WALK_ROUTES.entries()){
    for(const [j,route] of routes.entries()){
      const ped={ped:true,routes,route,at:0,pace:29+(i+j)%4*4,speed:0,idle:.4+j,
        c:COLORS[(i+j+2)%COLORS.length],hat:j?'#3a3a5a':'#e6c75a',phase:i+j,walk:0};
      trafficPose(ped);PEDS.push(ped);
    }
  }
}

function nextTrafficZone(actor){
  return actor.route.zones.find(span=>actor.at<span.exit);
}

function trafficGap(actor,obstacles){
  let gap=Infinity;
  for(const other of obstacles){
    if(other===actor)continue;
    const x=other.x-actor.x,y=other.y-actor.y;
    const ahead=x*actor.dx+y*actor.dy, lateral=Math.abs(x*actor.dy-y*actor.dx);
    const sameKind=other.route&&Boolean(other.ped)===Boolean(actor.ped);
    if(sameKind&&actor.dx*other.dx+actor.dy*other.dy<.55)continue;
    const side=actor.ped?11:actor.spec.width+(other.spec?other.spec.width-3:9);
    if(ahead<=0||lateral>=side)continue;
    const clearance=actor.ped?16:actor.spec.length+(other.spec?other.spec.length+9:14);
    gap=Math.min(gap,Math.max(0,ahead-clearance));
  }
  return gap;
}

function reservationGap(actor,gap,waitingPeds){
  const span=nextTrafficZone(actor);
  if(!span||span.zone.owner===actor)return Infinity;
  const distance=Math.max(0,span.entry-actor.at);
  if(distance<=15&&gap>distance+3&&!span.zone.owner&&(actor.ped||!waitingPeds.has(span.zone))){
    span.zone.owner=actor;
    span.zone.reservation=span;
    return Infinity;
  }
  return distance;
}

function moveTraffic(actor,limit,dt,acceleration,brake){
  const safeSpeed=Math.min(actor.pace,Math.sqrt(2*brake*limit));
  const next=Math.max(actor.speed-brake*dt,Math.min(actor.speed+acceleration*dt,safeSpeed));
  const step=Math.min(limit,actor.route.length-actor.at,next*dt);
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

function trafficOverlaps(point,spec,obstacle){
  const a=trafficHalfSize(point,spec),b=trafficHalfSize(obstacle,obstacle.spec);
  return Math.abs(point.x-obstacle.x)<a.x+b.x+3&&Math.abs(point.y-obstacle.y)<a.y+b.y+3;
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
  return ![C,...PEDS,...VEHICLES,...rideRoadVehicles(),delivery.vehicle,delivery.courier,farmhandPose(),farmhandPose('planter')].some(other=>
    other&&other!==point&&trafficOverlaps(point,spec,other));
}

function trafficClearDistance(actor,obstacles){
  const horizon=Math.min(actor.route.length-actor.at,Math.max(12,actor.speed*actor.speed/180+9));
  const nearby=obstacles.filter(other=>other&&other!==actor&&
    Math.abs(actor.x-other.x)<horizon+65&&Math.abs(actor.y-other.y)<horizon+65);
  if(!nearby.length)return Infinity;
  for(let distance=Math.min(2,horizon),previous=0;distance>0;){
    const point=trafficActorPoint(actor,actor.at+distance);
    if(nearby.some(other=>trafficOverlaps(point,actor.spec,other)))return previous;
    if(distance===horizon)break;
    previous=distance;distance=Math.min(horizon,distance+2);
  }
  return Infinity;
}

function updateTraffic(dt){
  if(dt<=0)return;
  const delivery=deliveryActors(),serviceVehicles=[...rideRoadVehicles(),delivery.vehicle].filter(Boolean);
  for(const zone of TRAFFIC_ZONES){
    const owner=zone.owner;
    if(!owner)continue;
    const inTraffic=VEHICLES.includes(owner)||PEDS.includes(owner)||serviceVehicles.includes(owner);
    if(!inTraffic||nextTrafficZone(owner)!==zone.reservation)zone.owner=null;
  }
  const onFoot=!scene&&!boating&&!taxiTrip?.passenger;
  const people=onFoot?[P,C]:[C];
  const roadObstacles=onFoot?[...serviceVehicles,P]:serviceVehicles;
  const waitingPeds=new Set();
  for(const ped of PEDS){
    ped.idle=Math.max(0,ped.idle-dt);
    if(!ped.idle){
      const gap=trafficGap(ped,[...people,...PEDS]);
      const stop=reservationGap(ped,gap,waitingPeds);
      moveTraffic(ped,Math.min(gap,stop,trafficClearDistance(ped,serviceVehicles)),dt,95,110);
      if(ped.at>=ped.route.length){
        ped.route=ped.routes.find(route=>route!==ped.route);
        ped.at=0;ped.speed=0;ped.idle=1+(ped.phase%3)*.6;
        trafficPose(ped);
      }
    }
    ped.walk=ped.speed/ped.pace;
    const span=nextTrafficZone(ped);
    if(!ped.idle&&span&&span.entry-ped.at<=15)waitingPeds.add(span.zone);
  }
  const obstacles=[...people,...PEDS,...VEHICLES,...serviceVehicles];
  for(const vehicle of VEHICLES){
    if(vehicle.at>=vehicle.route.length){
      const route=TRAFFIC_ROUTES[Math.floor(Math.random()*TRAFFIC_ROUTES.length)];
      const point=trafficPoint(route,0);
      if(VEHICLES.some(other=>other!==vehicle&&Math.hypot(other.x-point.x,other.y-point.y)<vehicle.spec.length+other.spec.length+30)||
        roadObstacles.some(other=>trafficOverlaps(point,vehicle.spec,other)))continue;
      vehicle.route=route;vehicle.at=0;vehicle.speed=0;trafficPose(vehicle);
    }
    const gap=trafficGap(vehicle,obstacles);
    const stop=reservationGap(vehicle,gap,waitingPeds);
    moveTraffic(vehicle,Math.min(gap,stop,trafficClearDistance(vehicle,roadObstacles)),dt,vehicle.spec.accel,vehicle.spec.brake);
    if(!scene&&vehicle.speed<2&&trafficGap(vehicle,[P])<2){
      if(vehicle.waitForPlayer<2.5&&vehicle.waitForPlayer+dt>=2.5){
        sfx(vehicle.kind==='bicycle'||vehicle.kind==='cyclo'?'bell':'honk');
      }
      vehicle.waitForPlayer+=dt;
    }else vehicle.waitForPlayer=0;
    const ahead=trafficPoint(vehicle.route,vehicle.at+39);
    const direction=vehicle.dx*ahead.dy-vehicle.dy*ahead.dx;
    vehicle.turn=Math.abs(direction)>.25?Math.sign(direction):0;
  }
  const workers=[farmhandPose(),farmhandPose('planter')];
  for(const service of serviceVehicles){
    if(!service||service.parked)continue;
    const blockers=service===taxiTrip?obstacles.filter(other=>other!==P):obstacles;
    const nearby=[...blockers,delivery.courier,...workers];
    updateOvertake(service,nearby,dt);
    const gap=trafficClearDistance(service,nearby);
    const stop=reservationGap(service,gap,waitingPeds);
    moveTraffic(service,Math.min(gap,stop),dt,service.spec.accel,service.spec.brake);
    finishOvertakeStep(service);
    replanServiceRoad(service,[...blockers,delivery.courier],dt);
    if(service.shipment)recordShipmentRoad(service);
  }
}
