const HEN_FEATHERS=[
  {back:'#c78a47',breast:'#94512d',wing:'#a96638',tail:'#6e402c',shine:'#e7ae64'},
  {back:'#ead8ab',breast:'#bba071',wing:'#c9af7a',tail:'#99805f',shine:'#fff0c5'},
  {back:'#b97842',breast:'#774732',wing:'#915336',tail:'#4a382c',shine:'#dca15a'},
];

function livestockEllipse(x,y,rx,ry,color,angle=0){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();
}

function drawHen(phase,index){
  const plumage=HEN_FEATHERS[index%HEN_FEATHERS.length];
  const peck=Math.max(0,Math.sin(phase*.76))**12;
  const headX=7.7+peck*3.5,headY=-16.6+peck*8,step=Math.sin(phase*2.1)*.8;
  ctx.strokeStyle='#8a5423';ctx.lineWidth=1.25;ctx.beginPath();
  ctx.moveTo(-2,-6);ctx.lineTo(-3-step,-.7);ctx.lineTo(-.8-step,-.7);
  ctx.moveTo(2,-6);ctx.lineTo(2+step,.2);ctx.lineTo(5+step,.2);ctx.stroke();

  ctx.fillStyle=plumage.tail;ctx.strokeStyle='#5e4030';ctx.lineWidth=.75;ctx.beginPath();
  ctx.moveTo(-5,-12);ctx.quadraticCurveTo(-9,-15,-13,-16);ctx.quadraticCurveTo(-13,-12,-10,-9.6);
  ctx.quadraticCurveTo(-14,-11,-14,-9.2);ctx.lineTo(-7,-5);ctx.closePath();ctx.fill();ctx.stroke();
  const feather=ctx.createLinearGradient(0,-14,0,-3);
  feather.addColorStop(0,plumage.back);feather.addColorStop(1,plumage.breast);
  ctx.fillStyle=feather;ctx.beginPath();ctx.moveTo(-9.5,-10.5);
  ctx.bezierCurveTo(-8,-15,4,-14,8,-11);ctx.bezierCurveTo(11,-7,6,-3,0,-4);
  ctx.quadraticCurveTo(-8,-3.5,-9.5,-10.5);ctx.closePath();ctx.fill();ctx.stroke();
  livestockEllipse(-2.6,-8.8,5.9,2.8,plumage.wing,.22);
  ctx.strokeStyle=plumage.shine;ctx.lineWidth=.8;
  ctx.beginPath();ctx.moveTo(-6,-9.7);ctx.quadraticCurveTo(-3,-8,1,-8.5);
  ctx.moveTo(-5,-8.4);ctx.quadraticCurveTo(-3,-7,0,-7.1);ctx.stroke();

  livestockEllipse(6,-11.5,3.3,4.4,plumage.back,.34);
  livestockEllipse(headX,headY,3.5,3.6,plumage.back);
  ctx.fillStyle='#b84636';ctx.beginPath();ctx.moveTo(headX-2.8,headY-2.4);
  ctx.lineTo(headX-2.5,headY-5);ctx.lineTo(headX-.9,headY-4.2);ctx.lineTo(headX+.5,headY-5.8);
  ctx.lineTo(headX+2.1,headY-3);ctx.closePath();ctx.fill();
  livestockEllipse(headX+2,headY+2.5,1.4,1.8,'#ab4436',.3);
  ctx.fillStyle='#efb75e';ctx.beginPath();ctx.moveTo(headX+2.5,headY-.8);
  ctx.lineTo(headX+6,headY+.55+peck*1.4);ctx.lineTo(headX+2.8,headY+1.6);ctx.fill();
  livestockEllipse(headX+1.3,headY-.85,.8,.8,'#342822');
}

function drawDuck(phase){
  const lift=Math.sin(phase*1.15)*.65;
  ctx.strokeStyle='#b77835';ctx.lineWidth=1.45;ctx.beginPath();
  ctx.moveTo(-2,-5);ctx.lineTo(-3,-.5);ctx.lineTo(.4,-.5);
  ctx.moveTo(2,-5);ctx.lineTo(3,.7);ctx.lineTo(6,.7);ctx.stroke();
  ctx.fillStyle='#73533a';ctx.beginPath();ctx.moveTo(-7,-10);ctx.lineTo(-12,-12);
  ctx.quadraticCurveTo(-11,-7,-6,-5);ctx.fill();
  livestockEllipse(-1.8,-7.4,9,4.8,'#987453',.08);
  livestockEllipse(-2.8,-8.4,6.4,2.5,'#72553f',.13);
  livestockEllipse(-2.7,-8.7,2.7,1.15,'#546f75',.16);
  livestockEllipse(5.9,-11.8+lift,3.7,4.8,'#ac8e66',.24);
  livestockEllipse(7.1,-15.5+lift,3.85,3.5,'#bd9f74');
  ctx.strokeStyle='#775941';ctx.lineWidth=1;ctx.beginPath();
  ctx.moveTo(4.5,-16.3+lift);ctx.lineTo(9.2,-16.1+lift);ctx.stroke();
  ctx.fillStyle='#d99140';rr(10,-15+lift,4.7,2.4,1);
  ctx.fillStyle='#6e523b';rr(12,-14.6+lift,1.5,.6,.3);
  livestockEllipse(8.2,-16.2+lift,.8,.8,'#302a23');
}

function drawWaterWakeTrail(x,y,dir,speedRatio,phase){
  const pulse=(t*1.9+phase)%1;
  ctx.save();
  ctx.strokeStyle='rgba(230,252,244,'+(.52-.25*pulse)+')';ctx.lineWidth=1.15;ctx.lineCap='round';
  ctx.beginPath();
  ctx.ellipse(x-dir*1.5,y+1.2,9+pulse*6,2.8+pulse*1.3,0,0,Math.PI*2);
  ctx.stroke();
  if(speedRatio>.25){
    const tailX=x-dir*7;
    ctx.strokeStyle='rgba(225,250,242,.42)';ctx.lineWidth=1.1;ctx.beginPath();
    ctx.moveTo(x+dir*3,y+.5);ctx.quadraticCurveTo(x-dir*4,y+4.2,tailX-dir*13,y+6.2);
    ctx.moveTo(x+dir*3,y+.5);ctx.quadraticCurveTo(x-dir*4,y-2.5,tailX-dir*13,y-3.8);
    ctx.stroke();
    ctx.strokeStyle='rgba(225,250,242,.26)';ctx.beginPath();
    ctx.ellipse(tailX-dir*8,y+1.2,5+pulse*3,1.8,0,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
}

function drawWildDuck(phase,female=false,dip=0){
  const bob=Math.sin(phase*1.15)*.45,head=female?'#7a5e44':'#1f6b51';
  ctx.save();
  ctx.translate(0,bob);
  if(dip>0)ctx.rotate(dip*.45);
  // Clip at waterline so the duck sits genuinely submerged in water
  ctx.save();ctx.beginPath();ctx.rect(-18,-22,36,20.2);ctx.clip();
  ctx.fillStyle=female?'#5c4736':'#4b453d';ctx.beginPath();
  ctx.moveTo(-7,-5.5);ctx.lineTo(-14,-8.5);ctx.quadraticCurveTo(-11.5,-3,-6,-1.5);ctx.fill();
  const body=ctx.createLinearGradient(0,-11,0,-1);
  body.addColorStop(0,female?'#9c7b5a':'#d9d4be');
  body.addColorStop(1,female?'#6d523a':'#7f857b');
  ctx.fillStyle=body;ctx.strokeStyle='#4e483c';ctx.lineWidth=.8;ctx.beginPath();
  ctx.moveTo(-9,-4.5);ctx.quadraticCurveTo(-7,-11,1.5,-10.5);
  ctx.quadraticCurveTo(8,-9.8,9.2,-4.5);ctx.quadraticCurveTo(6.5,-1,-1.5,-1);
  ctx.quadraticCurveTo(-7.5,-1,-9,-4.5);ctx.closePath();ctx.fill();ctx.stroke();
  // Folded wing & iridescent speculum patch
  livestockEllipse(-1.2,-5.6,5.8,2.5,female?'#765a40':'#73523d',.12);
  livestockEllipse(-2.2,-5.8,2.4,1.05,female?'#5a4a44':'#316f7c',.14);
  if(!female)livestockEllipse(5.2,-7.6,2.8,1.1,'#f2eedc',.2);
  // Graceful neck & head
  ctx.fillStyle=head;ctx.beginPath();
  ctx.moveTo(4,-7);ctx.quadraticCurveTo(4.5,-12.5,6.8,-14.5);
  ctx.lineTo(9.2,-13.5);ctx.quadraticCurveTo(8.5,-9,7.6,-6);ctx.closePath();ctx.fill();
  livestockEllipse(7.6,-13.8,3.2,2.9,head);
  ctx.fillStyle='#e5a73f';ctx.beginPath();
  ctx.moveTo(10,-14.1);ctx.lineTo(14.5,-13.1);ctx.lineTo(10,-11.9);ctx.closePath();ctx.fill();
  livestockEllipse(8.5,-14.4,.68,.68,'#21241c');
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(8.7,-14.6,.22,0,Math.PI*2);ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawWildDucks({x,y,w,h},flock){
  if(!visible(x,y,w,h))return;
  flock.forEach(([fx,fy],index)=>{
    const u=t*(.38+index*.03)+index*2.1;
    const swimX=Math.sin(u)*.11+Math.cos(u*.61+index)*.045;
    const swimY=Math.sin(u*.77+index)*.055;
    const vx=Math.cos(u)*.11*(.38+index*.03)-Math.sin(u*.61+index)*.045*.61*(.38+index*.03);
    const dir=vx>=0?1:-1;
    const px=x+w*(fx+swimX),py=y+h*(fy+swimY);
    const dipWave=Math.max(0,Math.sin(t*.7+index*2.4)-.86)/.14;
    const speedRatio=Math.min(1,Math.abs(vx)*25)*(1-dipWave*.7);
    drawWaterWakeTrail(px,py,dir,speedRatio,index*.31);
    if(dipWave>.15){
      ctx.strokeStyle='rgba(236,253,248,'+(dipWave*.65)+')';ctx.lineWidth=1;
      ctx.beginPath();ctx.ellipse(px+dir*11,py+1,4+dipWave*4,1.6+dipWave*1.2,0,0,Math.PI*2);ctx.stroke();
    }
    ctx.save();ctx.translate(px,py+2);ctx.scale(dir,1);
    drawWildDuck(t*1.2+index*2.35,index%3===1,dipWave);ctx.restore();
  });
}

function cowLeg(x,y,stride,color){
  ctx.strokeStyle=color;ctx.lineWidth=3.05;ctx.beginPath();
  ctx.moveTo(x,y);ctx.quadraticCurveTo(x+stride*.35,-5,x+stride,-1.7);ctx.stroke();
  ctx.fillStyle='#403833';rr(x+stride-1.9,-2.4,4,2.4,.8);
}

function drawCow(phase,buffalo=false){
  const stride=Math.sin(phase*1.45)*1.45,headDip=Math.max(0,Math.sin(phase*.48))**6*2.65;
  ctx.strokeStyle='#4e4036';ctx.lineWidth=1.6;ctx.beginPath();
  const tail=-19+Math.sin(phase*1.7)*1.65;
  ctx.moveTo(-12.5,-16);ctx.quadraticCurveTo(-18,-15,tail,-7);ctx.stroke();
  livestockEllipse(tail,-6.7,1.3,2,'#4e4036',.38);
  cowLeg(-9,-8,stride,'#9f9081');cowLeg(7,-8,-stride,'#8f8477');
  livestockEllipse(-7,-7.2,3.8,2.6,buffalo?'#564a40':'#c18c78');
  const hide=ctx.createLinearGradient(0,-21,0,-6);
  hide.addColorStop(0,buffalo?'#716b5a':'#fff4dd');hide.addColorStop(1,buffalo?'#4c493f':'#d5c5b1');
  ctx.fillStyle=hide;ctx.strokeStyle='#55493f';ctx.lineWidth=.95;ctx.beginPath();
  ctx.moveTo(-15,-10);ctx.bezierCurveTo(-18,-17,-13,-20,-6,-20.4);
  ctx.bezierCurveTo(1,-20.7,8,-21,11,-18);ctx.quadraticCurveTo(14,-13,10,-8.6);
  ctx.bezierCurveTo(5,-6,-11,-6.5,-15,-10);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.save();ctx.clip();
  ctx.fillStyle='#4e4843';ctx.beginPath();ctx.moveTo(-14,-22);
  ctx.bezierCurveTo(-8,-24,-7,-17,-5,-15);ctx.bezierCurveTo(-4,-11,-12,-12,-13,-7);
  ctx.lineTo(-19,-7);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(1,-22);ctx.bezierCurveTo(8,-22,11,-23,12,-18);
  ctx.bezierCurveTo(10,-15,6,-13,3,-14);ctx.quadraticCurveTo(1,-17,1,-22);ctx.fill();
  livestockEllipse(.5,-10.7,2.75,1.75,'#655b51',-.35);
  ctx.strokeStyle='#fff4df80';ctx.lineWidth=1.2;ctx.beginPath();
  ctx.moveTo(-10,-19);ctx.quadraticCurveTo(-1,-21,7,-19.5);ctx.stroke();ctx.restore();
  cowLeg(-12,-9,-stride,'#d5c2ad');cowLeg(9,-10,stride,'#e1cdb7');

  ctx.save();ctx.translate(0,headDip);
  livestockEllipse(11.5,-15.5,4.5,5.1,buffalo?'#8a806d':'#e6d3bb',-.24);
  livestockEllipse(12.5,-19.3,3.7,1.5,buffalo?'#49443b':'#76584a',.28);
  ctx.strokeStyle=buffalo?'#514a3e':'#ead1a4';ctx.lineWidth=buffalo?2.3:1.7;ctx.beginPath();
  if(buffalo){
    ctx.moveTo(12,-20);ctx.quadraticCurveTo(6,-26,4,-22);
    ctx.moveTo(17,-20);ctx.quadraticCurveTo(23,-26,25,-22);
  }else{
    ctx.moveTo(14.1,-20);ctx.quadraticCurveTo(12.3,-22,13.1,-23.4);
    ctx.moveTo(17,-20.2);ctx.quadraticCurveTo(18.5,-22.5,17.8,-23.3);
  }
  ctx.stroke();
  livestockEllipse(15.2,-16.9,4.6,5.2,buffalo?'#a29883':'#f3e5ce',-.28);
  livestockEllipse(13.7,-18,2.4,2.65,'#53463e',.25);
  livestockEllipse(17.25,-13.05,3.95,2.45,buffalo?'#65564b':'#c79585',.18);
  livestockEllipse(17.7,-13.2,.6,.5,buffalo?'#302820':'#754f48');
  livestockEllipse(14.7,-17.65,.8,.8,'#282823');
  ctx.restore();
}

function drawPig(phase){
  const stride=Math.sin(phase)*1.2;
  cowLeg(-8,-7,-stride,'#b98275');cowLeg(7,-7,stride,'#ca9483');
  ctx.strokeStyle='#a9695f';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-13,-11);
  ctx.bezierCurveTo(-19,-11,-18,-17,-15,-15);ctx.quadraticCurveTo(-12,-15,-15,-13);ctx.stroke();
  livestockEllipse(-2,-10.3,13,7,'#c99081');
  livestockEllipse(-1,-12.7,11,3.1,'#e2ab96',-.08);
  livestockEllipse(10,-12,6,5.6,'#dfa48e',.15);
  ctx.fillStyle='#ba796d';ctx.beginPath();ctx.moveTo(7,-15);ctx.lineTo(5,-21);ctx.quadraticCurveTo(10,-21,12,-16);ctx.fill();
  livestockEllipse(15,-10.9,4.6,2.9,'#b9776c');
  livestockEllipse(16.1,-11,.65,.65,'#6b463d');livestockEllipse(11.8,-13.9,.85,.85,'#4a342c');
}

function drawGoat(phase){
  const step=Math.sin(phase)*1.1;
  for(const x of [-10,-6,5,9])cowLeg(x,-8,x%2?step:-step,'#8c755e');
  livestockEllipse(-1,-13,12,5.8,'#bca385',-.05);
  livestockEllipse(-3,-14.3,9,3.7,'#dfc8a6');
  livestockEllipse(-12.4,-16.2,3.3,1.4,'#ac9071',.55);
  livestockEllipse(8,-16.1,4.2,5.2,'#ae9475',.35);
  livestockEllipse(12,-19.8,4.5,3.7,'#e1c7a0',-.18);
  livestockEllipse(9.7,-21.4,3.2,1.2,'#8e7159',.25);
  ctx.strokeStyle='#766553';ctx.lineWidth=1.45;ctx.beginPath();
  ctx.moveTo(10,-22);ctx.quadraticCurveTo(8,-24,9,-26);ctx.moveTo(13.5,-22);ctx.quadraticCurveTo(13.5,-25,12.5,-26);ctx.stroke();
  livestockEllipse(15,-18.7,2,1.35,'#726458');livestockEllipse(13.2,-20.8,.76,.76,'#3e332b');
  ctx.fillStyle='#ad9677';ctx.beginPath();ctx.moveTo(11,-17.4);ctx.lineTo(13,-13.3);ctx.lineTo(14,-17.7);ctx.fill();
}

function drawRabbit(phase){
  const lift=Math.max(0,Math.sin(phase*2))*.8;
  livestockEllipse(-9,-6-lift,2.75,2.6,'#ece1ce');
  livestockEllipse(-2.5,-7.1-lift,8.1,5,'#b9a38d');
  livestockEllipse(-2.3,-8.5-lift,6.5,3.1,'#d1beaa',-.1);
  livestockEllipse(4.7,-9.7-lift,4.2,4.2,'#c6b39d');
  livestockEllipse(3,-15.5-lift,1.5,4.3,'#b09a83',-.3);
  livestockEllipse(6.2,-15.8-lift,1.5,4.6,'#c5ac92',-.15);
  livestockEllipse(6.3,-16.8-lift,.7,2.85,'#d69486',-.15);
  livestockEllipse(6.6,-10.7-lift,.76,.76,'#41352b');livestockEllipse(8.8,-9.1-lift,.8,.62,'#956d62');
  livestockEllipse(-2.4,-3.1,5,1.25,'#9f8a78');
}

function drawAnimalNeeds(animal,x,y){
  const icons=retired(animal)?['✓']:[...(animalHungry(animal)?['🌾']:[]),...(animalThirsty(animal)?['💧']:[])];
  icons.forEach((icon,i)=>{
    const cx=x+(i-(icons.length-1)/2)*14;
    ctx.fillStyle=icon==='💧'?'#435d65':'#51422d';rr(cx-6.5,y-6.5,13,13,4);
    ctx.fillStyle='#ffe7a0';ctx.font=(icon==='✓'?'700 10px "Baloo 2",sans-serif':'9px serif');ctx.fillText(icon,cx,y);
  });
}

function drawBarnNeeds(x,y){
  const {hungry,thirsty}=livestockNeeds(barnAnimals());
  if(!hungry&&!thirsty)return;
  const label=[hungry?'🌾 '+hungry+' đói':'',thirsty?'💧 '+thirsty+' khát':''].filter(Boolean).join('  ·  ');
  ctx.font='700 12px "Baloo 2",sans-serif';
  const width=ctx.measureText(label).width+17;
  ctx.fillStyle='#402e21';rr(x-width/2,y-10,width,20,6);
  ctx.beginPath();ctx.moveTo(x-5,y+8);ctx.lineTo(x+5,y+8);ctx.lineTo(x,y+15);ctx.fill();
  ctx.fillStyle='#fff0be';ctx.fillText(label,x,y);
}

function drawLivestock({animal,index,x,y,phase,scale=1}){
  const cow=animal.t==='bo',buffalo=animal.t==='trau',cattle=cow||buffalo;
  livestockEllipse(x,y+1,cattle?16*scale:9,3.1,'#44362255');
  ctx.save();ctx.translate(x,y);ctx.scale((Math.cos(phase)>=0?1:-1)*scale,scale);
  ctx.lineCap='round';ctx.lineJoin='round';
  if(cattle)drawCow(phase,buffalo);
  else if(animal.t==='vit')drawDuck(phase);
  else if(animal.t==='heo')drawPig(phase);
  else if(animal.t==='de')drawGoat(phase);
  else if(animal.t==='tho')drawRabbit(phase);
  else drawHen(phase,index);
  ctx.restore();
  drawAnimalNeeds(animal,x,y-(animal.t==='de'?27:cattle?25:22)*scale-7);
}

function drawBarnStall({x,y,w,h,id},stallIndex){
  const type=ANIMALS[id],animals=penAnimals(id),total=animals.length;
  ctx.fillStyle='#805a3e';rr(x,y,w,h,8);
  ctx.fillStyle='#c7a879';rr(x+5,y+5,w-10,h-10,6);
  for(let i=0;i<24;i++){
    ctx.fillStyle=i%2?'#e4c893':'#ae895c';ctx.fillRect(x+10+(i*47)%(w-20),y+12+(i*29)%(h-23),3+i%3,1);
  }
  drawAnimalTrough(x+7,y+6,17,false);
  drawAnimalTrough(x+w-24,y+6,17,true);
  ctx.fillStyle='#60412c';rr(x+w/2-26,y+4,52,16,3);
  ctx.fillStyle='#fff0cb';ctx.font='700 10px "Baloo 2",sans-serif';ctx.fillText(type.name.toUpperCase(),x+w/2,y+12);
  const cols=total>20?9:total>15?7:total>8?5:total>3?4:Math.max(1,total);
  const rows=Math.ceil(total/cols),scale=total>20 ? .34 : rows>2 ? .42 : rows>1 ? .53 : .72;
  const firstY=rows>2?37:rows>1?43:57,spacing=rows>2?16:22;
  animals.forEach((animal,index)=>{
    const phase=t*.93+index*2.27;
    drawLivestock({animal,index,phase,scale,
      x:x+7+(index%cols+.5)*(w-14)/cols+Math.sin(phase)*1.8,
      y:y+firstY+Math.floor(index/cols)*spacing+Math.sin(phase*.6)});
  });
  const wall=x+(stallIndex%2===0?w:0);
  ctx.fillStyle='#b08e62';rr(wall-2.4,y+29,4.8,25,1.5);
  for(const offset of [29,50]){
    ctx.fillStyle='#633f2c';rr(wall-3,y+offset,6,5,1.5);
  }
}

function drawAnimalTrough(x,y,w,water){
  ctx.fillStyle='#6d4e37';rr(x,y,w,14,4);
  ctx.fillStyle=water?'#6ca4aa':'#bb965d';rr(x+4,y+3,w-8,7,2);
  ctx.fillStyle=water?'#9dcac8':'#d7b980';rr(x+6,y+4,w-12,1.2,.6);
}

function drawDuckHouse(){
  const {x,y,w,h}=DUCK_HUT,base=y+h;
  if(!visible(x,y,w,h,70))return;
  ctx.fillStyle='#bcaa75';rr(x-6,base-3,w+12,26,6);
  ctx.fillStyle='#d3bd85';rr(x-3,base,w+6,20,5);
  drawHouse(x,y,w,h,'#789164');
  ctx.fillStyle='#54472f';rr(x+w/2-32,base-h*.56,64,13,3);
  ctx.fillStyle='#fff0c8';ctx.font='700 10px "Baloo 2",sans-serif';ctx.fillText('NHÀ VỊT',x+w/2,base-h*.56+6.5);
  drawAnimalTrough(x+6,base+1,21,false);
  if(ducksSwimming())return;
  const birds=penAnimals('vit'),cols=birds.length>20?9:birds.length>14?7:birds.length>7?5:4;
  birds.forEach((animal,index)=>{
    const phase=t+index*2.8;
    drawLivestock({animal,index,phase,scale:birds.length>20 ? .4 : birds.length>14 ? .48 : birds.length>7 ? .57 : .72,
      x:x+(index%cols+.5)*w/cols+Math.sin(phase)*1.5,y:base+10+Math.floor(index/cols)*5});
  });
}

function drawSwimmingDucks({x,y,w,h}){
  const birds=ducksSwimming()?penAnimals('vit'):[];
  const count=birds.length||3,cols=birds.length?(count>20?7:count>14?6:count>7?5:4):3;
  const rows=Math.ceil(count/cols);
  for(let index=0;index<count;index++){
    const bird=birds[index];
    const phase=t*.68+index*1.86;
    const px=x+14+(index%cols+.5)*(w-28)/cols+Math.sin(phase)*6;
    const py=y+27+Math.floor(index/cols)*(h-45)/Math.max(3,rows-1)+Math.cos(phase*.87)*5;
    const dir=Math.cos(phase)>=0?1:-1;
    drawWaterWakeTrail(px,py,dir,Math.abs(Math.cos(phase)),index*.25);
    ctx.save();ctx.translate(px,py+3.5);ctx.scale(dir,1);
    ctx.beginPath();ctx.rect(-17,-24,35,20);ctx.clip();drawDuck(phase);ctx.restore();
    if(bird)drawAnimalNeeds(bird,px,py-24);
  }
}
