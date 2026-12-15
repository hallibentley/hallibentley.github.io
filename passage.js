// Animation clocks are the only timing authority. Future audio can subscribe
// to these markers and seek from currentTime, including after backgrounding.
function cue(phase,clock,markers={}){
  document.dispatchEvent(new CustomEvent('furthur:cue',{detail:{phase,clock,markers}}));
}
const cabin=new Image();
cabin.src='assets/stepwell.png';
const unit=x=>Math.min(1,Math.max(0,x));
const settle=x=>{x=unit(x);return x*x*(3-2*x)};
const glide=x=>{x=unit(x);return x**3*(10+x*(-15+6*x))};

async function runPassage(context){
  const {journey,root,active,invitation,boarding,reduced,reset}=context;
  if(reduced&&!boarding){reset();return}
  if(boarding){
    try{await Promise.all([cabin,roomImage,armImage].map(i=>i.decode()))}catch{
      if(active())reset();
      return;
    }
    if(!active())return;
  }
  const markers=boarding?{call:910,pickup:2800,latch:4130,open:5000,sill:7270,place:8420,stop:9770}
                        :{align:430,stop:2780};
  const duration=reduced?0:markers.stop;
  const render=boarding?enter(context):homeward(context);
  const clock=invitation.animate([{opacity:1},{opacity:0,offset:320/markers.stop},{opacity:0}],
    {duration,fill:'both'});
  journey.animations.push(clock);
  cue(boarding?'boarding':'return',clock,markers);
  function frame(){
    if(!active())return;
    const ms=duration?Math.min(duration,Number(clock.currentTime)||0):markers.stop;
    render(ms);
    if(ms>=markers.stop-.1){
      if(boarding){
        invitation.hidePopover();
        inside(context);
        cue('threshold',clock);
      }else reset();
    }else journey.motion=requestAnimationFrame(frame);
  }
  frame();
}

function homeward({journey,scene,bus,road,root,turnout}){
  const {midY,height,w}=journey.route;
  const {span,x,y,yaw,settle:flatten}=journey.cleanup;
  const start=span/Math.max(w,height);
  const busRect=bus.getBoundingClientRect();
  let aligned=false,native=false;
  const horizon=.6*turnout.offsetHeight;
  return ms=>{
    flatten(1-settle(ms/410));
    if(ms<410)return;
    if(!aligned){
      // The DOM still has its frozen responsive layout and original scroll.
      // Release only the outgoing camera and edge animations.
      journey.cleanup();
      for(const a of journey.animations)if(a.effect.target===scene)a.cancel();
      root.classList.add('returning');
      const footer=journey.footerBus=bus.cloneNode(false);
      footer.removeAttribute('style');
      footer.append(bus.querySelector('img').cloneNode());
      road.append(footer);
      scene.style.transformOrigin='calc(var(--sheet-w) / 2 - var(--left)) calc(var(--sheet-h) / 2 - var(--paper-y))';
      aligned=true;
    }
    const t=glide((ms-410)/2330),level=glide((ms-410)/1940);
    // Finish in normal flow. The document owns the last few pixels of
    // motion, including any fractional mobile scroll and toolbar offsets.
    if(t>.996){
      if(!native){
        native=true;
        journey.footerBus.remove();
        for(const a of journey.animations)if(a.effect.target===bus)a.cancel();
        bus.removeAttribute('style');
        bus.querySelector('.pennant')?.remove();
        journey.hubs.forEach(h=>h.remove());
        bus.querySelector('.door')?.remove();
        road.append(bus);
        journey.stage?.remove();
        journey.room?.remove();
        turnout.remove();
        root.classList.remove('exposed','rest','returning');
        scene.removeAttribute('style');
        scrollTo(0,journey.scroll);
        scene.style.transformOrigin='50% 50%';
      }
      const left=1-t;
      scene.style.transform=left>0?`translate(${(x-w/2)*left}px,${(y-midY)*left}px) scale(${start**left})`:'none';
      return;
    }
    const mag=Math.exp(-Math.log(start)*t);
    const cx=x+(w/2-x)*t, cy=y+(midY-y)*t;
    const turn=yaw*(1-level);
    scene.style.transform=`translate(${cx-w/2}px,${cy-midY}px) scale(${start*mag}) scaleY(${.53+.47*level}) rotate(${turn}rad)`;
    // Carry the vehicle and turnout out of view around the same physical pivot.
    const s=1+(mag-1)*.83;
    if(journey.room){
      const room=journey.stage;
      room.style.transformOrigin=(x-room.offsetLeft)+'px '+(y-room.offsetTop)+'px';
      room.style.transform=`translate(${cx-x}px,${cy-y}px) scale(${s})`;
      return;
    }
    bus.style.transformOrigin=`${x-busRect.left}px ${y-busRect.top}px`;
    bus.style.transform=`translate(${cx-x}px,${cy-y}px) scale(${s})`;
    turnout.style.scale=s;
    turnout.style.translate=`${cx-x*Number(turnout.style.scale)}px ${cy-y+(horizon-y)*(s-1)}px`;

  };
}

function enter({journey,root,bus,turnout,door,reset}){
  const {w,h:parkedHeight}=journey.route;
  const img=bus.querySelector('img'),r=door.getBoundingClientRect();
  const stage=journey.stage=document.createElement('canvas');
  stage.className='passage';
  // CSS percentages on a fixed canvas track Safari chrome. Its backing
  // buffer, parked bus and the print mesh all use the frozen route instead.
  stage.style.width=w+'px';
  // Reserve the bottom area Safari can uncover as its toolbar retracts.
  // The parked coordinates are absolute CSS pixels and never rescale.
  stage.style.height='100lvh';
  root.append(stage);
  const h=Math.max(parkedHeight,innerHeight,stage.offsetHeight);
  stage.style.height=h+'px';
  stage.setAttribute('aria-hidden','true');
  const point=interruption({journey,root});
  const room=journey.framing=layoutRoom(w,h);
  const density=Math.min(devicePixelRatio,3,Math.sqrt(8e6/(w*h)));
  stage.width=Math.round(w*density);stage.height=Math.round(h*density);
  const c=stage.getContext('2d');
  c.scale(stage.width/w,stage.height/h);
  c.imageSmoothingQuality='high';
  const px=r.left+r.width/2,py=r.top+r.height*.5;
  const portrait=h>w;
  const endWidth=Math.max(w*1.13,h*.74);
  const limit=endWidth/r.width;
  const paper=journey.cleanup.paper;
  const pic=paper.getBoundingClientRect();
  const busRect=img.getBoundingClientRect();
  const horizon=turnout.offsetHeight*.60;
  const sourceW=img.naturalWidth,sourceH=img.naturalHeight;
  // Inner panels are sampled directly from the original door. Project their
  // narrowing faces around the jambs; the recess behind them stays stationary.
  return elapsed=>{
    const ms=Math.min(4500,Math.max(0,elapsed-3850));
    const open=settle((ms-280)/870);
    const approach=glide((ms-630)/3870);
    const aim=glide((ms-380)/2360);
    const lean=glide(elapsed/1300);
    const look=glide((elapsed-1750)/1300)*(1-glide((elapsed-3250)/1300));
    const take=settle((elapsed-2780)/850);
    const startZoom=1+lean*.21+.32*glide((elapsed-1750)/1500);
    const z=startZoom**(1-approach)*limit**approach;
    const x=px+(w*.5-px)*aim+look*(px-journey.cleanup.x)*.77;
    const y=py+(h*.50-py)*aim+Math.sin(approach*Math.PI)*h*.055-look*h*.205;
    const dw=r.width*z,dh=r.height*z;
    const left=x-dw/2,top=y-dh/2;
    if(!journey.arrived)c.clearRect(0,0,w,h);
    // The aperture clips the deeper room. Its apparent width increases
    // more slowly than the nearer frame as the eye reaches the threshold.
    if(z<=1.00001)return;
    door.style.visibility='hidden';
    const near=Math.min(z,6);
    turnout.style.scale=near;
    turnout.style.translate=`${x-near*px}px ${y-py+(near-1)*(horizon-py)}px`;
    paper.classList.add('carried');
    // The single printed mesh follows the viewer below eye level, then
    // pitches forward and rests on the oak as the far edge takes its weight.
    const put=glide((elapsed-8410)/1130);
    const grip=glide((elapsed-3070)/680);
    const handX=w*.59+.014*w*Math.sin(ms*.003);
    const handY=h+room.size*(.195+.023*Math.sin(ms*.005));
    const targetX=handX+(room.x-handX)*put;
    const targetY=handY+(room.y-handY)*put-room.size*.16*Math.sin(Math.PI*put);
    const heldScale=room.size/journey.cleanup.span*(1+.54*(1-put));
    const dx=x-px+(z-1)*(pic.x+pic.width/2-px)+take*.12*w;
    const dy=y-py+(z-1)*(pic.y+pic.height/2-py)-h*.08*Math.sin(take*Math.PI);
    journey.cleanup.lift(take*(1-settle((elapsed-8880)/790)));
    paper.style.translate=(dx*(1-grip)+(targetX-journey.cleanup.x)*grip)+'px '+(dy*(1-grip)+(targetY-journey.cleanup.y)*grip)+'px';
    paper.style.scale=z*(1+take*.85)*(1-grip)+grip*heldScale;
    if(elapsed>8350 && journey.arrived)return;
    // Sample the source at display density rather than scaling a cached layer.
    {
      bus.style.visibility='hidden';
      const ox=x+(busRect.x-px)*z,oy=y+(busRect.y-py)*z;
      const bw=busRect.width*z,bh=busRect.height*z;
      c.save();
      c.translate(ox+bw*.5,oy+bh*.964);
      c.scale(bw*.51,bh*.058);
      const contact=c.createRadialGradient(0,0,0,0,0,1);
      contact.addColorStop(0,'#1a130e70');contact.addColorStop(1,'#1a130e00');
      c.fillStyle=contact;c.fillRect(-1,-1,2,2);
      c.restore();
      for(const axle of [.226,.893]){
        c.save();
        c.translate(ox+bw*axle,oy+bh*.972);
        c.scale(bw*.084,bh*.023);
        c.fillStyle=contact;c.fillRect(-1,-1,2,2);
        c.restore();
      }
      c.drawImage(img,ox,oy,bw,bh);
      point(c,elapsed,ox,oy,bw);
      // Keep the live fabric, without painting the original flag twice.
      const flag=bus.querySelector('.pennant');
      if(flag){
        const fx=ox+1200/sourceW*bw,fy=oy;
        c.clearRect(fx,fy,142/sourceW*bw,195/sourceH*bh);
        c.drawImage(flag,fx,fy,142/sourceW*bw,195/sourceH*bh);
      }
    }
    c.save();
    c.beginPath();c.rect(left,top,dw,dh);c.clip();
    c.fillStyle='#170f0a';c.fillRect(left,top,dw,dh);
    const entry=glide((ms-1990)/2440);
    const focus=portrait?.46:.355;
    const target=.5+(focus-.5)*entry;
    const cabinW=Math.max(dw*1.02,Math.min(dh*.5,y)/(1.5*target),Math.min(dh*.5,h-y)/(1.5*(1-target)),dh*.67*(1-.54*entry));
    const cabinH=cabinW*1.5;
    const cabinTop=y-cabinH*target;
    const cabinLeft=x-cabinW/2+(portrait ? Math.max(0,cabinW-w)*.37*entry : 0);
    // The dinette is seen through the same opening throughout the climb.
    const through=glide((ms-2190)/2190);
    const roomH=Math.min(room.H,Math.max(dh*.74,room.H*through));
    const roomW=room.W*roomH/room.H;
    const climb=glide((ms-2790)/640)+glide((ms-3350)/670);
    const roomTop=(1-through)*(cabinTop+.635*cabinH-roomH)+through*room.top
      +h*.022*(climb-2*through);
    c.drawImage(roomImage,x-roomW/2+through*(room.left+(room.W-w)/2),roomTop,roomW,roomH);
    const reveal=glide((ms-2750)/1580);
    const stepY=cabinTop+.632*cabinH;
    const rise=reveal*Math.max(0,h+1-stepY);
    const jamb=cabinW*.115;
    c.drawImage(cabin,0,0,cabin.width*.115,cabin.height,cabinLeft-jamb*reveal,cabinTop,jamb,cabinH);
    c.drawImage(cabin,cabin.width*.98,0,cabin.width*.02,cabin.height,cabinLeft+.98*cabinW,cabinTop,.02*cabinW,cabinH);
    // The three risers approach faster than the shelf beyond the steps.
    const steps=[.632,.736,.873,1];
    for(let i=0;i<3;i++){
      const a=steps[i],b=steps[i+1],base=cabinTop+a*cabinH+rise;
      const extension=entry*.077*cabinH;
      c.drawImage(cabin,0,a*cabin.height,cabin.width,(b-a)*cabin.height,
        cabinLeft,base+extension*i,cabinW,(b-a)*cabinH+extension+1);
    }
    c.fillStyle=`rgba(16,10,6,${.31*(1-entry)})`;
    c.fillRect(left,top,dw,dh);
    for(let side=0;side<2;side++){
      const fraction=.5*Math.cos(.952+.57*open);
      const panel=dw*fraction;
      const hinge=side?left+dw-panel:left;
      const edge=side?hinge:hinge+panel;
      c.fillStyle='#201812';
      c.fillRect(edge-dw*.023,top,dw*.046,dh);
      c.drawImage(img,(.73+.038*side)*sourceW,.388*sourceH,.038*sourceW,.466*sourceH,
        hinge,top,panel,dh);
    }
    c.restore();
    if(ms>=4500)journey.arrived=true;
  };
}
