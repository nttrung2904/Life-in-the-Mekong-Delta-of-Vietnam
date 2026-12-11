function drawGardenGate(){
  const {x,y,h}=FARM_GATE_SPAN;
  if(!visible(x,y,0,h,80))return;
  ctx.fillStyle='#75614655';rr(x-12,y+1,24,h-2,5);
  ctx.fillStyle='#c3a375';rr(x-8,y+2,16,h-4,3);
  const length=h/2-2.5,angle=gateSwing*Math.PI*.47;
  const tipX=x-Math.sin(angle)*length-(1-gateSwing)*13;
  for(const direction of [1,-1]){
    const hingeY=direction===1?y:y+h;
    const tipY=hingeY+Math.cos(angle)*length*direction;
    ctx.strokeStyle='#512f24';ctx.lineWidth=4;ctx.beginPath();
    for(const height of [6,19]){ctx.moveTo(x,hingeY-height);ctx.lineTo(tipX,tipY-height)}
    ctx.stroke();
    ctx.strokeStyle='#c79558';ctx.lineWidth=2.3;ctx.stroke();
    for(let part=1;part<=5;part++){
      const ratio=part/5,px=x+(tipX-x)*ratio,py=hingeY+(tipY-hingeY)*ratio;
      ctx.fillStyle='#835737';rr(px-2,py-25,4,24,1.3);
      ctx.fillStyle='#cf9b5d';rr(px-1,py-23.8,1,20,0);
    }
    ctx.strokeStyle='#6a422b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,hingeY-6);ctx.lineTo(tipX,tipY-19);ctx.stroke();
    ctx.fillStyle='#e1b976';rr(tipX-2,tipY-14,4,3,1);
    ctx.fillStyle='#736454';rr(x-6,hingeY-5,12,8,2);
    ctx.fillStyle='#5e3b29';rr(x-5,hingeY-35,10,35,2);
    ctx.fillStyle='#bb8e53';rr(x-4,hingeY-34,2.4,30,1);
    ctx.fillStyle='#855837';rr(x-6,hingeY-36,12,5,1.5);
  }
  ctx.fillStyle='#522e23';rr(x-35,y-54,70,19,4);
  ctx.fillStyle='#ac7545';rr(x-33,y-52,66,2,1);
  ctx.fillStyle='#fff0cb';ctx.font='700 11px "Baloo 2",sans-serif';ctx.fillText('NHÀ VƯỜN',x,y-44);
}

function householdRect(rect,color,inset=0,radius=5){
  ctx.fillStyle=color;
  rr(rect.x+inset,rect.y+inset,rect.w-inset*2,rect.h-inset*2,radius);
}

function householdWindow(x,y,w,h){
  const night=isFarmNight(),glass=ctx.createLinearGradient(0,y,0,y+h);
  glass.addColorStop(0,night?'#253d59':'#96cbd5');glass.addColorStop(1,night?'#48546a':'#e5e9bf');
  ctx.fillStyle='#6f4832';rr(x-5,y-5,w+10,h+10,5);
  ctx.fillStyle=glass;rr(x,y,w,h,2);
  vehicleOval(x+w*.72,y+h*.37,5,5,night?'#dce3ba':'#fff4bd');
  ctx.fillStyle=night?'#718878':'#9db386';rr(x,y+h*.7,w,h*.3,0);
  ctx.fillStyle='#916848';ctx.fillRect(x+w/2-1.4,y,2.8,h);ctx.fillRect(x,y+h*.52,w,2.5);
  ctx.fillStyle='#be8b5a';rr(x-7,y+h+1,w+14,5,1.5);
}

function drawDomesticShell(kind){
  const {x,y,w,h}=ROOM,storage=kind==='wh',neighbor=kind==='neighbor';
  const wall=neighbor?currentNeighborHome.accent:storage?'#a99472':'#f0dcb1';
  ctx.fillStyle='#281f1a';ctx.fillRect(0,0,VW,VH);
  ctx.fillStyle='#100d0c68';rr(x-15,y-8,w+31,h+28,14);
  ctx.fillStyle='#573d30';rr(x-8,y-8,w+16,h+16,8);
  const floor=ctx.createLinearGradient(0,y+56,0,y+h);
  floor.addColorStop(0,storage?'#9e8466':'#b68e65');floor.addColorStop(1,storage?'#c0a484':'#dbb483');
  ctx.fillStyle=floor;ctx.fillRect(x,y+55,w,h-55);
  for(let j=0,py=y+62;py<y+h;py+=22,j++){
    ctx.fillStyle=j%3===0?'#72573f16':'#f8dfb418';ctx.fillRect(x,py,w,21);
    ctx.fillStyle='#5b413b35';ctx.fillRect(x,py,w,1);
    for(let px=x+31+(j%3)*29;px<x+w-5;px+=96)ctx.fillRect(px,py+1,1,21);
  }
  ctx.fillStyle=wall;ctx.fillRect(x,y,w,56);
  ctx.fillStyle='#6a4b37';ctx.fillRect(x,y+51,w,7);
  ctx.fillStyle='#e0b887';ctx.fillRect(x,y+51,w,1.6);
  ctx.fillStyle='#5c4631';ctx.fillRect(x,y,4,h);ctx.fillRect(x+w-4,y,4,h);
  const cx=x+w/2;
  ctx.fillStyle=storage?'#6a755e':neighbor?'#746252':'#ad674c';rr(cx-38,y+h-44,76,32,6);
  ctx.strokeStyle='#ecd7a766';ctx.lineWidth=1;ctx.strokeRect(cx-34,y+h-40,68,24);
  ctx.fillStyle='#74563c';rr(cx-34,y+h-3,68,10,2);
  ctx.fillStyle='#f4e7c6';ctx.font='700 11px "Baloo 2",sans-serif';ctx.fillText('CỬA RA',cx,y+h-28);
}

function drawRiceBowl(x,y,served=true){
  vehicleOval(x,y+6,15,4,'#563e2d38');
  ctx.fillStyle='#57716a';rr(x-12,y,24,11,5.5);
  vehicleOval(x,y,13,5.5,'#e4d8bc');
  vehicleOval(x,y,10.5,4,served?'#fbf0d1':'#aaac99');
  if(served){
    ctx.strokeStyle='#bda98888';ctx.lineWidth=.65;ctx.beginPath();
    for(const [dx,dy] of [[-5,-.5],[-3,1.5],[2,-1.6],[5,1.2],[6,-1]]){
      ctx.moveTo(x+dx,y+dy);ctx.lineTo(x+dx+1.5,y+dy-.7);
    }
    ctx.stroke();
  }
}

function drawHomeRoom(){
  drawDomesticShell('home');
  const {bed,stand,wardrobe,kitchen,table,phone,stools}=HOME_FURNITURE;
  householdWindow(ROOM.x+63,ROOM.y+13,110,27);
  householdWindow(ROOM.x+385,ROOM.y+13,109,27);
  ctx.fillStyle='#657d7277';rr(bed.x-13,bed.y+45,bed.w+31,bed.h-2,13);
  ctx.strokeStyle='#decc9a';ctx.lineWidth=2;ctx.strokeRect(bed.x-8,bed.y+49,bed.w+21,bed.h-11);
  householdRect(bed,'#644333');householdRect(bed,'#dbb887',6);
  ctx.fillStyle='#eadcc1';rr(bed.x+9,bed.y+12,bed.w-18,bed.h-20,6);
  ctx.fillStyle='#fff0d2';rr(bed.x+17,bed.y+13,43,21,6);rr(bed.x+65,bed.y+13,45,21,6);
  const quilt=ctx.createLinearGradient(0,bed.y+40,0,bed.y+bed.h);
  quilt.addColorStop(0,'#598777');quilt.addColorStop(1,'#365e57');
  ctx.fillStyle=quilt;rr(bed.x+8,bed.y+38,bed.w-16,bed.h-46,8);
  ctx.strokeStyle='#e1d1a685';ctx.lineWidth=1.1;ctx.beginPath();
  for(let py=bed.y+46;py<bed.y+bed.h-10;py+=9){ctx.moveTo(bed.x+12,py);ctx.lineTo(bed.x+bed.w-12,py)}
  ctx.stroke();
  ctx.fillStyle='#553e2e';rr(bed.x,bed.y+bed.h-4,bed.w,7,3);

  householdRect(stand,'#694833');householdRect(stand,'#aa7e52',3);
  ctx.fillStyle='#593e31';rr(stand.x+stand.w/2-1.2,stand.y+10,2.4,17,1);
  ctx.fillStyle=isFarmNight()?'#ffe4a0':'#d7b684';rr(stand.x+5,stand.y+3,21,11,3);
  householdRect(wardrobe,'#714f39');householdRect(wardrobe,'#ab7f53',4);
  const wx=wardrobe.x+wardrobe.w/2;
  ctx.fillStyle='#704d39';ctx.fillRect(wx-1,wardrobe.y+3,2,wardrobe.h-7);
  ctx.fillStyle='#d2a477';rr(wardrobe.x+8,wardrobe.y+9,23,39,2);rr(wx+5,wardrobe.y+9,23,39,2);
  ctx.fillStyle='#73523c';rr(wx-7,wardrobe.y+28,2,8,1);rr(wx+4,wardrobe.y+28,2,8,1);

  householdRect(kitchen,'#74533e');householdRect(kitchen,'#bb946a',4);
  ctx.fillStyle='#dec4a0';rr(kitchen.x+4,kitchen.y+3,kitchen.w-8,34,4);
  ctx.fillStyle='#768482';rr(kitchen.x+10,kitchen.y+8,45,23,3);
  ctx.fillStyle='#adbfad';rr(kitchen.x+14,kitchen.y+11,36,17,3);
  ctx.strokeStyle='#59675d';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(kitchen.x+31,kitchen.y+10);
  ctx.quadraticCurveTo(kitchen.x+30,kitchen.y-3,kitchen.x+38,kitchen.y+8);ctx.stroke();
  ctx.fillStyle='#4a4b42';rr(kitchen.x+kitchen.w-60,kitchen.y+6,52,26,4);
  for(const x of [kitchen.x+kitchen.w-46,kitchen.x+kitchen.w-22]){
    vehicleOval(x,kitchen.y+18,8,6,'#76776a');vehicleOval(x,kitchen.y+18,5.1,3.5,'#44473e');
  }
  ctx.fillStyle='#8b622f';rr(kitchen.x+75,kitchen.y+8,37,20,4);
  ctx.fillStyle='#c49c67';rr(kitchen.x+79,kitchen.y+10,29,16,3);
  ctx.fillStyle='#6c5a4b';ctx.fillRect(kitchen.x+62,kitchen.y+40,kitchen.w-72,1.5);

  ctx.fillStyle='#96594260';rr(table.x-29,table.y-19,table.w+58,table.h+70,28);
  for(const stool of stools){
    householdRect(stool,'#70513c');householdRect(stool,'#bb8e5e',3,4);
  }
  householdRect(table,'#61442f');householdRect(table,'#c3915d',5,6);
  ctx.fillStyle='#deae76';rr(table.x+9,table.y+7,table.w-18,1.8,1);
  ctx.fillStyle='#e5c999';rr(table.x+21,table.y+17,table.w-42,36,5);
  const served=S.homeMealDay!==gameDay();
  drawRiceBowl(table.x+55,table.y+32,served);
  vehicleOval(table.x+98,table.y+31,14,7,'#eeead3');
  vehicleOval(table.x+98,table.y+31,9,4,served?'#6d935e':'#c6c2a5');
  ctx.strokeStyle='#895c3b';ctx.lineWidth=1.4;ctx.beginPath();
  ctx.moveTo(table.x+75,table.y+43);ctx.lineTo(table.x+119,table.y+43);
  ctx.moveTo(table.x+75,table.y+46);ctx.lineTo(table.x+119,table.y+46);ctx.stroke();

  householdRect(phone,'#684a34');householdRect(phone,'#bb925d',4);
  ctx.fillStyle='#4a5a49';rr(phone.x+9,phone.y+8,25,14,3);
  ctx.fillStyle='#75866b';rr(phone.x+10,phone.y+6,23,5,2);
  ctx.fillStyle='#e0c789';rr(phone.x+16,phone.y+12,10,6,2);
  ctx.fillStyle='#6e8270';rr(phone.x+48,phone.y+7,20,15,2);
  ctx.fillStyle='#537069';rr(phone.x+4,phone.y+25,phone.w-8,11,2);
  ctx.fillStyle='#fff2cb';ctx.font='700 9px "Baloo 2",sans-serif';ctx.fillText('MUA BÁN',phone.x+phone.w/2,phone.y+30.5);
}

function drawWarehouseRoom(){
  drawDomesticShell('wh');
  householdWindow(ROOM.x+73,ROOM.y+13,102,27);
  householdWindow(ROOM.x+402,ROOM.y+13,102,27);
  BARN_STALLS.forEach(drawBarnStall);
  const stocked={};
  for(const item of ITEMS)if(S.store[item.id]>0)(stocked[warehouseItemGroup(item)]??=[]).push(item);
  for(const fixture of WAREHOUSE_FIXTURES){
    const {x,y,w,h,group}=fixture;
    const cold=group==='cold',desk=group==='all';
    const contents=stocked[group]||[];
    householdRect(fixture,cold?'#516b6e':'#6c4c34');
    householdRect(fixture,cold?'#a1b9ad':'#b28b5e',4);
    if(desk){
      ctx.fillStyle='#efdbaf';rr(x+21,y+11,42,26,2);
      ctx.fillStyle='#a78153';for(let j=0;j<3;j++)ctx.fillRect(x+26,y+18+j*5,30,1);
      ctx.fillStyle='#455c55';rr(x+77,y+12,30,20,3);
      ctx.fillStyle='#b0cbbb';rr(x+81,y+15,22,6,2);
    }else if(cold){
      ctx.fillStyle='#5c8386';rr(x+8,y+25,w/2-11,25,4);rr(x+w/2+3,y+25,w/2-11,25,4);
      ctx.fillStyle='#d7ded0';rr(x+w/2-24,y+31,17,4,2);rr(x+w/2+7,y+31,17,4,2);
      if(contents.length){ctx.fillStyle='#f3dc95';rr(x+w-16,y+7,6,5,1)}
    }else{
      const shelfHeight=(h-27)/3,crateWidth=(w-27)/2;
      for(let row=0;row<3;row++){
        const sy=y+23+row*shelfHeight;
        ctx.fillStyle='#694e39';rr(x+5,sy,w-10,shelfHeight-2,3);
        for(let crate=0;crate<2;crate++){
          const xx=x+9+crate*(crateWidth+9);
          ctx.fillStyle=group==='produce'?'#bc8956':'#c2a577';rr(xx,sy+6,crateWidth,shelfHeight-10,4);
          ctx.fillStyle='#795a3e';rr(xx+(crateWidth-14)/2,sy+shelfHeight-9,14,3,1);
          const item=contents[row*2+crate];
          if(item){
            const symbol=item.id==='guava'?'🟢':item.t.split(' ')[0];
            em(symbol,xx+crateWidth/2,sy+9,14);
          }
        }
        ctx.fillStyle='#d5a56d';ctx.fillRect(x+5,sy+shelfHeight-3,w-10,2);
      }
    }
    const label=desk?'BÀN KIỂM KHO':WAREHOUSE_GROUPS[group].toUpperCase();
    ctx.fillStyle=cold?'#395a59':'#60412c';rr(x+7,y+5,w-14,16,3);
    ctx.fillStyle='#fff0c7';ctx.font='700 11px "Baloo 2",sans-serif';ctx.fillText(label,x+w/2,y+13);
  }
}

function drawNeighborRoom(){
  drawDomesticShell('neighbor');
  householdWindow(ROOM.x+58,ROOM.y+13,109,27);
  householdWindow(ROOM.x+377,ROOM.y+13,109,27);
  const {table,bench,cupboard}=NEIGHBOR_FURNITURE;
  householdRect(bench,'#77503b');householdRect(bench,currentNeighborHome.accent,6,6);
  ctx.fillStyle='#e2bf8e';rr(bench.x+11,bench.y+9,32,14,4);rr(bench.x+bench.w-43,bench.y+9,33,14,4);
  householdRect(cupboard,'#73523c');householdRect(cupboard,'#a37f5a',4);
  ctx.fillStyle='#624b39';ctx.fillRect(cupboard.x+cupboard.w/2,cupboard.y+5,2,cupboard.h-10);
  ctx.fillStyle='#b66f4c70';rr(table.x-35,table.y-23,table.w+68,table.h+71,31);
  householdRect(table,'#66472e');householdRect(table,'#b28454',4);
  ctx.fillStyle='#e0c698';rr(table.x+20,table.y+13,table.w-40,36,6);
  vehicleOval(table.x+table.w/2,table.y+30,22,13,'#749084');
  vehicleOval(table.x+table.w/2,table.y+28,17,9,'#97aa8b');
  for(const dx of [32,table.w-32]){
    vehicleOval(table.x+dx,table.y+28,9,6,'#d9e3c1');
    vehicleOval(table.x+dx,table.y+26,6,3,'#738457');
  }
  neighborRoster.forEach((person,i)=>{
    const {x,y}=NEIGHBOR_SEATS[i];
    drawPed({x,y,f:i?'l':'r',walk:0,phase:i+1,c:person.accent,hat:person.id==='ut'?'#675045':'#e6c75a'});
    ctx.fillStyle='#553c2e';rr(x-36,y-64,72,15,4);
    ctx.fillStyle='#fff0ca';ctx.font='700 11px "Baloo 2",sans-serif';ctx.fillText(person.name,x,y-56);
  });
}
