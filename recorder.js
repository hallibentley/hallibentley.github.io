const deck=new Image(),spines=new Image();
deck.src='assets/m8.png';spines.src='assets/concert-boxes.png';
const penReady=spines.decode();
const deckScale=200/768,keys=['rewind','forward','stopped','playing','paused'];
const keyX=i=>98+(42+75*i)*1.5;
function paintShelf(c,m){
  const swap=m.loading,t=swap?unit((performance.now()-swap.start)/(swap.ms||1)):0;
  const TAU=Math.PI*2,progress=m.progress;
  function circle(x,y,r){c.beginPath();c.arc(x,y,r,0,TAU)}
  function art(){c.drawImage(deck,0,0,768,768)}
  function crop(x,y,w,h,dx,dy,dw,dh){
    const k=deck.naturalWidth/768;
    c.drawImage(deck,x*k,y*k,w*k,h*k,dx,dy,dw,dh);
  }
  const outgoing=swap&&t<.5;
  const brake=swap?swap.coast*(1-(1-unit(t/.055))**2):0;
  function reel(right,p){
    // Wound area is proportional to tape length. Integrating inverse radius
    // gives a continuous angle even when reversing at an arbitrary position.
    const r=Math.sqrt(65**2+(150**2-65**2)*(right?p:1-p));
    let angle=(right?65-r:r-150)*1.34*(m.duration||36)/36+(right?m.hub||0:0);
    if(swap){
      const pack=Math.sqrt(65**2+(150**2-65**2)*(right?swap.progress:1-swap.progress));
      angle=(right?65-pack:pack-150)*1.34*(swap.duration||36)/36-brake+(right?swap.hub:0);
      if(!right&&!outgoing)angle=0;
    }
    c.save();c.scale(1,1.04);circle(0,0,170);c.clip();c.rotate(angle);
    c.scale(1,1/1.04);c.translate(right?-562:-203,right?-193:-191);art();
    c.translate(right?562:203,right?193:191);
    for(let i=0;i<3;i++){
      c.save();c.rotate(i*TAU/3);
      c.beginPath();c.moveTo(-67,-119);c.bezierCurveTo(-76,-162,76,-162,67,-119);
      c.lineTo(35,-68);c.quadraticCurveTo(30,-59,18,-62);c.lineTo(-18,-62);
      c.quadraticCurveTo(-30,-59,-35,-68);c.closePath();c.clip();
      const g=c.createRadialGradient(0,0,59,0,0,155);
      g.addColorStop(0,'#261910');g.addColorStop(.6,'#594638');g.addColorStop(1,'#30251e');
      c.fillStyle=g;c.beginPath();c.arc(0,0,160,0,TAU);c.arc(0,0,r,0,TAU,true);c.fill();
      // Retain a little texture from the shaded backing through the slots.
      c.globalAlpha=.34;c.clip();crop(495,40,136,100,-68,-153,136,100);
      c.restore();
    }
    c.restore();
  }
  c.save();c.translate(613,290);c.scale(deckScale,deckScale);art();
  const thread=swap?1-glide((t-.055)/.105)+glide((t-.875)/.125):1;
  if(swap){
    const g=c.createRadialGradient(0,0,20,0,0,181);
    g.addColorStop(0,'#231913');g.addColorStop(.93,'#493628');g.addColorStop(1,'#181310');
    c.save();c.translate(203,191);c.scale(1,1.04);
    c.fillStyle=g;circle(0,0,170);c.fill();c.clip();
    // Use the blank brushed strip above the transport keys.
    c.globalAlpha=.23;crop(35,467,60,23,-170,-170,340,340);
    c.globalAlpha=1;
    for(const [r,color] of [[158,'#241e18'],[154,'#73604b'],[138,'#463a2c'],[58,'#231b16'],[52,'#675644']]){
      c.strokeStyle=color;c.lineWidth=3;circle(0,0,r);c.stroke();
    }
    circle(0,0,30);c.clip();crop(171,159,64,64,-32,-32,64,64);
    c.restore();

    // Clear only the short spans between guides. Keep the original rollers
    // and head cover in front of the leader as it takes up slack.
    c.save();c.globalAlpha=unit((1-thread)*12);
    const spans=[[93,347,107,382],[148,413,205,429],[212,429,262,415],
                 [496,416,548,430],[552,430,613,414],[649,386,667,348]];
    c.save();
    for(const [x,y,u,v] of spans){
      const n=Math.hypot(u-x,v-y);
      c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));
      crop(x<380?51:685,391,19,8,0,-4,n,8);
      c.restore();
    }
    c.strokeStyle='#3e1d0e';c.lineWidth=5;
    c.beginPath();
    spans.forEach(([x,y,u,v],i)=>{
      const p=unit(thread*spans.length-i);
      c.moveTo(x,y);c.quadraticCurveTo(x+(u-x)*p*.5,y+(v-y)*p*.5+20*(1-thread)*p,x+(u-x)*p,y+(v-y)*p);
    });
    c.stroke();c.restore();c.restore();
  }else{c.save();c.translate(203,191);reel(false,progress);c.restore()}
  c.save();c.translate(562,193);reel(true,swap?swap.progress*(1-glide((t-.055)/.105)):progress);c.restore();
  // Widen the mechanical key bank inside the existing fascia for touch.
  crop(24,471,166,115,24,471,74,115);
  crop(190,471,380,115,98,471,570,115);
  crop(570,471,173,115,668,471,75,115);
  const i=keys.indexOf(m.state);
  if(!swap&&i>=0&&(i!==2||performance.now()<m.pressed)){
    c.fillStyle='#150f0b';c.fillRect(keyX(i)-51,504,102,65);
    crop(199+i*75,504,66,66,keyX(i)-49,517,99,53);
    c.fillStyle='#13090455';c.fillRect(keyX(i)-49,517,99,53);
  }
  c.save();circle(645,673,52);c.clip();c.translate(645,673);c.rotate((m.volume-.5)*4.7);
  c.translate(-645,-673);art();c.restore();
  m.meters.forEach((v,j)=>{
    c.save();c.translate(189+j*243,706);c.beginPath();c.rect(-90,-86,180,86);c.clip();
    c.rotate(-.94+1.9*v);c.fillStyle='#321a0d';c.fillRect(-1.55,-67,3.1,70);c.restore();
  });
  c.restore();
  // The case backs, lids and worn label edges travel as one piece.
  // Run the same physical path backwards for the incoming tape.
  const phase=outgoing?(t-.035)/.465:(.895-t)/.395;
  const step=(a,b)=>settle((phase-a)/(b-a));
  const pull=swap?step(0,.205)*(1-step(.81,1)):0;
  const open=swap?step(.208,.36)*(1-step(.705,.815)):0;
  const free=step(.295,.395),carry=step(.383,.636),down=step(.62,.697);
  const y0=tapeY(0);
  c.save();c.translate(827,y0+(swap?24*settle((pull-.46)/.5):0));
  c.transform(1,0,.92,1,0,0);c.drawImage(roomImage,848,422,88,7,0,-8,141,8);c.restore();
  function spine(b,x,y,width,height){
    c.drawImage(spines,0,b.top,spines.width,b.bottom-b.top,x,y,width,height);
  }
  // Pull one case clear of its slot, keeping its original spine on
  // the front lip. The lid hinges about the far edge of the tray.
  const active=swap?(outgoing?swap.from:swap.to):-1;
  function caseFront(b){
    c.save();c.transform(1,1,0,1,0,0);
    spine(b,-7,0,8,tapeHeight);
    c.fillStyle='#24160899';c.fillRect(-7,0,8,tapeHeight);c.restore();
    spine(b,0,0,141,tapeHeight);
  }
  // Support the remaining stack as the selected case clears its neighbours.
  const gap=24*settle((pull-.46)/.5);
  boxes.forEach((b,i)=>{
    c.save();c.translate(827,tapeY(i)+(i<active?gap:0));c.rotate(b.angle);
    if(i!==active||!pull){
      c.fillStyle='#21160f';c.fillRect(-1,-1,143,tapeHeight+1);
    }
    if(m.inspect?.index!==i&&(i!==active||!pull))caseFront(b);
    c.restore();
  });
  if(m.inspect){
    const {index,amount}=m.inspect,b=boxes[index];
    const k=1+1.32*amount;
    c.save();
    c.translate(897.5-110*amount,tapeY(index)+12-(tapeY(index)+12-350)*amount);
    c.rotate(b.angle-.024*amount);c.scale(k,k);
    c.shadowColor='rgba(20,10,3,'+(.65*amount)+')';c.shadowBlur=18*amount;c.shadowOffsetY=20*amount;
    spine(b,-70.5,-12,141,tapeHeight);c.restore();
  }
  if(!swap)return;
  const b=boxes[active],x=827-12*pull;
  const y=tapeY(active)+(465-tapeY(active))*settle(pull)+3*pull;
  const angle=b.angle-.012*pull;
  // Local shelf units. A 126-deep case, 89-diameter flanges and a
  // 10-thick pack share one foreshortening axis. The hinge stays at
  // the back crease even when the cover turns edge-on.
  const elevation=.365, depth=126*Math.sin(elevation)*pull;
  const hinge=-depth, theta=open*1.92;
  const tip=hinge+126*pull*Math.sin(elevation-theta);
  const lip=1.55*Math.cos(elevation-theta);
  function inCase(){
    c.save();c.translate(x,y);c.rotate(angle);
  }
  function board(top,bottom,inside){
    const h=bottom-top;
    if(Math.abs(h)<.05)return;
    c.save();c.translate(0,top);c.scale(1,h/126);
    c.fillStyle=inside?'#b69b75':'#795c40';c.fillRect(0,0,141,126);
    // A section of the existing unlettered cabinet stock supplies grain.
    c.globalAlpha=.34;c.drawImage(roomImage,849,344,93,46,0,0,141,126);
    // Keep the grain fine by sampling the unmarked left paper margin.
    c.globalCompositeOperation='multiply';c.globalAlpha=.22;
    const px=spines.naturalWidth/400;
    for(let col=0;col<8;col++){
      c.save();c.translate(col*18+(col%2)*18,0);c.scale(col%2?-1:1,1);
      c.drawImage(spines,101*px,101*px,16*px,12*px,0,0,18,126);c.restore();
    }
    c.globalCompositeOperation='source-over';
    c.globalAlpha=1;
    const fall=c.createLinearGradient(0,0,0,126);
    fall.addColorStop(0,'#241205a6');fall.addColorStop(.09,'#32180546');
    fall.addColorStop(.8,'#4025110a');fall.addColorStop(1,'#29120145');
    c.fillStyle=fall;c.fillRect(0,0,141,126);
    c.strokeStyle='#39221088';c.lineWidth=1.4;c.strokeRect(2,2,137,122);
    c.strokeStyle='#e6cc9e66';c.strokeRect(4,4,133,118);
    c.restore();
  }
  if(pull){
    inCase();
    c.shadowColor='rgba(18,10,4,'+.66*pull+')';c.shadowBlur=17*pull;c.shadowOffsetY=13*pull;
    c.fillStyle='#291b10';c.fillRect(0,hinge,141,depth+22);c.restore();
    inCase();
    if(tip<hinge){
      board(hinge,tip,true);
      c.fillStyle='#e2c097';c.fillRect(0,tip,141,lip);
    }
    // Tray floor is recessed below the visible rim.
    board(hinge+17,17,true);
    c.save();c.translate(70.5,17-depth/2);c.scale(1,Math.sin(elevation));
    const recess=c.createRadialGradient(0,0,29,0,0,52);
    recess.addColorStop(0,'#533e29');recess.addColorStop(.94,'#47301c');
    recess.addColorStop(.97,'#271a0e');recess.addColorStop(1,'#cfb481');
    c.globalAlpha=open;c.fillStyle=recess;circle(0,0,52);c.fill();c.restore();
    c.fillStyle='#50331d';c.fillRect(0,hinge,141,17);
    c.fillStyle='#c5a77a';c.fillRect(0,hinge,141,1.25);
    for(const side of [0,138]){
      c.fillStyle='#644126';c.fillRect(side,hinge,3,depth+16);
      c.fillStyle='#ddc297';c.fillRect(side,hinge,2,depth);
    }
    c.restore();
  }
  // Withdraw along the spindle first. The loose reel clears the guides,
  // rotates in transit, then lowers vertically between the case walls.
  // The last leg runs in reverse before a new reel touches the spindle.
  const sx=613+203*deckScale,sy=290+191*deckScale;
  const tx=x+70.5*Math.cos(angle)+16*Math.sin(angle);
  const ty=y+70.5*Math.sin(angle)-16*Math.cos(angle);
  const tilt=(Math.PI/2-elevation)*step(.41,.624);
  const cx=sx-2.5*free+(tx-sx+2.5)*carry;
  const cy=sy+4*free+(ty-36-sy-4)*carry+36*down;
  const ry=170*deckScale*1.04*Math.cos(tilt);
  const thickness=10*Math.sin(tilt);
  function contact(x,y,rx,ry,shade){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const blur=c.createRadialGradient(0,0,.55,0,0,1);
    blur.addColorStop(0,'rgba(22,11,3,'+shade+')');blur.addColorStop(1,'rgba(22,11,3,0)');
    c.fillStyle=blur;circle(0,0,1);c.fill();c.restore();
  }
  if(open||carry<1){
    if(carry>.6)contact(tx,ty+11,54,21,(carry-.6)*(.5+1.55*down));
    if(free&&carry<.95)contact(cx+4,cy+9,51,ry+7,.46*free*(1-carry));
    c.save();c.translate(cx,cy);c.rotate(angle*carry);
    // Two flange rims separated by the darker wound tape edge.
    if(thickness>.01){
      for(const [dy,r,color] of [[1,1,'#706353'],[.91,1,'#bdac94'],[.82,.97,'#382316'],[.14,1,'#827365']]){
        c.fillStyle=color;c.beginPath();c.ellipse(0,dy*thickness,170*deckScale*r,ry*r,0,0,TAU);c.fill();
      }
    }
    c.scale(deckScale,deckScale*Math.cos(tilt));
    reel(false,outgoing?swap.progress:0);
    c.globalAlpha=free;
    c.fillStyle='#1c140e';circle(0,0,12);c.fill();
    c.strokeStyle='#dcc8a4';c.lineWidth=2;circle(0,0,13);c.stroke();
    c.fillStyle='rgba(57,29,9,'+(.17*Math.sin(tilt))+')';
    circle(0,0,170);c.fill();
    c.restore();
  }
  if(pull){
    inCase();
    // Only the outside face occludes the reel as the lid closes.
    if(tip>=hinge){
      board(hinge,tip,false);
      c.fillStyle='#d4b381';c.fillRect(0,tip-lip,141,lip);
    }
    caseFront(b);c.restore();
  }
}
