const ARCADE_START={spin:'Quay',tien:'Chia bài',xi:'Chia bài',cao:'Lật bài',bau:'Xóc bầu cua',loto:'Mở vé'};
let arcadeGame=null,arcadeStake=10,arcadeTimer=null,rollingRound=null;
const arcadePicks=new Set(),arcadeCards=new Set();

function arcadeElement(tag,className,label){
  const node=document.createElement(tag);
  if(className)node.className=className;
  if(label!=null)node.textContent=label;
  return node;
}

function arcadeButton(label,action,primary=false){
  const button=arcadeElement('button',primary?'b on':'b',label);
  button.type='button';button.onclick=action;
  return button;
}

function arcadeIsOpen(){return scene==='arcade'&&open&&!paused&&!$('arcade').hidden}

function resetArcadeView(){
  clearTimeout(arcadeTimer);arcadeTimer=null;
  arcadeGame=null;rollingRound=null;arcadeCards.clear();arcadePicks.clear();
}

function openArcade(){
  resetArcadeView();
  open=true;clearMovement();$('arcade').hidden=false;sfx('bell');
  renderArcade();
}

function chooseArcade(id){
  if(!arcadeIsOpen())return;
  resetArcadeView();arcadeGame=id;
  renderArcade();scheduleTien();
}

function leaveArcade(){
  if(!arcadeIsOpen())return;
  closeShop();leave();
}

function beginArcade(id){
  if(!arcadeIsOpen()||arcadeGame!==id||S.arcade[id]?.status==='playing'||rollingRound)return;
  const picks=[...arcadePicks],cost=arcadeStake*(id==='bau'?picks.length:1);
  if(cost<=0||cost>S.money)return;
  const round=makeArcadeRound(id,arcadeStake,picks);
  S.money-=round.cost;S.arcade[id]=round;arcadeCards.clear();
  if(id==='spin')rollingRound=round;
  settleArcadeChange(round);
  if(id==='spin'){
    arcadeTimer=setTimeout(()=>{
      rollingRound=null;arcadeTimer=null;
      if(arcadeIsOpen()&&arcadeGame==='spin'&&S.arcade.spin===round){
        sfx(round.prize?'coin':'clack');renderArcade();
      }
    },840);
  }
}

function settleArcadeChange(round){
  if(round.status==='done')S.money+=round.prize;
  if(rollingRound!==round)sfx(round.status==='done'&&round.prize?'coin':'clack');
  hud();save();renderArcade();scheduleTien();
}

function playArcade(round,action){
  if(!arcadeIsOpen()||arcadeGame!==round.id||S.arcade[round.id]!==round||round.status!=='playing')return;
  if(action()===false)return;
  settleArcadeChange(round);
}

function scheduleTien(){
  const round=S.arcade.tien;
  if(arcadeTimer!=null||arcadeGame!=='tien'||!arcadeIsOpen()||round?.status!=='playing'||round.turn===0)return;
  arcadeTimer=setTimeout(()=>{
    arcadeTimer=null;
    playArcade(round,()=>playTien(round,botTien(round)));
  },380);
}

function renderArcade(){
  const panel=$('arcadeBody');
  const game=ARCADE_GAMES.find(item=>item.id===arcadeGame);
  const rolling=rollingRound&&game?.id==='spin';
  $('arcadeTitle').textContent=game?.title||ARCADE_HALL.n;
  $('arcadeBalance').textContent='Tiền trong game '+(rolling?S.money-rollingRound.prize:S.money)+'đ';
  $('arcadeBack').hidden=!game;
  panel.replaceChildren();
  if(!game){
    const menu=arcadeElement('div','arcade-menu');
    for(const {id,title,icon} of ARCADE_GAMES){
      const button=arcadeButton('',()=>chooseArcade(id));
      button.classList.add('arcade-option');
      const symbol=arcadeElement('span','arcade-menu-icon',icon);
      symbol.setAttribute('aria-hidden','true');
      button.append(symbol,arcadeElement('strong','',title));
      if(S.arcade[id]?.status==='playing')button.append(arcadeElement('small','','Ván đang chơi'));
      menu.appendChild(button);
    }
    panel.append(menu);
    return;
  }
  const round=S.arcade[game.id];
  panel.append(arcadeElement('p','arcade-explain',game.detail));
  const renderers={spin:renderReels,tien:renderTien,xi:renderXi,cao:renderCao,bau:renderBau,loto:renderLoto};
  renderers[game.id](panel,round);
  if(round?.status==='done'&&!rolling){
    const amount=round.prize===round.cost?'Hoàn '+round.prize+'đ':round.prize?'Nhận '+round.prize+'đ':'Mất '+round.cost+'đ tiền cược';
    const result=arcadeElement('p','arcade-result'+(round.prize>round.cost?' won':''),round.message+' '+amount+'.');
    result.setAttribute('role','status');panel.append(result);
  }
  if(round?.status!=='playing'&&!rolling)renderArcadeStake(panel,game.id);
}

function renderArcadeStake(panel,id){
  const group=arcadeElement('div','arcade-wager');
  const label=arcadeElement('label','','Cược');
  const select=arcadeElement('select');
  for(const stake of ARCADE_STAKES){
    const option=arcadeElement('option','',stake+'đ');
    option.value=stake;select.append(option);
  }
  select.value=arcadeStake;label.append(select);
  const start=arcadeButton(ARCADE_START[id],()=>beginArcade(id),true);
  const info=arcadeElement('small','arcade-explain');
  const updateWager=()=>{
    arcadeStake=Number(select.value);
    const cost=arcadeStake*(id==='bau'?arcadePicks.size:1);
    start.disabled=!cost||S.money<cost;
    info.textContent=!cost?'Chọn cửa để đặt cược.':S.money<cost?'Thiếu '+(cost-S.money)+'đ.':id==='bau'?'Tổng cược '+cost+'đ.':'';
  };
  select.onchange=updateWager;updateWager();
  group.append(label,start,info);panel.append(group);
}

function renderReels(panel,round){
  const rolling=round&&round===rollingRound;
  const reels=arcadeElement('div','arcade-reels');
  const values=round?.reels||[0,1,2];
  values.forEach((value,index)=>{
    const cell=arcadeElement('div','arcade-reel');
    if(rolling){
      const strip=arcadeElement('div','arcade-strip');
      strip.style.animationDelay=-(index*.12)+'s';
      for(const symbol of [...REEL_SYMBOLS,REEL_SYMBOLS[0]])strip.append(arcadeElement('span','',symbol));
      cell.append(strip);
    }else cell.append(arcadeElement('span','',REEL_SYMBOLS[value]));
    reels.append(cell);
  });
  panel.append(reels);
  if(rolling){
    const status=arcadeElement('p','arcade-note','Đang quay…');
    status.setAttribute('role','status');panel.append(status);
  }
}

function arcadeCard(card){
  const red=card!=null&&card%4>=2;
  return arcadeElement('span','arcade-card'+(card==null?' covered':red?' red':''),card==null?'◆':cardText(card));
}

function showArcadeHand(parent,name,hand,score,covered=false){
  const section=arcadeElement('div','arcade-hand');
  section.append(arcadeElement('strong','',name+(score?' · '+score:'')));
  const cards=arcadeElement('div','arcade-cards');
  hand.forEach(card=>cards.append(arcadeCard(covered?null:card)));
  section.append(cards);parent.append(section);
}

function renderCao(panel,round){
  panel.append(arcadeElement('p','arcade-note','Cộng nút theo hàng đơn vị. Sáp lớn hơn ba tây, ba tây lớn hơn 9 nút.'));
  if(!round)return;
  const hands=arcadeElement('div','arcade-hands');
  round.hands.forEach((hand,i)=>showArcadeHand(hands,i===0?'Bạn':ARCADE_PLAYERS[2],hand,caoScore(hand).label));
  panel.append(hands);
}

function renderXi(panel,round){
  if(!round){panel.append(arcadeElement('p','arcade-note','Át tính 1 hoặc 11. Dằn từ 16 điểm. Cả hai cùng quắc thì hòa.'));return}
  const playing=round.status==='playing';
  const hands=arcadeElement('div','arcade-hands');
  round.hands.forEach((hand,i)=>showArcadeHand(hands,ARCADE_PLAYERS[i],hand,i===1&&playing?'':xiScore(hand).label,i===1&&playing));
  panel.append(hands);
  if(!playing)return;
  const actions=arcadeElement('div','arcade-actions');
  const stand=arcadeButton('Dằn bài',()=>playArcade(round,()=>{
    if(xiScore(round.hands[0]).points<16)return false;
    settleXi(round);
  }));
  stand.disabled=xiScore(round.hands[0]).points<16;
  actions.append(arcadeButton('Rút lá',()=>playArcade(round,()=>hitXi(round)),true),stand);
  if(stand.disabled)actions.append(arcadeElement('small','arcade-explain','Dằn được từ 16 điểm.'));
  panel.append(actions);
}

function renderBau(panel,round){
  if(round){
    const dice=arcadeElement('div','arcade-dice');
    round.dice.forEach(die=>dice.append(arcadeElement('span','',BAU_SYMBOLS[die][1])));
    panel.append(dice,arcadeElement('p','arcade-note','Bạn đặt '+round.picks.map(pick=>BAU_SYMBOLS[pick][0]).join(', ')+
      ' · '+ARCADE_PLAYERS[1]+' đặt '+BAU_SYMBOLS[round.npcPicks[0]][0]+' · '+ARCADE_PLAYERS[2]+' đặt '+BAU_SYMBOLS[round.npcPicks[1]][0]));
  }
  const choices=arcadeElement('div','arcade-choices');
  BAU_SYMBOLS.forEach(([name,icon],i)=>{
    const button=arcadeButton(icon+' '+name,()=>{
      if(!arcadeIsOpen()||arcadeGame!=='bau')return;
      if(arcadePicks.has(i))arcadePicks.delete(i);else arcadePicks.add(i);
      renderArcade();$('arcadeBody').querySelectorAll('.arcade-choices button')[i]?.focus();
    },arcadePicks.has(i));
    button.setAttribute('aria-pressed',String(arcadePicks.has(i)));choices.append(button);
  });
  panel.append(choices);
}

function renderTien(panel,round){
  if(!round){
    panel.append(arcadeElement('p','arcade-note','Mỗi ván mở bằng 3♠. Chặn bằng bộ cùng loại lớn hơn, hoặc dùng đôi thông và tứ quý để chặt 2.'));
    return;
  }
  const playing=round.status==='playing',canPlay=playing&&round.turn===0;
  const seats=arcadeElement('div','arcade-seats');
  ARCADE_PLAYERS.slice(1).forEach((name,i)=>{
    const seat=i+1,active=playing&&round.turn===seat;
    const chip=arcadeElement('div',active?'active':'');
    chip.append(arcadeElement('strong','',name),arcadeElement('small','',round.hands[seat].length+' lá'+(round.moves[seat]?' · '+round.moves[seat]:'')));
    seats.append(chip);
  });
  panel.append(seats);
  showArcadeHand(panel,round.pile.length?'Trên bàn · '+ARCADE_PLAYERS[round.last]:'Bàn trống',round.pile,'');
  const hand=arcadeElement('div','arcade-cards your-hand');
  const info=arcadeElement('p','arcade-note',playing?canPlay?round.first?'Đến lượt bạn. Bộ mở màn cần có 3♠.':'Đến lượt bạn. Chọn lá rồi đánh.':ARCADE_PLAYERS[round.turn]+' đang chọn bài.':'Bài còn lại của bạn');
  const submit=arcadeButton('Đánh bài',()=>playArcade(round,()=>{
    if(round.turn!==0)return false;
    const chosen=[...arcadeCards],error=tienError(round,chosen);
    if(error){info.textContent=error;return false}
    if(!playTien(round,chosen))return false;
    arcadeCards.clear();
  }),true);
  submit.disabled=!canPlay||!arcadeCards.size;
  for(const card of round.hands[0]){
    if(!canPlay){hand.append(arcadeCard(card));continue}
    const button=arcadeButton('',()=>{
      if(arcadeCards.has(card))arcadeCards.delete(card);else arcadeCards.add(card);
      const active=arcadeCards.has(card);
      button.setAttribute('aria-pressed',String(active));submit.disabled=!arcadeCards.size;
    });
    button.classList.add('arcade-card-button');button.setAttribute('aria-pressed',String(arcadeCards.has(card)));
    button.append(arcadeCard(card));hand.append(button);
  }
  info.setAttribute('role','status');panel.append(info,hand);
  if(canPlay){
    const pass=arcadeButton('Bỏ lượt',()=>playArcade(round,()=>{
      if(round.turn!==0||!playTien(round,[]))return false;
      arcadeCards.clear();
    }));
    pass.disabled=!round.pile.length;
    const actions=arcadeElement('div','arcade-actions');actions.append(submit,pass);panel.append(actions);
  }
}

function renderLoto(panel,round){
  if(!round){panel.append(arcadeElement('p','arcade-note','Ba hàng trên mỗi vé. Các số 1–90 được gọi từng số và tự đánh dấu trên vé.'));return}
  const called=new Set(round.called),board=arcadeElement('div','arcade-loto');
  round.tickets[0].forEach(row=>{
    const line=arcadeElement('div','arcade-loto-row');
    for(const value of row){
      const hit=called.has(value);
      line.append(arcadeElement('span',hit?'hit':value?'':'blank',value||'·'));
    }
    board.append(line);
  });
  const opponentProgress=round.tickets.slice(1).map((ticket,i)=>ARCADE_PLAYERS[i+1]+' '+lotoProgress(ticket,called)+'/5').join(' · ');
  const label=round.called.length?'Vừa gọi: '+round.called.slice(-8).join(', '):'Đã phát vé cho cả bàn.';
  panel.append(board,arcadeElement('p','arcade-note',label),arcadeElement('p','arcade-note',opponentProgress));
  if(round.status==='playing'){
    const actions=arcadeElement('div','arcade-actions');
    actions.append(arcadeButton('Gọi số',()=>playArcade(round,()=>callLoto(round,1)),true),
      arcadeButton('Gọi nhanh 5 số',()=>playArcade(round,()=>callLoto(round,5))));
    panel.append(actions);
  }
}
