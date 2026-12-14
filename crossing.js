(() => {
  const root = document.documentElement, scene = document.body;
  const bus = document.querySelector('.bus'), invitation = document.querySelector('#invitation');
  const road=bus.parentNode;
  const leave = invitation.querySelector('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => (x=clamp(x), x*x*(3-2*x));
  const mix = (a,b,t) => a+(b-a)*t;
  const interpolate = (a,b,v0,v1,t) =>
    mix(a,b,smooth(t)) + t*(1-t)*(v0*(1-t)-v1*t);
  let trip;
  function reset() {
    if (!trip) return;
    const {scroll, hubs, keyboard, animations} = trip;
    trip = null;
    if (invitation.matches(':popover-open')) invitation.hidePopover();
    animations.forEach(a=>a.cancel());
    hubs.forEach(h=>h.remove());
    road.append(bus);
    bus.removeAttribute("style");
    root.classList.remove('exposed','rest');
    scene.removeAttribute('style');
    root.style.removeProperty('--ground-y');
    for (const el of [scene.querySelector('header'),scene.querySelector('main'),scene.querySelector('footer')]) el.inert=false;
    scrollTo(0,scroll);
    if(keyboard) bus.focus({preventScroll:true});
  }

  function depart(fast, keyboard=false) {
    if (document.querySelector('dialog[open]')) return;
    if (trip || (!fast && reduced.matches)) return;
    const w=root.clientWidth,h=innerHeight,height=Math.max(h,root.scrollHeight),scroll=scrollY;
    const bounds=scene.getBoundingClientRect(), pos=bus.getBoundingClientRect();
    const current=trip={viewportWidth:innerWidth,viewportHeight:h,scroll,keyboard,animations:[],hubs:[]};
    for(const [name,value] of Object.entries({
      left:bounds.left,top:bounds.top,'measure-frozen':bounds.width,
      'paper-y':bounds.top+scroll,'sheet-w':w,'sheet-h':height
    })) scene.style.setProperty('--'+name,value+'px');
    root.classList.add('exposed');
    const size=pos.width, x0=pos.left+size/2, y0=pos.bottom-size*.018;
    const midY=height/2-scroll;
    root.style.setProperty('--ground-y',midY+'px');
    const small=w<761, low=h<520;
    const full=Math.min(small ? .56 : .628,h*.79/height,1.47*h/w);
    const finalWidth=Math.min(432,w*(small?.70:.49),h*.56);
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
    const baseline=h*(low?.41:small?.455:.48);
    const gap=Math.min(46,Math.max(17,h*.052));
    invitation.style.setProperty('--invite-y',baseline+gap+'px');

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
    const restX=w/2+.0595*finalWidth, restY=baseline+depth*end;
    root.append(bus);
    bus.style.cssText=`position:fixed;left:${restX-paintWidth*.5595}px;top:${restY-axleY}px;width:${paintWidth}px;bottom:auto;transform-origin:55.95% ${axleY}px;z-index:5`;
    const frames=[], ride=[], hubsTurn=[], shade=[];
    const count=Math.ceil(finish/16);
    const ease=t=>{t=clamp(t);return t**3*(10+t*(-15+6*t))};
    for(let n=0;n<=count;n++){
      const ms=finish*n/count, d=distance(ms), u=d/total;
      const pull=ease(ms/2340), follow=ease((ms-2040)/5290);
      const close=ease((ms-rearAt)/(stop-rearAt));
      const scale=mix(mix(1,full,pull),end,close);
      const angle=-1.08*pull*(1-close);
      const a=angle*Math.PI/180;
      const x=x0+d-w/2,y=y0-midY;
      const screenX=mix(x0,w/2,u*(1.82-.82*u));
      const screenY=mix(mix(midY,h*.49,pull)+scale*(x*Math.sin(a)+y*Math.cos(a)),
                        mix(h*.57,baseline,close),follow);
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
    // Only the unprinted margins lift. The cast shadow stays on the table.
    const curl=amount=>{
      const upper=[],lower=[];
      for(let i=0;i<=32;i++){
        const x=i/32;
        const top=amount*(3*(1-x)**9+1.5*x**6);
        const bottom=amount*(9*x**8+3*(1-x)**6);
        upper.push(x*100+'% '+top+'px');
        lower.unshift(x*100+'% calc(100% - '+bottom+'px)');
      }
      return {clipPath:'polygon('+upper.concat(lower).join(',')+')'};
    };
    move(scene,[0,.48,1,.76,.93,1.38,.79,.88].map(curl),
      {pseudoElement:'::before',duration:reduced.matches?0:7920});
    move(root,frames,{pseudoElement:'::before'});
    const travel=move(bus,ride);
    hubs.forEach(hub=>move(hub,hubsTurn));
    move(bus,shade,{pseudoElement:'::after'});
    const camera=move(scene,frames);
    camera.finished.then(()=>{
      if (trip!==current) return;
      root.classList.add('rest');
      // Rest at the same coordinates without a retained transform layer.
      bus.style.transform="none";
      travel.cancel();
      for(const el of [scene.querySelector('header'),scene.querySelector('main'),scene.querySelector('footer')]) el.inert=true;
      invitation.showPopover();
      if (!reduced.matches) {
        move(invitation.querySelector('blockquote'),[{opacity:0},{opacity:1}],{duration:630,easing:'ease-out'});
        move(invitation.querySelector('.choices'),[{opacity:0},{opacity:1}],{duration:480,delay:560});
      }
      if(keyboard)invitation.querySelector("a").focus({preventScroll:true});
    },()=>{});
  }
  leave.onclick=reset;
  bus.onclick=e=>{e.preventDefault();depart(true,!e.detail)};
  bus.onpointermove=e=>{if(e.pointerType==='mouse')depart(false)};
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape')reset();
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
