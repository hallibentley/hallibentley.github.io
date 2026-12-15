// Animation clocks are the only timing authority. Future audio can subscribe
// to these markers and seek from currentTime, including after backgrounding.
function cue(phase,clock,markers={}){
  document.dispatchEvent(new CustomEvent('furthur:cue',{detail:{phase,clock,markers}}));
}
const unit=x=>Math.min(1,Math.max(0,x));
const settle=x=>{x=unit(x);return x*x*(3-2*x)};
const glide=x=>{x=unit(x);return x**3*(10+x*(-15+6*x))};

async function runPassage(context){
  const {journey,root,active,invitation,boarding,reduced,reset}=context;
  if(reduced&&!boarding){reset();return}
  const markers=boarding?{call:910,pickup:2600,latch:0,open:1490,sill:7820,turn:8370,place:10700,stop:12300}
                        :{align:430,stop:2780};

  const render=boarding?journey.render:homeward(context);
  if(boarding)for(const name in markers)markers[name]=journey.timeAt(markers[name]);
  const duration=reduced?0:markers.stop;
  const clock=invitation.animate([{opacity:1},{opacity:0,offset:320/markers.stop},{opacity:0}],
    {duration,fill:'both'});
  journey.animations.push(clock);
  cue(boarding?'boarding':'return',clock,markers);
  let previous=0;
  function frame(){
    if(!active())return;
    let ms=duration?Math.min(duration,Number(clock.currentTime)||0):markers.stop;
    // A missed mobile frame must not skip a section of the camera path.
    // Retain one clock for the walk, door and sheet. Leave seeks alone.
    if(boarding && journey.keepExterior && duration && clock.playState==='running' && ms-previous>42){
      ms=previous+42;
      clock.currentTime=ms;
    }
    previous=ms;
    render(boarding?journey.poseTime(ms):ms);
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
      journey.releasePrint?.();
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
    if(journey.stage){
      journey.stage.style.zIndex=7;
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
