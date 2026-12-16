class Transport{
  index=0;pos=0;rate=1;volume=.53;meters=[0,0];samples=new Float32Array(1024);
  get duration(){return Number.isFinite(this.media?.duration)?this.media.duration:0}
  get time(){
    if(this.state==='playing')return this.media.currentTime;
    if(!this.motor)return this.pos;
    return Math.max(0,Math.min(this.duration,this.pos+(this.ctx.currentTime-this.start)*this.rate));
  }
  get progress(){return this.duration?unit(this.time/this.duration):0}
  connect(){
    if(this.ctx)return;
    const a=this.ctx=new AudioContext(),gain=this.gain=a.createGain();
    gain.gain.value=this.volume;gain.connect(a.destination);
    // A single streaming decoder follows the deck even when the camera backs out.
    const media=this.media=new Audio();
    media.preload='none';
    this.source=a.createMediaElementSource(media);
    this.source.connect(gain);
    media.onended=()=>{
      if(this.state!=='playing')return;
      this.pos=this.duration;this.state='stopped';this.strike();this.until=performance.now()+400;
    };
    media.onerror=()=>{if(media.src&&!this.closed){this.halt();this.error?.()}};
    const split=a.createChannelSplitter(2);gain.connect(split);
    this.analysers=this.meters.map((_,i)=>{const m=a.createAnalyser();m.fftSize=1024;split.connect(m,i);return m});
  }
  read(){
    if(this.motor){
      this.motor.osc.frequency.setTargetAtTime(163+78*(this.rate<0?this.progress:1-this.progress),this.ctx.currentTime,.09);
      if(this.time<=0&&this.rate<0||this.time>=this.duration&&this.rate>0){
        this.halt();this.state='stopped';this.strike();
      }
    }
    this.analysers?.forEach((m,i)=>{
      m.getFloatTimeDomainData(this.samples);
      let sum=0;for(const x of this.samples)sum+=x*x;
      const rms=Math.sqrt(sum/this.samples.length);
      this.meters[i]+=(unit((20*Math.log10(rms+.00001)+45)/40)-this.meters[i])*.32;
    });
  }
  state='stopped';until=0;
  get moving(){return this.loading||this.state==="playing"||this.motor||performance.now()<this.until||this.meters.some(x=>x>.003)}
  // Short band-limited impacts, with a second latch strike for the transport.
  strike(delay=0,strength=.12){
    const c=this.ctx,t=c.currentTime+delay;
    if(!this.noise){
      this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
      const v=this.noise.getChannelData(0);
      for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1;
    }
    const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    src.buffer=this.noise;f.type='bandpass';f.frequency.value=delay?530:1780;f.Q.value=1.6;
    g.gain.setValueAtTime(strength,t);g.gain.exponentialRampToValueAtTime(.0001,t+.075);
    src.connect(f).connect(g).connect(c.destination);src.start(t,Math.random()*.5);src.stop(t+.08);
  }
  // Brief friction from the same noise buffer as the transport, shaped
  // into a soft scrape and a shorter fold. Independent of the muted tape.
  rustle(delay,duration){
    const c=this.ctx,t=c.currentTime+delay;
    const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    src.buffer=this.noise;f.type='bandpass';f.Q.value=.72;
    f.frequency.setValueAtTime(760,t);f.frequency.linearRampToValueAtTime(2130,t+duration);
    g.gain.setValueCurveAtTime(new Float32Array([0,.016,.01,.022,.013,.006,0]),t,duration);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t,Math.random()*.4,duration);
  }
  halt(){
    this.pending?.abort();this.pending=null;
    this.pos=this.time;
    this.media?.pause();
    if(this.motor){
      const {osc,gain}=this.motor,t=this.ctx.currentTime;
      osc.frequency.setTargetAtTime(55,t,.045);gain.gain.setTargetAtTime(0,t,.035);osc.stop(t+.2);
      this.motor=null;
    }
    this.rate=1;this.state='paused';this.until=performance.now()+350;
  }
  select(i){
    const url=clearedFile(boxes[i]).href;
    if(this.media.src===url)return;
    this.media.src=url;
    this.media.load();
  }
  async command(key){
    if(this.loading){this.loading.next=key;this.strike();return}
    this.connect();
    const ctx=this.ctx,media=this.media;
    ctx.resume();this.halt();this.strike();
    if(key==='paused')return;
    this.strike(.053,.28);
    if(key==='stopped'){
      this.pos=0;if(this.duration)media.currentTime=0;
      this.state=key;this.pressed=performance.now()+175;return;
    }
    const request=this.pending=new AbortController();
    try{
      this.select(this.index);
      if(key==='playing'){
        if(this.duration&&this.pos>=this.duration)this.pos=0;
        if(this.duration||this.pos)media.currentTime=this.pos;
        this.gain.gain.cancelScheduledValues(ctx.currentTime);
        this.gain.gain.setValueAtTime(this.volume,ctx.currentTime);
        this.state=key;
        await media.play();
      }else{
        if(!this.duration)await new Promise((resolve,reject)=>{
          const signal=request.signal;
          media.addEventListener('loadedmetadata',resolve,{once:true,signal});
          signal.addEventListener('abort',reject,{once:true});
        });
        if(request!==this.pending)return;
        this.start=ctx.currentTime;this.state=key;
        this.rate=key==='rewind'?-5:5;
        const osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type='triangle';osc.frequency.value=72;gain.gain.value=0;
        gain.gain.setTargetAtTime(.016,this.start,.045);
        osc.connect(gain).connect(ctx.destination);osc.start();this.motor={osc,gain};
      }
    }catch(e){if(request===this.pending){this.halt();this.error?.()}}
  }
  load(i,reduced){
    if(this.loading){this.loading.queue=i;return}
    if(i===this.index)return this.command('playing');
    // Capture the outgoing pack before replacing the stream changes duration.
    const progress=this.progress,duration=this.duration;
    const coast=this.motor?Math.sign(this.rate)*1.1:this.state==='playing'?.37:0;
    this.connect();this.ctx.resume();this.halt();this.strike();
    const ms=reduced?0:10200;
    this.loading={from:this.index,to:i,start:performance.now(),ms,progress,duration,coast};
    if(ms){
      for(const [start,span] of [[.035,.465],[.5,.395]]){
        for(const phase of [0,.21,.695,.925])
          this.rustle((start+span*phase)*ms/1000,span*.072*ms/1000);
        for(const phase of [.205,.79])this.strike((start+span*phase)*ms/1000,.045);
      }
      for(const time of [.185,.755,.786,.931,.99])this.strike(time*ms/1000,.09);
    }
    const pack=Math.sqrt(65**2+(150**2-65**2)*progress);
    this.loading.hub=this.hub||0;
    this.hub=(this.loading.hub+(65-pack)*1.34*(duration||36)/36-coast)%(2*Math.PI);
    // Start the selected stream in the initiating gesture for Safari.
    // Keep the leader silent, then cue the first sample after threading.
    this.gain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.gain.gain.setValueAtTime(0,this.ctx.currentTime);
    try{
      this.select(i);
      this.media.play().catch(()=>{}); // command() retries and reports playback failures
    }catch(e){this.loading=null;this.error?.();return}
    this.timer=setTimeout(()=>{
      this.media.pause();this.index=i;this.pos=0;
      const queue=this.loading.queue,next=this.loading.next||'playing';
      this.loading=null;
      if(queue!=null&&queue!==i)return this.load(queue,reduced);
      this.command(next).catch(()=>this.error?.());
    },ms);
  }
  level(n){this.volume=unit(n);if(this.gain&&!this.loading)this.gain.gain.setTargetAtTime(this.volume,this.ctx.currentTime,.018)}
  close(){
    if(this.closed)return;
    this.closed=true;clearTimeout(this.timer);this.halt();
    if(this.media){this.media.removeAttribute('src');this.media.load();this.source.disconnect()}
    if(this.ctx&&this.ctx.state!=="closed")this.ctx.close();
  }
}
