const FISH_ART={
  linh:{length:9.4,depth:2.65,head:.59,tail:'fork',dorsal:'short',mark:'silver',colors:['#526f67','#a6aa78','#e0e5bd','#899868']},
  ro:{length:10.2,depth:4.65,head:.69,tail:'round',dorsal:'spines',mark:'perch',colors:['#475b36','#87914f','#c3bf7d','#768149']},
  tre:{length:13.2,depth:3.7,head:.8,tail:'round',dorsal:'long',mark:'mottle',whiskers:7,colors:['#3f3c39','#746351','#aea387','#706656']},
  loc:{length:14,depth:3.55,head:.87,tail:'round',dorsal:'long',mark:'bands',colors:['#384840','#697458','#b0a981','#687257']},
  chep:{length:11.8,depth:4.9,head:.58,tail:'fork',dorsal:'spines',mark:'scale',whiskers:2.55,colors:['#65523c','#b89551','#ebd393','#ac704a']},
  me:{length:12.4,depth:4.5,head:.71,tail:'fork',dorsal:'short',mark:'silver',lowEye:true,colors:['#557471','#a7b3a7','#edf0d2','#879f98']},
  lang:{length:14,depth:3.65,head:.79,tail:'fork',dorsal:'pointed',mark:'spots',whiskers:8.5,colors:['#51443a','#a17956','#d6bf92','#826648']},
  tra:{length:14.4,depth:3.95,head:.63,tail:'fork',dorsal:'pointed',mark:'stripe',whiskers:3.2,lowEye:true,colors:['#344954','#698c98','#c7d9cf','#6a8b92']},
};

function fishBody({depth,head}){
  const outline=new Path2D();
  outline.moveTo(-10.5,-.85);
  outline.bezierCurveTo(-6.8,-depth*.5,-5.8,-depth,1.5,-depth);
  outline.bezierCurveTo(6.3,-depth*head,10.6,-depth*head,12,-.2);
  outline.bezierCurveTo(11.8,depth*.72,7.5,depth*.85,2.2,depth);
  outline.bezierCurveTo(-4,depth*1.05,-7.2,depth*.45,-10.5,1.05);
  outline.closePath();
  return outline;
}

const FISH_BODIES=Object.fromEntries(Object.entries(FISH_ART).map(([id,art])=>[id,fishBody(art)]));

function drawFishTail(art,beat){
  ctx.save();ctx.transform(1,beat*.16,0,1,-10.15,0);
  const fan=art.depth*.48+1.25,tip=-5.6+Math.abs(beat)*.8;
  ctx.beginPath();ctx.moveTo(.9,-.84);
  ctx.bezierCurveTo(-2,-1.05,tip+1.1,-fan*.8,tip,-fan);
  if(art.tail==='fork'){
    ctx.quadraticCurveTo(tip-.8,-fan*.54,tip+1.95,.02);
    ctx.quadraticCurveTo(tip-.35,fan*.55,tip,fan);
  }else ctx.bezierCurveTo(tip-1.65,-fan*.6,tip-1.65,fan*.65,tip,fan);
  ctx.bezierCurveTo(tip+1.8,fan*.91,-2,1.08,.9,1.02);
  ctx.closePath();ctx.fillStyle=art.colors[3];ctx.fill();
  ctx.strokeStyle='#f4e5b95e';ctx.lineWidth=.36;
  ctx.beginPath();
  for(const amount of [-.72,-.34,.34,.72]){
    ctx.moveTo(-.55,.2);ctx.quadraticCurveTo(-2,amount*fan*.42,tip+.45+Math.abs(amount)*.3,amount*fan);
  }
  ctx.stroke();ctx.restore();
}

function drawFishDorsal(art){
  const {depth,dorsal,colors}=art;
  ctx.fillStyle=colors[3];ctx.beginPath();
  if(dorsal==='long'||dorsal==='spines'){
    const start=dorsal==='spines'?4.5:5.6;
    ctx.moveTo(start,-depth*.65);
    ctx.lineTo(start-1.6,-depth-1.9);
    if(dorsal==='spines'){
      for(let i=1;i<=5;i++){
        ctx.lineTo(start-1.6-i*1.35,-depth-1.6+i*.18);
        ctx.lineTo(start-2.2-i*1.35,-depth-1.95+i*.2);
      }
      ctx.lineTo(-8,-1.3);
    }else ctx.bezierCurveTo(-1.8,-depth-1.75,-7,-depth*.77,-9.6,-1.2);
  }else{
    const length=dorsal==='pointed'?3.15:1.7;
    ctx.moveTo(3.35,-depth*.68);
    ctx.quadraticCurveTo(2,-depth-length*.7,1.35,-depth-length);
    ctx.quadraticCurveTo(.5,-depth-length*.34,-2.7,-depth*.85);
  }
  ctx.lineTo(1,0);ctx.closePath();ctx.fill();
  if(art.mark==='stripe'){
    ctx.beginPath();ctx.moveTo(-5.7,-depth*.56);ctx.quadraticCurveTo(-6.2,-depth-1,-7.8,-depth*.45);
    ctx.lineTo(-8.7,-.4);ctx.fill();
  }
}

function drawFishMarkings(art,outline){
  const {mark,depth}=art;
  ctx.save();ctx.clip(outline);
  if(mark==='bands'||mark==='perch'){
    ctx.strokeStyle=mark==='bands'?'#283e386f':'#37492965';ctx.lineWidth=mark==='bands'?1.25:1.05;
    ctx.beginPath();
    for(let x=-7;x<=5;x+=2.65){
      ctx.moveTo(x+1,-depth);ctx.quadraticCurveTo(x+1.45,-depth*.08,x-.3,depth*.69);
    }
    ctx.stroke();
  }else if(mark==='mottle'||mark==='spots'){
    for(let i=0;i<15;i++){
      const x=-7+(i*37%126)/10,y=(i*31%53-29)*depth/31;
      ctx.fillStyle=i%3===0?'#dcc09863':'#43392f88';
      ctx.beginPath();ctx.ellipse(x,y,mark==='spots'?.48:1.1,mark==='spots'?.38:.55,-.2,0,Math.PI*2);ctx.fill();
    }
  }else if(mark==='scale'||mark==='silver'){
    const spacing=mark==='scale'?2.0:1.55;
    ctx.strokeStyle=mark==='scale'?'#614b3759':'#e8ead76a';ctx.lineWidth=.45;ctx.beginPath();
    for(let row=-1;row<=2;row++)for(let x=-7.5+(row%2)*.85;x<6.7;x+=spacing){
      const y=row*depth*.36;
      ctx.moveTo(x+.55,y-.65);ctx.quadraticCurveTo(x-.75,y,x+.55,y+.65);
    }
    ctx.stroke();
  }else{
    ctx.strokeStyle='#dce4cb60';ctx.lineWidth=.7;ctx.beginPath();
    ctx.moveTo(-9,-.2);ctx.bezierCurveTo(-4,-.55,2,.4,8,.12);ctx.stroke();
  }
  ctx.restore();
}

function drawFishHead(art,beat){
  const eyeX=art.lowEye?9.45:8.65,eyeY=art.lowEye?.45:-art.depth*.29;
  ctx.strokeStyle='#3a473d9f';ctx.lineWidth=.58;ctx.beginPath();
  ctx.moveTo(6.4,-art.depth*.68);ctx.quadraticCurveTo(4.5,.1,6.2,art.depth*.68);
  ctx.moveTo(10.25,.7);ctx.quadraticCurveTo(11.35,.47,12.05,.18);ctx.stroke();
  ctx.fillStyle='#f4dda3';ctx.beginPath();ctx.ellipse(eyeX,eyeY,.91,.84,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#283434';ctx.beginPath();ctx.ellipse(eyeX+.12,eyeY,.51,.53,0,0,Math.PI*2);ctx.fill();
  if(art.whiskers){
    const reach=art.whiskers;
    ctx.strokeStyle='#dfceb1b5';ctx.lineWidth=.46;ctx.beginPath();
    for(const side of [-1,1]){
      ctx.moveTo(11.15,side*.56);
      ctx.quadraticCurveTo(11.8-reach*.25,side*reach*.65,11.4-reach*.73,side*(1.3+reach*.6)+beat*.55);
    }
    ctx.stroke();
  }
}

function drawFishSprite(id,x,y,{heading=0,size=1,phase=0,alpha=1}={}){
  const art=FISH_ART[id]||FISH_ART.ro,outline=FISH_BODIES[id]||FISH_BODIES.ro;
  const beat=Math.sin(phase),{colors,depth}=art;
  ctx.save();ctx.translate(x,y);ctx.rotate(heading);ctx.scale(art.length/12*size,size);
  ctx.globalAlpha*=alpha;ctx.lineCap='round';ctx.lineJoin='round';
  drawFishTail(art,beat);drawFishDorsal(art);
  ctx.fillStyle=colors[3];ctx.beginPath();
  ctx.moveTo(-2,depth*.78);ctx.quadraticCurveTo(-4.25,depth+1.75,-6.7,depth*.55);ctx.lineTo(-4,depth*.35);ctx.fill();
  const skin=ctx.createLinearGradient(0,-depth,0,depth);
  skin.addColorStop(0,colors[0]);skin.addColorStop(.51,colors[1]);skin.addColorStop(1,colors[2]);
  ctx.fillStyle=skin;ctx.fill(outline);
  ctx.strokeStyle=colors[0];ctx.lineWidth=.47;ctx.stroke(outline);
  drawFishMarkings(art,outline);
  ctx.fillStyle=colors[3];ctx.beginPath();
  ctx.moveTo(5.3,depth*.29);ctx.quadraticCurveTo(2.8,depth*1.14,-.9,depth*(.84+beat*.08));
  ctx.quadraticCurveTo(.6,depth*.36,4.6,depth*.16);ctx.fill();
  drawFishHead(art,beat);
  ctx.restore();
}

function drawPondFish({x,y,w,h}){
  const fishCount=S.pond.length;
  if(!fishCount)return;
  const cols=Math.min(4,Math.ceil(Math.sqrt(fishCount*1.65))),rows=Math.ceil(fishCount/cols);
  const cellWidth=(w-30)/cols,cellHeight=(h-30)/rows;
  ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,14);ctx.clip();
  S.pond.forEach((fish,i)=>{
    const growth=Math.min(1,Math.max(0,fish.p/FRY.time)),phase=t*(.49+(i%3)*.08)+i*2.31;
    const dir=i%2===0?1:-1,orbit=dir*phase;
    const rx=Math.min(36,cellWidth*.34),ry=Math.min(19,cellHeight*.36);
    const px=x+15+(i%cols+.5)*cellWidth+rx*Math.cos(orbit);
    const py=y+15+(Math.floor(i/cols)+.5)*cellHeight+ry*Math.sin(orbit);
    const heading=Math.atan2(dir*ry*Math.cos(orbit),-dir*rx*Math.sin(orbit));
    const size=.48+growth*.48,alpha=.64+growth*.26+Math.sin(phase*.78)*.055;
    drawFishSprite(fish.id,px,py,{heading,size,phase:phase*6.3,alpha});
    if(i%3===0){
      const pulse=(t*.52+i*.17)%1;
      ctx.strokeStyle='rgba(221,250,231,'+(.22*(1-pulse))+')';ctx.lineWidth=.75;
      ctx.beginPath();ctx.ellipse(px+3,py-3,3+pulse*12,1.4+pulse*5,0,0,Math.PI*2);ctx.stroke();
    }
  });
  ctx.restore();
}
