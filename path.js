// Cubic eye path with shape-preserving tangents, in seconds and metres.
// Monotone cubic interpolation of a single, time-parametrised walking line.
// The gaze leads the shoulders. The inside shoulder clears the pole before
// stepping aft. All frame times below are nominal milliseconds.
function walkingLine(start){
 const knots=[
 [0,start.x,1.58,start.z,0,0],[2410,start.x,1.58,start.z,0,0],
 [4570,start.x*.45,1.566,3.45+(start.z-3.45)*.44,-3,-6],
 [5850,start.x*.055,1.596,3.45,-7,-3],
 [6660,-.012,1.573,2.43,-13,0],
 [7300,-.018,1.55,1.72,-21,1],
 [7580,-.011,1.54,1.42,-24,3],
 [8130,.014,1.852,1.04,-22,9],
 [8340,.026,1.899,.932,-20,14],
 [8790,.034,2.125,.725,-18,26],
 [8990,.026,2.176,.623,-17,33],
 [9430,-.016,2.409,.405,-16,51],
 [9700,-.066,2.474,.273,-15.5,63],
 [10040,-.174,2.503,.14,-15.1,78],
 [10570,eye.x,eye.y,eye.z,pitch*180/Math.PI,90]
 ];
 return time=>{
   const t=Math.min(10570,Math.max(0,time)),r=knots;
   const i=Math.max(1,r.findIndex(k=>k[0]>=t)),a=r[i-1],b=r[i],dt=b[0]-a[0],u=(t-a[0])/dt;
   return [1,2,3,4,5].map(k=>{
     const slope=j=>(r[j+1][k]-r[j][k])/(r[j+1][0]-r[j][0]);
     const tan=j=>j===0||j===r.length-1||slope(j)*slope(j-1)<=0?0:2/(1/slope(j)+1/slope(j-1));
     return a[k]+(b[k]-a[k])*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*tan(i-1)-u*tan(i));
   });
 };
}
// Batch static opaque parts by material in world coordinates. Separate moveable
// door leaves, transparent glazing and the removable roof remain addressable.
function batch(scene,exclude){
 const sets=new Map();
 for(const o of scene.children){
   if(!o.isMesh||exclude.includes(o)||o.material.transparent||Array.isArray(o.material))continue;
   const m=o.material;
   if(!sets.has(m))sets.set(m,[]);
   sets.get(m).push(o);
 }
 for(const [m,parts] of sets){
   if(parts.length<2)continue;
   const g=new THREE.BufferGeometry();
   const partsG=parts.map(o=>{
     const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);scene.remove(o);
     return geo.index?geo.toNonIndexed():geo;
   });
   for(const name of ['position','normal','uv']){
     const arrays=partsG.map(o=>o.attributes[name].array);
     const arr=new Float32Array(arrays.reduce((n,x)=>n+x.length,0));
     let start=0;for(const a of arrays){arr.set(a,start);start+=a.length}
     g.setAttribute(name,new THREE.BufferAttribute(arr,name==='uv'?2:3));
   }
   const mesh=new THREE.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
 }
}
