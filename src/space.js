/* ================= 立體聲 =================
   ear() 是一個會轉的發聲點：HRTF（戴耳機時分得出前後左右）加一點左右音量差（喇叭也聽得出來），在背後時高音變悶。
   兩種用法，座標不同：
   座艙警告 phones('lock'／'sam')：只看方位，和警告器、威脅清單一樣以航向為準，不受側傾影響。鎖定從那座雷達、發射從那枚飛彈的方向響，響的時候會跟著轉。
   場景音效 spot(位置)：以鏡頭為準的三維方向，越遠越小聲、越悶、越晚到，並送一點到峽谷回音 echo。
   每格由 draw() 呼叫 soundscape()。新的場景音效用 spot()，不要自己建 panner。 */
let echoIn=null,wide=null;const EAR=new T.Vector3(),EQ=new T.Quaternion(),spots={n:0};
const par=(p,v,hard,t)=>{const n=t??ac.currentTime;if(hard){if(t===undefined)p.cancelScheduledValues(n);p.setValueAtTime(v,n)}else p.setTargetAtTime(v,n,.03)};
function ear(out,side=.35,fq=1500){const tr=ac.createGain(),sh=ac.createBiquadFilter(),p=ac.createPanner(),s=ac.createStereoPanner?.();sh.type='highshelf';sh.frequency.value=fq;p.panningModel=spots.n>7?'equalpower':'HRTF';p.rolloffFactor=0;tr.connect(sh);sh.connect(p);if(s){p.connect(s);s.connect(out)}else p.connect(out);
 // tr 補回 HRTF 在前後方較小聲的部分，各方向的響度才會一致
 // x 右、y 上、z 後（和鏡頭座標相同）；hard 立刻到位，t 是預約的時間
 const aim=(x,y,z,hard,t)=>{const d=Math.hypot(x,y,z)||1;x/=d;y/=d;z/=d;if(p.positionX){par(p.positionX,x,hard,t);par(p.positionY,y,hard,t);par(p.positionZ,z,hard,t)}else p.setPosition(x,y,z);if(s)par(s.pan,x*side,hard,t);par(sh.gain,-11*Math.max(0,z),hard,t);par(tr.gain,1.1+.6*(1-Math.abs(x))+.3*Math.max(0,z),hard,t)};aim(0,0,-1,true);
 return{in:tr,aim,off(){tr.disconnect();sh.disconnect();p.disconnect();s?.disconnect()}}}
/* ---------- 座艙警告的方向 ---------- */
const xz=a=>a.p||a,PX=a=>{const q=xz(a);return Array.isArray(q)?[q[0],q[2]]:[q.x,q.z]};
const bearing=a=>{const[x,z]=PX(a);return Math.atan2(x-P.x,-(z-P.z))-Math.atan2(V.x,-V.z)};
// 正在搜尋或鎖定玩家的那座雷達；潛行關卡的高度警告沒有來源，放在中間
function threat(){const top=l=>l.reduce((a,s)=>s.track>(a?a.track:0)?s:a,null);if(isT())return ahead();if(isW())return top(SW.s.filter(s=>s.on&&!s.dead&&s.at==='P'))?.p;if(isA())return top(AR.s)?.p;return isS()||!sites.length?null:ahead()}
const samNow=()=>rockets.reduce((a,r)=>r.on&&!r.lure&&!r.at&&(!a||r.p.distanceToSquared(P)<a.p.distanceToSquared(P))?r:a,null);
function steer(c,hard){if(!c.src)return;const r=c.src;if(!r.m||r.on||st==='replay'&&r.m.visible)c.az=bearing(r);c.ear.aim(Math.sin(c.az||0),0,-Math.cos(c.az||0),hard)}   // 飛彈消失後停在最後的方向
const from=(k,a)=>{if(!ac)return{};if(!a)return k==='voice'?{in:BUS.voice}:phones('mid');const c=phones(k);c.src=a;steer(c,true);return c};
const ring=(k,a)=>RWR[k](from(k==='launch'?'sam':'lock',a));
/* ---------- 場景音效 ---------- */
const toEar=(p,o)=>o.copy(p).sub(cam.position).applyQuaternion(EQ.copy(cam.quaternion).invert());
const airLp=d=>clamp(15000*Math.exp(-d/800),650,15000);
function valley(){const r=ac.sampleRate,n=Math.floor(r*1.9),b=ac.createBuffer(2,n,r);for(let c=0;c<2;c++){const d=b.getChannelData(c);let lp=0;for(let i=0;i<n;i++){const t=i/r;lp+=((Math.random()*2-1)-lp)*(.5*Math.exp(-t*2)+.06);d[i]=t<.05?0:lp*Math.exp(-t*3.1)}
  for(const[t,a]of c?[[.13,.9],[.36,.55],[.71,.3]]:[[.19,.9],[.31,.6],[.63,.35]]){const j=Math.floor(t*r);for(let i=0;i<r*.03;i++)d[j+i]+=(Math.random()*2-1)*a*Math.exp(-i/r*130)}}return b}
function space(){const r=ac.sampleRate;wide=ac.createBuffer(2,r*3,r);for(let c=0;c<2;c++){const d=wide.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const v=ac.createConvolver(),g=ac.createGain();v.buffer=valley();g.gain.value=.8;v.connect(g);g.connect(BUS.fx);echoIn=v}
// 一次性的音效：near 是音量減半的距離，min 是最小音量。傳回 {in 接進來的點, t 傳到耳朵的延遲}
function spot(p,{near=500,min=.12,dur=2.2,echo=.3,out=BUS.fx}={}){if(!ac)return{in:out,t:0};toEar(p,EAR);const d=EAR.length(),g=ac.createGain(),lp=ac.createBiquadFilter(),e=ear(out),w=ac.createGain(),t=Math.min(.9,d/1100);g.gain.value=Math.max(min,near/(near+d));lp.type='lowpass';lp.frequency.value=airLp(d);w.gain.value=echo;g.connect(lp);lp.connect(e.in);lp.connect(w);w.connect(echoIn);e.aim(EAR.x,EAR.y,EAR.z,true);
 spots.n++;setTimeout(()=>{spots.n--;g.disconnect();lp.disconnect();w.disconnect();e.off()},(dur+t)*1000+300);return{in:g,t}}
// 一陣噪音：從 f 掃到 f2
function burst(s,f,f2,d,v,q=.7,type='lowpass',t=0){if(!ac)return;const n=ac.currentTime+s.t+t,b=ac.createBufferSource(),l=ac.createBiquadFilter(),g=ac.createGain();b.buffer=hiss;b.loop=true;l.type=type;l.Q.value=q;l.frequency.setValueAtTime(f,n);l.frequency.exponentialRampToValueAtTime(f2,n+d);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.008);g.gain.exponentialRampToValueAtTime(.0004,n+d);b.connect(l);l.connect(g);g.connect(s.in);b.start(n,Math.random());b.stop(n+d+.05)}
// 爆炸：低頻衝擊、碎裂聲、隆隆的尾音
function blast(p,v=1,o){if(!ac)return;const s=spot(p,{near:900,echo:.45,...o});thud(v,s);burst(s,5200,260,.32,.75*v);burst(s,900,90,1.5,.6*v,.6,'lowpass',.05)}
const chime=p=>{const s=spot(p,{near:900,min:.7,echo:.35});[0,4,7,12,16].forEach((n,i)=>tone(784*Math.pow(2,n/12),s.t*.3+i*.06,.6,.16,'sine',s.in))};
/* ---------- 持續的聲音：飛彈尾焰與呼嘯（含都卜勒）、兩側山壁的風聲、聖誕老人的鈴鐺 ---------- */
const VO=[];let walls=null,bellEar=null;
function mkVo(){const s=ac.createBufferSource(),lp=ac.createBiquadFilter(),g=ac.createGain(),e=ear(BUS.fx),f=(type,fq,q)=>{const b=ac.createBiquadFilter(),a=ac.createGain();b.type=type;b.frequency.value=fq;b.Q.value=q;a.gain.value=0;s.connect(b);b.connect(a);a.connect(lp);return a};s.buffer=hiss;s.loop=true;lp.type='lowpass';g.gain.value=0;const o={s,lp,g,e,roar:f('bandpass',750,.5),low:f('lowpass',210,.8),wh:f('bandpass',2500,5),m:null,d:0,vr:0};lp.connect(g);g.connect(e.in);s.start(0,Math.random()*1.5);return o}
function stepVo(on,dt){const seen=on?[...rockets,...harms].filter(r=>st==='replay'?r.m.visible:r.on).map(r=>({r,d:r.p.distanceTo(cam.position)})).sort((a,b)=>a.d-b.d).slice(0,3):[];if(!VO.length){if(!seen.length)return;for(let i=0;i<3;i++)VO.push(mkVo())}const n=ac.currentTime;
 for(const o of VO)if(o.m&&!seen.some(q=>q.r===o.m)){o.m=null;o.g.gain.setTargetAtTime(0,n,.05)}
 for(const{r,d}of seen){let o=VO.find(o=>o.m===r);const fresh=!o;if(fresh){o=VO.find(o=>!o.m);o.m=r;o.vr=0;o.d=d}
  if(dt>0){const v=clamp((d-o.d)/dt,-500,500);o.vr+=(v-o.vr)*Math.min(1,dt*9)}o.d=d;toEar(r.p,EAR);o.e.aim(EAR.x,EAR.y,EAR.z,fresh);
  const hot=harms.includes(r)?r.t<3:isA()||isT()?r.hot!==false:r.t<4.5,q=(a,v,k=.06)=>a.setTargetAtTime(v,n,k);q(o.s.playbackRate,clamp(340/(340+o.vr*.8),.55,1.9));q(o.lp.frequency,airLp(d*.7));q(o.roar.gain,hot?1:.22);q(o.low.gain,hot?1.5:.2);q(o.wh.gain,hot?.35:1.1);q(o.g.gain,Math.min(1.1,150/(90+d)))}}
function stepWalls(on,k){if(!walls){if(!on)return;walls=[-1,1].map(x=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),e=ear(BUS.amb,.6);s.buffer=hiss;s.loop=true;b.type='bandpass';b.frequency.value=900;b.Q.value=.7;g.gain.value=0;s.connect(b);b.connect(g);g.connect(e.in);e.aim(x,0,-.35,true);s.start(0,x+1);return{x,g,b}})}
 const n=ac.currentTime,l=Math.hypot(V.x,V.z)||1;for(const w of walls){let c=0;if(on)for(const d of[80,45,22])if(ground(P.x-V.z/l*d*w.x,P.z+V.x/l*d*w.x)>P.y-6)c=1-d/110;w.g.gain.setTargetAtTime(c*c*k*k*.42,n,.09);w.b.frequency.setTargetAtTime(600+c*1100,n,.1)}}
// 鈴鐺：自己的雪橇在左右輪流響，護航關卡從聖誕老人的位置傳來
function bells(){const f=[4100,5350,6720];if(!bellEar){bellEar=[ear(BUS.amb,0),ear(BUS.amb,0),ear(BUS.amb)];bellEar[0].aim(-.7,0,-1,true);bellEar[1].aim(.7,0,-1,true)}
 if(!isW())return f.forEach((q,i)=>tone(q*(1+Math.random()*.02),0,.1,.015,'sine',bellEar[(i+(bells.n^=1))%2].in));if(SW.over)return;const d=toEar(SA.p,EAR).length();bellEar[2].aim(EAR.x,EAR.y,EAR.z);for(const q of f)tone(q*(1+Math.random()*.02),0,.12,.034*Math.min(1,260/(120+d)),'sine',bellEar[2].in)}
bells.n=0;
function soundscape(on,dt,k){for(const c of['lock','sam','voice'])if(WCH[c]&&on)steer(WCH[c]);stepVo(on,dt);stepWalls(on,k)}
