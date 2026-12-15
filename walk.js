function enter(context){
  const {journey,root,bus,turnout}=context;
  const {w,h,midY,height,restX,restY}=journey.route;
  const rect=bus.querySelector('img').getBoundingClientRect();
  const world=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,w/h,.016,110);
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  const stage=journey.stage=renderer.domElement;
  // Freeze CSS framing once. A physical-pixel backing store stays attached
  // to the viewport, never inside the animated thumbnail's compositing layer.
  const gl=renderer.getContext(),limit=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
  const density=Math.min(devicePixelRatio,limit/w,limit/h,Math.sqrt(8e6/(w*h)));
  renderer.setDrawingBufferSize(w,h,density);
  stage.className='passage';
  stage.setAttribute('aria-hidden','true');
  Object.assign(stage.style,{width:w+'px',height:h+'px',zIndex:4,pointerEvents:'none'});
  root.insertBefore(stage,bus);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  landTexture.needsUpdate=true;
  const {front,doors,pieces,fold,outside,flag,floor,horizon}=buildCoach(world,bus.querySelector('img'));
  const L=8.96,unitPx=rect.width/L,fov=w<h?86:65;
  const focal=h/(2*Math.tan(fov*Math.PI/360));
  const start=V((w/2-rect.left)/unitPx-438/570*L,1.58,1.174+focal/unitPx);
  const principal=rect.bottom-rect.width*10/570-1.58*unitPx;
  // Transparent regions around the artwork must also occlude the
  // architectural cutaway when seen from outside the coach.
  function mask(x,y,width,height){
    const o=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({colorWrite:false}));
    o.position.set(x,y,1.172);o.renderOrder=-3;world.add(o);
  }
  mask(-5.346,1.5,10,8);mask(5.346,1.5,10,8);mask(0,4.594,.692,4);
  // The first riser is behind the painted sill, never below the coach.
  mask(0,24*8.96/570-1,.694,2);
  batch(world,[...outside,...doors]);
  const m=new Transport(),{gate,refresh}=saloon(world,w,h,m);
  let page;
  const print=new THREE.CanvasTexture(context.texture);print.colorSpace=THREE.SRGBColorSpace;
  print.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const sw=.41*w/Math.max(w,height),sh=.41*height/Math.max(w,height);
  const grid=new THREE.PlaneGeometry(sw,sh,12,8);
  const sheet=new THREE.Mesh(grid,new THREE.MeshStandardMaterial({map:print,side:THREE.DoubleSide,roughness:.96}));
  sheet.receiveShadow=true;world.add(sheet);
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(sw+.009,sh+.009),new THREE.MeshBasicMaterial({color:0x241913,transparent:true,opacity:0,depthWrite:false}));
  world.add(contact);
  const pageHome=onTable(w<h?861:897,790);
  const yaw=Math.PI/2+(height>w?-.41:-.13);
  const planeQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,yaw,0,'YXZ'));
  contact.position.copy(pageHome);contact.position.y=1.650;contact.quaternion.copy(planeQ);
  const hand=interruption(context);
  const gesture=document.createElement('canvas');gesture.width=stage.width;gesture.height=stage.height;
  gesture.style.cssText='position:fixed;inset:0;width:'+w+'px;height:'+h+'px;pointer-events:none;z-index:11';
  root.append(gesture);const gc=gesture.getContext('2d');gc.scale(stage.width/w,stage.height/h);
  const ramp=(time,a,b)=>glide((time-a)/(b-a));
  const sample=walkingLine(start);
  // The cabin gate is fixed before the first clear view down the aisle.
  // Use the exact inspection projection for the last steps and paper placement.
  const cabinLens=new THREE.PerspectiveCamera(60,w/h,.016,110);
  lensGate(cabinLens,w,h,gate);
  const settled=10570;let landed=false;
  function pose(t){
    const [x,y,z,tilt,yaw]=sample(t),align=ramp(t,6460,9350),a=ramp(t,2750,6000);
    const stride=ramp(t,2700,4010)*(1-ramp(t,6880,7580));
    const phase=4.92*(start.z-z);
    cam.position.set(x+.013*stride*Math.sin(phase),y-.009*stride*Math.cos(2*phase),z);
    cam.rotation.set(tilt*Math.PI/180,yaw*Math.PI/180,0,'YXZ');
    if(align===1){
      cam.fov=cabinLens.fov;
      cam.projectionMatrix.copy(cabinLens.projectionMatrix);
      cam.projectionMatrixInverse.copy(cabinLens.projectionMatrixInverse);
      cam.updateMatrixWorld();return;
    }
    cam.fov=fov+(cabinLens.fov-fov)*align;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8]=2*(gate[1]-768)*gate[0]/w*align;
    cam.projectionMatrix.elements[9]=(principal*2/h-1)*(1-a)+2*(512-gate[2])*gate[0]/h*align;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
  }
  // Reparameterize only the approach by distance. Smoothly limit walking
  // speed regardless of the focal length needed to match the parked bus.
  const elapsed=[0];
  pose(0);
  const prev=cam.position.clone();
  for(let t=10;t<=12300;t+=10){
    pose(t);
    const speed=prev.distanceTo(cam.position)*100;
    const dt=10*Math.pow(1+(speed/1.68)**6,1/6);
    elapsed.push(elapsed.at(-1)+dt);prev.copy(cam.position);
  }
  journey.timeAt=t=>elapsed[t/10];
  journey.poseTime=ms=>{
    let a=0,b=elapsed.length-1;
    while(b-a>1){const m=(a+b)>>1;if(elapsed[m]<ms)a=m;else b=m}
    return 10*(a+(ms-elapsed[a])/(elapsed[b]-elapsed[a]));
  };
  pose(0);
  // Reproject the parked plate onto the ground and distant backdrop once.
  // Render before the shell so the cutaway mask cannot punch through the road.
  const exterior=new THREE.Scene(),ref=turnout.getBoundingClientRect();
  const tile=turnout.querySelector('i').getBoundingClientRect();
  const land=new THREE.Texture(landImage);land.needsUpdate=true;
  land.colorSpace=THREE.SRGBColorSpace;
  // Project the exact DOM turnout in the parked camera. Projective texture
  // coordinates avoid the swimming/stretch at the edges of a coarse UV grid.
  const parked=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  const backing=new THREE.ShaderMaterial({
    uniforms:{land:{value:land},parked:{value:parked},size:{value:new THREE.Vector2(w,h)},
      plate:{value:new THREE.Vector4(ref.left,ref.top,ref.width,ref.height)},
      seam:{value:new THREE.Vector2(tile.left,tile.width)}},
    vertexShader:`uniform mat4 parked;varying vec4 photo;
      void main(){vec4 point=modelMatrix*vec4(position,1.);photo=parked*point;
      gl_Position=projectionMatrix*viewMatrix*point;}`,
    fragmentShader:`uniform sampler2D land;uniform vec2 size,seam;uniform vec4 plate;varying vec4 photo;
      void main(){
        vec2 px=(.5+.5*photo.xy/photo.w*vec2(1.,-1.))*size;
        vec2 uv=(px-plate.xy)/plate.zw;
        float lane=(px.x-seam.x)/seam.y;
        float mirror=1.-abs(mod(lane,2.)-1.);
        vec3 a=texture2D(land,vec2(uv.x,1.-uv.y)).rgb;
        vec3 b=texture2D(land,vec2(.89*mirror,1.-uv.y)).rgb;
        gl_FragColor=vec4(mix(a,b,smoothstep(.511,.519,uv.y)),1.);
        #include <colorspace_fragment>
      }`
  });
  const wall=new THREE.Mesh(new THREE.PlaneGeometry(260,220),backing);
  wall.position.z=-47;exterior.add(wall);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(260,47+start.z-.04),backing);
  ground.rotation.x=-Math.PI/2;ground.position.z=(start.z-.04-47)/2;exterior.add(ground);
  // The same ground extends beneath the coach. Only the distant surround
  // behind the windows is needed beyond the surveyed turnout.
  world.remove(floor);
  floor.geometry.dispose();floor.material.map.dispose();floor.material.dispose();
  exterior.add(horizon);
  horizon.material.depthWrite=false;horizon.renderOrder=-5;
  // Ground contact in the same coordinates as the exterior elevation.
  const pad=document.createElement('canvas');pad.width=pad.height=128;
  const ctx=pad.getContext('2d'),falloff=ctx.createRadialGradient(64,64,0,64,64,64);
  falloff.addColorStop(0,'#221912');falloff.addColorStop(1,'rgba(34,25,18,0)');
  ctx.fillStyle=falloff;ctx.fillRect(0,0,128,128);
  const shade=new THREE.CanvasTexture(pad);
  for(const [x,width,z,opacity] of [[-2.42,10,2,.52],[-4.86,1.31,.5,.86],[1.12,1.31,.5,.86]]){
    const shadow=new THREE.Mesh(new THREE.PlaneGeometry(width,z),new THREE.MeshBasicMaterial({map:shade,transparent:true,opacity,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;shadow.position.set(x,.002,1.16);exterior.add(shadow);
  }
  // The manual clear precedes Three's first scene/background pass. Set its
  // alpha explicitly before the very first draw on the transparent chassis.
  renderer.autoClear=false;
  renderer.setClearColor(0x000000,0);
  const draw=()=>{
    renderer.clear();
    if(page)renderer.render(exterior,cam);
    renderer.clearDepth();
    renderer.render(world,cam);
  };
  const held=new THREE.Quaternion(),rest=grid.attributes.position.array.slice();
  let fallen;
  const wrist=V(),tilt=new THREE.Euler();
  sheet.frustumCulled=false;
  function carry(t){
    const pick=ramp(t,2580,3810),place=ramp(t,10700,12200);
    if(!fallen){
      page.freeze();const initial=cam.clone();pose(0);
      fallen=page.paper.nodes.map(n=>{
        const ray=new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2(2*(page.x+n.x)/w-1,1-2*(page.y+n.y)/h),cam);
        return ray.ray.intersectPlane(new THREE.Plane(V(0,1,0),-.002),V());
      });
      cam.copy(initial);
    }
    // Keep the wrist in the lower visual field as the principal point and
    // lens change. A short step response replaces the delayed camera pose.
    const phase=(start.z-cam.position.z)*5.1;
    const walking=ramp(t,3460,4380)*(1-ramp(t,9300,10400));
    const breath=walking*Math.sin(phase);
    const breeze=(1-ramp(t,6800,8210))*air(t/1000);
    const projection=cam.projectionMatrix.elements;
    const reach=.63+.006*breath;
    const low=(w<h?.69:.73)+.034*ramp(t,7500,10100);
    wrist.set(.014+.004*breath,
       (projection[9]-low)*reach/projection[5]+.0025*walking*Math.sin(2*phase+.32),-reach);
    const path=wrist.applyQuaternion(cam.quaternion).add(cam.position);
    held.setFromEuler(tilt.set(-.68+.009*breath,.09,.019*breeze+.009*breath,'YXZ')).premultiply(cam.quaternion);
    contact.material.opacity=.32*glide((place-.91)/.09);
    sheet.position.copy(path).lerp(pageHome,place);
    sheet.position.y+=.042*Math.sin(place*Math.PI);
    sheet.quaternion.copy(held).slerp(planeQ,place);
    sheet.updateMatrixWorld();
    const inverse=sheet.matrixWorld.clone().invert();
    const a=grid.attributes.position;
    for(let i=0;i<a.count;i++){
      const x=rest[3*i],y=rest[3*i+1],u=x/sw+.5,v=y/sh+.5;
      const bow=.017*(1-place)*((u-.38)**2+.24*v*breeze*Math.sin(t*.0035+4*u));
      const q=V(x,y,bow+.0025*(1-u)**4*v*v+.012*(1-ramp(t,11900,12300))*place*u*u);
      if(pick<1){
        const lift=glide(pick+.14*pick*(1-pick)*(u-v));
        q.lerp(fallen[i].clone().applyMatrix4(inverse),1-lift);
      }
      a.setXYZ(i,q.x,q.y,q.z);
    }
    a.needsUpdate=true;grid.computeVertexNormals();
  }
  // Oblique surfaces need their full directional detail, especially at the
  // folding leaves and the two walls. Do not bias mip levels or sharpen.
  const samples=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
  for(const tree of [world,exterior])tree.traverse(o=>{
    for(const mat of [o.material].flat())if(mat?.map)mat.map.anisotropy=samples;
  });
  land.anisotropy=samples;
  const screen=o=>o.clone().project(cam);
  journey.spatial={world,cam,draw,renderer,sheet,gate,refresh,pose,screen,planeQ,sw,sh,m};
  journey.dispose=()=>{
    gesture.remove();cancelAnimationFrame(journey.spatial.frame);m.close();
    world.traverse(o=>{o.geometry?.dispose();for(const mat of [o.material].flat()){mat?.map?.dispose();mat?.dispose()}});
    exterior.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});land.dispose();shade.dispose();world.environment?.dispose();renderer.dispose();
  };
  let lastFold=-1;
  // Apply the axle transform to clip coordinates, not the canvas bitmap.
  // The DOM wheel hubs and contact shadow retain the original travel clock.
  const clip=new THREE.Matrix4();
  function followChassis(){
    const m=new DOMMatrixReadOnly(getComputedStyle(bus).transform);
    const x=w/2-restX,y=h/2-restY;
    clip.set(m.a,-m.c*h/w,0,2*((m.a-1)*x+m.c*y+m.e)/w,
             -m.b*w/h,m.d,0,-2*(m.b*x+(m.d-1)*y+m.f)/h,
             0,0,1,0,0,0,0,1);
    cam.projectionMatrix.premultiply(clip);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  bus.classList.add('rolling-shell');
  journey.park=()=>{
    page=journey.cleanup;
    page.paper.style.zIndex=11;
    bus.classList.remove('rolling-shell');
    bus.style.visibility='hidden';
  };
  return t=>{
    if(!landed){
      pose(Math.min(t,settled));
      if(!page)followChassis();
      landed=t>=settled;
    }
    // Leaves fold against the jambs, independent of the walker.
    if(flag&&t<6700)flag.needsUpdate=true;
    const rest=journey.opening||0;
    const angle=rest+(1.512-rest)*linkage(t/1490);
    fold(angle);
    renderer.shadowMap.needsUpdate=lastFold!==angle;lastFold=angle;
    gc.clearRect(0,0,w,h);
    if(t<2700)hand(gc,t,rect.x,rect.y,rect.width);else {gesture.remove();journey.remark.remove()}
    sheet.visible=t>=2580;
    if(sheet.visible){
      page.paper.style.visibility='hidden';carry(t);

    }
    draw();
  };
}

function inside(context){
 const {journey,root,active,reduced}=context;
 const {cam,draw,sheet,gate,refresh,screen,planeQ,sw,sh,m}=journey.spatial;
 const {w,h,midY,height}=journey.route;
 const room=journey.room=document.createElement('div');
 room.className='room-controls';
 root.append(room);
 const narrow=w/h<1.25;
 const closeScale=Math.min(w/(narrow?215:407),h/243);
 const views=[gate,[closeScale,narrow?716:794,395],[Math.min(w/156,h/105),900,454]];
 for(const v of views.slice(1)){
   v[1]=Math.max(w/2/v[0]+2,Math.min(1534-w/2/v[0],v[1]));
   v[2]=Math.max(h/2/v[0]+2,Math.min(1022-h/2/v[0],v[2]));
 }
 room.setAttribute('aria-label','Inside Furthur');room.setAttribute('role','group');
 const status=document.createElement('span');status.setAttribute('role','status');room.append(status);
 let mode=0,busy=false,dirty=false,prev=0;
 const items=[];
 room.addEventListener('keydown',e=>{
   if(e.key!=='Tab')return;
   const order=items.map(o=>o.el).filter(el=>!el.hidden);
   if(!order.length)return;
   const i=order.indexOf(document.activeElement);
   e.preventDefault();order[(i+(e.shiftKey?-1:1)+order.length)%order.length].focus({preventScroll:true});
 });
 function control(modes,label,x,y,width,size,action,slider=false){
   const el=document.createElement(slider?'input':'button');
   el.className='hit';el.setAttribute('aria-label',label);
   if(slider){
     el.type='range';el.min=0;el.max=100;el.value=53;
     el.oninput=()=>{m.level(el.valueAsNumber/100);dirty=true};
   }else el.onclick=()=>{if(!busy){action();dirty=true}};
   room.append(el);items.push({el,modes,x,y,width,size});return el;
 }
 const paper=control([0],'Return home through the paper',0,0,0,0,()=>move(-1));
 const inspect=control([0],'Examine the tape recorder',716,390,206,206,()=>move(1));
 const stack=control([0],'Choose a tape',901,456,126,88,()=>move(2));
 const back=control([1,2],'Step back into the bus',0,0,0,0,()=>move(0));
 back.classList.add('step-back');
 const play=control([1],'Play or pause tape',735,417,20,26,()=>{
   status.textContent='';
   m.play().catch(e=>{if(e.name!=='AbortError')status.textContent='Unable to play this tape.'});
 });
 control([1],'Stop tape',715,417,19,26,()=>{m.stop();m.pos=0});
 control([1],'Rewind ten seconds',677,417,19,26,()=>m.seek(-10));
 control([1],'Advance ten seconds',696,417,19,26,()=>m.seek(10));
 control([1],'Volume',780,456,43,42,null,true);
 const tapes=boxes.map((box,i)=>control(narrow?[2]:[1,2],box.band+' · '+box.venue+' · '+tapeLabel(box),900,440+20*i,117,20,()=>{
    m.load(i);status.textContent='';if(mode===2)move(1);
 }));
 function align(){
   const [s,dx,dy]=views[mode];
   for(const o of items){
     const {el,modes,x,y,width,size}=o;
     el.hidden=busy||!modes.includes(mode);
     if(el.hidden)continue;
     let X=w/2+(x-dx)*s,Y=h/2+(y-dy)*s,W=width*s,H=size*s;
     if(el===paper){
       const p=screen(sheet.position);X=(p.x+1)*w/2;Y=(1-p.y)*h/2;W=s*sw*555;H=s*sh*285;
     }
     if(el===back){X=w/2;Y=h/2;W=w;H=h}
     Object.assign(el.style,{left:X+'px',top:Y+'px',width:Math.max(32,W)+'px',height:Math.max(tapes.includes(el)?18:44,H)+'px'});
   }
   tapes.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===m.index)));
 }
 function move(to){
   if(busy)return;
   busy=true;align();
   const start=performance.now(),[s,x,y]=views[mode],home=to===-1;
   const from=cam.position.clone(),q=cam.quaternion.clone(),angle=cam.fov;
   const rel=from.clone().sub(sheet.position).applyQuaternion(q.clone().invert());
   const down=V(0,0,.38);
   const ex=cam.projectionMatrix.elements[8],ey=cam.projectionMatrix.elements[9];
   if(home){m.close();sheet.material.emissiveMap=sheet.material.map;sheet.material.needsUpdate=true}
   function tick(now){
     if(!active())return;
     const t=reduced?1:glide((now-start)/(home?2170:810));
     if(home){
       cam.quaternion.copy(q).slerp(planeQ,t);
       cam.position.copy(rel).lerp(down,t).applyQuaternion(cam.quaternion).add(sheet.position);
       cam.fov=angle+(2*Math.atan(sh*h/height/.76)*180/Math.PI-angle)*t;
       cam.updateProjectionMatrix();cam.projectionMatrix.elements[8]=ex*(1-t);
       cam.projectionMatrix.elements[9]=ey*(1-t)+(midY*2/h-1)*t;
       const a=sheet.geometry.attributes.position;
       for(let i=0;i<a.count;i++)a.setZ(i,a.getZ(i)*(1-t));
       a.needsUpdate=true;
       const light=glide((t-.58)/.36);sheet.material.color.setScalar(1-light);sheet.material.emissive.setScalar(light);
     }else{
       const [b,u,v]=views[to],mag=s*Math.pow(b/s,t),p=(s===b?t:(mag-s)/(b-s))*b/mag;
       lensGate(cam,w,h,[mag,x+(u-x)*p,y+(v-y)*p]);
     }
     draw();
     if(t<1){journey.motion=requestAnimationFrame(tick);return}
     if(home){context.reset();return}
     mode=to;busy=false;align();
     if(journey.keyboard)(mode===2?tapes[m.index]:mode?play:inspect).focus({preventScroll:true});
   }
   tick(start);
 }
 function animate(now){
   if(!active())return;
   journey.spatial.frame=requestAnimationFrame(animate);
   if(!dirty&&(!m.node&&m.meters.every(x=>x<.003)&&play.getAttribute('aria-pressed')!=='true'||now-prev<32))return;
   m.read();refresh();if(!busy)draw();dirty=false;prev=now;
   play.setAttribute('aria-pressed',String(!!m.node));
   tapes.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===m.index)));
 }
 journey.collapse=()=>{if(busy)return true;if(!mode)return false;move(0);return true};
 align();animate(performance.now());
 if(journey.keyboard)inspect.focus({preventScroll:true});
}
