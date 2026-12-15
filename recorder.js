const deck=new Image();
deck.src='assets/deck.jpg';
const hand=new FontFace('TapePen','url(assets/Caveat.ttf)');
document.fonts.add(hand);
const penReady=hand.load().catch(()=>null);
// With a constant linear tape speed, the wound area changes linearly.
// Integrating speed / radius gives an angle proportional to radius change.
const spoolFactor=m=>2*Math.PI*21/150*(m.buffer?.duration||36)/36;
const cabinet={x:619,y:292,w:195,height:1740};
function disc(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function spool(c,x,y,r,theta,label,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale);
  c.shadowColor='#130900a0';c.shadowOffsetY=8;c.shadowBlur=12;
  disc(c,0,0,230,'#36291f');c.shadowColor='transparent';
  disc(c,0,0,226,'#665c50');disc(c,0,0,r,'#2b1910');
  for(let i=66;i<r;i+=3.7)discRing(c,i,'#9f7c5529',1);
  const metal=c.createLinearGradient(-140,-180,135,175);
  ['#65594b','#bfaf99','#f6e9ce','#a59378','#dbcdb8','#837563'].forEach((v,i)=>metal.addColorStop(i/5,v));
  // The studio light stays put while the punched aluminum flanges turn.
  c.rotate(theta);
  const flange=new Path2D();flange.arc(0,0,228,0,Math.PI*2);
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;
    const pt=(r,t)=>[r*Math.cos(a+t),r*Math.sin(a+t)];
    flange.moveTo(...pt(202,.14));
    flange.arc(0,0,202,a+.14,a+1.23);
    flange.quadraticCurveTo(...pt(202,1.39),...pt(177,1.375));
    flange.lineTo(...pt(98,1.24));
    flange.quadraticCurveTo(...pt(79,1.17),...pt(79,1.00));
    flange.arc(0,0,79,a+1,a+.37,true);
    flange.quadraticCurveTo(...pt(79,.2),...pt(98,.13));
    flange.lineTo(...pt(177,-.005));
    flange.quadraticCurveTo(...pt(202,-.02),...pt(202,.14));flange.closePath();
  }
  c.save();c.rotate(-theta);c.fillStyle=metal;c.rotate(theta);
  c.shadowColor='#0d0605ba';c.shadowBlur=6;c.shadowOffsetY=5;
  c.fill(flange,'evenodd');c.shadowColor='transparent';
  c.clip(flange,'evenodd');
  c.globalAlpha=.22;c.drawImage(deck,425,135,418,340,-231,-231,462,462);
  c.globalAlpha=1;discRing(c,219,'#fff2d89a',2);discRing(c,211,'#251a0e79',1.3);
  c.restore();c.strokeStyle='#685440';c.lineWidth=2;c.stroke(flange);
  c.save();c.rotate(-.14);
  c.fillStyle='#403627';c.font='bold 20px Courier';c.textAlign='center';c.fillText(label,0,-145);c.restore();
  for(let i=0;i<3;i++){c.rotate(2*Math.PI/3);disc(c,61,0,5,'#362920');disc(c,60,-1,3,'#c9b59a')}
  disc(c,0,0,56,'#392e26');disc(c,0,0,46,metal);disc(c,0,0,27,'#362d27');disc(c,0,0,15,metal);
  c.restore();
}
function discRing(c,r,ink,line){
  c.strokeStyle=ink;c.lineWidth=line;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
}
function drawDeck(c,m,load=1){
  c.save();c.drawImage(deck,0,0,1254,1254);
  const p=m.progress,r1=Math.sqrt(64**2+(214**2-64**2)*(1-p)),r2=Math.sqrt(64**2+(214**2-64**2)*p);
  if(load>.86){
    // Solve the outer tangent for each changing pack radius. Both reels
    // rotate counterclockwise, with equal tape speed at the two rims.
    function tangent(x,r,X,Y,side){
      const a=Math.atan2(Y-280,X-x)+side*Math.acos(r/Math.hypot(X-x,Y-280));
      return [x+r*Math.cos(a),280+r*Math.sin(a)];
    }
    c.strokeStyle='#24130b';c.lineWidth=6;c.beginPath();
    c.moveTo(...tangent(328,r1,111,603,1));c.lineTo(111,603);
    c.quadraticCurveTo(102,657,162,670);c.lineTo(375,678);c.lineTo(530,691);
    c.lineTo(725,691);c.lineTo(890,678);c.lineTo(1110,665);
    c.quadraticCurveTo(1150,650,1141,596);c.lineTo(...tangent(932,r2,1141,596,-1));c.stroke();
    c.save();c.lineWidth=1.75;c.strokeStyle='#bd91685c';c.setLineDash([9,84,3,143]);
    c.lineDashOffset=-m.time*spoolFactor(m)*(214**2-64**2)/(2*(m.buffer?.duration||36));c.stroke();c.restore();
  }
  const factor=spoolFactor(m);
  spool(c,932,280,r2,-factor*(r2-64),'AMPEX');

  for(const [i,x] of [290,676].entries()){
    // Restore the scale behind the photographed resting needle.
    c.save();c.beginPath();c.moveTo(x-112,1024);c.lineTo(x-25,1110);c.lineTo(x-9,1110);c.lineTo(x-101,1024);c.clip();
    c.drawImage(deck,x-79,1022,100,90,x-119,1022,100,90);c.restore();
    c.save();c.translate(x,1107);c.rotate(-.87+1.72*m.meters[i]);
    c.fillStyle='#321807';c.fillRect(-2,-132,4,132);c.restore();
  }
  c.save();c.translate(1035,1043);c.rotate((m.volume-.5)*4.55);
  c.beginPath();c.arc(0,0,88,0,2*Math.PI);c.clip();c.drawImage(deck,-1035,-1043,1254,1254);c.restore();
  if(m.node){c.fillStyle='#160b0266';c.fillRect(686,799,114,77)}
  c.fillStyle='#311d10';c.fillRect(0,1254,1254,486);
  boxes.forEach((box,i)=>{
    c.save();c.translate(28+(m.index===i?10-34*Math.sin(load*Math.PI):0),1270+i*150);c.rotate([-.004,.006,-.008][i]);
    c.shadowColor='#140b07';c.shadowBlur=11;c.shadowOffsetY=7;
    c.fillStyle=['#97734b','#7f4128','#504837'][i];c.fillRect(0,0,1190,142);
    c.shadowColor='transparent';c.fillStyle=['#e3cd9e','#d9ba88','#dfd0ac'][i];c.fillRect(26,9,1132,121);
    c.globalAlpha=.24;c.drawImage(deck,60,58,600,76,26,9,1132,121);c.globalAlpha=1;
    c.drawImage(deck,81,10,837,12,0,132,1190,8);
    c.fillStyle='#3e210d56';c.fillRect(25,9,4,115);
    c.fillRect(1149,9,8,119);
    c.fillStyle=box.ink;c.font='74px TapePen, cursive';
    c.fillText(box.band,48,91,385);
    c.font='68px TapePen, cursive';c.fillText(box.venue,470,94,363);
    c.font='62px TapePen, cursive';c.fillText(tapeLabel(box),902,93);
    if(m.index===i){c.fillStyle='#d6a15e';c.fillRect(2,7,12,123)}
    c.restore();
  });
  c.restore();
}

// Map only the front face and the three paper spines. The side panels,
// shelf lip, seams, shadows and box lids belong to the room photograph.
const spines=[[844,431,115,17],[844,452,115,16],[842,472,116,17]];
function paintShelf(c,rack,m,load){
  c.save();
  c.beginPath();c.moveTo(625,298);c.lineTo(810,298);c.lineTo(807,479);c.lineTo(626,481);c.closePath();c.clip();
  c.drawImage(rack,37,37,1180,1166,624,297,187,185);
  c.restore();
  spines.forEach(([x,y,w,h],i)=>{
    c.save();c.translate(x,y+h*.5);c.rotate([-.015,-.008,.012][i]);
    c.drawImage(rack,30,1280+150*i,1122,119,0,-h*.5,w,h);
    c.restore();
  });
  const travel=1-load;
  const unit=cabinet.w/1254;
  c.translate(cabinet.x+unit*328+232*travel,cabinet.y+unit*280+(103+20*m.index)*travel);
  c.scale(unit,unit);
  const radius=Math.sqrt(64**2+(214**2-64**2)*(1-m.progress));
  spool(c,0,0,radius,-spoolFactor(m)*(214-radius)-travel*.4,
    tapeLabel(boxes[m.index]),1-.48*travel);
}
