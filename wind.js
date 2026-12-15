// A common, leftward breeze. Time is in seconds; the moving coach adds headwind.
function air(t) {
  return .65+.16*Math.sin(1.47*t)+.12*Math.sin(3.18*t+.5)+.07*Math.cos(.87*t);
}
function cloth(bus,time,speed,source){
  const flag=document.createElement('canvas'),img=bus.querySelector('img');
  // Source pixels. Use the same bounds for the knockout and the fabric.
  const left=1200,right=1342,W=right-left,H=195;
  flag.width=W;flag.height=H;flag.className='pennant';
  flag.setAttribute('aria-hidden','true');
  const pc=(n,d)=>100*n/d+'%';
  bus.style.setProperty('--fly',pc(left,img.naturalWidth));
  bus.style.setProperty('--hoist',pc(right,img.naturalWidth));
  bus.style.setProperty('--hem',pc(H,img.naturalHeight));
  const c=flag.getContext('2d',{willReadFrequently:true});
  c.drawImage(source || img,left,0,W,H,0,0,W,H);
  const pixels=c.getImageData(0,0,W,H).data, out=c.createImageData(W,H);
  bus.append(flag);
  // Inverse sample every destination pixel. No separate moving strips or
  // antialiased seams. Anchor the last few columns against the pole.
  return ()=>{
    const t=time(), gust=air(t), rush=speed();
    for(let x=0;x<W;x++){
      const u=Math.max(0,(W-4-x)/W);
      const phase=6.3*t-6*u+gust+1.6*Math.sin(t*.84);
      const dy=u*(4*(1-rush)+(9+7*gust+2*rush)*Math.sin(phase)+2*Math.cos(10.3*t-8*u));
      for(let y=0;y<H;y++){
        const sy=y-dy, j=Math.floor(sy),f=sy-j;
        if(j<0||j>=H-1){out.data[4*(y*W+x)+3]=0;continue}
        const k=4*(y*W+x),s=4*(j*W+x);
        for(let ch=0;ch<4;ch++)out.data[k+ch]=pixels[s+ch]*(1-f)+pixels[s+4*W+ch]*f;
      }
    }
    c.putImageData(out,0,0);
  };
}
// Paint the current print layout into a texture, including its actual line wraps.
function printTexture(w,h,scroll){
  const canvas=document.createElement('canvas');
  const density=Math.min(3,Math.max(2,devicePixelRatio),4096/Math.max(w,h));
  canvas.width=Math.round(w*density);canvas.height=Math.round(h*density);
  const ctx=canvas.getContext('2d');
  ctx.scale(density,density);
  ctx.fillStyle='#f5f5f3';ctx.fillRect(0,0,w,h);
  for(const el of document.querySelectorAll('h1 img:first-child,figure .portrait')){
    const r=el.getBoundingClientRect();
    if(el.naturalWidth)ctx.drawImage(el,r.left,r.top+scroll,r.width,r.height);
  }
  for(const el of document.querySelectorAll('article p,figure nav,footer blockquote')){
    const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    for(let node;node=walk.nextNode();){
      const style=getComputedStyle(node.parentElement);
      ctx.font=style.fontStyle+' '+style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
      ctx.fillStyle=style.color;
      const r=document.createRange();
      for(const m of node.data.matchAll(/\S+/g)){
        r.setStart(node,m.index);r.setEnd(node,m.index+m[0].length);
        const b=r.getBoundingClientRect();
        if(!b.width)continue;
        ctx.fillText(m[0],b.left,b.top+scroll+parseFloat(style.fontSize)*.85,b.width);
        if(node.parentElement.closest("button,a")){
          ctx.fillStyle="#286f9b";ctx.fillRect(b.left,b.bottom+scroll-1,b.width,1);ctx.fillStyle=style.color;
        }
      }
    }
  }
  const rule=document.querySelector('.road').getBoundingClientRect();
  ctx.fillRect(rule.left,rule.top+scroll,rule.width,1.5);
  return canvas;
}

// Map a small source triangle to the projected vertices of the bending page.
function facet(c,texture,a,b,d){
  const dx=b.x-a.x,dy=b.y-a.y,ex=d.x-a.x,ey=d.y-a.y;
  const sign=b.u>a.u?1:-1;
  c.save();
  c.transform(dx,dy,ex,ey,a.x,a.y);
  c.beginPath();c.moveTo(-.04,-.04);c.lineTo(1.09,-.04);c.lineTo(-.04,1.09);c.clip();
  c.scale(sign,sign);
  c.drawImage(texture,-a.u,-a.v,12,8);
  c.restore();
}

function windSheet(texture,w,center,restY,width,invitation,still){
  const paper=document.createElement('canvas');
  paper.className='wind-sheet';
  const tall=texture.height>texture.width;
  const span=Math.min(width*.213,w*.286,innerHeight*.23);
  const x=center-width*.177,y=restY+Math.min(span*.59,innerHeight*.088);
  invitation.style.setProperty('--paper-x',x+'px');
  invitation.style.setProperty('--paper-y',y+'px');
  invitation.style.setProperty('--reach',span+'px');
  // Rasterize for the largest carried projection, not the tiny landed sheet.
  const dpr=Math.min(2200/(2.6*span),Math.max(2,devicePixelRatio)*2.35);
  paper.width=paper.height=Math.ceil(span*2.6*dpr);
  paper.style.width=paper.style.height=span*2.6+'px';
  document.documentElement.append(paper);
  const c=paper.getContext('2d'),L=span/Math.max(texture.width,texture.height);
  c.imageSmoothingQuality='high';
  const start=performance.now();
  let frame,last=0,flatten=1,lift=0,atTable=0,carry=0,inside=0;
  function draw(now){
    frame=still?0:requestAnimationFrame(draw);
    const t=still?1:Math.min(1,(now-start)/2110);
    if(t===1&&!still&&!lift&&now-last<65)return;
    last=now;
    const sec=now/1000,g=air(sec);
    const glide=(1-t)**1.87;
    const cx=x+(w+span*.7-x)*glide;
    const cy=y-span*(.19*glide+.09*Math.sin(Math.PI*t));
    paper.style.left=(cx-span*1.3)+'px';paper.style.top=(cy-span*1.3)+'px';
    c.setTransform(dpr,0,0,dpr,paper.width/2,paper.height/2);
    c.clearRect(-span*1.31,-span*1.31,span*2.62,span*2.62);
    const yaw=(tall?-1.03:-.21)+glide*.54+.14*Math.sin(7*t)*(1-t);
    const turn=yaw+lift*(.095*Math.sin(carry*2.3)-.09);
    const C=Math.cos(turn),S=Math.sin(turn);
    const grid=[];
    for(let j=0;j<=8;j++){
      const row=[];
      for(let i=0;i<=12;i++){
        const u=i/12,v=j/8;
        const a=(u-.5)*texture.width*L,b=(v-.5)*texture.height*L;
        const px=C*a-S*b,py=S*a+C*b;
        // Stagger ground contact from the leading corner across the sheet.
        const phase=13*t+px/span*4;
        const free=Math.max(0,1-t/(.73+.18*px/span+.12*py/span));
        const bend=.085*Math.sin(phase)+.18*(u-.5)*(v-.5)+.09*Math.sin(phase*.55+v*2);
        const lip=(u**6)*(1-v)**4*(.022+.057*g*g*g);
        const edge=Math.min(1,lift*(1+.4*px/span));
        const z=flatten*span*(edge*(.12*(.5-px/span)**2+.026*v+.018*Math.sin(4*v))+(1-.84*atTable)*(free*(.32+bend+.13*px/span)+lip+(.012+.017*air(sec-.5))*(1-u)**5*v**4));
        const projection=1+lift*.23*py/span;
        row.push({u:i,v:j,x:px*projection+z*.075,y:py*projection*(.53+.24*lift)-z,px,py,z});
      }
      grid.push(row);
    }
    paper.nodes=grid.flat();const rim=[...grid[0],...grid.slice(1).map(r=>r[12]),...grid[8].slice(0,12).reverse(),...grid.slice(1,8).reverse().map(r=>r[0])];
    const height=grid[4][6].z;
    c.fillStyle='rgba(44,30,16,'+(.48-.3*glide)*(1-Math.min(1,lift*1.75))+')';
    c.filter='blur('+dpr*(1+height*.23)+'px)';
    c.beginPath();
    for(const p of rim)c.lineTo(p.px+p.z*.44+span*.004,p.py*.53+span*.012+p.z*.12);
    c.closePath();if(lift<.58)c.fill();c.filter='none';
    c.beginPath();for(const p of rim)c.lineTo(p.x,p.y);c.closePath();
    c.save();c.translate(0,.55);c.strokeStyle='#6a5044';c.lineWidth=.94;c.stroke();c.restore();
    c.fillStyle='#eeeae2';c.fill();c.strokeStyle='#967e65';c.lineWidth=.6;c.stroke();
    for(let j=0;j<8;j++)for(let i=0;i<12;i++){
      const a=grid[j][i],b=grid[j][i+1],d=grid[j+1][i],e=grid[j+1][i+1];
      facet(c,texture,a,b,d);facet(c,texture,e,d,b);
    }
    if(inside){
      c.beginPath();for(const p of rim)c.lineTo(p.x,p.y);c.closePath();
      c.fillStyle='rgba(157,84,25,'+inside*.116+')';c.fill();
    }
  }
  draw(start);
  const remove=()=>{cancelAnimationFrame(frame);paper.remove()};
  return Object.assign(remove,{freeze:()=>cancelAnimationFrame(frame),texture,x,y,span,yaw:tall?-1.03:-.21,paper,settle:n=>{flatten=n;inside=n},
    lift:(n,placement,ms)=>{lift=n;atTable=placement;carry=ms/1000;inside=Math.min(1,Math.max(0,(ms-6400)/2200))},
    table(tx,ty,size){
      atTable=true;lift=0;last=0;
      Object.assign(remove,{x:tx,y:ty,span:size});
      paper.classList.add('carried');
      paper.style.translate=(tx-x)+'px '+(ty-y)+'px';
      paper.style.scale=size/span;
      paper.style.visibility='visible';
      if(still)draw(performance.now());
    }
  });
}
