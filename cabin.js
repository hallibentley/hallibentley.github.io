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
function saloon(world,w,h,m){
 const scale=Math.max(w/1528,h/1016);
 const gate=[scale,Math.min(813,1536-w/(2*scale)-2),Math.max(512,Math.min(568,1022-h/(2*scale)))];
 const base=new THREE.Texture(roomImage);base.colorSpace=THREE.SRGBColorSpace;base.needsUpdate=true;
 const patch=document.createElement('canvas');patch.width=1456;patch.height=860;
 const rack=document.createElement('canvas');rack.width=1254;rack.height=1740;
 const d=rack.getContext('2d'),ctx=patch.getContext('2d');
 const moving=new THREE.CanvasTexture(patch);moving.colorSpace=THREE.SRGBColorSpace;
 function refresh(){
   drawDeck(d,m);
   ctx.save();ctx.scale(4,4);ctx.translate(-610,-285);
   ctx.drawImage(roomImage,0,0);paintShelf(ctx,rack,m,1);ctx.restore();
   moving.needsUpdate=true;
 }
 refresh();
 function surface(map,x,y,width,height,cols,rows){
   const g=new THREE.PlaneGeometry(1,1,cols,rows),a=g.attributes.position,uv=g.attributes.uv;
   // The photograph is a projection from the fixed landing eye. Interpolate
   // homogeneous coordinates across depth breaks, not screen UVs stretched
   // linearly over a triangle spanning a wall and the edge of the bookcase.
   const survey=new THREE.BufferAttribute(new Float32Array(a.count*3),3);
   g.setAttribute('survey',survey);
   for(let i=0;i<a.count;i++){
     const u=x+uv.getX(i)*width,v=y+(1-uv.getY(i))*height;
     const ray=sight(u,v);
     let distance=Math.min(-6.36/ray.x,(ray.z>=0?.977:1.04)/Math.max(.0001,Math.abs(ray.z)),(ray.y>=0?.253:1.56)/Math.max(.0001,Math.abs(ray.y)));
     // The cabinet continues to the ceiling. A depth cutoff through the book
     // spines used to shear the upper shelf as the eye rounded the corner.
     if(u>571&&u<1010)distance=Math.min(distance,-2.15/ray.x);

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
     a.setXYZ(i,p.x,p.y,p.z);
     survey.setXYZ(i,uv.getX(i)*distance,uv.getY(i)*distance,distance);
   }
   const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));
   mesh.material.onBeforeCompile=shader=>{
     shader.vertexShader='attribute vec3 survey; varying vec3 projected;\n'+
       shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n projected=survey;');
     shader.fragmentShader='varying vec3 projected;\n'+shader.fragmentShader
       .replace('#include <map_fragment>', 'vec2 roomUV=projected.xy/projected.z;\n'+
         THREE.ShaderChunk.map_fragment.replaceAll('vMapUv','roomUV')+'\n// ROOM_CUT');
   };
   world.add(mesh);return mesh;
 }
 // The cabinet and upholstery stay in the room. Exclude the tabletop
 // footprint from their texture; the wood belongs to the joinery below.
 const lining=surface(base,0,0,1536,1024,192,128);
 const projectRoom=lining.material.onBeforeCompile;
 lining.material.onBeforeCompile=shader=>{
   projectRoom(shader);
   shader.fragmentShader=shader.fragmentShader.replace('// ROOM_CUT',`
     vec2 p=vec2(roomUV.x*1536.,(1.-roomUV.y)*1024.);
     // Include the original legs and fascia, not just the polished face.
     // Rays through the gaps between the posts now reach the real deck.
     float left=min(652.+.55*(p.y-655.),665.);
     float right=min(1114.+1.64*(p.y-643.),1517.);
     if(p.y>656.-.022*(p.x-660.) && p.x>left && p.x<right)discard;
   `);
 };
 const face=surface(moving,610,285,364,215,8,8);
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
 // Continue the worn aisle under the table, including the shadow of the apron.
 const deckStock=stock(405,681,182,333,0x806552);
 const deck=new THREE.Mesh(new THREE.PlaneGeometry(1.79,1.547),deckStock);
 deck.position.set(-1.977,.919,-.31);deck.rotation.x=-Math.PI/2;world.add(deck);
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
 // Gathered check cloth on the cab side of the post. The fixed fold edges
 // run behind the cushion and the roof hoop, not through the sightline.
 const drape=new THREE.PlaneGeometry(1,1,80,32),pos=drape.attributes.position;
 // Match the driver's-side reveal to the perspective of the edge of the print.
 for(let i=0;i<pos.count;i++){
   const u=pos.getX(i)+.5,v=pos.getY(i)+.5;
   const depth=.021*Math.sin(30*u+v)+.009*Math.sin(45*u-3*v);
   const Y=1.075+1.626*v;
   // The checks hang behind the slab, tucking against the window rail.
   const Z=-.896+depth+.022*(1-v)-.143*(1-THREE.MathUtils.smoothstep(Y,1.68,2.04));
   const edge=eye.x-((eye.z-Z)*lens/753+(Y-eye.y)*Math.sin(pitch))/Math.cos(pitch);
   pos.setXYZ(i,edge*(1-u)-.735*u,Y,Z);
 }
 drape.computeVertexNormals();
 const cloth=document.createElement('canvas');cloth.width=384;cloth.height=1536;
 const fabric=cloth.getContext('2d');
 fabric.fillStyle='#743d2d';fabric.fillRect(0,0,384,1536);
 fabric.rotate(-.075);
 for(let axis=0;axis<2;axis++){
   fabric.globalAlpha=.58;
   for(let i=-1700;i<1700;i+=115){
     for(const [j,width,colour] of [[0,46,'#16262a'],[47,6,'#ac7647'],[62,9,'#321611'],[75,2,'#cdb48e'],[87,23,'#833420'],[99,3,'#e7ab63']]){
       fabric.fillStyle=colour;fabric.fillRect(i+j,-1800,width,3600);
     }
   }
   fabric.rotate(Math.PI/2);
 }
 fabric.resetTransform();fabric.globalAlpha=.18;fabric.fillStyle='#efe0b0';
 for(let j=0;j<1536;j+=3)fabric.fillRect(0,j,384,1);
 const checks=new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(cloth),roughness:1,side:THREE.DoubleSide});
 checks.map.colorSpace=THREE.SRGBColorSpace;
 const curtain=new THREE.Mesh(drape,checks);curtain.receiveShadow=true;world.add(curtain);
 board(-.727,1.855,-.986,.052,1.79,.195,stock(306,394,11,188));
 return {gate,refresh};
}
function lensGate(cam,w,h,[s,x,y]){
 cam.fov=Math.atan(h/(2*lens*s))*360/Math.PI;
 cam.updateProjectionMatrix();
 cam.projectionMatrix.elements[8]=2*(x-768)*s/w;
 cam.projectionMatrix.elements[9]=2*(512-y)*s/h;
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 cam.updateMatrixWorld();
}
