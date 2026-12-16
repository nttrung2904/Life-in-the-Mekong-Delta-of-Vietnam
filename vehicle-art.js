function vehicleOval(x,y,rx,ry,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
}

function vehicleStroke(points,color,width){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.stroke();
}

function vehicleBox(x,y,w,h,color,r=1){
  ctx.fillStyle=color;rr(x,y,w,h,r);
}

function elevatedVehiclePart(vehicle,height,paint){
  // A vertical face always rises toward the top of the screen, including on turns.
  ctx.save();ctx.translate(-vehicle.dy*height,-vehicle.dx*height);paint();ctx.restore();
}

function drawVehicleShadow(vehicle){
  ctx.save();ctx.translate(vehicle.x+1.7,vehicle.y+2.6);ctx.rotate(Math.atan2(vehicle.dy,vehicle.dx));
  vehicleOval(0,0,vehicle.spec.length+1,vehicle.spec.width,'#20261e46');
  ctx.restore();
}

function paintCarTires(rear,front,track){
  for(const x of [rear,front])for(const y of [-track,track]){
    vehicleBox(x-4,y-2.1,8,4.2,'#252b2d',1.8);
    vehicleBox(x-2.7,y-1.1,5.4,.7,'#4b5150',.35);
  }
}

function paintVehicleLights(vehicle,rear,front,track){
  const headlight=LI>.12?'#fff3bb':'#e6e7d4';
  const taillight=vehicle.braking?'#ff7560':'#b74b46';
  for(const side of [-1,1]){
    const y=track*side;
    vehicleBox(front-1,y-1.45,2.8,2.9,headlight,.8);
    vehicleBox(rear-1.3,y-1.35,2.5,2.7,taillight,.65);
    if(vehicle.turn===side&&Math.floor(t*5)%2===0){
      vehicleBox(front-1,y-1.1,2.5,2.2,'#ffc358',.65);
      vehicleBox(rear-1,y-1.1,2.3,2.2,'#ffc358',.65);
    }
  }
}

function paintCar(car){
  paintCarTires(-11.8,11.8,8.3);
  vehicleBox(-19.8,-8.5,39.6,17,'#303536',5);
  elevatedVehiclePart(car,2,()=>{
    vehicleBox(-19.6,-8.3,39.2,16.6,car.c,5);
    const shell=ctx.createLinearGradient(0,-8,0,8);
    shell.addColorStop(0,'#fff1cc55');shell.addColorStop(.5,'#fff5e509');shell.addColorStop(1,'#21313258');
    vehicleBox(-19.4,-8.1,38.8,16.2,shell,5);
    vehicleBox(-21.1,-3.5,2.2,7,'#4d534c',.8);
    vehicleBox(18.6,-3.4,2,6.8,'#3b4749',.8);
    paintVehicleLights(car,-18,17.3,5.8);
    vehicleStroke([[-11.9,-7.2],[-11.9,7.2]],'#493c344c',.6);
    vehicleStroke([[9.5,-7.1],[11.2,-5.6],[11.2,5.6],[9.5,7.1]],'#483d3963',.7);
    for(const y of [-8.6,8.6])vehicleBox(4,y-1,3.4,2,car.c,1);
  });
  elevatedVehiclePart(car,4.5,()=>{
    const glass=ctx.createLinearGradient(0,-6,0,6);
    glass.addColorStop(0,'#a9c7ca');glass.addColorStop(.43,'#557c8a');glass.addColorStop(1,'#374e5d');
    vehicleBox(-11.4,-6.25,20.8,12.5,'#304449',3.2);
    vehicleBox(-10.8,-5.75,19.6,11.5,glass,2.5);
    vehicleStroke([[4.8,-4.7],[7.8,-2.2]],'#e4f3e790',.85);
    vehicleStroke([[-9.8,2],[-8.3,4.65]],'#c0d9da8c',.65);
    vehicleBox(-6.7,-4.7,10.6,9.4,car.c,1.8);
    vehicleBox(-5.8,-4.2,8.6,1.1,'#fff3cd75',.55);
    vehicleStroke([[-4,4.6],[-4,6]],'#343f3f',.8);
    vehicleStroke([[-4,-4.6],[-4,-6]],'#343f3f',.8);
  });
}

function paintCycleTire(vehicle,x,y,radius,width,spokes=false){
  const side=Math.abs(vehicle.dx);
  vehicleBox(x-radius,y-width/2,2*radius,width,'#212827',width/2);
  elevatedVehiclePart(vehicle,1.8,()=>{
    const depth=width*.5+side*1.8;
    vehicleOval(x,y,radius,depth,'#262d2c');
    if(spokes&&side>.32){
      vehicleOval(x,y,radius-1,depth-.55,'#a7a59b');
      vehicleOval(x,y,radius-1.6,depth-.9,'#4a524e');
      const phase=(vehicle.travel||0)/radius;
      for(let i=0;i<3;i++){
        const angle=phase+i*Math.PI/3;
        const dx=Math.cos(angle)*(radius-1.3),dy=Math.sin(angle)*(depth-.75);
        vehicleStroke([[x-dx,y-dy],[x+dx,y+dy]],'#bab8a8',.5);
      }
    }else vehicleBox(x-radius+1.5,y-.3,2*radius-3,.6,'#6d7570',.3);
  });
}

function paintCycleRider(vehicle,{seat,grip,color,helmet,pedals=false}){
  const phase=(vehicle.travel||0)*.22;
  elevatedVehiclePart(vehicle,4,()=>{
    for(const side of [-1,1]){
      const pedal=pedals?seat+Math.cos(phase)*side*2.5:seat+1;
      vehicleStroke([[seat,side*1.8],[seat+3.2,side*3.7],[pedal,side*4]],'#3b4142',1.6);
      vehicleBox(pedal-1.4,side*4-.6,2.8,1.2,'#42413a',.5);
    }
  });
  elevatedVehiclePart(vehicle,6,()=>{
    for(const side of [-1,1]){
      vehicleStroke([[seat+1,side*2.4],[(seat+grip)/2,side*4.1],[grip,side*3.5]],color,2);
      vehicleOval(grip,side*3.5,.9,.8,'#e0ad87');
    }
    vehicleOval(seat+1,0,4.2,3.6,'#333b39');
    vehicleOval(seat+1.4,0,3.8,3.25,color);
    vehicleStroke([[seat-.9,-2.4],[seat+1.7,-2.8]],'#fff5d95c',.85);
  });
  elevatedVehiclePart(vehicle,8,()=>{
    vehicleOval(seat+3.65,0,3.1,2.75,'#4b473e');
    vehicleOval(seat+3.65,-.25,2.8,2.5,helmet);
    vehicleBox(seat+5.5,-1.65,1.2,3.3,'#47565b',.6);
    vehicleOval(seat+2.8,-1,1.1,.55,'#fff5df75');
  });
}

function paintBicycle(bike){
  paintCycleTire(bike,-10.2,0,5.1,1.5,true);paintCycleTire(bike,10.2,0,5.1,1.5,true);
  elevatedVehiclePart(bike,2,()=>{
    vehicleStroke([[-10.2,0],[-2.5,0],[8,0],[10.2,0]],'#b6bbb2',1.35);
    vehicleStroke([[-9.8,0],[-5.2,0],[-1,0],[6.8,0]],bike.c,1.8);
    vehicleBox(-6.5,-1.45,4.6,2.9,'#454740',1.2);
    vehicleStroke([[6.8,-3.8],[7,0],[6.8,3.8]],'#dadbc7',1);
    vehicleBox(-14,-.7,1.8,1.4,'#c86754',.55);
  });
  paintCycleRider(bike,{seat:-4.5,grip:7,color:'#ca9657',helmet:'#9eaf9a',pedals:true});
}

function paintMotorbike(moto){
  paintCycleTire(moto,-10.8,0,5.4,2.8);paintCycleTire(moto,10.8,0,5.3,2.6);
  elevatedVehiclePart(moto,2.5,()=>{
    vehicleBox(-13,-2.5,25,5,'#374244',2.2);
    vehicleBox(-10,-3.25,17.5,6.5,moto.c,2.8);
    vehicleBox(3.6,-3.1,7,6.2,moto.c,2.2);
    vehicleBox(9,-1.8,4.5,3.6,'#37464a',1.6);
    vehicleBox(11.75,-1.35,2.6,2.7,LI>.12?'#fff1a8':'#f5edcb',.9);
    vehicleBox(-13.6,-1.6,2.9,3.2,moto.braking?'#ff7561':'#aa4b43',.65);
    vehicleBox(-8,-2,8,4,'#303735',1.4);
    vehicleBox(-7,-1.6,6.9,.7,'#7b8580',.35);
    vehicleStroke([[6,-3.9],[8,0],[6,3.9]],'#abaeaa',1.15);
    vehicleBox(-10.5,2.7,5.7,1.3,'#b5b6ac',.55);
  });
  if(moto.delivery)elevatedVehiclePart(moto,4,()=>{
    vehicleBox(-14.3,-4.1,6.6,8.2,'#755439',1.2);
    vehicleBox(-13.8,-3.6,5.7,7.2,'#c99353',.9);
    vehicleBox(-12.35,-3.6,1.6,7.2,'#ead59c',.5);
  });
  if(moto.passenger){
    elevatedVehiclePart(moto,4,()=>{
      for(const y of [-3.65,3.65])vehicleStroke([[-11,y*.46],[-7,y],[-8.4,y]],'#53483d',1.6);
    });
    elevatedVehiclePart(moto,6,()=>{
      vehicleOval(-10.4,0,3.65,3.25,wornItem('shirt').color);
      vehicleStroke([[-11.5,-2.55],[-7.5,-3]],'#73a095',1.15);
    });
    elevatedVehiclePart(moto,8,()=>{
      vehicleOval(-9.45,0,3.45,3.15,'#805b3b');
      vehicleOval(-9.55,-.3,3.25,2.85,wornItem('hat').color);
      vehicleOval(-9.4,-.35,2.1,1.7,S.services.hat==='straw'?'#ad8550':'#ffffff38');
    });
  }
  if(!moto.parked){
    const shipper=moto.delivery||moto.courierId||moto.passenger;
    paintCycleRider(moto,{seat:-4,grip:6.2,color:shipper?'#bf7d4a':'#718195',helmet:shipper?'#57827a':'#e7ddd0'});
  }
}

function paintCyclo(cyclo){
  paintCycleTire(cyclo,-12,0,5.5,1.9,true);
  for(const y of [-7.8,7.8])paintCycleTire(cyclo,10,y,5.4,2.1,true);
  elevatedVehiclePart(cyclo,2,()=>{
    vehicleStroke([[-12,0],[10,0],[10,-8],[10,8]],'#454e4c',1.9);
    vehicleBox(1,-6.1,17.5,12.2,'#65543d',2.6);
    vehicleBox(1.6,-5.35,16.35,10.7,'#a3825a',2);
    vehicleBox(11,-4.4,6.1,8.8,'#aa895f',1.3);
    for(const x of [12.7,14.3,15.9])vehicleStroke([[x,-3.9],[x,3.9]],'#725c45',.65);
  });
  elevatedVehiclePart(cyclo,4.5,()=>{
    vehicleBox(1,-5.8,4.7,11.6,'#325a52',1.2);
    vehicleBox(3.5,-4.7,6.9,9.4,'#529280',1.4);
    vehicleBox(4.3,-4,5.2,.8,'#add8b985',.4);
    for(const y of [-6.5,6.5])vehicleStroke([[3.6,y],[12.5,y]],'#c8c0a6',1.05);
  });
  paintCycleRider(cyclo,{seat:-8,grip:-.1,color:'#98697d',helmet:'#ddba77',pedals:true});
}

function paintDeliveryTruck(truck){
  ctx.scale(truck.spec.length/27,truck.spec.width/11);
  paintCarTires(-17,16,9.6);
  vehicleBox(-27,-9.7,53,19.4,'#3f443e',3.5);
  elevatedVehiclePart(truck,2.2,()=>{
    vehicleBox(7,-9.2,19,18.4,truck.c,3.5);
    paintVehicleLights(truck,-26,24,7);
    vehicleBox(25,-3.2,2.3,6.4,'#6b7575',.6);
    vehicleBox(-27,-9.6,34,19.2,'#a99777',2.1);
  });
  elevatedVehiclePart(truck,4.5,()=>{
    vehicleBox(7,-8.25,16.6,16.5,truck.c,3);
    vehicleBox(17,-7.1,5.4,14.2,'#4e6c7b',1.6);
    vehicleStroke([[19.4,-6],[21,-2]],'#b8ddd8ab',.9);
    vehicleBox(9.4,-6.9,5.4,1,'#ffd5a5ac',.5);
    for(const y of [-9.4,9.4])vehicleBox(16,y-1.2,3.7,2.4,'#434945',.7);
  });
  elevatedVehiclePart(truck,truck.model?.bed==='flat'?4:10.5,()=>{
    if(truck.model?.bed==='flat'){
      vehicleBox(-27,-9.6,33.5,19.2,'#6b736a',2);
      vehicleBox(-25.2,-7.4,29.5,14.8,'#a58a62',1.4);
      for(const y of [-7.8,7.8])vehicleStroke([[-25,y],[5,y]],'#d6b584',1.8);
      return;
    }
    const roof=ctx.createLinearGradient(0,-10,0,10);
    roof.addColorStop(0,'#f8efd6');roof.addColorStop(1,'#c9b895');
    vehicleBox(-27,-10,34.4,20,'#a8987d',2.4);
    vehicleBox(-26.3,-9.35,33,18.7,roof,1.9);
    for(const y of [-6.65,6.65])vehicleStroke([[-24.8,y],[5.3,y]],'#a6987c85',.75);
    vehicleBox(-15.5,-5.25,11,10.5,'#bc8a59',1);
    vehicleBox(-14.7,-4.55,9.4,9.1,'#eac28b',.75);
    vehicleBox(-11.1,-4.55,2,9.1,'#f8e1ae',.45);
  });
}

const VEHICLE_PAINTERS={car:paintCar,bicycle:paintBicycle,motorbike:paintMotorbike,cyclo:paintCyclo,truck:paintDeliveryTruck};

function drawVehicle(vehicle){
  drawVehicleShadow(vehicle);
  ctx.save();ctx.translate(vehicle.x,vehicle.y);ctx.rotate(Math.atan2(vehicle.dy,vehicle.dx));
  ctx.lineCap='round';ctx.lineJoin='round';
  if(vehicle.personal&&vehicle.kind==='car')ctx.scale(vehicle.spec.length/VEHICLE_SPECS.car.length,1);
  VEHICLE_PAINTERS[vehicle.kind](vehicle);
  if(vehicle.personal){
    const state=S.garage.owned[vehicle.model.id];
    if(state.clean<82){
      ctx.globalAlpha=(100-state.clean)/145;
      for(const x of [-10,-4,4])vehicleOval(x,vehicle.spec.width*.65,2.1,.9,'#846949');
    }
  }
  ctx.restore();
}

const FARM_CART_SPEC={length:16,width:9};
let cartHeading=0;

function drawCart(){
  if(pull)cartHeading=Math.atan2(P.y-C.y,P.x-C.x);
  const cart={...C,dx:Math.cos(cartHeading),dy:Math.sin(cartHeading),spec:FARM_CART_SPEC,travel:C.x+C.y};
  const produce=Object.values(S.crops).reduce((sum,count)=>sum+count,0);
  const catches=Object.values(S.angling.catches).reduce((sum,count)=>sum+count,0);
  const load=Math.min(12,produce+catches+S.fish+S.egg+S.wild+S.caLinh+S.guava+(S.duck||0)+(S.milk||0)+S.goatMilk);
  const livestock=cartAnimals().length;
  drawVehicleShadow(cart);
  ctx.save();ctx.translate(C.x,C.y);
  if(pull){
    const handle=[[0,-3],[P.x-C.x,P.y-C.y-10]];
    vehicleStroke(handle,'#705338',2.6);
    vehicleStroke(handle,'#bf955f',.85);
  }
  ctx.rotate(cartHeading);
  for(const y of [-8.7,8.7])paintCycleTire(cart,-1.5,y,5.2,2.3,true);
  vehicleBox(-13,-7.7,26,15.4,'#604631',2.3);
  elevatedVehiclePart(cart,3.4,()=>{
    vehicleBox(-13,-7.8,26,15.6,equippedFarmCart()?.color??'#bb9366',2);
    vehicleBox(-10.9,-5.6,21.8,11.2,'#886743',1.25);
    for(const y of [-2.9,0,2.9])vehicleStroke([[-10.4,y],[10.4,y]],'#d3ae775e',.65);
    const colors=['#e2ad55','#ba6542','#729055','#e5d9b2','#64939c'];
    for(let i=0;i<load;i++)vehicleOval(-8+(i%4)*5.15,-3.5+Math.floor(i/4)*3.6,2.25,1.65,colors[i%colors.length]);
    vehicleStroke([[-11,-7],[11,-7]],'#e7bb81',.75);
    vehicleStroke([[-11,7],[11,7]],'#624831',.75);
    for(const y of [-6.9,6.9])vehicleStroke([[12,y],[17,y*.5]],'#a17c4f',1.65);
    if(livestock){
      for(const y of [-6.4,6.4]){
        vehicleStroke([[-11,y],[10,y]],'#624832',2.2);
        vehicleStroke([[-11,y-.6],[10,y-.6]],'#d8ac73',.9);
      }
      for(const x of [-10,0,10])vehicleStroke([[x,-7.3],[x,-5.1]],'#ddbc89',1.1);
    }
  });
  ctx.restore();
  if(livestock){
    ctx.font='700 10px "Baloo 2",sans-serif';
    const label=livestock+' con',width=ctx.measureText(label).width+12;
    ctx.fillStyle='#503d29';rr(C.x-width/2,C.y-22,width,14,4);
    ctx.fillStyle='#fff0c0';ctx.fillText(label,C.x,C.y-15);
  }
}
