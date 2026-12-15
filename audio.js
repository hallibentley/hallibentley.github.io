// Short original plucked-string studies, generated only on first Play.
// No network or audio context on the homepage or when inspecting the cases.
function study(ctx,index){
  const rate=22050,buffer=ctx.createBuffer(2,rate*36,rate);
  const notes=[[40,47,52,55,59,54,52,47],[38,45,50,54,57,52,54,45],[43,50,55,59,62,64,59,50]][index];
  for(let side=0;side<2;side++){
    const out=buffer.getChannelData(side);
    for(let k=0;k<96;k++){
      const at=Math.floor((k*.375+side*.013)*rate);
      const f=440*2**((notes[k%8]+[0,5,0,7][(k>>3)%4]-69)/12);
      const gain=(k%2===side?.17:.105)*(1+.12*Math.sin(k*2));
      for(let n=0;n<rate*1.7&&at+n<out.length;n++){
        const t=n/rate,a=t*Math.PI*2*f;
        out[at+n]+=gain*Math.min(1,t*150)*Math.exp(-3.5*t)*(Math.sin(a)+.31*Math.sin(2.002*a)+.09*Math.sin(3*a))*Math.min(1,(out.length-at-n)/1400);
      }
    }
  }
  return buffer;
}
class Transport{
  index=0;pos=0;rate=1;volume=.53;meters=[0,0];samples=new Float32Array(1024);
  get time(){return this.pos+(this.node?(this.ctx.currentTime-this.start)*this.rate:0)}
  get progress(){return Math.min(1,this.time/(this.buffer?.duration||36))}
  connect(){
    if(this.ctx)return;
    const a=this.ctx=new AudioContext(),gain=this.gain=a.createGain();
    gain.gain.value=this.volume;gain.connect(a.destination);
    const split=a.createChannelSplitter(2);gain.connect(split);
    this.analysers=this.meters.map((_,i)=>{const m=a.createAnalyser();m.fftSize=1024;split.connect(m,i);return m});
  }
  read(){
    this.analysers?.forEach((m,i)=>{
      m.getFloatTimeDomainData(this.samples);
      let sum=0;for(const x of this.samples)sum+=x*x;
      const rms=Math.sqrt(sum/this.samples.length);
      this.meters[i]+=(unit((20*Math.log10(rms+.00001)+47)/31)-this.meters[i])*.32;
    });
  }
  async play(){
    if(this.node){this.stop();return}
    this.connect();
    const request=this.pending=new AbortController(),ctx=this.ctx,box=boxes[this.index];
    await ctx.resume();
    if(this.pending!==request)return;
    if(!this.buffer){
      let buf;
      if(box.kind!=='study'){
        const r=await fetch(clearedFile(box),{signal:request.signal});
        if(!r.ok)throw Error('Tape unavailable');
        buf=await ctx.decodeAudioData(await r.arrayBuffer());
      }else buf=study(ctx,this.index);
      if(this.pending!==request)return;
      this.buffer=buf;
    }
    if(this.pos>=this.buffer.duration)this.pos=0;
    const node=this.node=ctx.createBufferSource();
    node.buffer=this.buffer;node.playbackRate.value=this.rate;
    node.connect(this.gain);this.start=ctx.currentTime;
    node.onended=()=>{if(this.node===node){this.node=null;this.pos=this.buffer.duration}};
    node.start(0,this.pos);
  }
  stop(){
    this.pending?.abort();this.pending=null;this.pos=this.time;
    if(this.node){this.node.stop();this.node.disconnect();this.node=null}
  }
  load(i){this.stop();this.index=i;this.pos=0;this.buffer=null}
  seek(n){const playing=this.node;this.stop();this.pos=Math.max(0,Math.min((this.buffer?.duration||36)-.1,this.pos+n));if(playing)this.play()}
  level(n){this.volume=unit(n);if(this.gain)this.gain.gain.setTargetAtTime(this.volume,this.ctx.currentTime,.018)}
  close(){this.stop();if(this.ctx&&this.ctx.state!=="closed")this.ctx.close();this.analysers=null;this.ctx=null}
}
