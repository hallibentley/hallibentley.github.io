const roomImage=new Image(),landImage=new Image();
roomImage.src='assets/dinette.jpg?v=threshold1';landImage.src='assets/turnout.png';
const landTexture=new THREE.Texture(landImage);
landTexture.repeat.set(5,1);landTexture.wrapS=THREE.MirroredRepeatWrapping;landTexture.colorSpace=THREE.SRGBColorSpace;
const eye=V(-.315,2.51,.055),pitch=-.255,lens=1024;
const look=new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,Math.PI/2,0,'YXZ'));
function sight(u,v){return V((u-768)/lens,(512-v)/lens,-1).applyQuaternion(look)}
const topY=1.647;
function onTable(u,v,height=topY+.005){
 const r=sight(u,v);
 return eye.clone().addScaledVector(r,(height-eye.y)/r.y);
}
// Inverse-project the favourite print from the landing eye onto the ceiling,
// side liners, cabinet, table and distant berth. The turn pivots at that eye.
// After the turn only the lens gate changes for inspecting the machine.
function saloon(world,w,h,m,renderer){
 const scale=Math.max(w/1528,h/1016);
 const gate=w<h&&w<761?[Math.min(w/544,h/1016),717,467]:[scale,Math.min(813,1536-w/(2*scale)-2),Math.max(512,Math.min(568,1022-h/(2*scale)))];
 const base=new THREE.Texture(roomImage);base.colorSpace=THREE.SRGBColorSpace;base.needsUpdate=true;
 const patch=document.createElement('canvas');patch.width=1456;patch.height=1180;
 const ctx=patch.getContext('2d');
 const moving=new THREE.CanvasTexture(patch);moving.colorSpace=THREE.SRGBColorSpace;
 const rack=makeRack(renderer,moving);
 function refresh(){
   ctx.save();ctx.scale(4,4);ctx.translate(-610,-225);
   ctx.drawImage(roomImage,0,0);paintShelf(ctx,m,rack);ctx.restore();
   moving.needsUpdate=true;rack.render();
 }
 refresh();
 function surface(map,x,y,width,height,cols,rows){
   const g=new THREE.PlaneGeometry(1,1,cols,rows),a=g.attributes.position,uv=g.attributes.uv;
   for(let i=0;i<a.count;i++){
     const u=x+uv.getX(i)*width,v=y+(1-uv.getY(i))*height;
     const ray=sight(u,v);
     let distance=Math.min(-6.36/ray.x,(ray.z>=0?.977:1.04)/Math.max(.0001,Math.abs(ray.z)),(ray.y>=0?.253:1.56)/Math.max(.0001,Math.abs(ray.y)));
     // Continue the recorder bulkhead to its physical intersection with
     // the window wall. A fixed UV cutoff here stretched a single column
     // across the gap behind the shelves when viewed from the entrance.
     // Keep the projected upholstery just in front of the rebuilt curb bench.
     if(ray.z>0 && ray.y<0){
       const seat=Math.max(.46/ray.z,1.109/-ray.y);
       const back=Math.max(.88/ray.z,.647/-ray.y);
       distance=Math.min(distance,seat,back);
     }
     if(u>=568)distance=Math.min(distance,-2.15/ray.x);

     // The shell has rounded haunches. Fit the print inside those curves.
     if(ray.y>0){
       let lo=0,hi=distance;
       for(let j=0;j<11;j++){
         const d=(lo+hi)*.5,z=eye.z+ray.z*d;
         if(eye.y+ray.y*d<2.525+.268*Math.sqrt(Math.max(0,1-(z/1.15)**2)))lo=d;else hi=d;
       }
       distance=lo;
     }
     const p=eye.clone().addScaledVector(ray,distance);
     // Recess the photographic window to the liner, behind all folds.
     if(u>1370 && p.z<-.94 && p.y<2.64){
       const recess=-1.079+.088*THREE.MathUtils.smoothstep(p.y,1.81,2.4);
       p.copy(eye).addScaledVector(ray,(recess-eye.z)/ray.z);
     }
     a.setXYZ(i,p.x,p.y,p.z);
   }
   const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));
   world.add(mesh);return mesh;
 }
 // The cabinet and upholstery stay in the room. Exclude the tabletop
 // footprint from their texture; the wood belongs to the joinery below.
 const lining=surface(base,0,0,1536,1024,192,128);
 lining.material.transparent=true;
 lining.renderOrder=-2;
 lining.material.onBeforeCompile=shader=>{
   shader.uniforms.leftMap=world.userData.scans.leftMap;
   shader.vertexShader="varying vec3 linerRay;\n"+shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nlinerRay=position-vec3(-.315,2.51,.055);");
   shader.fragmentShader=leftPlate+"varying vec3 linerRay;\n"+shader.fragmentShader.replace("#include <opaque_fragment>","printLeft(linerRay,outgoingLight,diffuseColor.a);\n#include <opaque_fragment>");
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 p=vec2(vMapUv.x*1536.,(1.-vMapUv.y)*1024.);
     vec2 rim=min(p,vec2(1536.,1024.)-p);
     diffuseColor.a*=smoothstep(0.,48.,rim.x)*smoothstep(0.,p.y>512.?138.:47.,rim.y);
     if(newDeck(linerRay) || timberFace(linerRay))discard;
     vec2 floorHit=deckPoint(linerRay);
     if(linerRay.y<0. && floorHit.x<=boardEnd(floorHit.y) && floorHit.y>-.246 && floorHit.y<.39 && p.y>750.)diffuseColor.a=1.;
     // End the rear print along the underside of the painted window rail.
     // Neither the old red seat nor the photograph of the tabletop belongs
     // on the wall behind the live table and curtain.
     float jamb=1136.-.169*(p.y-485.);
     float sill=479.+.210*(p.x-1170.);
     if(p.x>jamb && p.y>sill)discard;
     if(p.x>jamb && p.y>sill-3.)diffuseColor.rgb*=.56;
     // Include the original legs and fascia, not just the polished face.
     // Rays through the gaps between the posts now reach the real deck.
     float left=min(652.+.55*(p.y-655.),665.);
     float right=min(1114.+1.64*(p.y-643.),1517.);
     if(p.y>656.-.022*(p.x-660.) && p.x>left && p.x<right)discard;
   `);
 };
 const face=surface(rack.target.texture,610,225,364,295,46,37);
 face.material.polygonOffset=true;face.material.polygonOffsetFactor=-1;face.material.polygonOffsetUnits=-4;
 // Reuse local stock for edges that were hidden in the original view.
 function stock(x,y,w,h,tint=0xffffff){
   const wood=base.clone();wood.repeat.set(w/1536,h/1024);
   wood.offset.set(x/1536,1-(y+h)/1024);wood.needsUpdate=true;
   return new THREE.MeshBasicMaterial({map:wood,color:tint,side:THREE.DoubleSide});
 }
 function board(x,y,z,w,h,d,finish){
   const panel=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),finish);
   panel.position.set(x,y,z);world.add(panel);return panel;
 }
 // Survey the corners on a single level plane. Project the original grain
 // from the reference eye, never from the moving camera. The same slab
 // carries the print, bevel, end grain, rails and legs throughout the turn.
 const corners=[[661,657],[1109,645],[1510,895],[839,948]].map(
   ([u,v])=>onTable(u,v,topY));
 const outline=new THREE.Shape();
 const inset=(i,j)=>corners[i].clone().lerp(corners[(i+j+4)%4],.032);
 const begin=inset(0,-1);
 outline.moveTo(begin.x,-begin.z);
 corners.forEach((p,i)=>{
   const a=inset(i,-1),b=inset(i,1);
   if(i)outline.lineTo(a.x,-a.z);
   outline.quadraticCurveTo(p.x,-p.z,b.x,-b.z);
 });
 outline.closePath();
 const grain=new THREE.ShaderMaterial({
   uniforms:{printMap:{value:base},origin:{value:eye},
     reference:{value:new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(look.clone().invert()))}},
   vertexShader:`uniform vec3 origin; uniform mat3 reference; varying vec3 ray;
    void main(){vec4 point=modelMatrix*vec4(position,1.);
      ray=reference*(point.xyz-origin);
      gl_Position=projectionMatrix*viewMatrix*point;}`,
   fragmentShader:`uniform sampler2D printMap; varying vec3 ray;
    void main(){
      vec2 uv=vec2(.5)+vec2(1024./1536.,1.)*ray.xy/(-ray.z);
      gl_FragColor=texture2D(printMap,uv);
      #include <colorspace_fragment>
    }`
 });
 const slab=new THREE.ExtrudeGeometry(outline,{depth:.043,bevelThickness:.006,
   bevelSize:.004,bevelSegments:3,curveSegments:8});
 const edge=stock(842,947,200,19,0xe8cfb8);
 const uv=slab.attributes.uv,xyz=slab.attributes.position;
 for(let i=0;i<uv.count;i++){
   uv.setXY(i,Math.abs(xyz.getX(i)+xyz.getY(i)*.65)%1, (xyz.getZ(i)+.006)/.055);
 }
 const oak=new THREE.Mesh(slab,[grain,edge]);
 oak.rotation.x=-Math.PI/2;oak.position.y=topY-.049;world.add(oak);
 function rail(a,b,width,height,level,finish){
   const p=a.clone().lerp(b,.5);
   const panel=board(p.x,level,p.z,a.distanceTo(b),height,width,finish);
   panel.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x);
 }
 const middle=corners.reduce((sum,p)=>sum.add(p),V()).multiplyScalar(.25);
 const posts=corners.map(p=>p.clone().lerp(middle,.125));
 // The continuous floorboards in the shell run under all four legs.
 const oakSide=stock(866,972,240,49,0xb99175);
 const oakEnd=stock(676,765,21,200,0xae8e75);
 posts.forEach((p,i)=>{
   board(p.x,1.256,p.z,.072,.682,.072,oakEnd);
   const foot=new THREE.Mesh(new THREE.PlaneGeometry(.22,.22),
     new THREE.ShaderMaterial({transparent:true,depthWrite:false,
       vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
       fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.056,.032,.019,.72*(1.-smoothstep(.09,.5,length(v-.5))));}`}));
   foot.rotation.x=-Math.PI/2;foot.position.set(p.x,.921,p.z);world.add(foot);
   rail(p,posts[(i+1)%4],.056,.121,1.533,oakSide);
 });
 // Return the exposed liner to the plane of the wall. The facing ends
 // behind the gathered cloth and under the existing photographed rail.
 const enamel=world.userData.stock.clone();
 enamel.repeat.set(.447,.40);enamel.offset.set(.525,.055);enamel.needsUpdate=true;
 const facing=new THREE.MeshBasicMaterial({map:enamel,color:0x9a9baa});
 facing.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 q=(vMapUv-vec2(.525,.055))/vec2(.447,.40);
    float joint=abs(q.x-.45);
    float contact=.4*exp(-q.y*6.)+.32*smoothstep(.82,1.,q.x);
    diffuseColor.rgb*=(.67+.48*q.y)*(1.-contact)*(1.-.45*exp(-joint*240.));
   `);
 };
 board(-2.678,1.488,-1.083,1.756,1.136,.030,facing);
 // A single gathered panel from the roof bracket to just above the floor.
 const drape=new THREE.PlaneGeometry(1,1,96,64),pos=drape.attributes.position;
 for(let i=0;i<pos.count;i++){
   const u=pos.getX(i)+.5,v=pos.getY(i)+.5;
   const fold=30*u+.36*Math.sin(4*u+v)+.21*v;
   const hem=.961+.009*Math.sin(fold)+.005*Math.cos(9*u);
   const Y=hem+(2.656-hem)*v;
   const depth=.025*Math.sin(fold)+.009*Math.sin(2*fold+.4);
   // Furthest tabletop corner is at z = -.963. Keep every fold behind it.
   const turn=v===0?-.006:v<.02?.003:0;
   const Z=-1.032+turn+depth*(1-.84*THREE.MathUtils.smoothstep(Y,2.55,2.65))+.092*THREE.MathUtils.smoothstep(Y,1.72,2.57);
   pos.setXYZ(i,-1.84+1.105*u+.009*Math.sin(v*5)*(1-u),Y,Z);
 }
 drape.computeVertexNormals();
 const weave=world.userData.scans.driverMap.value.clone();
 weave.repeat.set(.178,.537);weave.offset.set(.107,.31);weave.needsUpdate=true;
 const checks=new THREE.MeshStandardMaterial({map:weave,roughness:1,side:THREE.DoubleSide});
 const curtain=new THREE.Mesh(drape,checks);curtain.receiveShadow=true;world.add(curtain);
 board(-.727,1.855,-.986,.052,1.79,.195,stock(306,394,11,188));
 return {gate,refresh,rack};
}
function lensGate(cam,w,h,[s,x,y]){
 cam.fov=Math.atan(h/(2*lens*s))*360/Math.PI;
 cam.updateProjectionMatrix();
 cam.projectionMatrix.elements[8]=2*(x-768)*s/w;
 cam.projectionMatrix.elements[9]=2*(512-y)*s/h;
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 cam.updateMatrixWorld();
}
