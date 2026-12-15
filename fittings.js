// Small fittings are specified in metres. Local Z is the face normal.
function fittings(scene,part,rod,box,material,pieces){
 const black=0x211e1a,steel=0xada799,pine=0x344a42,vinyl=0x503023,al=0x978975;
 const solid=(geometry,tint,p)=>{
   const o=part(geometry,tint,...p,1,1,1);pieces.push(o);return o;
 };
 function round(m,x,y,z,w,h,d,r,b=.003){
   const a=w/2-b,l=h/2-b,s=new THREE.Shape();
   s.moveTo(-a+r,-l);s.lineTo(a-r,-l);s.quadraticCurveTo(a,-l,a,-l+r);
   s.lineTo(a,l-r);s.quadraticCurveTo(a,l,a-r,l);s.lineTo(-a+r,l);
   s.quadraticCurveTo(-a,l,-a,l-r);s.lineTo(-a,-l+r);s.quadraticCurveTo(-a,-l,-a+r,-l);
   const g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:6});
   g.center();return solid(g,m,[x,y,z]);
 }
 function side(m,x,y,z,w,h,d,r,b){const o=round(m,x,y,z,w,h,d,r,b);o.rotation.y=-Math.PI/2;return o}
 function pin(x,y,z,r=.005){
   const cap=part(sphere,steel,x,y,z,r,r*.5,r);return cap;
 }
 const sphere=new THREE.SphereGeometry(1,12,8);
 // Cast aluminium nosings with pressed ribs, dark fluted rubber and retaining screws.
 for(let i=0;i<3;i++){
   const y=.36+i*.28,z=1.17-i*.30;
   const tread=part(new THREE.PlaneGeometry(.66,.248),ribbedRubber(i),0,y+.002,z-.17,1,1,1);
   tread.rotation.x=-Math.PI/2;
   // A rolled lip replaces the old pile of coincident metal boxes.
   round(al,0,y-.009,z-.021,.68,.032,.044,.005,.002);
   for(let n=0;n<4;n++)box(steel,0,y+.008,z-.009-.007*n,.657,.002,.002,false);
   for(let j=-2;j<=2;j++)pin(j*.143,y+.009,z-.036);
   for(const sign of [-1,1])box(al,.334*sign,y+.013,z-.171,.007,.024,.25,false);
 }
 const mat=part(new THREE.PlaneGeometry(1.09,1.48),ribbedRubber(3),.071,.921,-.354,1,1,1);
 mat.rotation.x=-Math.PI/2;
 // Riveted side liners above the stringers; brushed return around the nosings.
 for(const dir of [-1,1]){
   for(let i=0;i<2;i++){
     const y=.36+.28*i,z=1.02-.30*i;
     side(0x39564e,dir*.34,(y+.927)/2,z,.28,.899-y,.01,.022,.002);
     for(const dz of [-.109,.109])for(const yy of [y+.047,.866])
       rod(steel,[dir*.335,yy,z+dz],[dir*.329,yy,z+dz],.006);
   }
 }
 // Return-bent curbside grab handle with integral mounting bosses.
 const tube=(coords,r,m)=>solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coords.map(a=>V(...a))),36,r,14,false),m,[0,0,0]);
 tube([[.36,1.15,1.06],[.306,1.15,1.06],[.268,1.188,1.06],[.268,1.831,1.06],[.305,1.873,1.06],[.36,1.873,1.06]],.016,steel);
 for(const y of [1.15,1.873])rod(al,[.331,y,1.06],[.37,y,1.06],.036);
 for(const sign of [-1,1]){
   box(black,sign*.344,1.496,1.166,.016,2.21,.015,false);
   box(al,sign*.349,1.5,1.09,.016,2.20,.038,false);
   for(let j=0;j<9;j++)rod(al,[sign*.341,.55+.225*j,1.12],[sign*.334,.55+.225*j,1.12],.006);
 }

 for(const z of [-1.084,1.084]){
   // Stop the curbside window trim at the jambs. Keep the uninterrupted
   // opposite window and the short forward return beside the windshield.
   for(const y of [1.946,2.22,2.25,2.543]){
     const trim=(a,b)=>box(y===2.25?al:black,(a+b)/2,y,z,b-a,.012,.028,false);
     if(z<0)trim(-6.669,.441);
     else {trim(-6.669,-.346);trim(.346,.441)}
   }
   for(let j=0;j<9;j++){
     const x=-.346-j*.723;
     box(al,x,2.24,z,.024,.59,.024,false);
     for(const y of [1.98,2.49])rod(steel,[x,y,z],[x,y,z-Math.sign(z)*.018],.005);
   }
 }
 // A folded service-station map in a shallow leather pocket on the
 // curbside end of the dash. The rolled edge retains the papers.
 function slip(x,y,z,w,h,tilt,draw){
   const c=document.createElement('canvas');c.width=384;c.height=512;
   const g=c.getContext('2d');draw(g);
   const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
   const stock=new THREE.MeshStandardMaterial({map,roughness:.98,side:THREE.DoubleSide});
   const o=part(new THREE.PlaneGeometry(w,h),stock,x,y,z,1,1,1);
   o.rotation.z=tilt;
 }
 box(0x442d20,.334,1.544,-.140,.156,.152,.034);
 box(0x815239,.334,1.604,-.120,.158,.015,.008);
 for(const x of [.27,.398])rod(al,[x,1.604,-.120],[x,1.604,-.112],.005);
 slip(.328,1.643,-.165,.117,.224,-.086,g=>{
   g.fillStyle='#d8c799';g.fillRect(0,0,384,512);
   g.fillStyle='#974329';g.fillRect(0,0,384,109);
   g.fillStyle='#f2deb4';g.font='bold 47px Georgia';g.fillText('CALIFORNIA',19,66);
   g.fillStyle='#386567';g.fillRect(0,120,384,276);
   g.fillStyle='#c7af75';g.beginPath();g.moveTo(0,332);g.lineTo(209,175);g.lineTo(273,238);g.lineTo(384,143);g.lineTo(384,400);g.lineTo(0,400);g.fill();
   g.fillStyle='#432b2026';g.fillRect(175,0,6,512);
 });
 // A faded letterpress ticket caught under the same strap.
 slip(.36,1.618,-.159,.061,.137,.164,g=>{
   g.fillStyle='#c48a63';g.fillRect(0,0,384,512);g.fillStyle=g.strokeStyle='#422c24';
   g.lineWidth=5;g.strokeRect(16,12,350,480);
   g.font='bold 74px Georgia';g.fillText('FILLMORE',24,104,332);
   g.font='34px Courier';g.fillText('SAN FRANCISCO',48,151);
   g.fillRect(29,176,320,5);g.font='bold 61px Georgia';g.fillText('ADMIT ONE',36,259,300);
 });
 // Rolled dashboard fascia and recessed instrument pod, facing aft.
 side(pine,.337,1.547,-.627,.906,.276,.155,.09,.024);
 side(0x222520,.25,1.552,-.702,.431,.176,.02,.07);
 side(al,.245,1.555,-.702,.417,.165,.018,.07);
 side(0x302f29,.238,1.555,-.702,.406,.151,.017,.065);
 for(const [z,r] of [[-.702,.061],[-.846,.032],[-.556,.032]]){
   rod(steel,[.222,1.56,z],[.235,1.56,z],r);
   rod(black,[.219,1.56,z],[.222,1.56,z],r*.88);
   for(let i=0;i<=14;i++){
     const a=i*.31-.6;
     rod(0xeee4bf,[.218,1.56+r*.77*Math.sin(a),z+r*.77*Math.cos(a)],[.218,1.56+r*.64*Math.sin(a),z+r*.64*Math.cos(a)],.0009);
   }
   rod(0xe8c185,[.217,1.56,z],[.217,1.55,z+r*.68],.0014);
 }
 for(const z of [-.412,-.328,-.255]){
   rod(steel,[.216,1.504,z],[.27,1.504,z],.009);
   rod(black,[.2,1.504,z],[.222,1.504,z],.018);
 }
 // Hub and rim share an axis with the shaft.
 const hub=V(-.047,1.735,-.707),foot=V(.332,1.21,-.707);
 const normal=hub.clone().sub(foot).normalize(),lateral=V(0,0,1),up=V().crossVectors(lateral,normal);
 rod(black,foot.toArray(),hub.toArray(),.025);
 rod(al,[.34,1.195,-.707],[.303,1.25,-.707],.058);
 const rim=solid(new THREE.TorusGeometry(.216,.013,14,80),black,hub.toArray());
 rim.quaternion.setFromUnitVectors(lateral,normal);
 for(let n=0;n<4;n++){
   const a=n*Math.PI/2+.74,p=hub.clone().addScaledVector(up,.214*Math.cos(a)).addScaledVector(lateral,.214*Math.sin(a));
   rod(black,hub.toArray(),p.toArray(),.009);
 }
 rod(black,hub.clone().addScaledVector(normal,-.055).toArray(),hub.clone().addScaledVector(normal,.029).toArray(),.05);
 rod(steel,hub.clone().addScaledVector(normal,.029).toArray(),hub.clone().addScaledVector(normal,.035).toArray(),.032);
 // Stamped pedestal, adjustment rail, piped seat and sprung back.
 round(pine,-.369,1.06,-.715,.37,.358,.39,.04,.02);
 box(black,-.366,1.294,-.715,.447,.036,.418);
 for(const z of [-.891,-.536])rod(black,[-.554,1.24,z],[-.644,1.825,z],.015);
 for(const y of [1.351,1.405])round(y===1.351?vinyl:0x563629,-.372,y,-.71,.466,.094,.471,.045,.029);
 round(0x805740,-.372,1.391,-.71,.469,.009,.474,.057,.003);
 side(vinyl,-.602,1.679,-.71,.47,.54,.108,.073,.031).rotation.set(0,-Math.PI/2,.102,'ZXY');
 side(0x79563f,-.612,1.679,-.71,.473,.543,.01,.078).rotation.set(0,-Math.PI/2,.102,'ZXY');
 rod(black,[.18,.924,-.389],[-.045,1.428,-.386],.01);
 part(sphere,black,-.045,1.428,-.386,.027,.027,.027);
 for(const z of [-.873,-.618,-.476]){
   rod(black,[.258,.924,z],[.174,1.022,z],.008);
   round(black,.174,1.025,z,.055,.012,.079,.005).rotation.z=.64;
 }
 for(const z of [-.925,-.497]){
   tube([[-.59,1.456,z],[-.612,1.65,z],[-.625,1.878,z]],.004,0x8d6441);
 }
 for(const axis of [-1,1]){
   const z=-.71+.211*axis;
   tube([[-.56,1.407,z],[-.527,1.413,z],[-.248,1.413,z],[-.18,1.4,z]],.003,0x957452);
 }
 for(let i=0;i<5;i++){
   rod(0x623f30,[-.522,1.451,-.844+i*.068],[-.233,1.451,-.844+i*.068],.002);
 }
 for(const y of [1.025,1.226])for(const x of [-.511,-.231])rod(al,[x,y,-.519],[x,y,-.512],.009);
 // Split panes, catches and the cab-side belt rail.
 for(const x of [-.32,.316]){
   round(steel,x,2.193,-1.059,.055,.022,.02,.005);
   rod(black,[x,2.193,-1.055],[x+.04,2.194,-1.033],.006);
 }
 for(const y of [1.18,1.838]){
   box(pine,-.018,y,-1.088,1.03,.034,.024,false);
   for(let i=-3;i<=2;i++)rod(al,[.15*i,y,-1.079],[.15*i,y,-1.073],.005);
 }
 for(const z of [-.56,.56]){
   for(const y of [1.687,2.49])box(black,.395,y,z,.025,.032,1.06,false);
   for(const u of [-.532,.532])box(black,.395,2.088,z+u,.026,.81,.03,false);
 }
}
