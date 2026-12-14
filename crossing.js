(() => {
  const root = document.documentElement, scene = document.body;
  const bus = document.querySelector('.bus');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let run;
  CSS.registerProperty?.({name:'--contact',syntax:'<number>',initialValue:'0',inherits:true});
  function reset() {
    if (!run) return;
    const {scroll, animations} = run;
    run = null;
    animations.forEach(a => a.cancel());
    root.classList.remove('exposed','resting');
    for (const name of ['left','top','measure-frozen','paper-y','sheet-w','sheet-h']) {
      scene.style.removeProperty('--'+name);
    }
    window.scrollTo(0,scroll);
  }

  function depart(quick) {
    if (document.querySelector('dialog[open]')) return;
    if (run) {
      if (quick && !run.quick) {
        // A click during hover changes the rate, never the coordinate.
        for (const animation of run.animations) animation.updatePlaybackRate(1.42);
        run.quick=true;
      }
      return;
    }
    if (!quick && motion.matches) return;
    const w=root.clientWidth, h=innerHeight, height=Math.max(h,root.scrollHeight);
    const scroll=scrollY, box=scene.getBoundingClientRect();
    const pos=bus.getBoundingClientRect(), rule=bus.parentElement.getBoundingClientRect();
    const size=pos.width;
    const current=run={scroll,quick,animations:[]};
    for (const [name,value] of Object.entries({
      left:box.left,top:box.top,'measure-frozen':box.width,
      'paper-y':box.top+scroll,'sheet-w':w,'sheet-h':height
    })) scene.style.setProperty('--'+name,value+'px');
    root.classList.add('exposed');

    const scale=Math.min(.797,h*.82/height,1.47*h/w);
    const rise=scroll+(h-height)/2;
    const rest='translateY('+rise+'px) rotate(-.66deg) scale('+scale+')';
    const still=motion.matches;
    // One shared clock keeps the wheels, contact shadow and camera in sync.
    const speed = .9;
    function animate(el,frames,duration,delay=0,easing='linear') {
      const a=el.animate(frames,{duration:still?0:duration/speed,delay:still?0:delay/speed,easing,fill:'both'});
      current.animations.push(a);
      return a;
    }
    // Distances in unscaled paper pixels, measured from the nose.
    const edge=w-pos.right;
    const toRule=rule.right-pos.right;
    const start=Math.min(toRule*.58,edge*.49);
    const tail=edge+size;
    const finish=tail+w*(1/scale-1)*.5+height*.009+8;
    const lead=quick?670:1610;
    const crossing=quick?1180:1580;
    const coastSpeed=(w*(1/scale-1)*.5+size)/ (quick?870:1110);
    const joinSpeed=Math.min(1.42*(edge-start)/crossing,1.48*start/lead);
    const first='cubic-bezier(.32,.10,.70,'+(1-.30*lead*joinSpeed/start)+')';
    const second='cubic-bezier(.33,'+(.33*joinSpeed*crossing/(edge-start))+',.67,'+
      (1-.33*coastSpeed*crossing/(edge-start))+')';
    const coast=(finish-edge)/coastSpeed;
    const total=lead+crossing+coast;
    const timeAt=x=>lead+crossing+(x-edge)/coastSpeed;
    const key=(x,time,easing='linear')=>({translate:x+'px 0',offset:time/total,easing});
    const travel=animate(bus,[
      key(0,0,first), key(start,lead,second), key(edge,lead+crossing), key(finish,total)
    ],total);
    // A single paper thickness. Front and rear wheels reach the edge separately.
    const down=Math.min(1.1,size*.015);
    animate(bus,[
      {transform:'translate(-50%,0px) rotate(0deg)',offset:0},
      {transform:'translate(-50%,0px) rotate(0deg)',offset:timeAt(edge+.075*size)/total},
      {transform:'translate(-50%,'+down*.5+'px) rotate(.65deg)',offset:timeAt(edge+.20*size)/total},
      {transform:'translate(-50%,'+down*.5+'px) rotate(.65deg)',offset:timeAt(edge+.71*size)/total},
      {transform:'translate(-50%,'+down+'px) rotate(0deg)',offset:timeAt(edge+.87*size)/total},
      {transform:'translate(-50%,'+down+'px) rotate(0deg)',offset:1}
    ],total);
    animate(bus,[{'--contact':0},{'--contact':1}],crossing*.8,lead,'ease-in-out');
    const camera=animate(scene,[
      {transform:'translateY(0px) rotate(0deg) scale(1)'},{transform:rest}
    ],crossing*1.27,lead,scale < .64 ? 'cubic-bezier(.34,0,.53,1)' : 'cubic-bezier(.39,0,.24,1)');
    Promise.all([camera.finished,travel.finished]).then(()=>{
      if(run===current) root.classList.add('resting');
    },()=>{});
  }
  bus.onpointermove=e=>{if(e.pointerType==='mouse')depart(false)};
  bus.onclick=e=>{e.preventDefault();depart(true)};
  document.addEventListener('click',e=>{
    if(root.classList.contains('resting')) {e.preventDefault();e.stopPropagation();reset()}
  },true);
  document.addEventListener('keydown',e=>{
    if (e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]'))return;
    if (e.key==='Escape')reset();
    if (e.key.toLowerCase()==='r' && (run || e.target===bus)) {
      reset();bus.scrollIntoView({block:'nearest'});depart(true);
    }
    if ((e.code==='Space'||e.key==='Enter') && (root.classList.contains('resting')||e.target===bus)) {
      e.preventDefault();
      if(root.classList.contains('resting')) reset(); else depart(true);
    }
    if(e.key==='Tab' && run)reset();
  });
  document.addEventListener('pointerdown',e=>{
    if(run&&!root.classList.contains('resting')&&!bus.contains(e.target))reset();
  },true);
  addEventListener('resize',reset);
  motion.addEventListener('change',reset);
})();
