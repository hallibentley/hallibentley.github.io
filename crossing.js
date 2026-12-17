(() => {
  const root = document.documentElement, scene = document.body;
  const bus = document.querySelector('.bus'), invitation = document.querySelector('#invitation');
  const road=bus.parentNode;
  const leave = invitation.querySelector('.leave');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => (x=clamp(x), x*x*(3-2*x));
  const mix = (a,b,t) => a+(b-a)*t;
  const interpolate = (a,b,v0,v1,t) =>
    mix(a,b,smooth(t)) + t*(1-t)*(v0*(1-t)-v1*t);
  const turnout=document.createElement('div');
  turnout.className='turnout';
  turnout.setAttribute('aria-hidden','true');
  const board=invitation.querySelector('.board');
  let trip;
  // Decode from the original bytes independently of Safari's small footer
  // image cache. Use the same full-resolution pixels for travel and boarding.
  async function coachPrint(img) {

    let bitmap;
    try {
      const response=await fetch(img.currentSrc || img.src,{cache:'force-cache'});
      if (!response.ok) return;
      const blob=await response.blob();
      try{bitmap=await createImageBitmap(blob)}
      catch{
        const url=URL.createObjectURL(blob);
        try{bitmap=new Image();bitmap.src=url;await bitmap.decode()}
        finally{URL.revokeObjectURL(url)}
      }
      if (bitmap.width!==img.naturalWidth || bitmap.height!==img.naturalHeight) return;
      const print=document.createElement('canvas');
      print.width=bitmap.width;print.height=bitmap.height;
      print.className='coach-print';
      print.setAttribute('aria-hidden','true');
      const ctx=print.getContext('2d');
      if(!ctx)return;
      ctx.drawImage(bitmap,0,0);
      return print;
    } catch {
      // The already loaded image remains usable offline or on older Safari.
      return;
    } finally { bitmap?.close?.() }
  }
  let preparing;
  function reset() {
    preparing=null;
    if (!trip) return;
    const {scroll, hubs, keyboard, animations, tripFrame} = trip;
    trip.print?.remove();
    trip.dispose?.();
    trip.cleanup?.();
    trip.stopMedia?.();
    trip.room?.remove();

    trip.remark?.remove();
    trip.stage?.remove();
    trip.footerBus?.remove();
    cancelAnimationFrame(trip.motion);
    root.classList.remove('returning');
    cancelAnimationFrame(trip.flagFrame);
    bus.querySelector(".pennant")?.remove();
    trip = null;
    cue("home",null);
    if (invitation.matches(':popover-open')) invitation.hidePopover();
    animations.forEach(a=>a.cancel());
    hubs.forEach(h=>h.remove());
    cancelAnimationFrame(tripFrame);
    turnout.remove();
    bus.classList.remove('rolling-shell');
    road.append(bus);
    bus.removeAttribute("style");
    root.classList.remove('exposed','rest');
    root.style.removeProperty('--trip-height');
    scene.removeAttribute('style');

    for (const el of [scene.querySelector('header'),scene.querySelector('main'),scene.querySelector('footer')]) el.inert=false;
    scrollTo(0,scroll);
    if(keyboard) bus.focus({preventScroll:true});
  }

  async function depart(fast, keyboard=false) {
    if (document.querySelector('dialog[open]')) return;
    if (trip || preparing || (!fast && reduced.matches)) return;
    // Leave the actual document in flow while resources decode.
    const request={}, photo=bus.querySelector('img');
    preparing=request;
    const native=root.clientWidth<761 || matchMedia('(any-pointer: coarse)').matches;
    let print;
    try {
      [print]=await Promise.all([native?coachPrint(photo):null,penReady,document.fonts.ready,
        ...[armImage,deck,driverImage,curbImage,leftImage,cabImage,stockImage,roomImage,landImage,photo].map(i=>i.decode())]);
    } catch(error) {
      if(preparing===request)preparing=null;
      console.error('Coach preparation failed',error);
      return;
    }
    if(preparing!==request)return;
    preparing=null;
    if(document.querySelector('dialog[open]'))return;
    const w=root.clientWidth,h=innerHeight,height=Math.max(h,root.scrollHeight),scroll=scrollY;
    const texture=printTexture(w,height,scroll);
    const bounds=scene.getBoundingClientRect(), pos=bus.getBoundingClientRect();
    invitation.classList.remove('pointing');
    const current=trip={viewportWidth:innerWidth,viewportHeight:h,scroll,keyboard,animations:[],hubs:[]};
    for(const [name,value] of Object.entries({
      left:bounds.left,top:bounds.top,'measure-frozen':bounds.width,
      'paper-y':bounds.top+scroll,'sheet-w':w,'sheet-h':height
    })) scene.style.setProperty('--'+name,value+'px');
    root.style.setProperty('--trip-height',height+'px');
    root.classList.add('exposed');
    const size=pos.width, x0=pos.left+size/2, y0=pos.bottom-size*.018;
    const midY=height/2-scroll;

    const small=w<761, low=h<520;
    const full=Math.min(small ? .56 : .628,h*.79/height,1.47*h/w);
    const finalWidth=Math.min(1100,w*(small && w<h ? .958 : .67),h*.92);
    // Keep the artwork and rotating hubs at the largest presentation size.
    // The route stays in footer pixels. Only shrink the composited image.
    const paintWidth=Math.max(size,finalWidth);
    const ratio=paintWidth/size;
    const axleY=paintWidth*(.5-.018);
    const hubs=current.hubs=[.226,.893].map(x=>{
      const hub=document.createElement('span');
      hub.className='hub';
      hub.style.setProperty('--axle',100*x+'%');
      hub.setAttribute('aria-hidden','true');
      bus.append(hub);
      return hub;
    });
    // In portrait, bring the driver’s end closer, keeping the hood in frame.
    const center=w/2;
    const baseline=h*(low?.665:small?.604:.658);
    const pin=center+.268*finalWidth;
    invitation.style.setProperty('--pin',pin+'px');
    invitation.style.setProperty('--ground',baseline+.015*finalWidth+'px');
    invitation.style.setProperty('--coach',finalWidth+'px');
    // Field, vegetation, asphalt and shoulder share one ground projection. Crop
    // before the pole to avoid splitting it at the horizon.
    const plateH=Math.max(h*1.31,w*1.04),plateW=plateH*1.5;
    turnout.style.cssText=`width:${plateW}px;height:${plateH}px;transform-origin:0 60%`;
    function surface(top,bottom,width){
      const band=document.createElement('div');
      band.className='terrain';
      band.style.cssText=`top:${top*100}%;height:${(bottom-top)*100}%;background-size:${plateW}px ${plateH}px;background-position:0 -${plateH*top}px`;
      for(let i=0;i<5;i++){
        const tile=document.createElement('i');
        tile.style.cssText=`width:${width+.5}px;left:${i*width}px`;
        band.append(tile);
      }
      return band;
    }
    const tileWidth=plateW*.89;
    // Keep the ridge and all distant tree crowns with their roots.
    // The near plate starts on bare grass just above the fence posts.
    const lane=surface(.511,1,tileWidth);
    // Blend on each tile. Masking the translated parent clips the trailing tiles.
    turnout.replaceChildren(lane);
    root.prepend(turnout);
    // Distances in sheet pixels. The two contact patches straddle the edge
    // for 580 ms, regardless of the scale at which the camera sees them.
    const edge=w-x0, span=.667*size, depth=.015*size;
    const frontX=edge-.393*size, rearX=frontX+span;
    const frontAt=5400, rearAt=frontAt+580;
    const recover=rearAt+185, cruise=recover+740, brake=cruise+1480;
    const stop=brake+1660, finish=stop+1060;
    const crawl=span/580, speed=crawl*1.82;
    const approach=Math.max(crawl*1.24,frontX/4900);
    const easeIn=frontAt-750, easeX=frontX-375*(approach+crawl);
    // Integral of smoothstep keeps velocity continuous through gear changes.
    const ramp=u=>u**3-.5*u**4;
    const cruiseX=rearX+185*crawl+370*(crawl+speed);
    function distance(ms){
      if(ms<easeIn) return interpolate(0,easeX,.22*easeX,approach*easeIn,ms/easeIn);
      if(ms<frontAt) return easeX+approach*(ms-easeIn)+750*(crawl-approach)*ramp((ms-easeIn)/750);
      if(ms<recover) return frontX+(ms-frontAt)*crawl;
      if(ms<cruise) return rearX+185*crawl+crawl*(ms-recover)+740*(speed-crawl)*ramp((ms-recover)/740);
      if(ms<brake) return cruiseX+speed*(ms-cruise);
      const u=clamp((ms-brake)/1660);
      return cruiseX+speed*(brake-cruise+1660*(u-ramp(u)));
    }
    // Compose from travelled distance. The camera can never overtake the
    // vehicle, even while its magnification and vertical framing change.
    const total=distance(stop), end=finalWidth/size;
    const restX=center+.0595*finalWidth, restY=baseline+depth*end;
    root.append(bus);
    bus.style.cssText=`position:fixed;left:${restX-paintWidth*.5595}px;top:${restY-axleY}px;width:${paintWidth}px;bottom:auto;transform-origin:55.95% ${axleY}px;z-index:5`;
    const landscape=[],asphalt=[],frames=[], ride=[], hubsTurn=[], shade=[];
    let roadShift=0,lastX=x0,lastD=0,lastZoom=1,lastScale=1;
    const count=Math.ceil(finish/16);
    const ease=t=>{t=clamp(t);return t**3*(10+t*(-15+6*t))};
    for(let n=0;n<=count;n++){
      const ms=finish*n/count, d=distance(ms), u=d/total;
      const pull=ease(ms/2340), follow=ease((ms-2040)/5290);
      const close=ease((ms-rearAt)/(stop-rearAt));
      const scale=mix(mix(1,full,pull),end,close);
      const angle=0;
      const a=angle*Math.PI/180;
      const x=x0+d-w/2,y=y0-midY;
      const screenX=mix(x0,w/2,u*(1.82-.82*u))+(center-w/2)*close;
      const screenY=mix(mix(midY,h*.49,pull)+scale*(x*Math.sin(a)+y*Math.cos(a)),
                        mix(h*.57,baseline,close),follow);
      // The tire contact line is at row 614 of the 1024px location plate.
      const zoom=Math.max(1+.13*close-.045*pull,(screenY+depth*scale+3)/(.60*plateH),(h-screenY+3)/(.4*plateH));
      // Integrate rolling distance at the tires, subtracting the motion
      // already visible on screen. All planes coast and brake together.
      const cameraX=(screenX-w/2)/zoom;
      if(n)roadShift+=cameraX-(lastX-w/2)/lastZoom
        -(d-lastD)*.5*(scale/zoom+lastScale/lastZoom);
      lastX=screenX;lastD=d;lastZoom=zoom;lastScale=scale;
      // Similar triangles: use the foot of the hillside vs tire line
      // measured from the plate horizon, independent of elapsed time.
      const far=roadShift*(.503-.494)/(.60-.494);
      const offset=w/2+zoom*(far-.405*plateW);
      const wheelY=screenY+depth*scale;
      landscape.push({transform:`translate(${offset}px,${wheelY-.6*plateH}px) scale(${zoom})`});
      asphalt.push({transform:`translateX(${roadShift-far-tileWidth}px)`});
      const tx=screenX-w/2-scale*(x*Math.cos(a)-y*Math.sin(a));
      const ty=screenY-midY-scale*(x*Math.sin(a)+y*Math.cos(a));
      frames.push({transform:`translate(${tx}px,${ty}px) scale(${scale}) rotate(${angle}deg)`});
      const pivot=.0595*size*scale;
      const impulse=(start,period,decay)=>{
        const age=Math.max(0,ms-start);
        return Math.sin(age/period)*Math.exp(-age/decay);
      };
      const front=smooth((ms-frontAt+12)/96);
      const rear=smooth((ms-rearAt+12)/83);
      const shimmy=.078*impulse(rearAt+86,13,91);
      const load=.19*Math.sin(Math.PI*clamp((ms-brake)/1660))
                 -.15*impulse(stop-34,62,125)-.08*Math.sin(Math.PI*clamp((ms-recover)/740));
      const nose=front+.36*impulse(frontAt+47,43,116)+load;
      const tail=rear+.58*impulse(rearAt+39,46,131)-load+shimmy;
      const pitch=Math.atan2(depth*(nose-tail),span)*180/Math.PI;
      const drop=depth*((nose+tail)*.5+shimmy);
      ride.push({transform:`translate(${screenX+pivot*Math.cos(a)-restX}px,${screenY+pivot*Math.sin(a)+drop*scale-restY}px) rotate(${angle+pitch}deg) scale(${scale/ratio})`});
      hubsTurn.push({transform:'rotate('+(d/(size*.066))+'rad)'});
      const correction=depth*(front+rear)/2-drop;
      shade.push({opacity:smooth(ms/2300),
        transform:'translateY('+correction*ratio+'px) rotate('+(Math.atan2(depth*(front-rear),span)*180/Math.PI-pitch)+'deg)'});
    }
    function move(el,keys,options={}){
      const animation=el.animate(keys,{duration:reduced.matches?0:finish,fill:'both',...options});
      current.animations.push(animation);
      return animation;
    }
    // Keep the live DOM and the axle line flat. Flex only the paper margins,
    // using the same wind clock as the flag and the airborne sheet.
    const edgeFrames=[],castFrames=[];
    const onset=performance.now()/1000;
    for(let k=0;k<=72;k++){
      const seconds=k/10,t=onset+seconds;
      const gain=smooth(seconds/1.7),wind=air(t);
      const curl=(phase)=>gain*(.35+wind*(.8+.45*Math.sin(t*2.7+phase)));
      const tl=curl(0),tr=curl(2.3),bl=curl(4.8),br=curl(1.7);
      const top=[],base=[],right=[],left=[];
      const extent=Math.min(w*.026,20);
      for(let i=0;i<=32;i++){
        const x=i/32, p=x*100+'%';
        const rise=extent*(tl*(1-x)**7+tr*.62*x**9);
        const bottom=extent*(bl*.5*(1-x)**9+br*.84*x**7);
        top.push(p+' '+rise+'px');
        base.unshift(p+' calc(100% - '+bottom+'px)');
        if(i>0&&i<32){
          right.push('calc(100% - '+extent*.24*tr*Math.sin(3.14*x)*Math.max(0,1-x/.66)**2+'px) '+p);
          left.unshift(extent*.14*bl*Math.sin(x*Math.PI)+'px '+p);
        }
      }
      edgeFrames.push({clipPath:'polygon('+top.concat(right,base,left).join(',')+')'});
      castFrames.push({transform:`translate(${br*2}px,${2+bl*3}px) skewY(${.14*(br-bl)}deg)`,
        opacity:.78-.16*br,filter:`blur(${1+2*bl}px)`});
    }
    for(const [keys,pseudoElement] of [[edgeFrames,'::before'],[castFrames,'::after']])
      move(scene,keys,{pseudoElement,duration:reduced.matches?0:7200});
    move(turnout,landscape);

    move(lane,asphalt);
    const travel=move(bus,ride);
    hubs.forEach(hub=>move(hub,hubsTurn));
    move(bus,shade,{pseudoElement:'::after'});
    const camera=move(scene,frames);
    current.route={w,h,midY,height,restY,finalWidth,center,camera,edgeFrames};
    cue('travel',camera,{brake,stop,frontAt,rearAt});
    let paint;
    if(!reduced.matches){
      const makeFlag=art=>cloth(bus,()=>performance.now()/1000,()=>{
        const time=Number(camera.currentTime)||0;
        return Math.min(1,(distance(time+16)-distance(time))/(16*speed));
      },art);
      current.makeFlag=makeFlag;
      let prev=0;
      const tick=now=>{
        if(trip!==current)return;
        if(paint&&now-prev>33){paint();if(current.render&&!current.cleanup)current.render(0);prev=now}
        current.flagFrame=requestAnimationFrame(tick);
      };
      tick(performance.now());
    }
    // The resting elevation is known. Seeking the visible coach to its
    // endpoint and back can commit a parked frame on the iOS compositor.
    current.route.coach=new DOMRect(center-finalWidth/2,restY-finalWidth*.482,finalWidth,finalWidth/2);
    // Hold the first driving frame until textures and the closed coach are ready.
    const drive=current.animations.slice();
    for(const a of drive){a.pause();a.currentTime=0}
    try {
      // Measure only the covered turnout at rest. Never seek the live
      // paper, footer or edge masks to their final keyframes on the first tap.
      for(const a of drive)if([turnout,lane].includes(a.effect.target))
        a.currentTime=a.effect.getTiming().duration;
      if(print){
        current.print=print;
        photo.after(print);
      }
      paint=current.makeFlag?.(print || photo);
      paint?.();
      current.render=enter({journey:current,root,scene,invitation,bus,turnout,road,reset,
        texture,reduced:reduced.matches,active:()=>trip===current});
      current.render(0);
      for(const a of drive)a.currentTime=0;
      // Compile and present the first frame before starting the travel clock.
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(current!==trip)return;
        for(const a of drive)a.play();
      }));
    }catch(error){reset();throw error}
    camera.finished.then(()=>{
      if (trip!==current) return;
      root.classList.add('rest');
      // Keep the final composited frame on mobile, including its live flag.
      if(!current.keepExterior){
        bus.style.transform="none";
        travel.cancel();
      }
      for(const el of [scene.querySelector('header'),scene.querySelector('main'),scene.querySelector('footer')]) el.inert=true;
      current.cleanup=windSheet(texture,w,center,restY,finalWidth,invitation,reduced.matches);
      const arrival=2110;
      const quoteAt=arrival-285;
      current.park();
      current.render(0);
      const opening=performance.now();
      let painted=0;
      function parked(now){
        if(current!==trip||current.busy)return;
        if(now-opening<1140||now-painted>=33){
          current.opening=.952*linkage((now-opening)/1140);
          current.render(0);painted=now;
        }
        current.tripFrame=requestAnimationFrame(parked);
      }
      if(reduced.matches){current.opening=.952;current.render(0)}
      else current.tripFrame=requestAnimationFrame(parked);
      cue("idle",camera);
      invitation.inert=!reduced.matches;
      invitation.showPopover();
      if (!reduced.matches) {
        move(invitation.querySelector('blockquote'),[{opacity:0},{opacity:1}],{duration:750,delay:quoteAt,easing:'ease-out'});
        const revealChoices=move(invitation.querySelector(".choices"),[{opacity:0},{opacity:1}],{duration:560,delay:quoteAt+610});
        revealChoices.finished.then(()=>{
          if (trip!==current) return;
          invitation.inert=false;
          if(keyboard)board.focus({preventScroll:true});
        },()=>{});
      }
      if(reduced.matches && keyboard)board.focus({preventScroll:true});
    },()=>{});
  }
  // Safari may skip buttons when full keyboard access is disabled.
  invitation.addEventListener('pointerdown',()=>invitation.classList.add('pointing'));
  invitation.addEventListener('keydown',e=>{
    invitation.classList.remove('pointing');
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const forward=e.key==='Tab' && !e.shiftKey && e.target===board;
    const backward=e.key==='Tab' && e.shiftKey && e.target===leave;
    if(forward||backward||['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault();
      (e.target===board?leave:board).focus({preventScroll:true});
    }
  });
  function choose(boarding){
    if(!trip||trip.busy||invitation.inert)return;
    const journey=trip;
    trip.busy=true;
    invitation.inert=true;
    runPassage({journey,boarding,root,scene,invitation,bus,turnout,road,reset,
      reduced:reduced.matches,active:()=>trip===journey});
  }
  board.onclick=()=>choose(true);
  leave.onclick=()=>choose(false);
  bus.onclick=e=>{e.preventDefault();depart(true,!e.detail)};
  bus.onpointermove=e=>{if(e.pointerType==='mouse')depart(false)};
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){if(!trip?.collapse?.())reset();return}
    if(e.key.toLowerCase()==='r'){reset();bus.scrollIntoView({block:'nearest'});depart(true,true)}
    if(e.code==='Space' && e.target===bus){e.preventDefault();depart(true,true)}
    if(e.key==='Tab' && trip&&!root.classList.contains('rest'))reset();
  });
  addEventListener('resize',()=>{
    if (!trip) return;
    // Mobile browser bars can resize the viewport as the sheet locks.
    // Keep this trip's camera coordinates until rotation or a width change.
    if (innerWidth===trip.viewportWidth && Math.abs(innerHeight-trip.viewportHeight) < trip.viewportHeight*.25) return;
    reset();
  });
  reduced.addEventListener('change',reset);
})();
