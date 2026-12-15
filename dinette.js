const armImage=new Image();armImage.src='assets/arm.png';
function interruption({journey,root}){
  const line=document.createElement('aside');
  line.className='remark';
  line.setAttribute('role','status');
  root.append(line);
  journey.remark=line;
  return (ctx,ms,left,top,width)=>{
    const reach=settle((ms-630)/440)*(1-settle((ms-2170)/410));
    const talk=settle((ms-910)/170)*(1-settle((ms-2300)/240));
    if(talk>0&&!line.textContent)line.textContent="spread love, not litter";
    line.style.opacity=talk;
    if(!reach)return;
    // The fourth window has a dark recessed opening, with the wrist
    // pivoting over its lower sash. The forearm is one unscaled silhouette.
    const x=left+.414*width,y=top+.23*width;
    line.style.left=Math.max(94,Math.min(innerWidth-94,x))+'px';
    line.style.top=(top+.11*width)+'px';
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle='rgba(17,14,12,'+reach*.93+')';
    ctx.fillRect(-.041*width,-.029*width,.069*width,.06*width);
    ctx.beginPath();ctx.rect(-width,-.026*width,width*2,width);ctx.clip();
    ctx.translate(-.008*width,-.015*width);
    ctx.rotate(-.26*(1-reach)+.075*Math.sin((ms-950)*.003));
    const len=width*.137;
    ctx.translate(0,-len*(1-reach));
    ctx.shadowColor='#20140c99';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
    ctx.drawImage(armImage,-len*.405,0,len*2/3,len);
    ctx.restore();
  };
}
