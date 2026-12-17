// Surface variation in object metres, with the same grain scale across fittings.
function finishes(scene,land){
 const c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d'),pixels=g.createImageData(512,512);
 let seed=1987;
 const sample=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let i=0;i<pixels.data.length;i+=4)pixels.data.set([sample()*255,sample()*255,sample()*255,255],i);
 g.putImageData(pixels,0,0);
 const noise=new THREE.CanvasTexture(c);noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
 const env=new THREE.Texture(land);env.colorSpace=THREE.SRGBColorSpace;env.mapping=THREE.EquirectangularReflectionMapping;env.needsUpdate=true;
 scene.environment=env;
 const stock=new THREE.Texture(stockImage);
 stock.colorSpace=THREE.SRGBColorSpace;stock.needsUpdate=true;
 stock.anisotropy=2;
 scene.userData.stock=stock;
 const scans=scene.userData.scans={};
 for(const [name,image] of Object.entries({leftMap:leftImage,cabMap:cabImage,curbMap:curbImage,driverMap:driverImage})){
   const map=new THREE.Texture(image);map.colorSpace=THREE.SRGBColorSpace;
   map.needsUpdate=true;map.anisotropy=2;scans[name]={value:map};
 }
 const seen=new Set();
 scene.traverse(o=>{
   if(!o.isMesh)return;
   const mat=o.material;
   if(!mat.isMeshStandardMaterial||seen.has(mat))return;
   seen.add(mat);
   const tint=mat.color.getHex();
   const metal=[0xada799,0x978975,0x9b9c93].includes(tint);
   mat.roughness=mat.transparent?.094:metal?.24:[0x344a42,0x466260,0x503023,0x563629,0x211e1a].includes(tint)?.47:.81;
   mat.metalness=mat.transparent?.52:metal?.9:.075;mat.envMapIntensity=mat.transparent?1.05:metal?1.7:.47;
   const tile=new Map([[0x895141,1],[0xd9cdb5,2],[0x92684b,3],[0x466260,4],[0x344a42,4],[0x304442,4],[0x503023,5]]).get(tint)||0;
   mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,scans);
     s.uniforms.stockMap={value:stock};
     s.uniforms.tile={value:tile};
     s.uniforms.fibre={value:noise};
     s.vertexShader='varying vec3 pointM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npointM=(modelMatrix*vec4(position,1.)).xyz;');
     s.fragmentShader=leftPlate+'varying vec3 pointM; uniform sampler2D fibre,stockMap,cabMap,curbMap,driverMap;uniform float tile;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
       #include <roughnessmap_fragment>
       vec3 p=pointM;
       if(tile>.5){
         vec3 n=abs(normalize(cross(dFdx(p),dFdy(p))));
         vec2 surface=n.y>max(n.x,n.z)?p.xz:(n.z>n.x?p.xy:p.zy);
         if(tile==2.)surface=vec2(p.x,p.z+sign(p.z)*.54*(2.84-p.y));
         vec2 tiled=surface*(tile==1.?1.55:tile==3.?.78:1.);
         vec2 quadrant=vec2(tile==2.||tile==4.?1.:0.,tile<=2.?1.:0.);
         vec2 st=.5*quadrant+.006+.488*abs(2.*fract(tiled*.5)-1.);
         vec3 scan=texture2D(stockMap,st).rgb;
         float occ=1.-.32*exp(-12.*abs(1.08-abs(p.z)))-.15*exp(-15.*abs(p.x-.39));
         if(tile==4. && p.z< -1.09 && p.x< -1.4 && p.x> -3.55 && p.y<1.91)occ*=2.15;
         if(tile==5.)diffuseColor.rgb*=.60+scan.r*2.;
         else diffuseColor.rgb=scan*occ*(tile==4.?.76:tile==3.?1.35:tile==1.?1.45:.98);
         if(tile==2.||tile==4.) diffuseColor.rgb*=1.-.25*exp(-75.*abs(mod(p.x-.362+.3615,.723)-.3615));
       }
       vec2 uvM=vec2(p.x+.74*p.z,p.y+.63*p.z-.31*p.x);
       float tooth=texture2D(fibre,uvM*1.17).r-.5;
       float bloom=texture2D(fibre,uvM*.051).g-.5;
       float polish=(1.-smoothstep(.07,.305,abs(p.x)))*step(.5,p.z)*step(p.y,.94);
       roughnessFactor=clamp(roughnessFactor+.16*tooth+.08*bloom-.14*polish,.17,.99);
       float belt=1.-smoothstep(.002,.012,abs(p.y-1.897));
       float lip=1.-smoothstep(.002,.014,abs(p.y-1.677));
       float exposed=((belt*step(1.05,abs(p.z)))+(lip*step(.242,p.x)*step(-1.,p.z)))*smoothstep(.06,.48,bloom+.35*tooth);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.30,.205),exposed*.55);
       float well=step(.55,p.z)*step(abs(p.x),.39);
       float jamb=well*step(.33,abs(p.x))*step(1.085,p.z)*step(p.y,2.5);
       float latch=exp(-pow(abs(p.y-1.316)*5.,2.));
       float kick=1.-smoothstep(.84,1.45,p.y);
       float flakes=jamb*smoothstep(.19,.56,bloom+tooth*.48)*min(1.,kick+.65*latch);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.213,.126),flakes*.78);
       float nose=well*(1.-smoothstep(.015,.05,abs(fract((p.z-.57)/.30+.52)-.5)))*step(p.y,.94);
       float grip=well*step(.237,abs(p.x))*step(1.05,p.y)*(1.-smoothstep(.11,.39,abs(p.y-1.49)));
       float touch=clamp(nose*polish+grip,0.,1.);
       float oxide=metalness*well*(1.-touch)*smoothstep(.1,.6,bloom+.2*tooth);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.107,.05),.52*oxide);
       // Worn-through blue-green enamel at shoe height, warm brass showing
       // through the plating in the palm contact zone.
       float boot=well*step(.314,abs(p.x))*kick;
       float streak=texture2D(fibre,vec2(p.z*.029,p.y*.53)).b;
       float rub=boot*smoothstep(.37,.83,streak+.52*bloom);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.127,.059),rub*.69);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.61,.386,.16),metalness*grip*.52);
       float jambDirt=well*kick*exp(-28.*abs(abs(p.x)-.331));
       diffuseColor.rgb*=1.-.37*jambDirt;
       roughnessFactor=clamp(roughnessFactor+.35*oxide+.19*jambDirt-.20*touch,.13,.97);
       diffuseColor.rgb*=1.+.225*tooth+.11*bloom+.24*polish;
     `).replace('#include <aomap_fragment>',`
       #include <aomap_fragment>
       float alcove=min(abs(p.z-1.10),abs(p.z+1.10));
       float shade=1.-.38*exp(-alcove*15.)-.28*exp(-abs(p.y-.92)*19.);
       if(p.y<.95 && p.z>.55)shade*=.96-.48*exp(-abs(abs(p.x)-.34)*21.)-.28*exp(-abs(fract((p.z-.57)/.3))*9.);
       float base=length(max(abs(p.xz-vec2(-.369,-.715))-vec2(.185,.195),0.));
       shade*=1.-.78*exp(-base*14.-abs(p.y-.92)*9.);
       shade*=1.-.5*exp(-abs(p.x-.403)*11.-abs(p.y-1.56)*4.);
       float corner=length(max(abs(p.xy-vec2(-.369,1.265))-vec2(.195,.101),0.));
       shade*=1.-.67*exp(-corner*20.-max(abs(p.z+.707)-.195,0.)*22.);
       shade*=1.-.63*exp(-abs(p.y-1.90)*20.-alcove*15.);
       shade*=1.-.71*exp(-abs(p.y-1.40)*19.-abs(p.x-.263)*18.);
       shade*=1.-.55*exp(-abs(p.y-1.69)*24.-abs(p.x-.396)*18.);
       shade*=1.-.59*exp(-abs(p.y-.927)*34.-abs(abs(p.z)-.56)*11.);
       if(abs(p.y-.92)<.001 && p.x< -1.45 && p.x> -2.20 && p.z<.57 && p.z>-.246){
         float joint=abs(p.x-boardEnd(p.z));
         shade*=.32+.68*smoothstep(.001,.008,joint);
       }
       reflectedLight.indirectDiffuse*=max(.13,shade);
       reflectedLight.indirectSpecular*=max(.25,shade);
     `).replace('#include <opaque_fragment>',cabFinish+'if(!(tile==1. && pointM.z>.52 && pointM.x> -1.281 && pointM.y<1.392))printLeft(ray,outgoingLight,diffuseColor.a);\n#include <opaque_fragment>');
   };
 });
}

// Mip-filtered grooves keep the tread legible before the corrugations resolve.
// Two offset footfalls burnish the ridges; dust stays in the edge channels.
function ribbedRubber(step){
 const runner=step===3,w=768,h=runner?1024:288;
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d'),im=c.createImageData(w,h);
 const radius=runner?.18:.27,center=[.59,.41,.565,.44][step];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=i/w,v=j/h;
   const ridge=Math.pow(.5+.5*Math.cos(2*Math.PI*u*(runner?62:66)),.35);
   const lateral=u-center+.048*Math.sin(5*v+step);
   const wear=Math.exp(-((lateral/radius)**2+(v-.58)**2*3));
   const grit=Math.exp(-17*Math.min(u,1-u,v*.65));
   const tow=Math.sin(136*u+step+.8*Math.sin(8*v));
   const heel=Math.exp(-((lateral*.78+.17*v-.08)**2*41+(v-.71)**2*98));
   const silt=grit*(.55+.45*Math.sin(31*v+step+Math.sin(u*15)));
   const gray=26+ridge*(26-12*heel)+wear*(13+5*tow+4*Math.sin(41*u+step+v*5))+grit*(18+7*tow)+silt*24+20*heel;
   im.data.set([gray+grit*12,gray-1,gray-4-grit*5,255],4*(j*w+i));
 }
 c.putImageData(im,0,0);
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 return new THREE.MeshStandardMaterial({map,roughness:.84});
}
