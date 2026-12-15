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
  function reel(right,p){
    // Wound area is proportional to tape length. Integrating inverse radius
    // gives a continuous angle even when reversing at an arbitrary position.
    const r=Math.sqrt(65**2+(150**2-65**2)*(right?p:1-p));
    const angle=(right?65-r:r-150)*1.34*(m.duration||36)/36;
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
  const unload=swap&&t<.42,thread=swap?unload?1-glide(t/.16):glide((t-.76)/.24):1;
  if(swap){
    const g=c.createRadialGradient(0,0,20,0,0,181);
    g.addColorStop(0,'#231913');g.addColorStop(.93,'#493628');g.addColorStop(1,'#181310');
    c.fillStyle=g;c.save();c.translate(203,191);c.scale(1,1.04);circle(0,0,172);c.fill();c.restore();
    crop(187,176,32,32,187,176,32,32);
    // Clear only the short spans between guides. Keep the original rollers
    // and head cover in front of the leader as it takes up slack.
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
    c.stroke();c.restore();
  }else{c.save();c.translate(203,191);reel(false,progress);c.restore()}
  c.save();c.translate(562,193);reel(true,unload||!swap?progress:0);c.restore();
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
  const y0=tapeY(0);
  c.save();c.translate(827,y0);
  c.transform(1,0,.92,1,0,0);c.drawImage(roomImage,848,422,88,7,0,-8,141,8);c.restore();
  function spine(b,x,y,width,height){
    c.drawImage(spines,0,b.top,spines.width,b.bottom-b.top,x,y,width,height);
  }
  boxes.forEach((b,i)=>{
    const lift=swap&&i===(unload?swap.from:swap.to)?Math.sin(Math.PI*unit(unload?t/.42:(t-.42)/.58)):0;
    c.save();c.translate(827,tapeY(i));c.rotate(b.angle);
    c.save();c.transform(1,1,0,1,0,0);
    spine(b,-7,0,8,tapeHeight);
    c.fillStyle='#24160899';c.fillRect(-7,0,8,tapeHeight);c.restore();
    c.fillStyle='#21160f';c.fillRect(-1,-1,143,tapeHeight+1);
    c.translate(-9*lift,2*lift);
    if(m.inspect?.index!==i)spine(b,0,0,141,tapeHeight);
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
  if(swap){
    const p=unload?glide((t-.12)/.3):1-glide((t-.42)/.34);
    const i=unload?swap.from:swap.to;
    c.save();c.translate(613+203*deckScale+235*p,290+191*deckScale+(tapeY(i)+12-340)*p-39*Math.sin(p*Math.PI));
    c.scale(deckScale*(1-.43*p),deckScale*(1-.92*p));c.rotate(-.25*p);
    if(p<.999)reel(false,unload?progress:0);c.restore();
  }
}
