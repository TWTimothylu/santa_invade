/* ---------- state ---------- */
const P=new T.Vector3(),V=new T.Vector3(),q0=new T.Quaternion(),W=new T.Vector3(),Va=new T.Vector3(),F=new T.Vector3(),Up=new T.Vector3(),Rt=new T.Vector3(),A=new T.Vector3(),X=new T.Vector3(),Y3=new T.Vector3(),UP=new T.Vector3(0,1,0);
let st='home',prev='fly',time=0,sp=150,aoa=0,beta=0,nz=1,phi=0,gam=0,gref=null,p0=0,thr=.5,n1=.5,fuel=1,boosting=false,brake=0,fp=false,shake=0,gmax=1,gLoad=0,ra=50,auto=true,camSnap=true,endT=0,spin=0;
let bot=false,T1=0,left=0,flares=6,cool=0,seen=0,expo=0,crashes=0,hurt=0,chk=0,dropped=false,egress=0,said={},warn='',warnT=0,tHit=9,obHit=false,ccip=null,tgt=null,shots=0,stateT=0;
const missiles=()=>rockets.reduce((n,r)=>n+(r.on?1:0),0);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const axes=()=>{F.set(0,0,-1).applyQuaternion(q0);Up.set(0,1,0).applyQuaternion(q0);Rt.set(1,0,0).applyQuaternion(q0)};
function place(z,s=150){const ar=isA();if(ar){AR.i=0;P.set(NET.loop[0][0],0,NET.loop[0][1])}const g=ar?arenaAt(1,{}):guide(z);P.set(g.x,g.y,ar?g.z:z);const n=ar?arenaAt(90,{}):guide(z-60);F.set(n.x-g.x,n.y-g.y,n.z-g.z).normalize();q0.setFromEuler(E.set(Math.asin(F.y),-Math.atan2(F.x,-F.z),0,'YXZ'));V.copy(F).multiplyScalar(s);E.order='XYZ';sp=s;aoa=.02;n1=thr=.5;gate=abT=abk=0;slam=null;nz=1;gLoad=0;gref=null;brake=0;boosting=false;tHit=9;warn='';warnT=0;expo=0;cool=0;hurt=0;spin=0;camSnap=true;for(const r of rockets){r.on=false;r.m.visible=false}for(const g of gifts){g.on=false;g.m.visible=false}stars3.length=0;replay=null;trail.length=0;hush();axes();zero=null;if(isW())weaselPlace()}
function start(quiet){film.f=[];film.ev=[];film.t=film.next=0;for(const h of houses){h.hit=0;h.miss=null;h.tried=0;h.beam.visible=true}T1=0;left=LEVELS[lv].par;fuel=1;flares=6;seen=0;crashes=0;callouts.length=0;painted=false;lastLaunch=0;toneEnd=0;slow2=false;chk=0;dropped=false;egress=0;said={};gmax=1;shots=0;auto=false;if(isW())weaselStart();else if(isA())arenaStart();place(-60);show('fly');if(isT())return schoolStart();if(!quiet)isW()?radio('w_go',bi('rWeasel')):isA()?radio('r_surv',bi('rSurv')):radio('r_go',bi(isS()?'rDark':'rGo'))}
function respawn(){const keepD=dropped;place(-Math.max(60,chk),150);dropped=keepD;show('fly');}

/* ---------- input: tilt, touch stick, mouse drag, keyboard, gamepad ---------- */
const inp={x:0,y:0},key={};let gyro=false,zero=null,last=null,drag=null;
function onTilt(e){if(!save.tilt||e.beta==null||e.gamma==null)return;const b=e.beta*D2,g=e.gamma*D2,a=(((screen.orientation?.angle??window.orientation)||0)+(side?90:0))*D2;
 const ux=-Math.cos(b)*Math.sin(g),uy=Math.sin(b),uz=Math.cos(b)*Math.cos(g),sx=ux*Math.cos(a)-uy*Math.sin(a),sy=ux*Math.sin(a)+uy*Math.cos(a);
 last={roll:Math.asin(clamp(-sx,-1,1))/D2,pitch:Math.atan2(uz,sy)/D2,a};gyro=true}
// 反應曲線：c 為 0 是直線，越大中間越柔和；推到底永遠是 1。c 由靈敏度畫面設定（save.sens.cr、cp）
const soft=(m,c)=>m*(1-c)+m*m*c;
const curve=(v,dead,full,c)=>Math.sign(v)*soft(clamp((Math.abs(v)-dead)/(full-dead),0,1),c);
let ky={x:0,y:0};
// Sensitivity never takes away full deflection. Tilt: it changes how far you lean for full stick.
// Stick and pad: it bends the response around the centre. Keys: it changes how fast they build up.
const bend=(v,s)=>Math.sign(v)*Math.pow(Math.abs(v),1/s);
function readInput(dt){let x=0,y=0;const N=save.sens;
 if(gyro&&last){if(!zero||zero.a!==last.a)zero={...last};let p=last.pitch-zero.pitch;if(p>180)p-=360;if(p<-180)p+=360;x=curve(last.roll-clamp(zero.roll,-12,12),1.5,1.5+30.5/N.tr,N.cr);y=curve(-p,1.5,1.5+22.5/N.tp,N.cp)}
 if(drag){x=bend(curve(drag.dx,3,JR,N.cr),N.sr);y=bend(curve(drag.dy,3,JR,N.cp),N.sp)}
 // keys build up like a real stick instead of jumping to full deflection
 const kx=(key.d?1:0)-(key.a?1:0),k2=(key.s?1:0)-(key.w?1:0);
 ky.x+=(kx-ky.x)*ease(kx?3.6*N.sr:8,dt);ky.y+=(k2-ky.y)*ease(k2?3.2*N.sp:8,dt);x+=ky.x;y+=ky.y;
 x+=bend(curve(PAD.x,.1,1,N.cr),N.sr);y+=bend(curve(PAD.y,.1,1,N.cp),N.sp);
 if(save.inv)y=-y;inp.x=clamp(x,-1,1);inp.y=clamp(y,-1,1);
 if(!auto&&!bot)stepThr(dt);inp.b=!!(key.b||key.gb)||thr<.03}
/* 油門是一支桿：thr 0–1 是慢車到軍用推力（MIL），1–THR_TOP 是後燃器（A/B）。
   桿子推到 MIL 會頂住，要再推過 GATE 的量才會跨過卡點；往回收也要先拉過卡點。沒燃料或受損時卡點鎖死。 */
const THR_TOP=1.35,GATE=.26,AB_MIN=1.07;let gate=0,slam=null,abT=0,abk=0,gateHint=false;const lever={on:null,y:0};
const canAB=()=>fuel>0&&hurt<1;
function clunk(up){tone(up?210:170,0,.07,.4,'square',BUS.fx,60);tone(2300,0,.018,.1,'square');tone(1500,.035,.02,.07,'square');buzz(up?[22,18,40]:[25],up?[.8,.6,.16]:[.4,.4,.09]);shake=Math.max(shake,up?.35:.15)}
function moveThr(d){if(!d)return;if(gate*d<0)gate=0;
 if(thr<=1){if(thr+d<=1){thr=Math.max(0,thr+d);gate=0;return}
  if(thr<1){thr=1;tone(900,0,.02,.09,'square');buzz(12,[.15,.5,.06]);if(!gateHint&&canAB()){gateHint=true;radio(null,bi('rGate'))}return}
  gate+=d;if(gate>GATE){if(canAB()){gate=0;thr=AB_MIN;clunk(true)}else gate=GATE}}
 else{if(thr+d>=AB_MIN){thr=Math.min(THR_TOP,thr+d);gate=0;return}
  thr=AB_MIN;gate+=d;if(gate<-GATE*.5){gate=0;thr=1;clunk(false)}}}
function stepThr(dt){const pad=key.ty||0,d=(key.ArrowUp?.7:0)-(key.ArrowDown?.7:0)-pad;if(d)moveThr(d*dt);else if(lever.on==null)gate=0;
 const s=!!(key.Shift||key.gp);if(s&&!slam&&canAB()){slam={back:Math.min(thr,1)};if(thr<=1)clunk(true);thr=THR_TOP;gate=0}else if(!s&&slam){if(thr>1){thr=slam.back;clunk(false)}slam=null}
 if(thr>1&&!canAB()){thr=1;gate=0;clunk(false)}}
function paintThr(){const e=$('thr'),h=(e.clientHeight||200)-44,b=e.children[2],on=thr>1,p=clamp(thr+gate*.16,0,THR_TOP),t=on?'ab':thr>=1?'mil':'thr';b.style.bottom=22+p/THR_TOP*h+'px';b.style.transform=gate?`translateX(${Math.sin(time*95)*Math.abs(gate)/GATE*2.5}px)`:'';e.firstElementChild.style.height=22+(n1+abk*(THR_TOP-1))/THR_TOP*h+'px';
 if(b.dataset.s!==lang2+t){b.dataset.s=lang2+t;b.innerHTML=bi(t)}e.classList.toggle('ab',on);e.classList.toggle('lock',!canAB());const v=Math.round(thr*100);if(+e.getAttribute('aria-valuenow')!==v){e.setAttribute('aria-valuenow',v);e.setAttribute('aria-valuetext',on?'A/B':v>=100?'MIL':v+'%')}}
{const e=$('thr');e.addEventListener('pointerdown',v=>{lever.on=v.pointerId;lever.y=at2(v).y;e.setPointerCapture?.(v.pointerId)});e.addEventListener('pointermove',v=>{if(v.pointerId!==lever.on||st!=='fly')return;const y=at2(v).y;moveThr((lever.y-y)/(e.clientHeight-44)*THR_TOP);lever.y=y});for(const n of['pointerup','pointercancel','lostpointercapture'])e.addEventListener(n,()=>{lever.on=null;gate=0})}
$('drop').addEventListener('pointerdown',()=>drop());$('flare').addEventListener('pointerdown',()=>flare());
// the stick on the left; on a mouse, dragging anywhere on the view works too
const JR=46,joy=$('joy');
const push=e=>{const p=at2(e);let x=p.x-drag.ox,y=p.y-drag.oy;const m=Math.hypot(x,y);if(m>JR){x*=JR/m;y*=JR/m}drag.dx=x;drag.dy=y};
joy.addEventListener('pointerdown',e=>{if(drag)return;const b=joy.getBoundingClientRect(),p=at2({clientX:b.left+b.width/2,clientY:b.top+b.height/2});drag={id:e.pointerId,dx:0,dy:0,ox:p.x,oy:p.y};joy.setPointerCapture?.(e.pointerId);push(e)});
$('c').addEventListener('pointerdown',e=>{if(drag||st!=='fly'||gyro||e.pointerType!=='mouse'&&at2(e).x>VW()*.6)return;const p=at2(e);drag={id:e.pointerId,dx:0,dy:0,ox:p.x,oy:p.y};$('c').setPointerCapture?.(e.pointerId)});
for(const el of[joy,$('c')]){el.addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.id)push(e)});for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,e=>{if(drag&&e.pointerId===drag.id)drag=null})}
function drawJoy(){document.body.classList.toggle('gyro',gyro);joy.classList.toggle('on',!!drag);joy.firstElementChild.style.transform=`translate(${inp.x*JR}px,${(save.inv?-1:1)*inp.y*JR}px)`}
document.addEventListener('touchmove',e=>{if(!e.target.closest?.('#wb'))e.preventDefault()},{passive:false});document.addEventListener('contextmenu',e=>{if(!e.target.closest?.('#wb'))e.preventDefault()});for(const n of['pointerdown','keydown'])addEventListener(n,()=>{if(ac&&ac.state!=='running'&&st!=='pause')ac.resume?.()},true);
const kn=e=>e.key.length===1?e.key.toLowerCase():e.key;
addEventListener('keydown',e=>{const k=kn(e);if(st==='intro'){if(k==='Escape')$('iskip').click();return}if(st==='replay'){if(k===' '){e.preventDefault();$('rplay').click()}else if(k==='Escape')$('rclose').click();return}if(st==='fly'){if(/^( |Arrow)/.test(e.key))e.preventDefault();if(!e.repeat){if(k===' ')drop();if(k==='f')flare();if(k==='v')$('view').click()}}if(!e.repeat&&(k==='Escape'||k==='p')){if(!$('set').hidden)$('sdone').click();else if(st==='pause')$('main').click();else doPause()}key[k]=true});
addEventListener('keyup',e=>key[kn(e)]=false);addEventListener('blur',()=>{for(const k in key)key[k]=false});
// The browser hands out motion data only after the page host allows it, and on iOS after a second prompt from a tap.
let perms=null,mState=null;const permsReady=window.claude?.use?Promise.resolve(window.claude.use('permissions')).then(async p=>{perms=p;if(p)mState=await p.state('motion')}).catch(()=>null):Promise.resolve(null);
const wait=ms=>new Promise(r=>setTimeout(r,ms));let tried=false;
async function enableTilt(force){if(gyro||tried&&!force)return;tried=true;
 if(window.DeviceOrientationEvent){if(mState===null)await Promise.race([permsReady,wait(1500)]);
  try{if(perms&&mState!=='granted'&&mState!=='unavailable'){await perms.request(['motion']);mState=await perms.state('motion')}}catch(e){}
  addEventListener('deviceorientation',onTilt);for(const D of[window.DeviceOrientationEvent,window.DeviceMotionEvent])if(D&&typeof D.requestPermission==='function'&&!gyro){try{if(await Promise.race([D.requestPermission(),permsHeard()])==='granted')break}catch(e){}}
  for(let i=0;i<14&&!gyro;i++)await wait(100)}
 if(!gyro)tiltMsg=mState==='unavailable'||window.claude?.use&&!perms?'tNone':'tDeny'}
let tiltMsg='';
// settles as soon as motion data arrives, for browsers whose permission promise never answers
const permsHeard=async()=>{for(let i=0;i<300&&!gyro;i++)await wait(100);return gyro?'granted':'denied'};

/* ---------- flight model ---------- */
// Wing loading is set so 1 g stall is 55 m/s; full lift then reaches 9 g at 165 m/s, the corner speed.
const VS=55,CLM=1.6,CD0=.062,KI=.088,MIL=.64,AB=1.2;
function CLof(a){const d=Math.abs(a/D2),c=d<20?.075*d:d<25?lerp(1.5,CLM,sm(20,25,d)):lerp(CLM,.75,sm(25,40,d));return a<0?-Math.min(c,1):c}
const turb=(f,o)=>Math.sin(time*f+o)*.5+Math.sin(time*f*2.3+o*2)*.3+Math.sin(time*f*.37+o*3)*.6;
// wind blows along the canyon wall, spills up on the windward side and down in the lee, and gusts near the rim
function airflow(){const L=LEVELS[lv],a=across(P.x,P.z),w=halfW(P.z),side=clamp(a/w,-1.4,1.4),h=clamp(ra/140,.25,1.2);W.set(L.wind*h+turb(1.1,1)*L.gust*1.6,side*Math.sign(L.wind)*Math.abs(L.wind)*.32*h+turb(1.7,2)*L.gust*1.2*sm(4,30,ra),turb(.8,5)*L.gust)}
const ap={a:0,y:0};
function autopilot(){const la=clamp(sp*1.55,150,330),g=isA()?arenaAim(la,ap):guide(P.z-la*Math.cos(pathA(P.z)),ap);A.set(g.x-P.x,g.y-P.y,g.z-P.z);const d=A.length();X.copy(V).normalize();const al=A.dot(X);A.addScaledVector(X,-al).multiplyScalar(2*sp*sp/(d*d));A.y+=G;
 let lat=A.dot(Y3.set(-X.z,0,X.x).normalize());const free=isA()||isS(),ver=free?Math.max(A.y,isW()&&ra<420?G*(gam<.03?2.2:1.1):Math.abs(lat)>12?4:.5):A.y;if(isW()){const m=Math.sqrt(Math.max(0,(7*G)**2-ver*ver));lat=clamp(lat,-m,m)}   // 升力不夠時先顧高度再轉彎
 if(ver<4&&!free)return{phi:ver<0?0:clamp(lat/12,-.6,.6),nz:clamp(ver/G,-2.5,1)};return{phi:clamp(Math.atan2(lat,ver),-1.5,1.5),nz:clamp(Math.hypot(lat,ver)/G,0,8)}}
const dq=new T.Quaternion();
function flyPhysics(dt){
 airflow();Va.copy(V).sub(W);sp=Va.length();axes();const u=Va.dot(F),w=Va.dot(Up),s=Va.dot(Rt);aoa=Math.atan2(-w,u);beta=Math.atan2(s,Math.max(20,u));
 phi=Math.atan2(-Rt.y,Up.y);gam=Math.asin(clamp(V.y/Math.max(1,V.length()),-1,1));
 const kq=(sp/VS)**2,auth=clamp(kq/4,.15,1);
 // stick to g command
 let want=1,roll=0;
 if(auto||bot){const c=autopilot();roll=clamp(wrap(c.phi-phi)*6,-4,4);want=c.nz*Math.max(.2,Math.cos(wrap(c.phi-phi)));thr=bot&&isA()&&missiles()&&canAB()&&sp<180?THR_TOP:clamp(.5+((isW()&&bot?185:isA()?136:isS()?132:158)-sp)*.03,.1,1)}
 else{const c=Math.cos(phi);
  if(asst()){roll=clamp(wrap(inp.x*1.36-phi)*5.5,-3.8,3.8);
   if(Math.abs(inp.y)<.04){if(gref==null)gref=gam}else gref=null;
   want=clamp(Math.cos(gam)/Math.max(.2,c),0,5)+(gref!=null?clamp((gref-gam)*9,-1.2,1.2):0)}
  else{roll=inp.x*(.45+.55*Math.abs(inp.x))*4;want=c>.25?Math.cos(gam)/Math.max(c,.45):lerp(1,Math.cos(gam)*4*Math.max(c,0),sm(-.2,.25,c))}
  want=inp.y>0?lerp(want,Math.max(9,want),inp.y):lerp(want,-2.5,-inp.y*.85)}
 want=clamp(want,-3,9);
 const aCmd=clamp(want*CLM/Math.max(kq,.4)/.075,-12,21.5)*D2;                       // the computer limits angle of attack, as in the F-16
 const CL=CLof(aoa),lift=kq*CL/CLM,CD=CD0+KI*CL*CL+brake*.16+beta*beta*2+(hurt?.012:0),drag2=kq*CD/CLM,side=-kq*beta*1.6;
 nz=lift;
 // 後燃器要等轉速上來才點火，大小跟著桿子在 A/B 段的位置
 const ab=thr>1&&!auto&&canAB(),want2=ab?.35+.65*(thr-1)/(THR_TOP-1):0;abT=ab&&n1>.85?abT+dt:0;const lit=abT>.25;if(lit&&!boosting){thud(.35);padKick(.6,.3,.25);shake=Math.max(shake,.4)}boosting=lit;abk+=((lit?want2:0)-abk)*ease(lit?5:9,dt);if(lit)fuel=clamp(fuel-dt/15*want2,0,1);
 n1+=(Math.min(thr,1)-n1)*ease(ab?3:1.6,dt);brake+=((inp.b&&!auto?1:0)-brake)*ease(5,dt);
 const thrust=(n1*MIL+abk*(AB-MIL))*(1-.12*sm(200,300,sp))*(isW()?1.18:1);   // F/A-18 推力大一點
 // sum of forces, in g, then integrate
 X.copy(Rt).cross(Va).normalize();A.copy(X).multiplyScalar(lift).addScaledVector(Va,-drag2/Math.max(sp,1)).addScaledVector(Rt,side).addScaledVector(F,thrust);A.y-=1;
 V.addScaledVector(A,G*dt);P.addScaledVector(V,dt);
 // body rates: follow the flight path, chase the commanded angle of attack, weathercock out of the slip
 const dA=(aCmd-aoa)*6*auth,pit=G*(lift-Up.y)/Math.max(sp,25)+clamp(dA,-1.4,1.4),yaw=G*(side-Rt.y)/Math.max(sp,25)+beta*3.2+p0*Math.sin(aoa);p0+=(roll*auth-p0)*ease(9,dt);
 dq.set(pit*dt/2,-yaw*dt/2,-(p0+turb(2.3,7)*LEVELS[lv].gust*.03)*dt/2,1).normalize();q0.multiply(dq).normalize();axes()}

/* ---------- mission recorder: 20 poses a second plus what happened when ---------- */
// 重播要記錄的物件
const FL=()=>[gifts,rockets,harms];
const film={f:[],ev:[],t:0,next:0};
const mark=(k,v,at)=>{if(st==='fly'||st==='crash')film.ev.push({t:film.t,k,v,at})};
function record(dt){film.t+=dt;if(film.t<film.next||film.f.length>14000)return;film.next=film.t+.05;const a=[film.t,time,P.x,P.y,P.z,q0.x,q0.y,q0.z,q0.w,sp,nz,n1,boosting?1:0,hurt,spin];for(const l of FL())for(const o of l)a.push(o.on?1:0,o.p.x,o.p.y,o.p.z);if(isW())a.push(SA.p.x,SA.p.y,SA.p.z,...SA.q.toArray());film.f.push(a)}
/* ---------- gifts ---------- */
let replay=null;const trail=[]; // recent sleigh poses, for the replay window
const KD=G/(115*115),bp=new T.Vector3(),bv=new T.Vector3(),ctr=new T.Vector3();
const inside=(h,x,y,z)=>{const dx=x-h.x,dz=z-h.z,c=Math.cos(h.ang),n=Math.sin(h.ang),lx=dx*c+dz*n,lf=dx*n-dz*c,s=h.s;return Math.abs(lx)<11.5*s&&Math.abs(lf)<11.5*s&&y<h.y+16*s||Math.abs(lx)<3.5*s&&Math.abs(lf)<3.5*s&&y<h.y+23*s};
const fall=(p,v,dt)=>{const s=v.length(),k=1-KD*s*dt;v.multiplyScalar(k);v.y-=G*dt;p.addScaledVector(v,dt)};
function predict(){bp.copy(P);bp.y-=1.5;bv.copy(V);let t=0;while(t<9){fall(bp,bv,.05);t+=.05;const h=houses.find(h=>Math.abs(bp.z-h.z)<30&&inside(h,bp.x,bp.y,bp.z));if(h)return{x:bp.x,y:bp.y,z:bp.z,t,h};if(bp.y<surf(bp.x,bp.z))return{x:bp.x,y:surf(bp.x,bp.z),z:bp.z,t,h:null}}return null}
function drop(){if(st!=='fly'||auto||cool>0)return;if(isW())return magnum();const g=gifts.find(g=>!g.on);if(!g)return;cool=.45;shots++;g.on=true;g.t=0;g.rec=[];g.min=1e9;g.p.copy(P);g.p.y-=1.5;g.v.copy(V);g.m.visible=true;g.h=isA()?pickTgt():houses.filter(h=>!h.hit&&h.z<P.z+20).sort((a,b)=>b.z-a.z)[0]||null;if(g.h){g.h.tried++;if(g.h.big&&P.z-g.h.z<1500){dropped=true}else if(g.h.big)g.h=null}tone(180,0,.12,.3,'square',BUS.fx,70);tone(1200,.04,.1,.08);buzz(25,[.35,.2,.1])}
const bull=m=>m<=4;
const party=hh=>{for(let i=0;i<150;i++)puff(hh.x+(Math.random()-.5)*8,hh.y+20*hh.s,hh.z+(Math.random()-.5)*8,(Math.random()-.5)*30,16+Math.random()*34,(Math.random()-.5)*30,['#ffd35c','#ff5548','#63e0a0','#7ab4ff'][i%4],3.5,2.4+Math.random()*1.4,16)};
function stepGifts(dt){trail.push([time,P.x,P.y,P.z,q0.x,q0.y,q0.z,q0.w]);if(trail.length>600)trail.splice(0,200);for(const g of gifts){if(!g.on)continue;g.t+=dt;fall(g.p,g.v,dt);g.rec.push([time,g.p.x,g.p.y,g.p.z]);const h=g.h;
  if(h){ctr.set(h.x,h.y+12*h.s,h.z);
   if(asst()&&g.p.distanceTo(ctr)<700){ // little rocket fins on the gift: a gentle pull towards the house in assisted mode
    const tg=isA()?Math.max(.35,((ctr.x-g.p.x)*g.v.x+(ctr.z-g.p.z)*g.v.z)/Math.max(400,g.v.x**2+g.v.z**2)):Math.max(.35,(ctr.z-g.p.z)/Math.min(-20,g.v.z)),ax=(ctr.x-g.p.x-g.v.x*tg)*2/(tg*tg),dy=ctr.y-(g.p.y+g.v.y*tg-G*tg*tg*.5);const off=Math.hypot(ctr.x-g.p.x-g.v.x*tg,dy),k=clamp((off-6*h.s)/off,0,1);if(off<48){g.v.x+=clamp(ax*k,-9,9)*dt;g.v.y+=clamp(dy*k*2/(tg*tg),-7,7)*dt}}
   g.min=Math.min(g.min,g.p.distanceTo(ctr))}
  g.m.position.copy(g.p);g.m.rotation.x+=dt*4;g.m.rotation.z+=dt*2.6;puff(g.p.x,g.p.y,g.p.z,0,0,0,'#ffd98a',1.4,.7,0);
  const hh=houses.find(h=>Math.abs(g.p.z-h.z)<40&&inside(h,g.p.x,g.p.y,g.p.z)),gy=surf(g.p.x,g.p.z);
  if(hh||g.p.y<gy){g.on=false;g.m.visible=false;
   if(hh&&!hh.hit){A.set(hh.x,hh.y+12*hh.s,hh.z).sub(g.p);const m=Math.min(g.min,A.cross(X.copy(g.v).normalize()).length());hh.hit=m<=4*hh.s?2:1;hh.miss=m;hh.beam.visible=false;replay={h:hh,rec:g.rec,hit:time,t:time-1.7,text:pl('replay',bull(m/hh.s),m.toFixed(1))};if(isA()){supply();radio('r_hit',bi('rGot',got(),houses.length))}else radio('r_hit',bi('rHit',bull(m/hh.s),m.toFixed(1)));blast(g.p,.45,{near:1200,min:.5});chime(ctr.set(hh.x,hh.y+14*hh.s,hh.z));
    mark('hit',{h:hh,g:gifts.indexOf(g)});party(hh)}
   else if(!hh){const s=spot(g.p,{near:900,min:.3});thud(.4,s);burst(s,1600,200,.35,.4);for(let i=0;i<50;i++)puff(g.p.x,gy+1,g.p.z,(Math.random()-.5)*20,Math.random()*18,(Math.random()-.5)*20,'#dfe8ff',3,1,14);if(h&&!h.hit){const d=Math.hypot(g.p.x-h.x,g.p.z-h.z);h.miss=Math.min(h.miss??1e9,d);radio('r_miss',bi('rMiss',Math.round(d)))}}}}}

/* ---------- snowman air defence ---------- */
const LOCK=.5,TRACK=.7;let lastLaunch=0,painted=false,locked=0,lockNext=0;
// 鎖定：先一聲 lock，再說「Lock, lock」，之後只要還被鎖著就每 TRACK 秒響一次 track；發射警報和語音播放時先讓開
function lockWatch(){if(expo<.35){locked=0;return}
 if(!locked){if(expo>LOCK){locked=1;rwrTone('lock');lockNext=film.t+TRACK}return}
 if(locked===1&&expo>LOCK+.25){locked=2;say('lock',1)}
 if(film.t>=lockNext&&film.t>=toneEnd&&time>=vEnd){rwrTone('track');lockNext=film.t+TRACK}}
// 有飛彈正在追玩家（沒被誘餌騙走，也不是打聖誕老人的）
const chased=()=>rockets.some(r=>r.on&&!r.lure&&!r.at);
// at 是目標 {p,v}，不給就是玩家
function launch(s,at=null){const r=rockets.find(r=>!r.on);if(!r)return;r.on=true;r.t=0;r.out=0;r.hot=true;r.lure=null;r.at=at;r.site=null;r.src=s;r.p.set(s[0],s[1]+26,s[2]);r.v.copy(at?at.p:P).sub(r.p).normalize().multiplyScalar(70);r.v.y+=45;r.m.visible=true;if(!at){rwrTone('launch',r);lastLaunch=film.t}return r}
const ahead=()=>isT()&&SC.src||sites.filter(s=>{const d=P.z-s[2];return d>420&&d<1500}).sort((a,b)=>b[2]-a[2])[0]||sites.reduce((a,b)=>Math.hypot(a[0]-P.x,a[2]-P.z)<Math.hypot(b[0]-P.x,b[2]-P.z)?a:b);
const throwStars=()=>{for(let i=0;i<3;i++)stars3.push({p:P.clone(),v:V.clone().multiplyScalar(.35).addScaledVector(Rt,(i-1)*34).add(X.set(0,16+i*4,0)),t:3.4})};
const flarePop=()=>{for(let i=0;i<3;i++){const s=spot(X.copy(P).addScaledVector(F,-30).addScaledVector(Rt,(i-1)*26),{near:400,dur:1,echo:.15});burst(s,3200,700,.28,.5,.8,'bandpass',i*.07);tone(260,s.t+i*.07,.12,.2,'triangle',s.in,90)}};
function flare(){if(st!=='fly'||auto||flares<=0)return;flares--;say('counter',.5);if(flares===2)callouts.push('low');if(flares===0)callouts.push('out');mark('flare');throwStars();flarePop();for(const r of rockets)if(r.on&&!r.lure&&!r.at&&r.p.distanceTo(P)<1100&&r.p.distanceTo(P)>60&&(isT()||Math.random()<.88))r.lure=stars3[stars3.length-2]}
function stepStars(dt){for(const f of stars3){f.t-=dt;f.v.multiplyScalar(1-.6*dt);f.v.y-=5*dt;f.p.addScaledVector(f.v,dt);puff(f.p.x,f.p.y,f.p.z,0,0,0,Math.random()<.5?'#fff6c8':'#ffd35c',7,.5,2)}while(stars3.length&&stars3[0].t<0)stars3.shift();}
// 被飛彈打中，第二次就墜毀（回傳 true）；rocketPop 是沒打中的爆炸
function rocketHit(r){r.on=false;r.m.visible=false;hurt++;shake=1.4;blast(r.p,1.1,{min:1});buzz([60,30,120],[1,.8,.45]);for(let i=0;i<70;i++)puff(r.p.x,r.p.y,r.p.z,(Math.random()-.5)*40+V.x*.6,(Math.random()-.5)*40,(Math.random()-.5)*40+V.z*.6,['#ffd35c','#ff5548','#fff'][i%3],4,1.2,6);if(hurt>1){crash('xSam');return true}say('warning',1);callouts.push('caution');rwrTone('caution');radio(null,bi(isW()?'rHurtW':isA()?'rHurtA':'rHurt'));return false}
function rocketPop(r){r.on=false;r.m.visible=false;for(let i=0;i<40;i++)puff(r.p.x,r.p.y,r.p.z,(Math.random()-.5)*36,(Math.random()-.5)*36,(Math.random()-.5)*36,['#ffd35c','#ff5548','#63e0a0'][i%3],3.4,1.2,6);blast(r.p,.55)}
function stepSam(dt){if(isT()){stepStars(dt);return schoolSam(dt)}if(isS()){stepStars(dt);return stepSneak()}if(isW()){stepStars(dt);return stepRadars(dt)}if(isA()){stepSites(dt);stepStars(dt);return stepRockets(dt)}const L=LEVELS[lv],s=-P.z-L.len;
 const high=P.y>floorY(P.z)+L.ceil&&s<-950;if(high){expo+=dt;seen+=dt;if(expo>.15&&!painted){painted=true;rwrTone('radar')}}else{expo=Math.max(0,expo-dt*1.5);if(!expo&&s<-950)painted=false}
 lockWatch();
 if(s>-60&&!said.basin){said.basin=1;rwrTone('radar')}
 if(missiles()&&film.t-lastLaunch>15){lastLaunch=film.t;rwrTone('launch')}
 if(expo>1.7&&missiles()<2){launch(ahead());expo=.4}
 if(s>TGT+60){egress+=dt;const n=said.eg||0;if(n<L.sams&&egress>.7+n*1.9){said.eg=n+1;launch(sites[sites.length-4+n%4])}}
 stepStars(dt);
 for(const r of rockets){if(!r.on)continue;r.t+=dt;if(r.lure&&r.lure.t<=0)r.lure={p:r.p.clone().addScaledVector(r.v,3),v:X.set(0,0,0).clone(),t:9};
  const tp=r.lure?r.lure.p:P,tv=r.lure?r.lure.v:V;A.copy(tp).sub(r.p);const d=A.length();
  // proportional navigation: turn at a multiple of the line-of-sight rate, up to 15 g
  X.copy(tv).sub(r.v);const vc=-X.dot(A)/d;Y3.copy(A).cross(X).divideScalar(d*d);X.copy(Y3).cross(A.normalize()).multiplyScalar(3.4*Math.max(vc,40));if(X.length()>15*G)X.setLength(15*G);if(r.t>.35)r.v.addScaledVector(X,dt);
  const v=r.v.length();r.v.multiplyScalar(1+((r.t<4.5?90:-28)*dt)/v);if(r.v.length()>290)r.v.setLength(290);r.p.addScaledVector(r.v,dt);
  r.m.position.copy(r.p);r.m.lookAt(X.copy(r.p).sub(r.v));puff(r.p.x,r.p.y,r.p.z,(Math.random()-.5)*3,2,(Math.random()-.5)*3,r.t<4.5?'#ffb36a':'#8a93a8',3.4,1.1,0);
  if(d<8&&!r.lure){if(rocketHit(r))return}
  else if(r.t>9||r.p.y<ground(r.p.x,r.p.z)||r.lure&&d<10)rocketPop(r)}}

/* ---------- ground proximity warning ---------- */
// Flies the present turn forward and finds when it would meet ground or an obstacle.
let gcT=0;const callouts=[];const gp=new T.Vector3(),gv=new T.Vector3(),gw=new T.Vector3();
function gpws(dt){gcT-=dt;if(gcT<=0){gcT=.08;gp.copy(P);gv.copy(V);const s=V.length();gw.copy(V).cross(A.copy(X.copy(Rt).cross(Va).normalize()).multiplyScalar(nz*G).add(Y3.set(0,-G,0))).divideScalar(s*s);let t=0;tHit=9;obHit=false;const h=.06;
  while(t<3.2){X.copy(gw).multiplyScalar(t<1.6?1:.4).cross(gv);gv.addScaledVector(X,h);gp.addScaledVector(gv,h);t+=h;if(gp.y<surf(gp.x,gp.z)+3){tHit=t;break}if(hitObs(gp.x,gp.y,gp.z,1.5)){tHit=t;obHit=true;break}}}
 const vy=-V.y,basin=-P.z-LEVELS[lv].len>0;warn='';
 if(tHit<1.45||ra<9&&vy>4)warn='pullup';else if(tHit<2.2)warn=obHit?'obstacle':'terrain';else if(vy>14+ra*.24&&tHit<3.1)warn='sink';else if(ra<15)warn='toolow';else if(ra<(isS()?18:30.5))warn='altitude';
 warnT=warn==='pullup'?warnT+dt:0;
 // the voice says only what the F-16's voice message system says; terrain and obstacle cues stay on the HUD
 if(warnT>.05)say('pullup',1.15);else if(warn==='altitude'||warn==='toolow'||warn==='sink')say('altitude',3.4);
 if(fuel<.2&&!said.bingo){said.bingo=1;callouts.push('bingo')}
 if(callouts.length&&time>=vEnd)say(callouts.shift(),1);
 slow2=sp<82||F.y>.707&&sp<118}
let slow2=false;

/* ---------- mission flow ---------- */
const wreck=()=>{for(let i=0;i<220;i++)puff(P.x,P.y+1,P.z,(Math.random()-.5)*46+V.x*.25,Math.random()*34,(Math.random()-.5)*46+V.z*.25,['#ffffff','#ffd35c','#ff6a3c','#dfe8ff'][i%4],4,1.6+Math.random(),16)};
function crash(why){if(st!=='fly')return;mark('crash');crashes++;show('crash');endT=0;shake=2;said.why=why;hush();thud(1.5);buzz([80,40,160],[1,1,.8]);wreck()}
function score(){if(isW())return weaselScore();if(isA())return arenaScore();if(isS())return sneakScore();const T2=houses[houses.length-1],mini=houses.slice(0,-1),n=mini.filter(h=>h.hit).length;const a=T2.hit===2?40:T2.hit?32:T2.miss!=null&&T2.miss<45?12:0,b=Math.round(25*n/mini.length),c=Math.round(20*clamp(1-Math.max(0,-left)/25,0,1)),d=Math.round(15*clamp(1-Math.max(0,seen-1)/9,0,1)),e=-Math.min(20,crashes*5);return{a,b,c,d,e,n,m:mini.length,T2,all:Math.max(0,a+b+c+d+e)}}
// 生存關卡（第 i 關是 arena）只看分數：約 4、8、12 間各一顆星
const starsFor=(win,all,i=lv)=>LEVELS[i].sead?(!win?0:all>=88?3:all>=74?2:1):LEVELS[i].arena?(all>=80?3:all>=48?2:all>=24?1:0):LEVELS[i].dark?(!win?0:all>=95?3:all>=85?2:1):!win?(all>=45?1:0):all>=84?3:all>=62?2:1;
function finish(){const q=score(),win=q.T2.hit>0&&!(isS()&&said.why),n=starsFor(win,q.all);show('end');hush();if(win){save.won[lv]=true;isW()?radio('w_home',bi('rHomeW')):radio('r_home',bi('rHome'));if(!isA()&&!isS())save.open=Math.max(save.open,Math.min(lv+1,LEVELS.length-1))}
 const old=save.best[lv]||0;if(q.all>old){save.best[lv]=q.all}keep();
 if(isS())return panel(()=>[n,bi(said.why||(win?(q.T2.hit===2?'winBull':'winHit'):'lose')),sneakRows(q).concat([[bi('sTotal'),q.all>old?bi('vNew'):bi('vBest',old),q.all]]),'again']);
 if(isW())return panel(()=>[n,bi(win?'winW':said.why||'xSam'),weaselRows(q).concat([[bi('sTotal'),q.all>old?bi('vNew'):bi('vBest',old),q.all]]),'again']);
 if(isA())return panel(()=>[n,bi(win?'winAll':said.why||'xSam'),arenaRows(q).concat([[bi('sTotal'),q.all>old?bi('vNew'):bi('vBest',old),q.all]]),'again']);
 panel(()=>[n,bi(win?(q.T2.hit===2?'winBull':'winHit'):'lose'),[[bi('sTarget'),q.T2.hit?bi('vErr',q.T2.miss.toFixed(1)):q.T2.miss!=null?bi('vMiss',Math.round(q.T2.miss)):bi('vNone'),q.a+' / 40'],[bi('sHouses'),`${q.n} / ${q.m}`,q.b+' / 25'],[bi('sTime'),left>=0?bi('vLeft',left.toFixed(1)):bi('vOver',(-left).toFixed(1)),q.c+' / 20'],[bi('sStealth'),bi('vSeen',seen.toFixed(1)),q.d+' / 15'],[bi('sCrash'),crashes,String(q.e)],[bi('sTotal'),q.all>old?bi('vNew'):bi('vBest',old),q.all]],win&&allWon()&&(!save.fin||lv===STORY-1)?'final':win&&lv<STORY-1?'next':'again'])}
function step(dt){if(st==='brief'){time+=dt;T0=time;return}if(st==='replay')return stepFilm(dt);if(st==='intro'){time+=dt;T0=time;return intro.tick(dt)}time+=dt;T0=time;readInput(dt);
 if(st==='home'){flyPhysics(dt);if(isW())escort(dt);ra=P.y-surf(P.x,P.z);if(!isA()&&P.z<-LEVELS[lv].len+1300||ra<1||hitObs(P.x,P.y,P.z,0))place(-60);return}
 if(st==='crash'){endT+=dt;V.multiplyScalar(Math.exp(-(said.spot?1.6:3)*dt));P.addScaledVector(V,dt);P.y=Math.max(P.y,surf(P.x,P.z)+(said.spot?6:1));if(!said.spot)spin+=dt*3*Math.exp(-endT*2);record(dt);if(endT>(said.spot?2.4:1.5)&&!said.ask){said.ask=1;if(isT())return SC.ok?nextLesson():openLesson(said.why);if(isA()||isS())return finish();show('end');panel(()=>[-1,bi(said.why),[],'retry'])}return}
 if(st!=='fly')return;said.ask=0;
 const L=LEVELS[lv],z0=P.z;T1+=dt;left=L.par-T1;cool-=dt;flyPhysics(dt);record(dt);ra=P.y-surf(P.x,P.z);
 gmax=Math.max(gmax,nz);gLoad=clamp(gLoad+(nz>5.5?(nz-5.5)*.16:-.55)*dt,0,1);
 if(aoa>19*D2)shake=Math.max(shake,.25);
 if(!isW())stepGifts(dt);stepSam(dt);if(st!=='fly')return;gpws(dt);if(isW())return stepWeasel(dt);if(isA())return stepArena(dt);if(isT())return stepSchool(dt);
 const d=-P.z,s=d-L.len;for(const c of L.houses.map(h=>h[0]+200).concat([L.len-1300]))if(d>c&&c>chk)chk=c;if(houses[houses.length-1].hit&&s>TGT-200)chk=L.len+TGT-250;
 if(!said.pop&&s>-1500&&!isS()){said.pop=1;radio('r_hot',bi('rHot'))}
 if(!said.eg0&&s>TGT-60){said.eg0=1;if(dropped)radio('r_climb',bi('rClimb'));else radio('r_climb',bi('rLate'))}
 for(const h of houses)if(!h.big&&!h.called&&h.z>P.z-1300){h.called=1}
 if(ra<1.2)return crash(L.sea!=null&&ground(P.x,P.z)<L.sea?'xIce':'xGround');
 const o=hitObs(P.x,P.y,P.z,1.3);if(o)return crash(o.big!==undefined?'xHouse':'xObs');
 if(s>TGT+960&&P.y>L.far-20&&!gifts.some(g=>g.on)||s>TGT+1700||P.z>500)return finish()}
