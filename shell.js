// Right-handed metres. X increases towards the windshield, Y is up,
// +Z is curbside. Origin is under the centre of the entrance on the axle line.
const V=(...a)=>new THREE.Vector3(...a);
// Hand lever: take up slack, push through a stiff spot, then seat the stop.
// Integrate positive speed lobes so the folding linkage never reverses.
function linkage(u){
  return .16*settle(u/.32)+.73*settle((u-.147)/.654)+.11*settle((u-.68)/.32);
}
function buildCoach(scene,photo){
  const timber=0x92684b,edge=0xb2926b,teal=0x466260,ivory=0xd9cdb5,
    steel=0x9b9c93,rubber=0x282928,seat=0x895141,glass=0xb9caca;
  const mats=new Map(),cube=new THREE.BoxGeometry(),cylinder=new THREE.CylinderGeometry(1,1,1,16);
  function material(tint){
    if(tint.isMaterial)return tint;
    if(!mats.has(tint))mats.set(tint,new THREE.MeshStandardMaterial({color:tint,roughness:.86}));
    return mats.get(tint);
  }
  const pieces=[];
  function part(geo,m,x,y,z,w,h,d,parent=scene){
    const obj=new THREE.Mesh(geo,material(m));
    obj.scale.set(w,h,d);obj.position.set(x,y,z);parent.add(obj);
    obj.castShadow=obj.receiveShadow=!obj.material.transparent;
    return obj;
  }
  function box(m,x,y,z,w,h,d,solid=true){
    const obj=part(cube,m,x,y,z,w,h,d);
    if(solid)pieces.push(obj);
    return obj;
  }
  function rod(m,a,b,r=.016){
    const v=V(...b).sub(V(...a)),p=V(...a).addScaledVector(v,.5);
    const o=part(cylinder,m,p.x,p.y,p.z,r,v.length(),r);
    o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());pieces.push(o);return o;
  }
  // Datum: 438 of 570 survey pixels at the door centre; road at row 275.
  const k=8.96/570,half=22*k,head=165*k,foot=24*k;
  const roof=[],outside=[];
  // Split the walking deck on the photographed plank grooves. Each front
  // board butts against a rear piece at the cut used by the photo liner.
  box(timber,-3.125,.87,-.708,7.21,.10,.924);
  for(const [lo,hi,end] of [[-.246,-.114,-2.16],[-.114,.114,-2.03],[.114,.246,-1.82],[.246,.382,-1.91],[.382,.52,-1.76]]){
    const z=(lo+hi)/2;
    box(timber,(end-6.73)/2,.87,z,end+6.73,.10,hi-lo);
    box(timber,(end+.48)/2,.87,z,.48-end,.10,hi-lo);
  }
  box(timber,-3.365-half/2,.87,.87,6.73-half,.1,.60);
  box(timber,(.48+half)/2,.87,.87,.48-half,.10,.60);
  for(let i=0;i<3;i++){
    const top=.36+.28*i,z=1.17-.3*i;
    // Each riser ends below the nosing. The tread has one exposed top.
    box(rubber,0,top-.152,z-.02,.68,.256,.038);
    if(i<2)box(0x41453e,0,top-.029,z-.164,.678,.054,.265);
  }
  for(const sign of [-1,1]){
    box(teal,sign*(half+.022),.638,.87,.044,.564,.60);
    box(teal,sign*(half+.026),1.517,1.128,.052,2.30,.084);
  }
  rod(steel,[-.30,1.20,1.122],[-.30,1.735,.525],.018);
  rod(steel,[-.30,1.2,1.122],[-.365,1.2,1.122]);
  rod(steel,[-.30,.92,.525],[-.30,2.815,.525]);
  box(teal,0,head+.047,1.126,half*2,.094,.088);
  // Barrel roof with a generous crown and tighter radii at the haunches.
  const arc=i=>[2.563+.287*Math.cos(i*Math.PI/36),1.17*Math.sin(i*Math.PI/36)];
  for(let i=-18;i<18;i++){
    const [y,z]=arc(i),[Y,Z]=arc(i+1);
    const o=box(ivory,-3.125,(y+Y)/2,(z+Z)/2,7.21,.035,Math.hypot(Z-z,Y-y)+.002,false);
    o.rotation.x=-Math.atan2(Y-y,Z-z);roof.push(o);
  }
  const pane=new THREE.MeshStandardMaterial({color:0xb9c7bf,roughness:.11,metalness:.52,transparent:true,opacity:.24,depthWrite:false});
  for(const sign of [-1,1]){
    const z=sign*1.134;
    function wall(a,b){
      const x=(a+b)/2,l=b-a;
      box(teal,x,1.415,z,l,.99,.072);
      box(pane,x,2.237,z,l,.67,.018,false);
      box(steel,x,2.239,z,l,.023,.048);
      box(timber,x,1.90,z,l,.035,.096);
      box(ivory,x,2.585,z,l,.06,.065);
    }
    wall(-6.73,-half);wall(sign===1?half:-half,.48);
    for(let j=0;j<=8;j++)box(teal,-half-.723*j,2.225,z,.07,.679,.075);
    box(teal,-6.425,2.221,z,.57,.68,.066);
    box(teal,.39,2.226,z,.068,.67,.075);
  }
  for(const x of [-6.69,.44]){
    const back=x<0;
    box(teal,x,1.281,0,.08,.722,2.34);
    box(pane,x,2.088,0,.04,.91,2.33,false);
    box(teal,x,2.069,0,.08,.98,.044);
    box(ivory,x,2.695,0,.08,.33,2.25);
    for(const z of [-1.109,1.109])box(teal,x,2.07,z,.1,.96,.105);
    if(back)for(const z of [-.39,.39])box(teal,x+.044,1.75,z,.05,1.67,.056);
  }
  completeCoach(part,box,rod);
  fittings(scene,part,rod,box,material,pieces);
  // The elevation, aperture and moving leaves share a single UV calibration.
  const skin=document.createElement('canvas');
  skin.width=photo.naturalWidth;skin.height=photo.naturalHeight;
  const original=photo.parentNode.querySelector('.coach-print') || photo;
  const ink=skin.getContext('2d');ink.drawImage(original,0,0);
  ink.clearRect(416/570*skin.width,110/285*skin.height,44/570*skin.width,141/285*skin.height);
  const clothCanvas=photo.parentNode.querySelector('.pennant');
  let flag;
  if(clothCanvas){
    ink.clearRect(1200,0,142,195);
    flag=new THREE.CanvasTexture(clothCanvas);flag.colorSpace=THREE.SRGBColorSpace;
    const cloth=new THREE.Mesh(new THREE.PlaneGeometry(142*8.96/1774,195*8.96/1774),
      new THREE.MeshBasicMaterial({map:flag,alphaTest:.2}));
    cloth.position.set((1271/1774*570-438)*k,(275-97.5/1774*570)*k,1.174);
    scene.add(cloth);outside.push(cloth);
  }
  const map=new THREE.CanvasTexture(skin);map.colorSpace=THREE.SRGBColorSpace;
  // The parked paint already nearly fills the phone backing store.
  // Sample its original pixels directly, including the small moving flag.
  if (matchMedia('(any-pointer: coarse)').matches || innerWidth<761) {
    for(const texture of [map,flag])if(texture){
      texture.generateMipmaps=false;
      texture.minFilter=THREE.LinearFilter;
    }
  }
  const front=new THREE.Mesh(new THREE.PlaneGeometry(8.96,4.48),new THREE.MeshBasicMaterial({map,alphaTest:.28}));
  front.position.set((285-438)*k,(275-142.5)*k,1.174);
  scene.add(front);outside.push(front);
  // Forward folding pair. The jamb pin is fixed, the free edge slides on the header.
  const doors=[];
  for(let i=0;i<2;i++){
    // Each leaf uses only 22 x 141 survey units. Extract once at the
    // source pixel density, with no full-coach mip levels bleeding in.
    const paint=document.createElement("canvas"), density=skin.width/570;
    paint.width=Math.ceil(22*density);paint.height=Math.ceil(141*density);
    paint.getContext("2d").drawImage(original,(438-i*22)*density,110*density,
      22*density,141*density,0,0,paint.width,paint.height);
    const tex=new THREE.CanvasTexture(paint);tex.colorSpace=THREE.SRGBColorSpace;
    tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;
    const o=part(cube,rubber,0,(head+foot)/2,0,half,head-foot,.024);
    o.material=[...Array(4).fill(material(teal)),new THREE.MeshBasicMaterial({map:tex}),material(0x473f37)];
    o.userData.original=original;
    o.userData.crop={x:(438-i*22)*density,y:110*density,width:22*density,height:141*density};
    doors.push(o);
  }
  const knuckle=new THREE.Group();scene.add(knuckle);
  for(const y of [.62,1.48,2.28]){
    part(cylinder,0x978975,0,y+.053,0,.014,.106,.014,knuckle);
  }
  function fold(angle){
    const x=half*Math.cos(angle),z=half*Math.sin(angle);
    knuckle.position.set(half-x,0,1.163+z);
    doors.forEach((leaf,i)=>{
      leaf.position.set(half-(i+.5)*x,(head+foot)/2,1.163+z*.5);
      leaf.rotation.y=i?-angle:angle;
    });
  }
  fold(0);pieces.push(...doors);
  const swatch=document.createElement('canvas');swatch.width=1024;swatch.height=256;
  swatch.getContext('2d').drawImage(landImage,205,762,1024,256,0,0,1024,256);
  const gravel=new THREE.CanvasTexture(swatch);gravel.colorSpace=THREE.SRGBColorSpace;
  gravel.wrapS=gravel.wrapT=THREE.MirroredRepeatWrapping;gravel.repeat.set(4,16);gravel.needsUpdate=true;
  const sand=new THREE.MeshStandardMaterial({map:gravel,color:0xe3dcd3,roughness:.94});
  const floor=part(new THREE.PlaneGeometry(48,48),sand,0,0,0,1,1,1);
  floor.rotation.x=-Math.PI/2;

  outside.push(floor);
  const sun=new THREE.DirectionalLight(0xffeed5,3.1);sun.position.set(-2.35,4.3,5);
  sun.target.position.set(-1,1,0);scene.add(sun.target,sun);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-5,right:3,bottom:-3,top:3,near:.1,far:20});
  sun.shadow.normalBias=.003;sun.shadow.bias=-.00016;
  scene.add(new THREE.HemisphereLight(0xfff9ea,0xc3b1a5,.83));
  const horizon=new THREE.Mesh(new THREE.CylinderGeometry(18,18,21,96,1,true),new THREE.MeshBasicMaterial({map:landTexture,side:THREE.BackSide}));
  horizon.position.y=2.2;scene.add(horizon);outside.push(horizon);
  finishes(scene,landImage);
  scene.updateMatrixWorld(true);
  return {pieces,roof,outside,fold,front,doors,flag,floor,horizon};
}
