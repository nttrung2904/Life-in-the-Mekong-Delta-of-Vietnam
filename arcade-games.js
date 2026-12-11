const ARCADE_STAKES=[5,10,20,50,100];
const ARCADE_PLAYERS=['Bạn','Chú Sáu','Cô Năm','Anh Ba'];
const CARD_RANKS=['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
const CARD_SUITS=['♠','♣','♦','♥'];
const CARD_POINTS=[3,4,5,6,7,8,9,10,10,10,10,1,2];
const REEL_SYMBOLS=['🍉','🌾','⭐'];
const BAU_SYMBOLS=[['Bầu','🍐'],['Cua','🦀'],['Tôm','🦐'],['Cá','🐟'],['Gà','🐓'],['Nai','🦌']];
const ARCADE_GAMES=[
  {id:'spin',title:'Vòng xoay may mắn',icon:'🎡',detail:'Ba hình giống nhau nhận 8 lần tiền cược.'},
  {id:'tien',title:'Tiến lên miền Nam',icon:'♠',detail:'Đánh hết 13 lá trước ba NPC để nhận 4 lần tiền cược.'},
  {id:'xi',title:'Xì dách',icon:'♦',detail:'Rút bài hoặc dằn để so với Chú Sáu. Thắng nhận gấp đôi, hòa hoàn tiền.'},
  {id:'cao',title:'Bài cào',icon:'♥',detail:'So ba lá với Cô Năm. Thắng nhận gấp đôi, hòa hoàn tiền.'},
  {id:'bau',title:'Bầu cua',icon:'🦀',detail:'Chọn một hoặc nhiều cửa. Mỗi lần hình xuất hiện, cửa đó lời một lần cược.'},
  {id:'loto',title:'Lô tô',icon:'🎟️',detail:'Dò đủ 5 số trên một hàng trước hai NPC để thắng. Đồng thắng thì chia thưởng.'},
];

const cardRank=card=>Math.floor(card/4);
const cardText=card=>CARD_RANKS[cardRank(card)]+CARD_SUITS[card%4];
const byCard=(a,b)=>a-b;
const range=(size,start=0)=>Array.from({length:size},(_,i)=>i+start);
const randomIndex=size=>Math.floor(Math.random()*size);

function shuffled(values,pickIndex=randomIndex){
  const result=values.slice();
  for(let i=result.length-1;i>0;i--){
    const j=pickIndex(i+1);
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}

function dealArcadeCards(seats,perSeat){
  const entropy=crypto.getRandomValues(new Uint32Array(52));
  const deck=shuffled(range(52),size=>{
    const max=2**32-(2**32%size),word=entropy.subarray(size-1,size);
    while(word[0]>=max)crypto.getRandomValues(word);
    return word[0]%size;
  });
  const hands=range(seats).map(()=>[]);
  for(let i=0;i<perSeat;i++)for(const hand of hands)hand.push(deck.pop());
  return {hands,deck};
}

function finishArcadeRound(round,prize,message){
  round.status='done';round.prize=prize;round.message=message;
}

function makeArcadeRound(id,bet,picks=[]){
  const round={id,bet,cost:bet,status:'playing'};
  switch(id){
    case 'spin': {
      round.reels=range(3).map(()=>randomIndex(REEL_SYMBOLS.length));
      const won=round.reels.every(symbol=>symbol===round.reels[0]);
      finishArcadeRound(round,won?bet*8:0,won?'Trúng thưởng! Cả ba hình đều giống nhau.':'Ba hình chưa trùng nhau.');
      break;
    }
    case 'bau': {
      round.picks=picks.slice();round.cost=bet*picks.length;
      round.dice=range(3).map(()=>randomIndex(BAU_SYMBOLS.length));
      round.npcPicks=shuffled(range(BAU_SYMBOLS.length)).slice(0,2);
      const hits=picks.map(pick=>round.dice.filter(die=>die===pick).length);
      const prize=hits.reduce((total,count)=>total+(count?bet*(count+1):0),0);
      const matched=hits.filter(Boolean).length;
      finishArcadeRound(round,prize,matched?'Trúng '+matched+' cửa đã chọn.':'Các cửa đã chọn đều chưa trúng.');
      break;
    }
    case 'cao': {
      round.hands=dealArcadeCards(2,3).hands;
      const [player,opponent]=round.hands.map(caoScore);
      settleDuel(round,player.value,opponent.value,'Cô Năm');
      break;
    }
    case 'xi': {
      const {hands,deck}=dealArcadeCards(2,2);
      round.hands=hands;round.deck=deck;
      if(round.hands.some(hand=>xiScore(hand).value>=250))settleXi(round);
      break;
    }
    case 'tien': {
      round.hands=dealArcadeCards(4,13).hands.map(hand=>hand.sort(byCard));
      round.turn=round.hands.findIndex(hand=>hand.includes(0));
      round.first=true;round.pile=[];round.last=-1;round.passed=[];round.moves=['','','',''];
      const instant=round.hands.findIndex(hand=>hand.filter(card=>cardRank(card)===12).length===4);
      if(instant>=0)finishTien(round,instant,'tới trắng với tứ quý 2');
      break;
    }
    case 'loto': {
      round.tickets=range(3).map(makeLotoTicket);
      round.bag=shuffled(range(90,1));round.called=[];round.winners=[];
      break;
    }
  }
  return round;
}

function settleDuel(round,player,opponent,name){
  if(player>opponent)finishArcadeRound(round,round.bet*2,'Bạn thắng '+name+'!');
  else if(player===opponent)finishArcadeRound(round,round.bet,'Hòa với '+name+'.');
  else finishArcadeRound(round,0,name+' thắng ván này.');
}

function caoScore(cards){
  const ranks=cards.map(cardRank);
  if(ranks.every(rank=>rank===ranks[0])){
    const rankValue=ranks[0]===12?0:ranks[0]+1;
    return {value:20+rankValue,label:'Sáp '+CARD_RANKS[ranks[0]]};
  }
  if(ranks.every(rank=>rank>=8&&rank<=10))return {value:10,label:'Ba tây'};
  const points=ranks.reduce((sum,rank)=>sum+CARD_POINTS[rank],0)%10;
  return {value:points,label:points+' nút'};
}

function xiScore(cards){
  const ranks=cards.map(cardRank),aces=ranks.filter(rank=>rank===11).length;
  let points=ranks.reduce((sum,rank)=>sum+CARD_POINTS[rank],0);
  if(aces&&points+10<=21)points+=10;
  if(cards.length===2&&aces===2)return {points,value:300,label:'Xì bàn'};
  if(cards.length===2&&aces&&points===21)return {points,value:250,label:'Xì dách'};
  if(points>21)return {points,value:-1,label:points+' điểm · Quắc'};
  if(cards.length===5)return {points,value:150+21-points,label:points+' điểm · Ngũ linh'};
  return {points,value:points,label:points+' điểm'};
}

function settleXi(round){
  const [player,dealer]=round.hands,hand=xiScore(player);
  let house=xiScore(dealer);
  while(hand.value<250&&dealer.length<5&&house.value>=0&&house.value<17){
    dealer.push(round.deck.pop());house=xiScore(dealer);
  }
  settleDuel(round,hand.value,house.value,ARCADE_PLAYERS[1]);
}

function hitXi(round){
  const hand=round.hands[0];
  hand.push(round.deck.pop());
  if(xiScore(hand).points>=21||hand.length===5)settleXi(round);
}

function tienForm(cards){
  if(!cards.length)return null;
  const ordered=cards.slice().sort(byCard),high=ordered.at(-1),groups=[];
  for(const card of ordered){
    const rank=cardRank(card),last=groups.at(-1);
    if(last?.rank===rank)last.size++;
    else groups.push({rank,size:1});
  }
  const count=cards.length;
  if(groups.length===1)return {kind:['','single','pair','triple','four'][count],count,high};
  if(groups.length<3||cardRank(high)===12||!groups.every((group,i)=>group.rank===groups[0].rank+i))return null;
  if(groups.every(group=>group.size===1))return {kind:'straight',count,high};
  if(groups.every(group=>group.size===2))return {kind:'pairs',count,high};
  return null;
}

function beatsTien(form,previous){
  if(form.kind===previous.kind&&form.count===previous.count)return form.high>previous.high;
  const triplePairs=form.kind==='pairs'&&form.count>=6;
  const fourPairs=form.kind==='pairs'&&form.count>=8;
  if(cardRank(previous.high)===12){
    if(previous.kind==='single')return form.kind==='four'||triplePairs;
    if(previous.kind==='pair')return form.kind==='four'||fourPairs;
  }
  return fourPairs&&(previous.kind==='four'||previous.kind==='pairs'&&form.count>previous.count);
}

function tienError(round,cards){
  if(!cards.length)return 'Chọn bài để đánh.';
  const available=round.hands[round.turn];
  if(new Set(cards).size!==cards.length||!cards.every(card=>available.includes(card)))return 'Có lá bài không nằm trong tay.';
  const form=tienForm(cards);
  if(!form)return 'Hãy chọn một lá, đôi, sám, sảnh, tứ quý hoặc đôi thông.';
  if(round.first&&!cards.includes(0))return 'Lượt mở màn cần có 3♠.';
  if(round.pile.length&&!beatsTien(form,tienForm(round.pile)))return 'Bộ này chưa chặn được bài trên bàn.';
  return '';
}

function finishTien(round,seat,reason='đánh hết bài trước'){
  round.winner=seat;
  finishArcadeRound(round,seat===0?round.bet*4:0,ARCADE_PLAYERS[seat]+' '+reason+'!');
}

function playTien(round,cards){
  const seat=round.turn;
  if(cards.length){
    if(tienError(round,cards))return false;
    round.hands[seat]=round.hands[seat].filter(card=>!cards.includes(card));
    round.pile=cards.slice().sort(byCard);round.last=seat;round.first=false;
    round.moves[seat]=round.pile.map(cardText).join(' ');
    if(!round.hands[seat].length){finishTien(round,seat);return true}
  }else{
    if(!round.pile.length)return false;
    round.passed.push(seat);round.moves[seat]='Bỏ lượt';
  }
  let next=(seat+1)%4;
  while(next!==round.last&&round.passed.includes(next))next=(next+1)%4;
  if(next===round.last){
    round.pile=[];round.passed=[];round.moves=['','','',''];
  }
  round.turn=next;
  return true;
}

function tienMoves(hand){
  const ranks=range(13).map(rank=>hand.filter(card=>cardRank(card)===rank));
  const moves=hand.map(card=>[card]);
  for(const group of ranks){
    for(let mask=1;mask<(1<<group.length);mask++){
      const cards=group.filter((_,i)=>mask&(1<<i));
      if(cards.length>1)moves.push(cards);
    }
  }
  for(const perRank of [1,2]){
    for(let start=0;start<10;start++){
      const run=[];
      for(let rank=start;rank<12&&ranks[rank].length>=perRank;rank++){
        const group=ranks[rank];
        if(rank-start>=2){
          moves.push([...run,...group.slice(0,perRank)]);
          if(group.length>perRank)moves.push([...run,...group.slice(-perRank)]);
        }
        run.push(...group.slice(0,perRank));
      }
    }
  }
  return moves;
}

function botTien(round){
  const options=tienMoves(round.hands[round.turn]).filter(cards=>!tienError(round,cards));
  const ordering=round.pile.length
    ? (a,b)=>a.length-b.length||a.at(-1)-b.at(-1)
    : (a,b)=>b.length-a.length||a.at(-1)-b.at(-1);
  options.sort(ordering);
  return options[0]||[];
}

function makeLotoTicket(){
  const columns=range(9).map(i=>shuffled(range(i===0?9:i===8?11:10,i===0?1:i*10)));
  const rows=range(3).map(()=>{
    const active=shuffled(range(9)).slice(0,5);
    return columns.map((bag,i)=>active.includes(i)?bag.pop():0);
  });
  for(let i=0;i<9;i++){
    const values=rows.map(row=>row[i]).filter(Boolean).sort(byCard);
    for(const row of rows)if(row[i])row[i]=values.shift();
  }
  return rows;
}

function lotoProgress(ticket,drawn){
  return Math.max(...ticket.map(row=>row.filter(value=>value&&drawn.has(value)).length));
}

function callLoto(round,count){
  const drawn=new Set(round.called);
  for(let i=0;i<count&&round.bag.length;i++){
    const value=round.bag.pop();round.called.push(value);drawn.add(value);
    const winners=range(3).filter(seat=>lotoProgress(round.tickets[seat],drawn)===5);
    if(!winners.length)continue;
    round.winners=winners;
    const awarded=winners.includes(0)?Math.floor(round.bet*3/winners.length):0;
    const names=winners.map(seat=>ARCADE_PLAYERS[seat]).join(', ');
    finishArcadeRound(round,awarded,'Kinh! '+names+' đủ 5 số trên một hàng.');
    break;
  }
}

function loadArcade(saved){
  const games={};
  for(const {id} of ARCADE_GAMES){
    const round=saved?.[id];
    if(round?.id!==id||!ARCADE_STAKES.includes(round.bet)||!Number.isInteger(round.cost)||round.cost<round.bet||round.cost>round.bet*6)continue;
    const done=round.status==='done'&&Number.isInteger(round.prize)&&round.prize>=0&&typeof round.message==='string';
    if(!done&&round.status!=='playing')continue;
    if(validArcadeBoard(round,done))games[id]=round;
  }
  return games;
}

function validArcadeBoard(round,done){
  const list=(value,limit,length)=>Array.isArray(value)&&(length==null||value.length===length)&&
    value.every(n=>Number.isInteger(n)&&n>=0&&n<limit);
  const hands=(count,size)=>Array.isArray(round.hands)&&round.hands.length===count&&
    round.hands.every(hand=>list(hand,52,size));
  switch(round.id){
    case 'spin': return done&&list(round.reels,REEL_SYMBOLS.length,3);
    case 'bau': return done&&list(round.dice,6,3)&&list(round.picks,6,round.cost/round.bet)&&list(round.npcPicks,6,2);
    case 'cao': return done&&hands(2,3);
    case 'xi': return hands(2)&&list(round.deck,52)&&round.hands.every(hand=>hand.length>=2&&hand.length<=5)&&
      (done||round.deck.length>=4&&round.hands[0].length<5);
    case 'tien': return hands(4)&&list(round.pile,52)&&list(round.passed,4)&&Array.isArray(round.moves)&&round.moves.length===4&&
      list([round.turn],4)&&(!round.pile.length||list([round.last],4)&&Boolean(tienForm(round.pile)));
    case 'loto': return list(round.bag,91)&&list(round.called,91)&&Array.isArray(round.tickets)&&round.tickets.length===3&&
      round.tickets.every(ticket=>Array.isArray(ticket)&&ticket.length===3&&ticket.every(row=>list(row,91,9)));
    default: return false;
  }
}
