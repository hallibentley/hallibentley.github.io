const deck=new Image(),spines=new Image();
deck.src='assets/m8.png';spines.src='assets/concert-boxes.png';
const penReady=spines.decode();
const deckScale=200/768,keys=['rewind','forward','stopped','playing','paused'];
const keyX=i=>98+(42+75*i)*1.5;
function paintShelf(c,m,rack){
  const swap=m.loading,t=swap?unit((performance.now()-swap.start)/(swap.ms||1)):0;
  const TAU=Math.PI*2,progress=m.progress;
  function circle(x,y,r,ctx=c){ctx.beginPath();ctx.arc(x,y,r,0,TAU)}
  function art(ctx=c){ctx.drawImage(deck,0,0,768,768)}
  function crop(x,y,w,h,dx,dy,dw,dh,ctx=c){
    const k=deck.naturalWidth/768;
    ctx.drawImage(deck,x*k,y*k,w*k,h*k,dx,dy,dw,dh);
  }
  const outgoing=swap&&t<.5;
  const brake=swap?swap.coast*(1-(1-unit(t/.055))**2):0;
  function reel(right,p,ctx=c){
    const c=ctx;
    // Wound area is proportional to tape length. Integrating inverse radius
    // gives a continuous angle even when reversing at an arbitrary position.
    const r=Math.sqrt(65**2+(150**2-65**2)*(right?p:1-p));
    let angle=(right?65-r:r-150)*1.34*(m.duration||36)/36+(right?m.hub||0:0);
    if(swap){
      const pack=Math.sqrt(65**2+(150**2-65**2)*(right?swap.progress:1-swap.progress));
      angle=(right?65-pack:pack-150)*1.34*(swap.duration||36)/36-brake+(right?swap.hub:0);
      if(!right&&!outgoing)angle=0;
    }
    c.save();c.scale(1,1.04);circle(0,0,170,c);c.clip();c.rotate(angle);
    c.scale(1,1/1.04);c.translate(right?-562:-203,right?-193:-191);art(c);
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
      c.globalAlpha=.34;c.clip();crop(495,40,136,100,-68,-153,136,100,c);
      c.restore();
    }
    c.restore();
  }
  c.save();c.translate(613,290);c.scale(deckScale,deckScale);art();
  const thread=swap?1-glide((t-.055)/.105)+glide((t-.875)/.125):1;
  // The original photograph contains a mounted reel. The permanent
  // backing is made once, independent of the transport state.
  c.drawImage(rack.plate,0,0,768,768);
  if(swap){
    // Clear only the short spans between guides. Keep the original rollers
    // and head cover in front of the leader as it takes up slack.
    c.save();c.globalAlpha=unit((1-thread)*12);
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
    c.stroke();c.restore();c.restore();
  }
  c.save();c.translate(562,193);reel(true,swap?swap.progress*(1-glide((t-.055)/.105)):progress);c.restore();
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
  const face=rack.face;
  face.clearRect(0,0,384,384);
  face.save();face.translate(192,192);
  reel(false,swap?(outgoing?swap.progress:0):progress,face);
  face.restore();
  rack.update(t,swap,m.inspect);
}

// Reconstruct only the part hidden by the photographed left reel. Sample the
// brushed metal at the same height on either side, preserving the drive boss.
function barePlate(){
  const plate=document.createElement('canvas');
  plate.width=plate.height=768;
  const g=plate.getContext('2d',{willReadFrequently:true});
  g.drawImage(deck,0,0,768,768);
  const data=g.getImageData(0,0,768,768),d=data.data;
  // Remove the baked rim *and* the shadow below it. The reel overhangs
  // the upper wood trim, so continue that trim from its uncovered centre.
  const raw=d.slice();
  for(let y=10;y<398;y++){
    for(let x=28;x<385;x++){
      const i=(y*768+x)*4;
      if(y<24){
        if(x>120&&x<281){
          const src=(y*768+334+Math.abs((x-120)%98-49))*4;
          for(let k=0;k<3;k++)d[i+k]=raw[src+k];
        }
        continue;
      }
      if(Math.hypot(x-44,y-38)<11 || Math.hypot(x-203,y-189)<28)continue;
      if(y>=329&&x>=331 || y>=374&&(x>=265||x>97&&x<158))continue;
      const limit=x<158||x>=265?374:397;
      const metalEdge=Math.hypot(x-203,(y-191)/1.045)-174;
      // Continue the actual patina in the corners and around the guides.
      const edge=settle(Math.max(0,metalEdge)/32);
      const foot=settle((y-371)/(limit-371));
      const keep=Math.max(edge,foot);
      // Follow the warm left-to-right lighting of the original fascia.
      // Recover its brushed grain from clean metal between the key rows.
      const u=(x-28)/357;
      const col=32+(x*3+y%3)%697,row=467+(y*17+Math.floor(x/89))%7;
      const j=4*(row*768+col);
      const grain=(raw[j+1]-(raw[j-15]+raw[j+17])*.5)*.57;
      const light=11*Math.sin(y*.016)+2*Math.sin(y*1.71)+grain
        -26*Math.exp(-(y-24)/9)-23*Math.exp(-(x-28)/12)
        -29*Math.exp(-Math.max(0,385-x)/14);
      for(let k=0;k<3;k++){
        d[i+k]=keep*raw[i+k]+(1-keep)*([111,85,65][k]+u*[63,59,55][k]+light);
      }
    }
  }
  g.putImageData(data,0,0);
  return plate;
}

// A single depth-tested miniature scene shares the cabin renderer. Its
// orthographic gate registers the spindle and label faces with the cabinet.
function makeRack(renderer,background){
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(610,974,-225,-520,1,950);
  camera.position.z=480;
  const target=new THREE.WebGLRenderTarget(1456,1180,{colorSpace:THREE.SRGBColorSpace,
    generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const cube=new THREE.BoxGeometry(),basic=props=>new THREE.MeshBasicMaterial(props);
  function mesh(parent,shape,material,x,y,z){
    const o=new THREE.Mesh(shape,material);o.position.set(x,y,z);parent.add(o);return o;
  }
  function block(parent,w,h,d,x,y,z,material){
    const o=mesh(parent,cube,material,x,y,z);o.scale.set(w,h,d);
    o.castShadow=o.receiveShadow=true;return o;
  }
  function group(parent){
    const o=new THREE.Group();parent.add(o);return o;
  }
  mesh(scene,new THREE.PlaneGeometry(364,295),basic({map:background}),792,-372.5,-320);
  const light=new THREE.DirectionalLight(0xffedd4,2.35);
  light.position.set(980,-105,170);light.target.position.set(887,-410,-44);
  light.castShadow=true;light.shadow.mapSize.set(512,512);
  Object.assign(light.shadow.camera,{left:-175,right:175,top:175,bottom:-175,near:5,far:680});
  light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=.28;
  light.shadow.bias=-.00025;
  scene.add(light,light.target,new THREE.AmbientLight(0xfff2e2,1.35));
  function texture(canvas){
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return map;
  }
  function canvas(w,h){
    const el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d');
  }
  const mat=(color,map=null)=>new THREE.MeshLambertMaterial({color,map});
  const board=mat(0xa47c53),edge=mat(0xc19e72),crease=mat(0x55351e);
  const elevation=.21,cs=Math.cos(elevation),sn=Math.sin(elevation);
  const W=141,D=126,H=tapeHeight/cs,T=1.65,R=H-T;
  const cartons=boxes.map((b,i)=>{
    const label=canvas(spines.width,b.bottom-b.top);
    label.drawImage(spines,0,b.top,spines.width,b.bottom-b.top,0,0,label.canvas.width,label.canvas.height);
    const front=basic({map:texture(label.canvas)});
    const stock=canvas(512,448);
    stock.fillStyle=['#b39268','#b4a484','#b59167','#b09a7b'][i%4];stock.fillRect(0,0,512,448);
    stock.globalAlpha=.19;
    stock.drawImage(roomImage,850,335,93,45,0,0,512,448);
    stock.globalCompositeOperation='multiply';stock.globalAlpha=.38;
    stock.drawImage(spines,spines.width*.254,spines.height*.38,spines.width*.04,spines.height*.047,0,0,512,448);
    stock.globalAlpha=1;stock.globalCompositeOperation='source-over';
    // Worn edges come from the same scan as each individual spine.
    stock.globalAlpha=.53;
    stock.drawImage(label.canvas,0,0,spines.width,8,0,0,512,7);
    stock.drawImage(label.canvas,0,label.canvas.height-8,spines.width,8,0,441,512,7);
    stock.globalAlpha=1;
    stock.strokeStyle='#69411f88';stock.lineWidth=3;stock.strokeRect(6,6,500,436);
    const lining=mat(0xffffff,texture(stock.canvas));
    const cover=canvas(512,448);cover.drawImage(stock.canvas,0,0);
    cover.drawImage(label.canvas,0,0,spines.width*[.24,.245,.21,.19][i%4],label.canvas.height,12,12,134,92);
    const top=mat(0xffffff,texture(cover.canvas));
    const tray=group(scene);tray.rotation.x=elevation;
    // Floor, end walls and returns share the same outer datums. Nothing
    // extends into the cavity except the narrow folded reinforcement.
    block(tray,W,T,D,0,T/2,-D/2,lining);
    block(tray,W,R-T,T,0,(T+R)/2,-T/2,[board,board,edge,board,front,board]);
    block(tray,W,R-T,T,0,(T+R)/2,-D+T/2,board);
    for(const sign of [-1,1]){
      block(tray,T,R-T,D-2*T,sign*(W-T)/2,(R+T)/2,-D/2,edge);
      block(tray,6,.55,D-2*T,sign*(W/2-T-3),T+.275,-D/2,board);
    }
    const hinge=group(tray);hinge.position.set(0,R,-D);
    block(hinge,W,T,D,0,T/2,D/2,[edge,edge,top,lining,edge,board]);
    for(const side of [-1,1])
      block(hinge,5,.46,D-6,side*(W/2-5),-.23,D/2,board);
    block(tray,W-2,1.1,1.1,0,R-.55,-D+T+.55,crease);
    return {tray,hinge};
  });
  const receiver=mesh(scene,new THREE.PlaneGeometry(189,180),new THREE.ShadowMaterial({opacity:.42}),713,-385,0);
  receiver.receiveShadow=true;
  const face=canvas(384,384),paint=texture(face.canvas);
  const reel=group(scene);
  // The photographic flange is the front end of the same physical spool
  // from spindle to tray. Centre origin, axial depth 10 shelf units.
  for(const [z,len,r,col] of [[0,8,42,0x392419],[-4.5,1,44.3,0x998675],[4.5,1,44.3,0xbfa991]]){
    const flange=mesh(reel,new THREE.CylinderGeometry(r,r,len,80,1,true),mat(col),0,0,z);
    flange.rotation.x=Math.PI/2;
  }
  const cap=mesh(reel,new THREE.CircleGeometry(44.3,96),basic({map:paint}),0,0,5);
  cap.castShadow=true;
  const uv=cap.geometry.attributes.uv;
  for(let n=0;n<uv.count;n++)uv.setXY(n,.5+(uv.getX(n)-.5)*340/384,.5+(uv.getY(n)-.5)*353.6/384);
  const bore=mesh(reel,new THREE.CircleGeometry(3,32),basic({color:0x241a14}),0,0,5.05);
  const sx=613+203*deckScale,sy=290+191*deckScale;
  let shadows=true,wasChanging=false;
  function update(t,swap,inspect){
    paint.needsUpdate=true;
    const out=t<.5,phase=out?(t-.035)/.465:(.895-t)/.395;
    const step=(a,b)=>settle((phase-a)/(b-a));
    const path=Math.min(phase,1-phase);
    const slide=(a,b)=>swap?settle((path-a)/(b-a)):0;
    const pull=slide(0,.078),lift=slide(.078,.158),seat=slide(.158,.21);
    const open=swap?step(.212,.317)*(1-step(.693,.788)):0;
    const active=swap?(out?swap.from:swap.to):-1;
    const gap=tapeHeight*slide(.078,.122);
    const travel=(D+5)*(pull-seat);
    cartons.forEach(({tray,hinge},i)=>{
      const selected=i===active;
      const bottom=tapeY(i)+tapeHeight;
      const held=inspect?.index===i?inspect.amount:0;
      // Stack along the tray normal. A purely vertical screen-space
      // offset would drive each lid into the base above it.
      const shelf=tapeY(boxes.length-1)+tapeHeight;
      const height=shelf-bottom+(selected?(bottom-tapeY(0)-tapeHeight+6)*lift-6*seat:i<active?-gap:0);
      const z=height*sn/cs+(selected?travel*cs:0);
      const y=shelf-height+(selected?travel*sn:0);
      tray.position.set(897.5-100*held,-y+(y-362)*held,z+175*held);
      tray.scale.setScalar(1+1.32*held);
      hinge.rotation.x=selected?-1.48*open:0;
    });
    const free=swap?step(.295,.376):0,carry=swap?step(.376,.605):0,lower=swap?step(.605,.686):0;
    const tilt=swap?step(.41,.59):0;
    const centre=new THREE.Vector3(0,T+5,-D/2);
    if(active>=0)cartons[active].tray.localToWorld(centre);
    // Clear the case front before lowering. At rest the underside of the
    // lower flange meets the inside floor exactly.
    reel.position.set(sx-2*free+(centre.x-sx+2)*carry,
      -sy-3*free+(centre.y+sy+3+56)*carry-56*lower,
      9+153*free+(centre.z-162)*step(.49,.605));
    reel.rotation.x=(elevation-Math.PI/2)*tilt;
    cap.scale.y=1.04-.04*tilt;
    bore.scale.setScalar(free);
    shadows=shadows||!!swap||!!inspect||wasChanging;wasChanging=!!swap||!!inspect;
  }
  function render(){
    const prev=renderer.getRenderTarget(),pending=renderer.shadowMap.needsUpdate;
    renderer.setRenderTarget(target);renderer.clear();renderer.shadowMap.needsUpdate=shadows;
    renderer.render(scene,camera);renderer.setRenderTarget(prev);
    renderer.shadowMap.needsUpdate=pending;shadows=false;
  }
  function dispose(){
    scene.traverse(o=>{
      o.geometry?.dispose();
      for(const a of [o.material].flat()){a?.map?.dispose();a?.dispose()}
    });
    light.shadow.dispose();target.dispose();
  }
  return {face,plate:barePlate(),target,render,update,dispose};
}
