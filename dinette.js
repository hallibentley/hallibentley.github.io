const roomImage=new Image(),armImage=new Image();
roomImage.src='assets/dinette.jpg';
armImage.src='assets/arm.png';

// Single camera crop for the final canvas frame, physical screen and paper.
function layoutRoom(w,h){
  const W=Math.max(w,1.5*h),H=W/1.5;
  const left=(w-W)*.5-Math.min(.022*W,(W-w)*.1);
  const top=Math.min((h-H)*.5,h-H*.91);
  const size=Math.min(H*.26,w*.44);
  const x=Math.min(left+W*.649,w-size*.60),y=top+H*.766;
  return {W,H,left,top,size,x,y};
}

function interruption({journey,root}){
  const line=document.createElement('aside');
  line.className='remark';
  line.setAttribute('role','status');
  root.append(line);
  journey.remark=line;
  return (ctx,ms,left,top,width)=>{
    const reach=settle((ms-630)/440)*(1-settle((ms-2170)/410));
    const talk=settle((ms-910)/170)*(1-settle((ms-2300)/240));
    if(talk>0&&!line.textContent)line.textContent="spread love, not litter";
    line.style.opacity=talk;
    if(!reach)return;
    // The fourth window has a dark recessed opening, with the wrist
    // pivoting over its lower sash. The forearm is one unscaled silhouette.
    const x=left+.414*width,y=top+.23*width;
    line.style.left=Math.max(94,Math.min(innerWidth-94,x))+'px';
    line.style.top=(top+.11*width)+'px';
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle='rgba(17,14,12,'+reach*.93+')';
    ctx.fillRect(-.041*width,-.029*width,.069*width,.06*width);
    ctx.beginPath();ctx.rect(-width,-.026*width,width*2,width);ctx.clip();
    ctx.translate(-.008*width,-.015*width);
    ctx.rotate(-.26*(1-reach)+.075*Math.sin((ms-950)*.003));
    const len=width*.137;
    ctx.translate(0,-len*(1-reach));
    ctx.shadowColor='#20140c99';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
    ctx.drawImage(armImage,-len*.405,0,len*2/3,len);
    ctx.restore();
  };
}

// Player adapter stays empty until a permitted source has been approved.
// Lazy creation keeps media and audio behind a user gesture. Use the
// provider's inline player, native controls, pause and mute API.
const performanceSource=null;
function installScreen(room,journey){
  const screen=document.createElement('div');
  screen.className='glass';
  room.append(screen);
  if(!performanceSource){
    // A silent tube warming up until a performance is selected.
    const tuner=document.createElement('button');
    tuner.setAttribute('aria-label','Television power');
    tuner.setAttribute('aria-pressed','false');
    tuner.onclick=()=>tuner.setAttribute('aria-pressed',String(tuner.getAttribute('aria-pressed')!=='true'));
    screen.append(tuner);
    return;
  }
  const play=document.createElement('button');
  play.setAttribute('aria-label','Play concert');
  play.onclick=()=>{
    const player=performanceSource.mount(screen,{playsInline:true,controls:true,autoplay:false});
    journey.stopMedia=()=>{player.pause();player.mute();player.destroy()};
    play.remove();
    player.play();
  };
  screen.append(play);
}

function inside(context){
  const {journey,root,reduced,active}=context;
  const {W,H,left,top,size,x,y}=journey.framing;
  const room=journey.room=document.createElement('section');
  room.className='dinette';
  room.setAttribute('aria-label','Inside Furthur');
  room.style.cssText=`width:${W}px;height:${H}px;left:${left}px;top:${top}px`;
  root.append(room);
  installScreen(room,journey);
  const page=journey.cleanup;
  page.table(x,y,size);
  const back=document.createElement('button');
  back.className='table-page';
  back.setAttribute('aria-label','Return to the homepage through the paper');
  back.style.cssText=`left:${x-left}px;top:${y-top}px;width:${size*1.12}px;height:${size*.63}px`;
  room.append(back);
  // Leave the camera surface in place. Only the hit areas become live.
  journey.stage.style.pointerEvents='none';
  room.style.background='none';
  journey.remark.remove();
  cancelAnimationFrame(journey.flagFrame);
  // Keep the hidden landing scene out of the tab order.
  room.addEventListener('keydown',event=>{
    if(event.key!=='Tab'||performanceSource)return;
    event.preventDefault();
    (event.target===back?room.querySelector(".glass button"):back).focus({preventScroll:true});
  });
  back.focus({preventScroll:true});
  back.onclick=()=>{
    if(!active()||room.inert)return;
    room.inert=true;
    journey.stopMedia?.();
    journey.stopMedia=null;
    if(reduced){context.reset();return}
    const returnFrame=homeward(context);
    const clock=back.animate([{opacity:1},{opacity:1}],{duration:2780,fill:'both'});
    journey.animations.push(clock);
    cue('return',clock);
    function tick(){
      if(!active())return;
      const ms=Number(clock.currentTime)||0;
      returnFrame(ms);
      if(ms>=2779.9)context.reset();
      else journey.motion=requestAnimationFrame(tick);
    }
    tick();
  };
}
