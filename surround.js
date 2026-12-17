// Same metre datums as the section and plan in the architectural study.
// These fittings go into the shell batch, not the camera or the recorder.
const stockImage=new Image(),cabImage=new Image();
const driverImage=new Image(),curbImage=new Image();
driverImage.src='assets/drivers-window.jpg';
curbImage.src='assets/curb-window.jpg';
cabImage.src='assets/windshield.jpg';
stockImage.src='assets/coach-stock.jpg';
function completeCoach(part,box,rod){
 const oak=0x92684b,red=0x895141,bronze=0x786040,cream=0xc9ab83,trim=0x304442;
 const solid=(g,m,x,y,z)=>part(g,m,x,y,z,1,1,1);
 function cushion(x,y,z,l,h,d,lean=0){
   const g=new THREE.BoxGeometry(l,h,d,5,3,4),p=g.attributes.position;
   const half=V(l,h,d).multiplyScalar(.5).subScalar(.032);
   for(let i=0;i<p.count;i++){
     const v=V().fromBufferAttribute(p,i),b=v.clone().clamp(half.clone().negate(),half);
     v.sub(b).setLength(.032).add(b);
     p.setXYZ(i,v.x,v.y,v.z);
   }
   g.computeVertexNormals();
   solid(g,red,x,y,z).rotation.x=lean;
 }
 function bench(a,b,side){
   const x=(a+b)/2,l=b-a;
   box(oak,x,1.091,side*.828,l,.342,.51);
   box(bronze,x,1.224,side*.567,l,.025,.022);
   if(side===1&&b>-.5){
     const seam=-1.281;
     cushion((a+seam)/2,1.326,side*.814,seam-a,.128,.564);
     cushion((seam+b)/2,1.326,side*.814,b-seam,.128,.564);
   }else cushion(x,1.326,side*.814,l,.128,.564);
   cushion(x,1.594,side*1.028,l,.5,.126,side*.09);
   for(const u of [a+.03,b-.03])box(oak,u,1.09,side*.565,.052,.33,.023);
 }
 bench(-6.064,-3.58,1);bench(-3.55,-.446,1);bench(-6.064,-3.58,-1);
 box(oak,-6.35,1.09,0,.547,.34,2.15);
 cushion(-6.35,1.326,0,.57,.128,2.16);
 // Transverse berth and the timber kick at the end of the aisle.
 box(oak,-5.87,1.345,0,1.47,.1,2.15);
 cushion(-5.87,1.47,0,1.46,.154,2.14);
 box(oak,-5.165,1.138,0,.062,.42,1.16);
 // Rolled roof hoops follow the measured crown. End each in the belt rail.
 for(let i=0;i<5;i++){
   const x=[.362,-.361,-1.084,-1.506,-2.53][i],points=[];
   for(let j=-24;j<=24;j++){
     const a=j*Math.PI/48;
     points.push(V(x,2.548+.272*Math.cos(a),1.128*Math.sin(a)));
   }
   const path=new THREE.CatmullRomCurve3(points);
   solid(new THREE.TubeGeometry(path,36,.016,6,false),trim,0,0,0);
   for(let j=2;j<48;j+=8){
     const p=points[j];solid(new THREE.SphereGeometry(.006,6,4),bronze,x,p.y-.016,p.z*.99);
   }
 }
 for(const z of [-.81,-.34,.34,.81]){
   const y=2.563+.287*Math.sqrt(1-(z/1.17)**2)-.021;
   box(cream,-3.123,y,z,7.14,.009,.025);
 }
 for(const side of [-1,1]){
   const z=side*1.084;
   box(oak,-3.51,2.566,z,6.25,.037,.028);
   for(let j=0;j<=8;j++){
     const x=-.346-.723*j;
     box(trim,x,2.223,z,.04,.624,.019);
     for(const y of [1.948,2.526])rod(bronze,[x,y,z],[x,y,z-side*.013],.006);
   }
 }
 rod(bronze,[-1.855,2.66,-.94],[-.72,2.66,-.94],.014);
 // Close the narrow deck gap up to the couch without covering the stair cut.
 box(oak,-3.538,.87,.545,6.384,.10,.05);
 // Cab header, gasket returns, windshield wipers and interior mirror.
 box(oak,.375,2.547,0,.052,.074,2.187);
 box(trim,.377,2.08,0,.024,.89,.035);
 for(const side of [-1,1]){
   box(trim,.379,2.1,side*1.076,.046,.82,.047);
   rod(0x24231f,[.436,1.74,side*.81],[.44,1.83,side*.51],.007);
   rod(0x24231f,[.44,1.83,side*.51],[.44,1.817,side*.275],.011);
   rod(0x24231f,[.44,1.83,side*.51],[.44,1.843,side*.745],.011);
 }
 rod(bronze,[.363,2.57,-.313],[.24,2.464,-.313],.009);
 const mirror=box(0x292825,.24,2.435,-.313,.021,.094,.262);
 mirror.rotation.y=.28;
 const glass=box(0x9b9c93,.229,2.435,-.31,.004,.079,.246);
 glass.rotation.y=.28;
 // Below the windshield: a wood-capped dash and the engine access cover.
 box(oak,.309,1.686,-.637,.144,.031,.834);
 box(oak,.309,1.686,.487,.144,.031,1.128);
 box(trim,.319,1.576,.506,.098,.17,.871);
 box(0x1f251f,.267,1.58,.521,.01,.146,.693);
 box(0x466260,.258,1.58,.521,.013,.135,.683);
 rod(bronze,[.227,1.61,.455],[.227,1.61,.583],.009);
 for(const z of [.455,.583])rod(bronze,[.227,1.61,z],[.257,1.61,z],.007);
 for(const z of [.207,.834])rod(0xada799,[.249,1.518,z],[.245,1.518,z],.005);
 // Defroster louvers and an old, turned-brass demister knob.
 for(const z of [-.69,.54]){
   box(0x211e1a,.329,1.703,z,.054,.003,.414);
   for(let j=-9;j<=9;j++)box(0x655749,.329,1.705,z+j*.021,.053,.003,.005);
 }
 rod(bronze,[.262,1.582,.066],[.211,1.582,.066],.008);
 rod(0x302a21,[.222,1.582,.066],[.193,1.582,.066],.019);
 box(trim,.351,1.27,.016,.087,.692,2.044);
 box(oak,.289,1.20,-.098,.239,.534,.48);
 box(0x382f27,.284,1.481,-.098,.258,.043,.494);
 for(let n=0;n<7;n++)box(0x241d18,.166,1.255+n*.023,-.098,.012,.011,.315);
 for(const z of [.156,.955])box(bronze,.302,1.366,z,.012,.024,.066);
 // Enamel bonnet seen through the split screen.
 const hood=box(trim,1.138,1.488,0,1.42,.33,.987);
 for(const z of [-.46,.46]){
   const edge=solid(new THREE.CylinderGeometry(.089,.089,1.405,24),trim,1.138,1.56,z);
   edge.rotation.z=Math.PI/2-.055;
   rod(bronze,[.54,1.595,z],[1.794,1.525,z],.009);
 }
 hood.rotation.z=-.055;
 rod(bronze,[.445,1.702,0],[1.81,1.621,0],.011);
}

// A fixed projector calibrated from the landing eye at 101 degrees vertical.
// Only static cab surfaces receive the detail pass. The physical linkage,
// player, carried sheet and table retain their own maps and depth.
// The 85° side surveys share the same origin. Select by ray direction,
// never camera yaw: even wide views can span multiple finishes at once.
const sideFinish=`
  bool curb=ray.z>0.;
  vec2 axis=curb?vec2(.913545,.406737):vec2(.927184,.374607);
  float rangeSide=dot(vec2(abs(ray.z),-ray.y),axis);
  if(rangeSide>.01){
    vec2 sideUV=.5+vec2((curb?-ray.x:ray.x)*.40677,
        (ray.y*axis.x+abs(ray.z)*axis.y)*.54565)/rangeSide;
    // Register only the end of the backrest. The old photograph also
    // contains a differently aligned seat and must stop at the seam.
    if(curb && pointM.y>1.37 && pointM.z>.93){
      sideUV.x+=.089*(1.-smoothstep(.53,.78,sideUV.x))*(1.-smoothstep(.29,.46,sideUV.y));
    }
    vec2 margin=min(sideUV,1.-sideUV);
    float ink=smoothstep(.0,.085,margin.x)*smoothstep(.0,.145,margin.y);
    if(curb && pointM.x<-.36 && pointM.y<1.88){
      ink*=smoothstep(1.395,1.44,pointM.y)*smoothstep(.93,.965,pointM.z)
          *(1.-smoothstep(-.48,-.446,pointM.x));
      if(tile==1. && pointM.z>.94 && pointM.y>1.391){
        outgoingLight*=.4+.6*smoothstep(1.384,1.448,pointM.y);
      }
      if(timberFace(ray)){
        // The printed seat stops at its piping. Resolve the visible support
        // on the same timber face as the near end, not the cropped fabric.
        vec3 base=vec3(-.315,2.51,.055)+ray*(.518/ray.z);
        // One board between the two surveyed edges, with a recessed lip.
        vec2 p=leftPixels(ray);
        float v=clamp((p.x-pipingX(p.y))/max(1.,supportWidth(p.y)),0.,1.);
        vec2 grain=vec2(base.x,1.155-.086*v)*.78;
        vec2 woodUV=vec2(.006)+.488*abs(2.*fract(grain*.5)-1.);
        outgoingLight=texture2D(stockMap,woodUV).rgb*.50*(.42+.58*smoothstep(.0,.19,v))*(1.-.65*smoothstep(.72,1.,v));
        ink=0.;
      }else if(tile==1. && pointM.y<=1.391 && pointM.z>.52){
        // Use the clean interior of the existing seat photograph in metres.
        float drop=max(0.,1.388-pointM.y);
        vec2 cloth=vec2(950.+min(-pointM.x-.446-drop*.55,.836)*546.,
                         850.+(.95-pointM.z+drop*.82)*421.);
        vec3 seatInk=texture2D(curbMap,vec2(cloth.x/1453.,1.-cloth.y/1083.)).rgb;
        float roll=(.68+.32*smoothstep(.0,.013,abs(pointM.x+1.281)))*smoothstep(1.27,1.39,pointM.y);
        outgoingLight=seatInk*1.02*(.42+.58*roll)*(1.-.48*smoothstep(.88,.964,pointM.z));
      }
    }
    // The side survey includes a wheel in front of the dash. Leave the
    // underlying materials visible there. The real steering column is 3D.
    if(!curb && pointM.x<-.74 && pointM.z<-.86 && pointM.y>2.64) ink=0.;
    if(!curb)ink*=smoothstep(.94,1.08,length((sideUV-vec2(.623,.251))/vec2(.094,.127)));
    if(ink>0.){
      vec3 scan=curb?texture2D(curbMap,sideUV).rgb:texture2D(driverMap,sideUV).rgb;
      outgoingLight=mix(outgoingLight,scan,ink);
      diffuseColor.a=mix(diffuseColor.a,1.,ink);
    }
  }
`;
const cabFinish=`
  vec3 ray=pointM-vec3(-.315,2.51,.055);
  ${sideFinish}
  float depth=dot(ray,vec3(.91712082,-.39860933,0.));
  if(depth>.01){
    vec2 uvCab=.5+vec2(ray.z*.30724,(ray.x*.39860933+ray.y*.91712082)*.41217)/depth;
    vec2 border=min(uvCab,1.-uvCab);
    float ink=smoothstep(.001,.075,border.x)*smoothstep(.006,.125,border.y);
    // The same foreground wheel enters the lower left of the front scan.
    ink*=smoothstep(.94,1.08,length((uvCab-vec2(.065,.03))/vec2(.168,.238)));
    if(ink>0.){
      vec3 detail=texture2D(cabMap,uvCab).rgb;
      outgoingLight=mix(outgoingLight,detail,ink);
      diffuseColor.a=mix(diffuseColor.a,1.,ink);
    }
  }
`;

// One stationary survey shared by the photographic liner and the existing shell.
// Pixels are in the supplied 1448 x 1086 plate, measured from the upper left.
const leftImage=new Image();
leftImage.src='assets/left135.png';
const leftPlate=`
uniform sampler2D leftMap;
// Both projections terminate on the same deck cuts in metres.
vec2 deckPoint(vec3 r){return vec2(-.315,.055)+r.xz*(-1.59/min(r.y,-.001));}
float boardEnd(float z){
 return z>.382?-1.76:z>.246?-1.91:z>.114?-1.82:z>-.114?-2.03:-2.16;
}
bool newDeck(vec3 r){
 if(r.y>=0.)return false;
 vec2 p=deckPoint(r);
 return p.x>boardEnd(p.y) && p.y<.57 && p.y>-.32;
}
// Fixed-eye projection shared by the liner, fabric and exposed wood.
vec2 leftPixels(vec3 r){
 float q=(r.z-r.x)*.70710678;
 float depth=q*.961261696-r.y*.275637356;
 if(depth<=0.)return vec2(-1.);
 return vec2(724.,543.)+775.484/depth*vec2((-r.x-r.z)*.70710678,-r.y*.961261696-q*.275637356);
}
float pipingX(float y){return 904.+.306*(1086.-y);}
float supportWidth(float y){return (y-719.)*.204;}
bool timberFace(vec3 r){
 if(r.z<=0. || r.y>=0.)return false;
 vec2 p=leftPixels(r);
 float edge=pipingX(p.y);
 return p.y>719. && p.y<=1086. && p.x>edge && p.x<edge+supportWidth(p.y) && deckPoint(r).y>=.57;
}
void printLeft(vec3 ray,inout vec3 light,inout float alpha){
 if(ray.z<0. || newDeck(ray) || timberFace(ray))return;
 vec2 p=leftPixels(ray);
 if(p.y<0. || p.y>1086. || p.x<0. || p.x>1165.)return;
 // Register the last visible section to the actual cushion roll.
 // The bottom of the return meets the plinth at z=.532, y=1.262.
 float rollX=pipingX(p.y);
 float edgeX=850.+.438*(1086.-p.y);
 float nearCut=smoothstep(676.,781.,p.y);
 float origin=500.+.87*(1086.-p.y);
 if(p.x>origin && p.y>676. && p.x<=rollX+2.)
   p.x-=(rollX-edgeX+3.)*nearCut*clamp((p.x-origin)/(rollX-origin),0.,1.);
 // Follow the curtain and guitar, then turn along the lit aisle.
 float edge=948.-.105*(p.y-300.);
 edge=min(edge,975.);
 edge+=117.*smoothstep(608.,659.,p.y);
 edge+=116.*smoothstep(654.,925.,p.y);
 float jamb=max(2.,.148*(p.y-297.)+24.);
 float inside=smoothstep(jamb,jamb+9.,p.x)*smoothstep(0.,78.,p.y)
   *(1.-smoothstep(edge-mix(18.,110.,smoothstep(750.,908.,p.y)),edge,p.x));
 // Terminate on the piping before the guitar, not across its edge.
 if(p.y>535. && p.y<654. && p.x>868.){
   float end=909.-.0025*(p.y-589.)*(p.y-589.)+113.*smoothstep(632.,652.,p.y);
   inside=1.-smoothstep(end-2.,end+1.,p.x);
 }
 if(p.y>990. && p.x<500.)inside*=1.-smoothstep(1028.,1086.,p.y);
 if(p.y>690. && p.x>720. && p.x<edgeX && p.x>jamb)inside=1.;
 if(inside<=0.)return;
 vec2 uv=vec2(p.x/1448.,1.-p.y/1086.);
 light=mix(light,texture2D(leftMap,uv).rgb,inside);
 alpha=mix(alpha,1.,inside);
}
`;
