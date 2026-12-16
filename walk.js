function enter(context){
  const {journey,root,bus,turnout}=context;
  const {w,h,midY,height}=journey.route;
  const rect=journey.route.coach;
  const world=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,w/h,.016,110);
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  const stage=journey.stage=renderer.domElement;
  renderer.setPixelRatio(Math.min(3,devicePixelRatio,Math.sqrt(6e6/w/h)));
  renderer.setSize(w,h);stage.className='passage';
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
  sheet.castShadow=sheet.receiveShadow=true;world.add(sheet);
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(sw+.009,sh+.009),new THREE.MeshBasicMaterial({color:0x241913,transparent:true,opacity:0,depthWrite:false}));
  world.add(contact);
  const pageHome=onTable(w<h?861:897,790);
  const yaw=Math.PI/2+(height>w?-.41:-.13);
  const planeQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,yaw,0,'YXZ'));
  contact.position.copy(pageHome);contact.position.y=1.650;contact.quaternion.copy(planeQ);
  const hand=interruption(context);
  const mobile=matchMedia('(any-pointer: coarse)').matches || w<761;
  const density=mobile?renderer.getPixelRatio():2;
  const gesture=document.createElement('canvas');
  gesture.width=Math.round(w*density);gesture.height=Math.round(h*density);
  gesture.style.cssText='position:fixed;inset:0;width:'+w+'px;height:'+h+'px;pointer-events:none;z-index:11';
  root.append(gesture);const gc=gesture.getContext('2d');gc.scale(gesture.width/w,gesture.height/h);
  const paintFaces=mobile?coachFaces(gc,cam,w,h,front,doors,sheet):null;
  const ramp=(time,a,b)=>glide((time-a)/(b-a));
  const sample=walkingLine(start);
  function pose(t){
    const [x,y,z,tilt,yaw]=sample(t),align=ramp(t,6460,9350),a=ramp(t,2750,6000);
    const stride=ramp(t,2700,4010)*(1-ramp(t,6880,7580));
    const phase=4.92*(start.z-z);
    cam.position.set(x+.013*stride*Math.sin(phase),y-.009*stride*Math.cos(2*phase),z);
    cam.rotation.set(tilt*Math.PI/180,yaw*Math.PI/180,0,'YXZ');
    cam.fov=fov+(Math.atan(h/(2*lens*gate[0]))*360/Math.PI-fov)*align;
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
    uniforms:{footprint:{value:1.58/(start.z-1.174)},curbMap:world.userData.scans.curbMap,land:{value:land},parked:{value:parked},size:{value:new THREE.Vector2(w,h)},
      plate:{value:new THREE.Vector4(ref.left,ref.top,ref.width,ref.height)},
      seam:{value:new THREE.Vector2(tile.left,tile.width)}},
    vertexShader:`uniform mat4 parked;varying vec4 photo;varying vec3 groundPoint;
      void main(){vec4 point=modelMatrix*vec4(position,1.);photo=parked*point;groundPoint=point.xyz;
      gl_Position=projectionMatrix*viewMatrix*point;}`,
    fragmentShader:`uniform float footprint;varying vec3 groundPoint;uniform sampler2D land,curbMap;uniform vec2 size,seam;uniform vec4 plate;varying vec4 photo;
      void main(){
        vec2 px=(.5+.5*photo.xy/photo.w*vec2(1.,-1.))*size;
        vec2 uv=(px-plate.xy)/plate.zw;
        float lane=(px.x-seam.x)/seam.y;
        float mirror=1.-abs(mod(lane,2.)-1.);
        vec3 a=texture2D(land,vec2(uv.x,1.-uv.y)).rgb;
        vec3 b=texture2D(land,vec2(.89*mirror,1.-uv.y)).rgb;
        vec3 original=mix(a,b,smoothstep(.511,.519,uv.y));
        // Beyond the shoulder use metres along and across the parked coach.
        // Only the exterior approach uses the original camera projection.
        float lateral=1.-abs(mod(.54+groundPoint.x/15.,2.)-1.);
        float across=groundPoint.z;
        float road=.571+.046*clamp((across+8.)/6.,0.,1.);
        float shoulder=.65+.31*abs(1.-mod(1.28+across*.084,2.));
        float verge=smoothstep(-8.1,-7.95,across)*(1.-smoothstep(-2.15,-1.93,across));
        vec3 asphalt=mix(texture2D(land,vec2(lateral,1.-shoulder)).rgb,
                         texture2D(land,vec2(lateral,1.-road)).rgb,verge);
        vec3 dir=groundPoint-cameraPosition;
        float range=length(dir.xz);
        float bearing=atan(dir.z,dir.x)/3.14159265;
        // Compress the field beyond the gravel into the actual turnout
        // plate, preserving the surveyed road edges at either side.
        float az=1.-abs(mod(.34+2.*bearing,2.)-1.);
        float line=.435+.13*(1.-exp(-max(0.,-dir.y)*6./max(.01,range)));
        vec3 hills=texture2D(land,vec2(az*.93,1.-min(.565,line))).rgb;
        float distanceMix=smoothstep(7.7,15.,range)*smoothstep(1.95,6.,abs(across));
        vec3 view=mix(asphalt,hills,distanceMix);
        float nearCab=1.-smoothstep(1.22,2.92,cameraPosition.z);
        // Through the open stepwell the ground continues the passenger view.
        vec3 d=groundPoint-vec3(-.315,2.51,.055);
        float front=d.z*.913545-d.y*.406737;
        if(d.z>1.1 && front>0.){
          vec2 q=.5+vec2(-d.x*.40677,(d.y*.913545+d.z*.406737)*.54565)/front;
          float left=.304+.10*(.775-q.y);
          float weight=smoothstep(left,left+.028,q.x)*(1.-smoothstep(.454,.48,q.x))
                      *smoothstep(.076,.175,q.y)*(1.-smoothstep(.744,.78,q.y));
          view=mix(view,texture2D(curbMap,q).rgb,weight);
        }
        gl_FragColor=vec4(mix(original,view,nearCab),1.);
        #include <colorspace_fragment>
        // Evaluate contact directly in the road material so the mark
        // cannot depth-fight with asphalt or be lost with the DOM print.
        if(abs(groundPoint.y)<.001){
          float dz=(groundPoint.z-1.174)*footprint;
          float body=length(vec2((groundPoint.x+2.32)/4.57,(dz+.11)/.25));
          float axle=min(abs(groundPoint.x+4.86),abs(groundPoint.x-1.12));
          float tyre=length(vec2(axle/.85,(dz+.05)/.165));
          float shade=(1.-.43*max(0.,1.-body))*(1.-.67*max(0.,1.-tyre));
          gl_FragColor.rgb=mix(vec3(.09,.085,.065),gl_FragColor.rgb,shade);
        }
      }`
  });
  const wall=new THREE.Mesh(new THREE.PlaneGeometry(150,96),backing);
  wall.position.z=-47;exterior.add(wall);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(150,47+start.z-.04),backing);
  ground.rotation.x=-Math.PI/2;ground.position.z=(start.z-.04-47)/2;exterior.add(ground);
  // The same ground extends beneath the coach. Only the distant surround
  // behind the windows is needed beyond the surveyed turnout.
  world.remove(floor);
  floor.geometry.dispose();floor.material.map.dispose();floor.material.dispose();
  // The parked approach plate has no reverse view. Keep the cylindrical
  // horizon and a continuous road outside the windows once aboard.
  exterior.add(horizon);
  horizon.material.depthWrite=false;horizon.renderOrder=-5;
  // The manual clear precedes Three's first scene/background pass. Set its
  // alpha explicitly before the very first draw on the transparent chassis.
  renderer.autoClear=false;
  renderer.setClearColor(0x000000,0);
  const draw=()=>{
    renderer.clear();
    if(page){
      const aboard=cam.position.z<1.22;
      wall.visible=!aboard;
      ground.scale.y=aboard?2:1;
      ground.position.z=aboard?0:(start.z-.04-47)/2;
      renderer.render(exterior,cam);
    }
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
      page.freeze();page.paper.style.visibility='hidden';
      const initial=cam.clone();pose(0);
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
    const portrait=w<h;
    const reach=portrait?.82+.016*breath:.63+.006*breath;
    const low=(portrait?.81:.73)+.034*ramp(t,7500,10100);
    const side=portrait?(projection[8]+.42)*reach/projection[0]+.012*breath:.014+.004*breath;
    wrist.set(side,
       (projection[9]-low)*reach/projection[5]+(portrait?.006:.0025)*walking*Math.sin(2*phase+.32),-reach);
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
  const screen=o=>o.clone().project(cam);
  journey.spatial={world,cam,draw,renderer,sheet,gate,refresh,pose,screen,planeQ,sw,sh,m};
  journey.dispose=()=>{
    gesture.remove();cancelAnimationFrame(journey.spatial.frame);m.close();
    world.traverse(o=>{o.geometry?.dispose();for(const mat of [o.material].flat()){mat?.map?.dispose();mat?.dispose()}});
    exterior.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});Object.values(world.userData.scans).forEach(u=>u.value.dispose());world.userData.stock.dispose();land.dispose();world.environment?.dispose();renderer.dispose();
  };
  let lastFold=-1;
  // Carry the real elevation, leaves and stepwell on the travelling chassis.
  // At rest the projection is already in full viewport coordinates.
  stage.style.cssText='position:absolute;width:'+w+'px;height:'+h+'px;left:'+(-rect.left)+'px;top:'+(-rect.top)+'px;z-index:0;pointer-events:none';
  // Keep the full-size print and moving pennant on their own during
  // travel. Never shrink the viewport-sized GL surface into a footer link.
  journey.keepExterior=mobile;
  if (journey.keepExterior) {
    stage.style.cssText='position:fixed;inset:0;visibility:hidden;pointer-events:none';
    if(stage.parentNode!==root)root.append(stage);
  } else {
    bus.insertBefore(stage,bus.firstChild);
    bus.classList.add('rolling-shell');
  }
  // Keep the travelling layer untouched, including on Safari when the
  // bitmap decoder falls back to the original image. Only the aperture
  // needs to show the moving geometry while the camera is stationary.
  function releasePrint(){
    gc.clearRect(0,0,w,h);
    stage.style.clipPath='';
    stage.style.pointerEvents='';
    bus.style.visibility='hidden';
    journey.print?.remove();
    journey.print=null;
    journey.releasePrint=null;
  }
  journey.park=()=>{
    page=journey.cleanup;
    page.paper.style.zIndex=11;
    if(stage.parentNode!==root)root.append(stage);
    bus.classList.remove('rolling-shell');
    stage.style.cssText='width:'+w+'px;height:'+h+'px';
    if(journey.keepExterior){
      const k=rect.width/570;
      const top=rect.top+109*k, left=rect.left+415*k;
      const bottom=h-rect.top-253*k, right=w-rect.left-466*k;
      stage.style.clipPath='inset('+[top,right,bottom,left].map(v=>v+'px').join(' ')+')';
      stage.style.pointerEvents='none';
      journey.releasePrint=releasePrint;
    }else bus.style.visibility='hidden';
  };
  return t=>{
    pose(t);
    if(journey.releasePrint && t>=2410)releasePrint();
    // Leaves fold against the jambs, independent of the walker.
    if(flag&&t<6700)flag.needsUpdate=true;
    else if(journey.flagFrame!=null){
      // The roof is out of frame. Stop the separate fabric pixel loop.
      cancelAnimationFrame(journey.flagFrame);
      journey.flagFrame=null;
    }
    const rest=journey.opening||0;
    const angle=rest+(1.512-rest)*linkage(t/1490);
    fold(angle);
    renderer.shadowMap.needsUpdate=lastFold!==angle||t>=10570;lastFold=angle;

    sheet.visible=t>=2580;
    if(sheet.visible){
      carry(t);
      sheet.castShadow=t>=10570;
    }
    draw();
    if(t<2700 || (paintFaces && page && t<7440)){
      gc.clearRect(0,0,w,h);
      if(page)paintFaces?.(t);
      if(t<2700)hand(gc,t,rect.x,rect.y,rect.width);
    }else if(gesture.isConnected){
      gesture.remove();
      gesture.width=gesture.height=0;
    }
    if(t>=2700&&journey.remark.isConnected)journey.remark.remove();
  };
}

function inside(context){
 const {journey,root,active,reduced}=context;
 const {cam,draw,sheet,gate,refresh,screen,planeQ,sw,sh,m}=journey.spatial;
 const {w,h,midY,height}=journey.route;
 const room=journey.room=document.createElement('div');
 room.className='room-controls';
 root.append(room);
 const views=[gate,[Math.min(w/378,h/254),787,392]];
 for(const v of views.slice(1)){
   v[1]=Math.max(w/2/v[0]+2,Math.min(1534-w/2/v[0],v[1]));
   v[2]=Math.max(h/2/v[0]+2,Math.min(1022-h/2/v[0],v[2]));
 }
 room.setAttribute('aria-label','Inside Furthur');room.setAttribute('role','group');
 const status=document.createElement('span');status.setAttribute('role','status');room.append(status);
 let mode=0,busy=false,dirty=true,prev=0;
 // The landing eye and projection stay untouched during free look.
 // YXZ turns around world up first, then pitches around the local right axis.
 const rest=new THREE.Euler().setFromQuaternion(cam.quaternion,'YXZ');
 const initial=w<h && w<761 ? .29 : 0;
 let yaw=0,tilt=0,aimX=0,aimY=0,drag=null,discard=false,last=performance.now();
 let settling=initial&&!reduced?last:null;
 if(reduced)yaw=aimX=initial;
 function gaze(amount=1){
   cam.rotation.set(rest.x+tilt*amount,rest.y+yaw*amount,0,'YXZ');
   cam.updateMatrixWorld();
 }
 function aim(x,y){
   aimX=x;
   aimY=Math.max(-Math.PI/2,Math.min(Math.PI/2,rest.x+y))-rest.x;
 }
 room.addEventListener('pointerdown',e=>{
   if(mode||busy||!e.isPrimary||e.button!==0)return;
   discard=false;settling=null;aimX=yaw;aimY=tilt;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:yaw,b:tilt};
   e.target.setPointerCapture(e.pointerId);
 });
 room.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!discard&&Math.hypot(dx,dy)<7)return;
   if(!discard)room.setPointerCapture(e.pointerId);
   discard=true;
   const k=Math.max(1/(lens*gate[0]),Math.PI/(3*w));
   aim(drag.a+dx*k,drag.b+dy*k);
 });
 room.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId&&!room.hasPointerCapture(e.pointerId))drag=null});
 room.addEventListener('click',e=>{
   if(discard&&e.detail){e.stopPropagation();e.preventDefault();discard=false}
 },true);
 room.addEventListener('keydown',e=>{
   if(mode||busy||!e.key.startsWith('Arrow'))return;
   settling=null;e.preventDefault();
   aim(aimX+(e.key==='ArrowLeft'? .07:e.key==='ArrowRight'?-.07:0),
       aimY+(e.key==='ArrowUp'? .05:e.key==='ArrowDown'?-.05:0));
 });
 function updateLook(now){
   const k=reduced?1:1-Math.exp(-Math.max(0,now-last)/48);
   last=now;
   if(mode||busy)return;
   if(settling!==null){
     const t=(now-settling)/950;
     yaw=aimX=initial*glide(t);
     if(t>=1)settling=null;
   }else{
     if(yaw===aimX&&tilt===aimY)return;
     yaw+=k*(aimX-yaw);tilt+=k*(aimY-tilt);
     if(Math.abs(yaw-aimX)<.0001)yaw=aimX;
     if(Math.abs(tilt-aimY)<.0001)tilt=aimY;
   }
   gaze();align();draw();
 }
 if(initial&&reduced){gaze();draw()}
 const credits=document.createElement('a');
 credits.href='recordings.html';credits.target='_blank';credits.rel='noopener';
 credits.className='tape-credit';credits.textContent='Grateful Dead · noncommercial tapes & credits';
 room.append(credits);
 const items=[];
 room.addEventListener('keydown',e=>{
   if(e.key!=='Tab')return;
   // Recover the reference framing for keyboard access to offscreen objects.
   if(!mode&&!busy&&(yaw||tilt||settling!==null)){
     settling=null;aimX=yaw=aimY=tilt=0;gaze();align();draw();
   }
   const order=items.map(o=>o.el).filter(el=>!el.hidden);
   if(!credits.hidden)order.push(credits);
   if(!order.length)return;
   const i=order.indexOf(document.activeElement);
   e.preventDefault();order[(i+(e.shiftKey?-1:1)+order.length)%order.length].focus({preventScroll:true});
 });
 function control(modes,label,x,y,width,size,action,slider=false){
   const el=document.createElement(slider?'div':'button');
   el.className='hit';el.setAttribute('aria-label',label);
   if(slider){
     // WebKit's native range also seeks horizontally on touch release.
     // A rotary slider has only one source of pointer input.
     el.tabIndex=0;el.setAttribute('role','slider');
     el.setAttribute('aria-valuemin','0');el.setAttribute('aria-valuemax','100');
     el.setAttribute('aria-valuenow',Math.round(m.volume*100));
     el.onkeydown=e=>{
       const delta={ArrowUp:.01,ArrowRight:.01,ArrowDown:-.01,ArrowLeft:-.01,
         PageUp:.1,PageDown:-.1,Home:-1,End:1}[e.key];
       if(typeof delta!=='number')return;
       e.preventDefault();setVolume(m.volume+delta);
     };
   }else el.onclick=()=>{if(!busy){action();dirty=true}};
   room.append(el);items.push({el,modes,x,y,width,size});return el;
 }
 const paper=control([0],'Return home through the paper',0,0,0,0,()=>move(-1));
 const inspect=control([0],'Examine the tape recorder',716,390,206,206,()=>move(1));
 const stack=control([0],'Choose a tape',898,(490+tapeY(0))/2,141,boxes.length*tapeHeight,()=>move(1));
 const back=control([1],'Step back into the bus',0,0,0,0,()=>move(0));
 back.classList.add('step-back');
 m.error=()=>status.textContent='Unable to play this tape.';
 const buttons=keys.map((key,i)=>control([1],['Rewind','Fast forward','Stop','Play','Pause'][i],
    613+keyX(i)*deckScale,290+534*deckScale,112*deckScale,39,()=>{
      status.textContent='';m.command(key).catch(m.error);
    }));
 const dial=control([1],'Volume',613+645*deckScale,290+673*deckScale,45,45,null,true);
 // The pickup angle is relative. Crossing twelve o'clock or the atan2
 // seam never seeks to an absolute slider position.
 function setVolume(value){
   m.level(value);
   dial.setAttribute('aria-valuenow',Math.round(m.volume*100));dirty=true;
 }
 let grip=null;
 dial.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||grip)return;
   e.preventDefault();e.stopPropagation();
   const r=dial.getBoundingClientRect();
   grip={id:e.pointerId,x:r.left+r.width/2,y:r.top+r.height/2};
   dial.setPointerCapture(e.pointerId);
   turn(e);
 };
 function turn(e){
   if(!grip||grip.id!==e.pointerId)return;
   e.preventDefault();e.stopPropagation();
   const x=e.clientX-grip.x,y=e.clientY-grip.y;
   if(Math.hypot(x,y)<4){grip.angle=null;return}
   const a=Math.atan2(y,x);
   if(grip.angle!=null){
     const d=a-grip.angle;
     setVolume(m.volume+Math.atan2(Math.sin(d),Math.cos(d))/4.7);
   }
   grip.angle=a;
 }
 dial.onpointermove=turn;
 dial.onpointerup=dial.onpointercancel=dial.onlostpointercapture=e=>{
   if(grip?.id===e.pointerId)grip=null;
 };
 dial.onclick=e=>e.preventDefault();
 const tapes=boxes.map((box,i)=>control([1],tapeLabel(box),898,tapeY(i)+tapeHeight/2,141,tapeHeight,()=>{
    status.textContent='';m.inspect=null;m.load(i,reduced);
 }));
 // Hold a case to inspect its original label. Release returns it to the
 // shelf without changing the recording or moving the cabin camera.
 tapes.forEach((el,index)=>{
   let timer,held=false;
   el.style.touchAction='none';
   el.oncontextmenu=e=>e.preventDefault();
   el.onpointerdown=e=>{
     if(!e.isPrimary||e.button!==0)return;
     held=false;el.setPointerCapture(e.pointerId);
     timer=setTimeout(()=>{
       if(!active()||busy||!mode||m.loading)return;
       held=true;m.inspect={index,amount:0,start:performance.now()};
     },370);
   };
   el.onlostpointercapture=()=>{
     clearTimeout(timer);
     if(held&&m.inspect){
       m.inspect.out=m.inspect.amount;m.inspect.start=performance.now();
     }
   };
   el.addEventListener('click',e=>{
     if(held&&e.detail){e.stopImmediatePropagation();e.preventDefault();held=false}
   },true);
 });
 function align(){
   credits.hidden=busy||mode!==1;
   room.classList.toggle('looking',!mode&&!busy);
   const [s,dx,dy]=views[mode];
   for(const o of items){
     const {el,modes,x,y,width,size}=o;
     el.hidden=busy||!modes.includes(mode);
     if(el.hidden)continue;
     let X=w/2+(x-dx)*s,Y=h/2+(y-dy)*s,W=width*s,H=size*s;
     if(!mode){
       const p=screen(el===paper?sheet.position:sight(x,y).add(eye));
       X=(p.x+1)*w/2;Y=(1-p.y)*h/2;
       const zoom=cam.projectionMatrix.elements[5]*h/(2*lens);
       W=zoom*(el===paper?sw*555:width);H=zoom*(el===paper?sh*285:size);
       if(p.z>1||X+W/2<0||X-W/2>w||Y+H/2<0||Y-H/2>h){el.hidden=true;continue}
     }
     if(el===dial)W=H=Math.max(50,W);
     if(el===back){X=w/2;Y=h/2;W=w;H=h}
     if(tapes.includes(el)){
       const gap=Math.max(24,H);
       Y+=(tapes.indexOf(el)-(boxes.length-1)/2)*(gap-H);H=gap;
     }else if(buttons.includes(el))H=Math.max(38,H);
     else {W=Math.max(44,W);H=Math.max(44,H)}
     Object.assign(el.style,{left:X+'px',top:Y+'px',width:W+'px',height:H+'px'});
   }
   tapes.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===m.index)));
 }
 function move(to){
   if(busy)return;
   // Choose the short turn to the deck even after several full revolutions.
   yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
   if(m.inspect){m.inspect=null;refresh()}
   settling=null;aimX=yaw;aimY=tilt;drag=null;busy=true;align();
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
       gaze(mode?t:1-t);
       lensGate(cam,w,h,[mag,x+(u-x)*p,y+(v-y)*p]);
     }
     draw();
     if(t<1){journey.motion=requestAnimationFrame(tick);return}
     if(home){context.reset();return}
     mode=to;busy=false;align();
     if(journey.keyboard)(mode?buttons[3]:inspect).focus({preventScroll:true});
   }
   tick(start);
 }
 function animate(now){
   if(!active())return;
   journey.spatial.frame=requestAnimationFrame(animate);
   updateLook(now);
   const held=m.inspect;
   if(held&&(held.out!=null||held.amount<1)){
     const t=reduced?1:glide((now-held.start)/210);
     held.amount=held.out!=null?held.out*(1-t):t;
     if(held.out!=null&&t===1)m.inspect=null;
     dirty=true;
   }
   if(!dirty&&(!m.moving||now-prev<33))return;
   m.read();refresh();if(!busy)draw();dirty=false;prev=now;
   buttons.forEach((button,i)=>{
     const pressed=!m.loading&&keys[i]===m.state&&(i!==2||now<m.pressed);
     if(button.getAttribute('aria-pressed')!==String(pressed))button.setAttribute('aria-pressed',String(pressed));
   });
   tapes.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===m.index)));
 }
 journey.collapse=()=>{if(busy)return true;if(!mode)return false;move(0);return true};
 align();animate(performance.now());
 if(journey.keyboard)inspect.focus({preventScroll:true});
}

// Paint the three flat printed faces at display resolution. All corners
// come from the actual meshes, including the two folding leaf pivots.
function coachFaces(ctx,cam,w,h,front,doors,sheet){
  const pv=new THREE.Matrix4(), projection=new THREE.Matrix4();
  const clip=V(),sx=ctx.canvas.width/w,sy=ctx.canvas.height/h;
  function face(mesh,texture,z,sw,sh,crop={x:0,y:0,width:texture.width,height:texture.height}){
    projection.multiplyMatrices(pv,mesh.matrixWorld);
    const e=projection.elements;
    function point(u,v){
      const x=(u-.5)*sw,y=(.5-v)*sh;
      const d=e[3]*x+e[7]*y+e[11]*z+e[15];
      clip.set(x,y,z).applyMatrix4(projection);
      return {u,v,d,x:(1+clip.x)*w/2,y:(1-clip.y)*h/2};
    }
    // Adaptive affine patches keep the perspective error subpixel without
    // stretching the entire bus to the size of the door close-up.
    function patch(a,b,c,d,level){
      if(Math.max(a.d,b.d,c.d,d.d)<.02)return;
      if(Math.min(a.d,b.d,c.d,d.d)>.02){
        if(Math.max(a.x,b.x,c.x,d.x)<0||Math.min(a.x,b.x,c.x,d.x)>w||
           Math.max(a.y,b.y,c.y,d.y)<0||Math.min(a.y,b.y,c.y,d.y)>h)return;
        const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y;
        if(dx*ey-dy*ex<=0)return;
        // Fit the affine plane about the patch centre. The mixed term
        // then contributes only a quarter of the corner-to-corner skew.
        const ux=d.x-b.x-c.x+a.x,uy=d.y-b.y-c.y+a.y;
        const hx=Math.hypot(dx,dy)*Math.abs(b.d-a.d)/(b.d+a.d);
        const vy=Math.hypot(ex,ey)*Math.abs(c.d-a.d)/(c.d+a.d);
        const skew=Math.hypot(ux,uy);
        if(level>=9 || (hx+vy+skew)*.25<.5){
          const x=crop.x+a.u*crop.width,y=crop.y+a.v*crop.height;
          const width=(b.u-a.u)*crop.width,height=(c.v-a.v)*crop.height;
          ctx.setTransform(sx*(dx+ux/2)/width,sy*(dy+uy/2)/width,
            sx*(ex+ux/2)/height,sy*(ey+uy/2)/height,sx*(a.x-ux/4),sy*(a.y-uy/4));
          const padX=Math.min(.5,width*.5/Math.max(1,Math.hypot(dx,dy)));
          const padY=Math.min(.5,height*.5/Math.max(1,Math.hypot(ex,ey)));
          ctx.drawImage(texture,x-padX,y-padY,width+2*padX,height+2*padY,-padX,-padY,width+2*padX,height+2*padY);
          return;
        }
        if(vy>hx*3){
          const v=(a.v+c.v)/2,l=point(a.u,v),r=point(b.u,v);
          patch(a,b,l,r,level+1);patch(l,r,c,d,level+1);return;
        }
        if(hx>vy*3){
          const u=(a.u+b.u)/2,l=point(u,a.v),r=point(u,c.v);
          patch(a,l,c,r,level+1);patch(l,b,r,d,level+1);return;
        }
      }
      if(level>=9)return;
      const u=(a.u+b.u)/2,v=(a.v+c.v)/2;
      const top=point(u,a.v),bottom=point(u,c.v),left=point(a.u,v),right=point(b.u,v),mid=point(u,v);
      patch(a,top,left,mid,level+1);patch(top,b,mid,right,level+1);
      patch(left,mid,c,bottom,level+1);patch(mid,right,bottom,d,level+1);
    }
    function region(x,y,r,b){
      patch(point(x,y),point(r,y),point(x,b),point(r,b),0);
    }
    if(mesh!==front)return region(0,0,1,1);
    // Bound the empty opening exactly before subdividing. Most of the
    // screen is inside this cutout by the time the camera reaches the steps.
    const l=416/570,r=460/570,top=110/285,bottom=251/285;
    region(0,0,l,1);region(r,0,1,1);
    region(l,0,r,top);region(l,bottom,r,1);
  }
  return t=>{
    if(t>=7440)return;
    pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    ctx.save();
    // The carried sheet is closer to the eye than the exterior paint.
    if(sheet.visible){
      const position=sheet.geometry.attributes.position;
      ctx.beginPath();ctx.rect(0,0,w,h);
      function vertex(i){
        clip.fromBufferAttribute(position,i).applyMatrix4(sheet.matrixWorld).applyMatrix4(pv);
        ctx.lineTo((1+clip.x)*w/2,(1-clip.y)*h/2);
      }
      const {widthSegments:n,heightSegments:m}=sheet.geometry.parameters;
      const stride=n+1;
      for(let i=0;i<=n;i++)vertex(i);
      for(let i=1;i<=m;i++)vertex(i*stride+n);
      for(let i=n-1;i>=0;i--)vertex(m*stride+i);
      for(let i=m-1;i>=0;i--)vertex(i*stride);
      ctx.closePath();ctx.clip('evenodd');
    }
    if(t>=2410)face(front,front.material.map.image,0,8.96,4.48);
    // Sample the full print directly, without rescaling via the leaf canvas.
    for(const door of doors){
      const {original,crop}=door.userData;
      face(door,original,.5,1,1,crop);
    }
    ctx.restore();
  };
}
