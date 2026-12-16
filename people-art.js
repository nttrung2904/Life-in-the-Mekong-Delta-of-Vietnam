const PERSON_COMPLEXIONS=['#d6a178','#eabf94','#bc845d'];

function personLimb(color,width,points){
  ctx.lineWidth=width+1;ctx.strokeStyle='#3b3430';ctx.beginPath();
  ctx.moveTo(points[0],points[1]);ctx.quadraticCurveTo(points[2],points[3],points[4],points[5]);ctx.stroke();
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}

function drawFarmerClothes(shoulder,profile,back,stride){
  const side=back?1:-1;
  const bagX=side*(profile?5.4:8.7),bagY=-16.6+stride*.45;
  ctx.strokeStyle='#744a31';ctx.lineWidth=2.1;ctx.beginPath();
  ctx.moveTo(-side*shoulder*.67,-24);ctx.quadraticCurveTo(side*1.6,-20,bagX,bagY+1);ctx.stroke();
  ctx.strokeStyle='#ca9f62';ctx.lineWidth=.75;ctx.stroke();
  ctx.fillStyle='#674331';rr(bagX-3.5,bagY,7,7.3,2);
  ctx.fillStyle='#b88350';rr(bagX-3,bagY+.4,6,3.8,1.5);
  ctx.fillStyle='#e8be79';rr(bagX-.6,bagY+3.3,1.2,1.1,.4);

  ctx.fillStyle='#793538';rr(-4.5,-27,9,3.4,1.4);
  ctx.fillStyle='#a34c48';ctx.beginPath();ctx.moveTo(-2.8,-25.8);ctx.lineTo(1.3,-25.3);
  ctx.lineTo(3.1,-19.2);ctx.lineTo(.2,-18.5);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#f5d1a5';ctx.lineWidth=.65;ctx.beginPath();
  ctx.moveTo(-3.6,-25.7);ctx.lineTo(3.6,-25.7);ctx.moveTo(-1.4,-24.8);ctx.lineTo(1.1,-19.2);
  ctx.moveTo(-1.1,-22.8);ctx.lineTo(1.8,-23.6);ctx.moveTo(-.3,-20.6);ctx.lineTo(2.5,-21.4);ctx.stroke();
}

function drawFarmerHat(hx,profile){
  ctx.fillStyle='#6a5337';rr(hx-10.5,-35.8,21,3.5,1.6);
  const crown=ctx.createLinearGradient(hx-8,-41,hx+8,-35);
  crown.addColorStop(0,'#dec38b');crown.addColorStop(1,'#a2744a');
  ctx.fillStyle=crown;ctx.strokeStyle='#74563b';ctx.lineWidth=.9;ctx.beginPath();
  ctx.moveTo(hx-7.3,-35.5);ctx.lineTo(hx-5.8,-41.2);
  ctx.quadraticCurveTo(hx+.6,-43,hx+5.1,-40.9);ctx.lineTo(hx+7,-35.4);
  ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#7d4c3d';rr(hx-6.6,-37.6,13.1,1.7,.6);
  ctx.fillStyle='#d5b27c';rr(hx-10.3,-35.3,profile?22.5:20.6,1.7,.8);
  ctx.fillStyle='#f2dba4';rr(hx-4.2,-41.1,7.7,.8,.3);
}

function drawWardrobeAccessories(hx,profile,back,hand,stride){
  const scarf=wornItem('scarf'),glasses=wornItem('glasses'),jewelry=wornItem('jewelry');
  if(scarf){
    ctx.fillStyle=scarf.color;rr(-5,-27,10,3.9,1.4);
    ctx.beginPath();ctx.moveTo(1,-25);ctx.lineTo(4,-24);ctx.lineTo(4+stride,-17);ctx.lineTo(1+stride,-17);ctx.closePath();ctx.fill();
    if(scarf.pattern){
      ctx.strokeStyle=scarf.pattern;ctx.lineWidth=.75;ctx.beginPath();
      ctx.moveTo(-4,-25.6);ctx.lineTo(4,-25.6);ctx.moveTo(1,-21);ctx.lineTo(4,-21);ctx.stroke();
    }
  }
  if(jewelry){
    ctx.strokeStyle=jewelry.color;ctx.fillStyle=jewelry.gem;ctx.lineWidth=1;
    if(jewelry.shape==='ear'){
      for(const side of (profile||back?[-1]:[-1,1])){
        ctx.beginPath();ctx.ellipse(hx+side*4.5,-27.8,.9,1.35,0,0,7);ctx.fill();ctx.stroke();
      }
    }else if(jewelry.shape==='chain'&&!back){
      ctx.beginPath();ctx.moveTo(-3.9,-24);ctx.quadraticCurveTo(0,-17,3.9,-24);ctx.stroke();
      ctx.beginPath();ctx.arc(0,-20,1.35,0,7);ctx.fill();
    }else if(jewelry.shape==='ring'||jewelry.shape==='bracelet'){
      ctx.beginPath();ctx.ellipse(hand,jewelry.shape==='ring'?-12.1:-13.6,1.45,.9,0,0,7);ctx.fill();ctx.stroke();
    }
  }
  if(glasses&&!back){
    ctx.strokeStyle=glasses.color;ctx.fillStyle=glasses.lens;ctx.lineWidth=.85;
    ctx.beginPath();ctx.moveTo(hx-4.5,-32.5);ctx.lineTo(hx+4.6,-32.5);ctx.stroke();
    for(const offset of (profile?[2.4]:[-2.35,2.35])){
      ctx.beginPath();
      if(glasses.shape==='round')ctx.ellipse(hx+offset,-32,1.95,1.65,0,0,7);
      else ctx.roundRect(hx+offset-1.9,-33.5,3.8,2.9,glasses.shape==='cat'?1.2:.45);
      ctx.fill();ctx.stroke();
    }
  }
}

function drawPerson({x,y,d,walk,phase,shirt,hat,skin,farmer=false,scale=1}){
  const profile=d==='l'||d==='r',back=d==='u';
  const stride=Math.sin(phase)*walk,bob=Math.abs(stride)*1.2;
  const shoulder=profile?4.1:farmer?7.2:6.6,hips=profile?2:3.2;
  ctx.fillStyle='#211c253d';ctx.beginPath();ctx.ellipse(x,y+1,10.5*scale,3.8*scale,0,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.translate(x,y-bob*scale);ctx.scale(scale,scale);
  if(d==='l')ctx.scale(-1,1);
  ctx.lineCap='round';ctx.lineJoin='round';

  for(const side of [-1,1]){
    const movement=side*stride,step=profile?movement*5:movement*1.7;
    const footX=side*hips+step,footY=-Math.max(0,movement)*2.3;
    const pants=farmer?(side===1?'#5e5241':'#4d4438'):(side===1?'#414e60':'#364352');
    personLimb(pants,4.2,[side*hips,-13,side*hips+step*.5,-7,footX,footY-1.4]);
    ctx.fillStyle='#3c3129';rr(footX-2.8,footY-2.5,profile?7:5.8,3,1.2);
    ctx.fillStyle='#b69974';rr(footX-2.3,footY-.8,5.3,.7,.25);
  }
  const farHand=-shoulder-stride*2.1;
  personLimb(skin,3.1,[-shoulder,-22,-shoulder-1,-17,farHand,-13.5]);

  ctx.fillStyle=shirt;ctx.strokeStyle='#3a3930';ctx.lineWidth=.85;ctx.beginPath();
  ctx.moveTo(-shoulder-1,-23);ctx.quadraticCurveTo(-4,-26,0,-25);ctx.quadraticCurveTo(4,-26,shoulder+1,-23);
  ctx.lineTo(shoulder-1,-15);ctx.quadraticCurveTo(2,-12,-shoulder+1,-14);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#22233235';ctx.beginPath();ctx.moveTo(-shoulder+1,-15);ctx.lineTo(shoulder,-20);ctx.lineTo(shoulder-1,-14.5);ctx.quadraticCurveTo(1,-12,-shoulder+1,-15);ctx.fill();
  ctx.strokeStyle='#ffffff59';ctx.lineWidth=.8;ctx.beginPath();
  ctx.moveTo(-shoulder+1,-22.8);ctx.quadraticCurveTo(-4,-24,-2,-24.2);ctx.stroke();
  if(!back){
    ctx.strokeStyle='#203f4a88';ctx.beginPath();ctx.moveTo(0,-24.2);ctx.lineTo(0,-15.4);ctx.stroke();
    if(farmer){ctx.fillStyle='#93c4ae';rr(2.5,-21.3,3.5,2.4,1)}
  }
  if(farmer)drawFarmerClothes(shoulder,profile,back,stride);
  const nearHand=shoulder+stride*2.1;
  personLimb(shirt,4.2,[shoulder-.55,-22.7,shoulder+.9,-20.6,shoulder+1.1,-19]);
  personLimb(skin,2.9,[shoulder+1,-18.7,shoulder+1.8,-16.3,nearHand,-12.2]);

  const hx=profile?1.75:0;
  ctx.fillStyle=skin;rr(hx-2.2,-27.8,4.4,4.3,1.4);
  ctx.fillStyle='#3f302b';rr(hx-5.65,-37.3,11.3,12.7,4.8);
  if(!back){
    ctx.fillStyle=skin;rr(hx-4.85,-35,10,10.7,4.25);
    ctx.fillStyle='#a45e4465';rr(hx-4.5,-28.3,9,.8,.35);
    if(profile){
      ctx.fillStyle=skin;rr(hx+4,-30.8,2.05,2.2,1);
      ctx.fillStyle='#332a28';rr(hx+2.7,-32.4,1.2,1.45,.4);
      ctx.strokeStyle='#875343';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(hx+3,-27.3);ctx.lineTo(hx+4.7,-27.6);ctx.stroke();
    }else{
      ctx.fillStyle='#352b27';rr(hx-2.8,-32.4,1.15,1.45,.4);rr(hx+1.65,-32.4,1.15,1.45,.4);
      ctx.strokeStyle='#875343';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(hx-1.3,-27.1);ctx.quadraticCurveTo(hx,-26.5,hx+1.3,-27.1);ctx.stroke();
    }
  }
  if(farmer)drawWardrobeAccessories(hx,profile,back,nearHand,stride);
  if(farmer&&S.services.hat==='straw'){
    drawFarmerHat(hx,profile);
  }else if(farmer&&S.services.hat==='beret'){
    ctx.fillStyle=hat;ctx.beginPath();ctx.ellipse(hx-1,-36.8,7.2,3.4,-.18,0,7);ctx.fill();
    ctx.fillStyle='#462933';rr(hx-5.5,-35.6,11.2,1.1,.4);
    ctx.fillRect(hx-1.4,-41,1.5,2);
  }else if(farmer&&S.services.hat==='bucket'){
    ctx.fillStyle=hat;rr(hx-6,-39.7,12,5.2,2);
    ctx.fillStyle='#4c6046';rr(hx-6.4,-36.3,12.7,1.3,.4);
    ctx.fillStyle=hat;rr(hx-9,-35.3,18,2.5,.9);
  }else if(hat==='#e6c75a'||farmer&&wornItem('hat').shape==='cone'){
    const straw=ctx.createLinearGradient(-10,-40,8,-34);
    straw.addColorStop(0,'#f1d58d');straw.addColorStop(.5,'#ddb565');straw.addColorStop(1,'#aa763b');
    const brim=profile?10:12;
    ctx.fillStyle=straw;ctx.strokeStyle='#755537';ctx.lineWidth=.9;ctx.beginPath();
    ctx.moveTo(hx-brim,-34.8);ctx.quadraticCurveTo(hx-3,-42,hx,-46);ctx.quadraticCurveTo(hx+3,-42,hx+brim,-34.8);
    ctx.quadraticCurveTo(hx,-31.7,hx-brim,-34.8);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle='#85623d8c';ctx.lineWidth=.75;ctx.beginPath();
    ctx.moveTo(hx-8,-35.3);ctx.quadraticCurveTo(hx,-33,hx+8,-35.3);
    ctx.moveTo(hx-4,-35);ctx.lineTo(hx-.8,-43.6);ctx.moveTo(hx+4,-35);ctx.lineTo(hx+.8,-43.6);ctx.stroke();
    if(!back){ctx.strokeStyle='#743c31';ctx.beginPath();ctx.moveTo(hx-3.6,-34.2);ctx.quadraticCurveTo(hx,-27.8,hx+3.6,-34.2);ctx.stroke()}
  }else{
    ctx.fillStyle=hat;rr(hx-5.7,-38.7,11.4,5.15,2.3);
    ctx.fillStyle='#ffffff35';rr(hx-4.4,-38,7.4,.85,.4);
    ctx.fillStyle=hat;rr(hx-6.8,-34.8,profile?15:13.6,2.1,.9);
  }
  ctx.restore();
}

function drawSeatedPerson({x,y,phase,shirt,hat,skin}){
  const sway=Math.sin(phase)*.45;
  ctx.fillStyle='#211c253d';ctx.beginPath();ctx.ellipse(x,y+8,10,3.5,0,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.translate(x,y+sway);
  personLimb('#414e60',4.4,[-3,-10,-4,-5,-10,-4]);
  personLimb('#364352',4.4,[3,-10,5,-5,10,-4]);
  ctx.fillStyle='#3c3129';rr(-12,-5.7,6,3,1);rr(7,-5.7,6,3,1);
  ctx.fillStyle=shirt;ctx.strokeStyle='#3a3930';ctx.lineWidth=.8;ctx.beginPath();
  ctx.moveTo(-7,-25);ctx.quadraticCurveTo(0,-28,7,-25);ctx.lineTo(6,-10);
  ctx.quadraticCurveTo(0,-7,-6,-10);ctx.closePath();ctx.fill();ctx.stroke();
  personLimb(skin,3,[-6,-23,-10,-18,-7,-15]);
  personLimb(skin,3,[6,-23,10,-18,7,-15]);
  ctx.fillStyle=skin;rr(-3.7,-32.5,7.4,7,2.4);
  ctx.fillStyle='#49372e';rr(-5.1,-37,10.2,6,3);
  ctx.fillStyle=hat;rr(-8,-34.5,16,2.4,1.2);
  ctx.fillStyle='#ffffff35';rr(-5,-33.5,6,.7,.35);
  ctx.restore();
}
