/* ---------- audio ---------- */
/* 混音：每個聲音先進 BUS 裡自己那一路，再到 master（總音量）。save.vol 是設定頁的數值，1 是原本的音量。
   voice 座艙與塔台語音、warn 警告聲、music 配樂、fx 音效、amb 風聲引擎和鈴聲。新聲音要接到對的那一路，不要直接接 master；
   只有開場動畫的 mp3 例外（已經混成一軌，只跟總音量）。 */
const BUS={},gainOf=v=>v<1?v*v:v;let mixEnd=0;
function setMix(){if(!ac)return;const n=ac.currentTime;master.gain.setTargetAtTime(save.mute?0:.85*gainOf(save.vol.all),n,.02);for(const k in BUS)BUS[k].gain.setTargetAtTime(gainOf(save.vol[k]),n,.02)}
let ac=null,master,wind,windG,boom,boomG,musG,hiss,duck=0;const clips={};
function audio(){if(ac){ac.resume?.();return}try{ac=new(window.AudioContext||webkitAudioContext)();master=ac.createGain();master.gain.value=save.mute?0:.85*gainOf(save.vol.all);const cp2=ac.createDynamicsCompressor();master.connect(cp2);cp2.connect(ac.destination);for(const k in save.vol)if(k!=='all'){const g=BUS[k]=ac.createGain();g.gain.value=gainOf(save.vol[k]);g.connect(master)}
 space();const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;hiss=b;
 const mk=(type,f,q0)=>{const s=ac.createBufferSource();s.buffer=wide;s.loop=true;const q=ac.createBiquadFilter();q.type=type;q.frequency.value=f;q.Q.value=q0;const g=ac.createGain();g.gain.value=0;s.connect(q);q.connect(g);g.connect(BUS.amb);s.start();return[q,g]};
 [wind,windG]=mk('bandpass',500,.6);[boom,boomG]=mk('lowpass',160,1);musG=ac.createGain();musG.gain.value=.5;musG.connect(BUS.music);
 for(const k in VOICE){const s=atob(VOICE[k]),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);ac.decodeAudioData(u.buffer,q=>clips[k]=wornTape(q),()=>{})}}catch(e){ac=null}}
function tone(f,t=0,d=.5,v=.12,type='sine',out=BUS.fx,f2){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),n=Math.max(ac.currentTime,ac.currentTime+t);o.type=type;o.frequency.setValueAtTime(f,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+d);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.006);g.gain.exponentialRampToValueAtTime(.0004,n+d);o.connect(g);g.connect(out);o.start(n);o.stop(n+d+.05)}
const thud=(v,s={in:BUS.fx,t:0})=>{tone(90,s.t,.6,.6*v,'sine',s.in,30);tone(52,s.t+.03,.9,.5*v,'triangle',s.in,28)};
// p 是手機震動（毫秒），k 是手把震動 [重馬達, 輕馬達, 秒數]
const buzz=(p,k)=>{try{navigator.vibrate?.(p)}catch(e){}if(k)padKick(...k)};
// Cockpit voice: one channel, more urgent calls cut off less urgent ones. The radio has a channel of its own.
const RANK={pullup:9,altitude:8,warning:7,lock:6,caution:6,out:4,low:4,bingo:5,counter:3},again={},log=[];let vNow=null,vEnd=0,vRank=0,vt=0;
// 把語音變成品質很差的老錄音，解碼後做一次。rate：取樣率、bits：μ-law 位元數、lo／hi：頻寬、drive：過載、wow：轉速不穩。音量維持原本大小。
const WORN={rate:11000,bits:6,lo:360,hi:3600,drive:1.7,wow:.002};
function wornTape(b,o=WORN){const r=b.sampleRate,d=b.getChannelData(0),n=d.length,x=new Float32Array(n);let e0=0,e1=0,pk=1e-6;for(const v of d){e0+=v*v;pk=Math.max(pk,Math.abs(v))}
 const bq=(type,f)=>{const w=2*Math.PI*f/r,c=Math.cos(w),a=Math.sin(w)/1.414,k=type==='lo'?(1-c)/2:(1+c)/2,b1=type==='lo'?1-c:-1-c,a0=1+a;let p=0,q=0,s=0,t=0;return v=>{const y=(k*v+b1*p+k*q+2*c*s-(1-a)*t)/a0;q=p;p=v;t=s;s=y;return y}};
 const h1=bq('hi',o.lo),h2=bq('hi',o.lo*.7),l1=bq('lo',o.hi*1.25),l2=bq('lo',o.hi),l3=bq('lo',o.hi*1.3),Q=2**(o.bits-1),mu=60,L=Math.log(1+mu);let ph=1,hold=0;
 for(let i=0;i<n;i++){const t=i/r,j=Math.max(0,Math.min(n-2,i+r*o.wow*(Math.sin(t*41)*.35+Math.sin(t*15+1)))),f=j|0;let v=(d[f]+(d[f+1]-d[f])*(j-f))/pk;v=Math.tanh(l1(h2(h1(v)))*o.drive);
  if((ph+=o.rate/r)>=1){ph-=1;const m=Math.log(1+mu*Math.abs(v))/L;hold=Math.sign(v)*(Math.exp(Math.round(m*Q)/Q*L)-1)/mu}x[i]=l3(l2(hold))}
 for(const v of x)e1+=v*v;const g=Math.sqrt(e0/(e1+1e-9));for(let i=0;i<n;i++)d[i]=Math.max(-1,Math.min(1,x[i]*g));return b}
// 靜電：沙沙底噪加上零星爆裂聲，跟著每一句語音和每一聲蜂鳴一起開始、一起結束。FIZZ 是整體強度。
const FIZZ=.05;let fizzBuf=null;
function makeFizz(c){const r=c.sampleRate,b=c.createBuffer(1,r*3,r),d=b.getChannelData(0);let a=.8,w=0,lp=0,hp=0;for(let i=0;i<d.length;i++){if(i%600===0)a=.55+Math.random()*.6;if(Math.random()<22/r)w=(Math.random()<.5?-1:1)*(1.5+Math.random()*3);const x=(Math.random()-.5)*a+w;w*=.965;lp+=(x-lp)*.5;hp+=(lp-hp)*.09;d[i]=lp-hp}return b}
function fizz(vol,out,dur,t=0){const s=ac.createBufferSource(),g=ac.createGain();fizzBuf||=makeFizz(ac);s.buffer=fizzBuf;s.loop=true;g.gain.value=vol*FIZZ;s.connect(g);g.connect(out);s.start(ac.currentTime+t,Math.random()*2);if(dur)s.stop(ac.currentTime+t+dur);return s}
function play(k,vol,out=BUS.voice){if(!ac||!clips[k])return null;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=clips[k];g.gain.value=vol;s.connect(g);g.connect(out);const z=fizz(vol,out,clips[k].duration+.05);s.onended=()=>{try{z.stop()}catch(e){}};s.start();return s}
function say(k,every=2.6){const now=time,r=RANK[k];if(now<(again[k]||0)||now<vEnd&&r<=vRank)return;again[k]=now+every;log.push([+now.toFixed(1),k]);const at=k==='lock'?threat():null;mark('say',k,at);const len=clips[k]?.duration||1;try{vNow?.stop()}catch(e){}vNow=play(k,1.25,from('voice',at).in);vEnd=now+len+.12;vRank=r;duck=1}
const hush=()=>{callouts.length=0;vEnd=0;vRank=0;for(const k in again)delete again[k]};
let radT;function radio(k,text /* bi() 的 HTML */){if(k)play(k,.8);if(isT())return;const e=$('radio');e.innerHTML=text;e.hidden=false;clearTimeout(radT);radT=setTimeout(()=>e.hidden=true,4200)}
/* F-16 style tones, synthesised here (no recordings). Search and launch keep the published pitch and timing;
   lock and master caution are our own.
   radar:   new ground radar. 500 Hz chopped 25 ms on / 25 ms off for 0.4 s, 0.4 s quiet, twice.
   lock:    1250 Hz chopped 30/30 ms for 0.24 s, just before the voice says "Lock, lock".
   track:   the same chirp, softer, every 0.7 s for as long as the lock holds.
   launch:  1000 Hz, 100 ms on / 100 ms off for 2 s, again every 15 s while it flies.
   caution: master caution, three 800 Hz beeps.
   radar, lock and track come from the radar's bearing, launch from the missile's (see space.js); caution stays centred.
   Low speed warning: one steady 250 Hz horn; any voice message silences it while it speaks. */
// 耳機的失真和頻寬，每個方向各一條：lock 雷達、sam 飛彈、voice 語音（不經過失真）、mid 置中
const WCH={};function phones(k){if(!ac)return{};if(WCH[k])return WCH[k];const c=WCH[k]={src:null,az:0},bus=k==='voice'?BUS.voice:BUS.warn;let out=bus;if(k!=='mid'){c.ear=ear(bus,.6,1000);out=c.ear.in}c.fz=out;
 if(k==='voice'){c.in=out;return c}const lo=ac.createBiquadFilter(),hi=ac.createBiquadFilter(),sh=ac.createWaveShaper(),v=new Float32Array(257);for(let i=0;i<257;i++)v[i]=Math.tanh((i/128-1)*2.2)*.5;sh.curve=v;lo.type='highpass';lo.frequency.value=380;hi.type='lowpass';hi.frequency.value=3200;hi.Q.value=1.4;sh.connect(lo);lo.connect(hi);hi.connect(out);c.in=sh;return c}
function chop(f,on,off,dur,t=0,v=.13,c=phones('mid')){if(!ac)return;const g=ac.createGain(),n=ac.currentTime+t;g.gain.setValueAtTime(0,n);for(let x=0;x<dur-1e-6;x+=on+off){g.gain.setTargetAtTime(v,n+x,.0012);g.gain.setTargetAtTime(0,n+x+on,.0012)}g.connect(c.in);fizz(1.2,c.fz,dur+.04,t);for(const[m,type,a]of[[1,'square',.7],[2.01,'sawtooth',.22]]){const o=ac.createOscillator(),q=ac.createGain();o.type=type;o.frequency.value=f*m;q.gain.value=a;o.connect(q);q.connect(g);o.start(n);o.stop(n+dur+.05)}}
const RWR={radar(c){chop(500,.025,.025,.4,0,.13,c);chop(500,.025,.025,.4,.8,.13,c)},lock(c){chop(1250,.03,.03,.24,0,.13,c)},track(c){chop(1250,.03,.03,.24,0,.085,c)},launch(c){chop(1000,.1,.1,2,0,.13,c)},caution(c){chop(800,.11,.07,.54,0,.13,c)}};
// r 是剛發射的飛彈；不給就用離得最近、正在追玩家的那枚
let toneEnd=0;function rwrTone(k,r){if(k==='launch'){if(film.t<toneEnd)return;toneEnd=film.t+2}const at=k==='caution'?null:k==='launch'?r||samNow():threat();mark('tone',k,at);if(ac)ring(k,at)}
let horn=null,hornG=null;function lowSpeedHorn(on){if(!ac)return;if(!horn){if(!on)return;horn=ac.createOscillator();horn.type='square';horn.frequency.value=250;const q=ac.createBiquadFilter();q.type='lowpass';q.frequency.value=1400;hornG=ac.createGain();hornG.gain.value=0;fizz(8,hornG);horn.connect(q);q.connect(hornG);hornG.connect(BUS.warn);horn.start()}hornG.gain.setTargetAtTime(on?.13:0,ac.currentTime,.008)}
/* Carol of the Bells ostinato (Leontovych, 1916) as a driving synth line, scheduled a little ahead */
const mu={n:0,next:0};
function music(){if(!ac||!save.vol.music||st==='pause'&&ac.currentTime>mixEnd)return;const q=60/178,now=ac.currentTime;if(mu.next<now)mu.next=now+.05;const hot=(isA()?got()>(isW()?3:7):P.z<-LEVELS[lv].len+900)||missiles()>0;
 while(mu.next<now+.25){const at=mu.next-now,bar=mu.n%32,bass=[43,43,41,41,39,39,38,38][(bar>>1)%8],hz=m=>440*Math.pow(2,(m-69)/12),t2=(n,b,d,v,y)=>tone(hz(n),at+b*q,d,v,y,musG);
  if(bar%4===0||1)[[70,0],[69,1],[70,1.5],[67,2]].forEach(([n,b])=>{t2(n,b,.22,.1,'triangle');if(bar>7)t2(n+12,b,.16,.05,'square');if(bar>15)t2(n+[-3,-2,-3,-4][b*2%4|0],b,.2,.05,'triangle')});
  for(let i=0;i<6;i++)t2(bass-(i%2?0:12),i/2,.15,hot?.13:.085,'sawtooth');
  tone(110,at,.2,.42,'sine',musG,38);if(hot||bar>15)tone(110,at+1.5*q,.18,.3,'sine',musG,40);for(const b of hot?[0,.5,1,1.5,2,2.5]:[1,2])tone(6800+b*300,at+b*q,.035,.035,'square',musG);
  mu.n++;mu.next+=q*3}}
