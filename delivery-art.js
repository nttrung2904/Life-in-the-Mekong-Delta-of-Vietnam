function drawDeliveryCourier(courier){
  const {x,y,dx,dy,walk,carrying,truck,taxi,collecting}=courier;
  const f=!walk?'d':Math.abs(dx)>Math.abs(dy)?(dx>0?'r':'l'):(dy>0?'d':'u');
  drawPed({x,y,f,walk,phase:3,c:'#c37942',hat:'#365d59'});
  if(taxi)drawCourierSign(x,y,'ĐI XE');
  if(collecting&&!walk)drawCourierSign(x,y,'LẤY HÀNG');
  if(!carrying)return;
  const width=truck?17:12,bx=x+(f==='l'?-6:6)-width/2,by=y-19;
  ctx.fillStyle='#6a4a32';rr(bx-1,by-1,width+2,12,1.5);
  ctx.fillStyle='#ca955f';rr(bx,by,width,10,1);
  ctx.fillStyle='#e9bb79';rr(bx+.5,by+.4,width-1,2.9,.7);
  ctx.fillStyle='#f6dca4';rr(bx+width/2-1.2,by,2.4,7,.5);
  if(!walk)drawCourierSign(x,y,'NHẬN HÀNG');
}

function drawCourierSign(x,y,label){
  ctx.font='700 10px "Baloo 2",sans-serif';
  const width=ctx.measureText(label).width+20;
  ctx.fillStyle='#4a4130';rr(x-width/2,y-59,width,17,4);
  ctx.fillStyle='#fff1cd';ctx.fillText(label,x,y-51);
}

function facadeWindow(x,y,w,h,trim='#7f563c'){
  ctx.fillStyle=trim;rr(x-2,y-2,w+4,h+4,2);
  const glass=ctx.createLinearGradient(0,y,0,y+h);
  glass.addColorStop(0,LI>.09?'#ffdf91':'#b2d5d4');glass.addColorStop(1,LI>.09?'#bd9b62':'#638b99');
  ctx.fillStyle=glass;rr(x,y,w,h,1);
  ctx.fillStyle='#f4e4c67a';ctx.fillRect(x+w/2-.8,y,1.6,h);ctx.fillRect(x,y+h*.48,w,1.2);
  ctx.fillStyle='#d1ad84';rr(x-3,y+h,w+6,2.7,1);
}

function drawTownhouse(x,y,w,h,color){
  const base=y+h;
  ctx.fillStyle='#354a3438';rr(x-5,base-9,w+16,19,7);
  ctx.fillStyle='#9e7454';rr(x,y-10,w,h+10,4);
  const plaster=ctx.createLinearGradient(x,y,x+w,y+h);
  plaster.addColorStop(0,'#f2dbaf');plaster.addColorStop(.66,'#d8bd93');plaster.addColorStop(1,'#b99774');
  ctx.fillStyle=plaster;rr(x+3,y-8,w-6,h+6,2);
  ctx.fillStyle=color;rr(x-4,y-12,w+8,9,2);rr(x-1,y+h*.48,w+2,5,2);
  ctx.fillStyle='#f7deb98f';rr(x-2,y-11,w+4,2,1);
  const col=w*.19,glassW=w*.22;
  for(const wx of [x+col,x+w-col-glassW])facadeWindow(wx,y+5,glassW,h*.24);
  const balcony=y+h*.42;
  ctx.fillStyle='#775d4c';rr(x+8,balcony-1,w-16,5,2);
  ctx.strokeStyle='#4c5c54';ctx.lineWidth=1.4;ctx.beginPath();
  for(let i=11;i<w-9;i+=8){ctx.moveTo(x+i,balcony-10);ctx.lineTo(x+i,balcony+1)}
  ctx.moveTo(x+9,balcony-10);ctx.lineTo(x+w-9,balcony-10);ctx.stroke();
  facadeWindow(x+8,base-28,w*.20,15);
  facadeWindow(x+w*.8-8,base-28,w*.20,15);
  ctx.fillStyle='#5f4334';rr(x+w/2-11,base-28,22,28,3);
  ctx.fillStyle=color;rr(x+w/2-8,base-25,16,25,2);
  ctx.fillStyle='#eacb84';rr(x+w/2+3,base-13,2.1,2.1,.6);
  ctx.fillStyle='#aa8460';rr(x+w/2-17,base-1,34,6,2);
}

function drawGardenVilla(x,y,w,h,color){
  const base=y+h,top=y+h*.34,mid=x+w/2;
  ctx.fillStyle='#334d343b';rr(x-7,base-10,w+20,24,10);
  ctx.fillStyle='#b28f68';rr(x,top,w,base-top,5);
  ctx.fillStyle='#eedbbb';rr(x+3,top,w-6,base-top-4,3);
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x-8,top);
  ctx.lineTo(x+w*.15,y-5);ctx.lineTo(x+w*.85,y-5);ctx.lineTo(x+w+8,top);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#f0bea66d';ctx.lineWidth=1.1;ctx.beginPath();
  for(let i=5;i<top-y;i+=7){ctx.moveTo(x+12-i*.35,y+i);ctx.lineTo(x+w-12+i*.35,y+i)}
  ctx.stroke();
  ctx.fillStyle='#76513d';rr(x-7,top-1,w+14,5,2);
  const porchW=w*.56;
  ctx.fillStyle='#f8e8c6';rr(mid-porchW/2,y+h*.39,porchW,h*.57,3);
  ctx.fillStyle='#b07962';ctx.beginPath();ctx.moveTo(mid-porchW/2-5,y+h*.43);
  ctx.lineTo(mid,y+h*.12);ctx.lineTo(mid+porchW/2+5,y+h*.43);ctx.closePath();ctx.fill();
  vehicleOval(mid,y+h*.31,6.5,5.1,'#e1be84');
  facadeWindow(x+10,base-h*.43,w*.15,h*.235,'#8b6c52');
  facadeWindow(x+w*.85-10,base-h*.43,w*.15,h*.235,'#8b6c52');
  ctx.fillStyle='#6b5348';rr(mid-12,base-32,24,32,5);
  ctx.fillStyle='#90684e';rr(mid-9,base-27,18,27,3);
  ctx.fillStyle='#ead39a';rr(mid+2,base-14,2.3,2.3,.7);
  for(const col of [mid-porchW/2+8,mid+porchW/2-8]){
    ctx.fillStyle='#a98762';rr(col-5,y+h*.45,10,h*.51,2);
    ctx.fillStyle='#fff0ce';rr(col-4,y+h*.44,6,h*.49,1);
    ctx.fillStyle='#c19d75';rr(col-6,base-10,12,5,1);
  }
  ctx.fillStyle='#ab8a68';rr(mid-porchW/2-2,base-4,porchW+4,6,2);
  ctx.fillStyle='#caac85';rr(mid-porchW/2-6,base+2,porchW+12,4,2);
}
