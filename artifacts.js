const viewer = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function bind(dialog, triggers, scene) {
    let origin, leaving = false;
    const close = () => {
      if (leaving || !dialog.open) return;
      leaving = true;
      dialog.classList.add('leaving');
      scene.exit(() => {
        dialog.close();
        origin.focus({preventScroll:true});
        leaving = false;
      });
    };
    dialog.addEventListener('keydown', () => dialog.classList.remove('pointer-open'));
    dialog.oncancel = e => {e.preventDefault();close()};
    dialog.querySelector('.dismiss').onclick = close;
    // A cord tap can move the roller before the browser dispatches click.
    const outside = e => e.target === dialog || e.target.matches('.wall');
    let pressedOutside = false;
    dialog.onpointerdown = e => {pressedOutside = outside(e)};
    dialog.onclick = e => {
      if (pressedOutside && outside(e)) close();
      pressedOutside = false;
    };
    for (const el of triggers instanceof Element ? [triggers] : triggers) {
      el.onclick = event => {
        event.preventDefault();
        if (dialog.open) return;
        origin = el;
        dialog.classList.remove('leaving');
        scene.prepare?.(el);
        dialog.classList.toggle('pointer-open', event.detail > 0 || !!event.pointerType);
        dialog.showModal();
        scene.enter();
      };
    }
  }
  const photo = document.querySelector('#photo');
  const mount = photo.querySelector('.print-mount');
  const image = mount.querySelector('img');
  const still = 'rotate(var(--tilt))';
  const sequences = {
      minford:[
        {opacity:0,transform:'translate(-12%,14%) rotate(-9deg) scale(.92)'},
        {opacity:1,offset:.4},
        {transform:'translate(0,-.6%) rotate(-1.8deg) scale(1.007)',offset:.76},
        {transform:still}
      ],
      wander:[
        {opacity:0,transform:'perspective(1300px) translateY(11%) rotateX(-13deg)'},
        {opacity:1,transform:'perspective(1300px) translateY(0) rotateX(0deg)'}
      ]
  };
  let animation;
  function play(mount, frames, duration, easing) {
    animation?.cancel();
    animation = mount.animate(frames, {duration,easing,fill:'both'});
    return animation;
  }
  function printMotion(mount, item = () => "wander") {
    return {
      enter() {
        if (reduced.matches) return;
        play(mount, sequences[item()], 610, 'cubic-bezier(.23,.72,.22,1)');
      },
      exit(done) {
        if (mount === photo.firstElementChild) resetDrag();
        const state = getComputedStyle(mount);
        const start = {opacity:state.opacity,transform:state.transform,clipPath:state.clipPath};
        animation?.cancel();
        if (reduced.matches) return done();
        const found = item() === 'minford';
        const end = {opacity:0,transform:found ? 'translateY(6%) rotate(-3deg)' : 'translateY(13px)'};
        const out = play(mount, [start,end],280,'cubic-bezier(.5,0,.8,.4)');
        out.onfinish = () => {out.cancel();done()};
      }
    };
  }
  bind(photo, document.querySelectorAll('[aria-controls="photo"]'), {
    prepare(el) {
      const found = !!el.dataset.alt;
      photo.dataset.item = found ? 'minford' : 'wander';
      photo.setAttribute('aria-label',el.textContent);
      image.alt = el.dataset.alt || el.textContent;
      image.width = found ? 858 : 1024;
      image.height = found ? 585 : 1536;
      image.src = el.href;
    },
    ...printMotion(mount, () => photo.dataset.item)
  });
  // Move the whole print independently of its original reveal transform.
  let hand, settle;
  const clamp = (n,limit) => Math.max(-limit,Math.min(n,limit));
  const pose = (x,y) => ({translate:x+'px '+y+'px',rotate:(x*.031)+'deg'});
  function resetDrag(){
    hand=null;
    settle?.cancel();
    mount.style.translate=mount.style.rotate='';
  }
  image.draggable=false;
  mount.onpointerdown = e => {
    if (!e.isPrimary || e.button || reduced.matches || animation?.playState==='running' || photo.classList.contains('leaving')) return;
    const [x,y=0] = getComputedStyle(mount).translate.split(' ').map(parseFloat);
    resetDrag();
    hand={id:e.pointerId,ox:e.clientX-(x||0),oy:e.clientY-y,x:x||0,y,vx:0,vy:0,t:e.timeStamp};
    mount.setPointerCapture(e.pointerId);
  };
  mount.onpointermove=e=>{
    if(!hand || hand.id!==e.pointerId)return;
    const dx=e.clientX-hand.ox,dy=e.clientY-hand.oy;
    const x=clamp(dx*.78,Math.min(40,(innerWidth-mount.offsetWidth)*.32));
    const y=Math.min(12,clamp(dy*.78,Math.min(36,(innerHeight-mount.offsetHeight-72)*.27)));
    const dt=Math.max(9,e.timeStamp-hand.t);
    Object.assign(hand,{vx:(x-hand.x)/dt,vy:(y-hand.y)/dt,x,y,t:e.timeStamp});
    Object.assign(mount.style,pose(x,y));
  };
  mount.onlostpointercapture=e=>{
    if(!hand || hand.id!==e.pointerId)return;
    const {x,y,vx,vy,t}=hand;
    const carry=e.timeStamp-t<65?24:0;
    const frames=Array.from({length:36},(_,i)=>{
      const time=i*16,fall=Math.exp(-time/94),phase=time/74;
      const axis=(z,v)=>fall*(z*Math.cos(phase)+(z*.79+clamp(v*carry,6))*Math.sin(phase));
      return i===35?pose(0,0):pose(axis(x,vx),axis(y,vy));
    });
    resetDrag();
    settle=mount.animate(frames,560);
  };
  window.addEventListener('resize',resetDrag);
  reduced.onchange = () => {if (reduced.matches){animation?.finish();resetDrag()}};

  return {bind, printMotion, unroll:900};
})();
