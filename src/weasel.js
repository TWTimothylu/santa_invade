/* ================= 壓制防空關卡（LEVELS 裡 arena:true 又有 sead:true 的那一關） =================
   玩家開 F/A-18，聖誕老人 SA 自己沿著 NET.loop 飛、自動投禮物；craft（雪橇隊）在這一關是他，玩家是 jet。
   地形、小地圖和飛彈物理沿用生存關卡，山谷路網是 core.js 的 HORNET。判斷用 isW()，注意這一關 isA() 也是 true。
   每座陣地 SW.s：on 開機（這時才鎖得到）、see 看得到誰（'S' 聖誕老人、'P' 玩家）、at 正在追誰、track 追了幾秒、quiet 還要關機幾秒、dead 已摧毀。
   反輻射飛彈 HARM 只能鎖定開機中、玩家看得到的雷達。發射後過 REACT 秒對方會關機躲避：
     關機時飛彈已經很近就照樣命中（大約 KILLD 公尺內發射），太遠就會偏掉，但那座雷達會安靜 QUIET 秒，它正在導引的飛彈也會失去目標。 */
const REACT=[2.2,3.2],QUIET=16,HARMR=6000,KILLD=1500,HARMN=4,SANTAV=100,SANTAHP=3,SANTASEE=2200;
const AIMT={p:3.2,s:5.4};   // 追幾秒才發射：對玩家、對聖誕老人
const SA={p:new T.Vector3(),v:new T.Vector3(),q:new T.Quaternion(),s:0,hp:SANTAHP},SW={s:[],m:[],ammo:HARMN,fired:0,kills:0,quiets:0,hits:0,dodge:0,gap:0,tick:0,over:0,tg:null,list:[],say:0,cum:[],len:1,last:0};
const HARMG=geo('harm').clone().scale(2.2,2.2,2.2),harms=Array.from({length:HARMN},()=>{const m=new T.Mesh(HARMG,matte);m.visible=false;S.add(m);return{m,on:false,p:new T.Vector3(),v:new T.Vector3(),err:new T.Vector3(),t:0,site:null}});
/* ---------- 玩家的 F/A-18 ---------- */
const jet=new T.Group(),racks=[],flames=[];jet.visible=false;S.add(jet);jet.add(new T.Mesh(geo('hornet'),matte));
for(const[x,z]of[[-2.65,2.1],[2.65,2.1],[-3.95,2.45],[3.95,2.45]]){const m=new T.Mesh(geo('harm'),matte);m.position.set(x,-.42,z);jet.add(m);racks.push(m)}
{const g=new T.CylinderGeometry(.36,.02,1,14,1,true).rotateX(-Math.PI/2).translate(0,0,.5),mt=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{k:{value:0}},vertexShader:'varying float z;void main(){z=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float z;uniform float k;void main(){float d=.75+.25*sin(z*26.);gl_FragColor=vec4(mix(vec3(.75,.8,1.),vec3(1.,.42,.12),smoothstep(0.,.55,z))*(1.-z)*k*d,1.);}'});
 for(const x of[-.5,.5]){const m=new T.Mesh(g,mt);m.position.set(x,-.06,7.75);m.frustumCulled=false;jet.add(m);flames.push(m)}}
function drawJet(show){jet.visible=show;if(!show)return;jet.position.copy(P);jet.quaternion.copy(q0);if(spin>.01&&st!=='fly'){jet.rotateX(-spin*.6);jet.rotateZ(spin)}racks.forEach((m,i)=>m.visible=st==='home'||i<SW.ammo);
 const k=boosting?1+abk*.6:0;for(const f of flames){f.visible=k>0;f.scale.set(1,1,k*5.5*(.92+Math.random()*.16))}flames[0].material.uniforms.k.value=k*1.5}
// 座艙視角的眼睛位置：雪橇和戰機不同
const eye=()=>isW()?cam.position.set(0,1.1,-4.6):cam.position.set(0,6.3,1.4);
/* ---------- 陣地：雪人、天線塔、會轉的天線 ---------- */
function layRadars(own){SW.m=sites.map((p,i)=>{const body=own(new T.Mesh(SNOWMAN.clone(),matte));body.position.set(p[0],p[1]-1,p[2]);body.scale.setScalar(1.5);body.rotation.y=Math.atan2(-p[0],-(p[2]+3500));
  let b=null,q=1e9;for(let k=0;k<12;k++){const x=p[0]+Math.cos(k*.524)*17,z=p[2]+Math.sin(k*.524)*17,y=ground(x,z),e=Math.abs(y-p[1]);if(e<q){q=e;b=[x,y,z]}}
  const mast=own(new T.Mesh(geo('mast').clone(),matte)),dish=own(new T.Mesh(geo('dish').clone(),matte)),lamp=own(lamps([[p[0],p[1]+25,p[2],'#ff2a2a',8],[b[0],b[1]+27,b[2],'#ff2a2a',10]]));mast.position.set(...b);mast.scale.setScalar(1.7);dish.position.set(b[0],b[1]+19.5,b[2]);dish.scale.setScalar(1.7);
  movers.push(t=>{const s=SW.s[i];lamp.visible=!s||!s.dead&&s.on&&Math.sin(t*9)>-.4});return{body,mast,dish,lamp,a:i}})}
// 開機的天線會轉，追到人就盯著他；關機就停住
function aimDish(i,dt){const s=SW.s[i],m=SW.m[i];if(!m||s.dead||!s.on)return;if(s.track>.6){const t=s.at==='P'?P:SA.p;m.a+=wrap(Math.atan2(-(t.x-m.dish.position.x),-(t.z-m.dish.position.z))-m.a)*ease(6,dt)}else m.a+=dt*2.4;m.dish.rotation.y=m.a}
const siteUp=(i,up)=>{const m=SW.m[i];if(m){m.body.visible=m.dish.visible=m.lamp.visible=up}};
/* ---------- 聖誕老人的航線：沿 NET.loop，s 是走過的公尺數 ---------- */
function santaRoute(){const L=NET.loop,n=L.length;let s=0;SW.cum=L.map((a,i)=>{const b=L[(i+1)%n],q=s;s+=Math.hypot(b[0]-a[0],b[1]-a[1]);return q});SW.len=s;SW.last=0;
 for(const h of houses){let b=1e18;L.forEach(([x,z],i)=>{const d=(x-h.x)**2+(z-h.z)**2;if(d<b){b=d;h.s0=SW.cum[i]}});SW.last=Math.max(SW.last,h.s0)}}
function onRoute(s,o){s=((s%SW.len)+SW.len)%SW.len;const C=SW.cum,L=NET.loop,n=C.length;let lo=0,hi=n-1;while(lo<hi){const m=(lo+hi+1)>>1;C[m]<=s?lo=m:hi=m-1}const j=(lo+1)%n,e=(j?C[j]:SW.len)-C[lo],t=(s-C[lo])/(e||1);o.x=lerp(L[lo][0],L[j][0],t);o.z=lerp(L[lo][1],L[j][1],t);o.y=lerp(NET.y[lo],NET.y[j],t);return o}
const ra1={},ra2={},ra3={},ra4={};
function flySanta(dt){SA.s+=SANTAV*dt;onRoute(SA.s,ra1);onRoute(SA.s+70,ra2);onRoute(SA.s-40,ra3);onRoute(SA.s+190,ra4);const x=ra2.x-ra3.x,y=ra2.y-ra3.y,z=ra2.z-ra3.z,yaw=Math.atan2(x,-z),turn=wrap(Math.atan2(ra4.x-ra2.x,-(ra4.z-ra2.z))-yaw);
 A.set(lerp(ra1.x,(ra2.x+ra3.x)/2,.4),ra1.y,lerp(ra1.z,(ra2.z+ra3.z)/2,.4));if(dt){SA.v.copy(A).sub(SA.p).divideScalar(dt);if(SA.v.length()>SANTAV*1.6)SA.v.setLength(SANTAV*1.6)}SA.p.copy(A);
 Q.setFromEuler(E.set(Math.atan2(y,Math.hypot(x,z)),-yaw,clamp(-turn*1.5,-1,1),'YXZ'));E.order='XYZ';SA.q.slerp(Q,dt?ease(4,dt):1)}
// 首頁背景：雪橇和戰機編隊飛
function escort(dt){X.copy(P).addScaledVector(F,9).addScaledVector(Rt,-17);X.y+=3;SA.p.copy(X);SA.q.slerp(q0,dt?ease(3,dt):1)}
function weaselPlace(){for(const h of harms){h.on=false;h.m.visible=false}SA.s=430;SA.hp=SANTAHP;P.y+=45;flySanta(0);if(auto){SA.q.copy(q0);escort(0)}}
function weaselStart(){santaRoute();Object.assign(SW,{ammo:HARMN,fired:0,kills:0,quiets:0,hits:0,dodge:0,gap:5,tick:0,over:0,tg:null,list:[],say:0});AR.dodge=AR.out=AR.hits=0;AR.far=false;SW.s=sites.map((p,i)=>({i,p,on:false,see:'',at:'S',track:0,quiet:0,react:0,cd:0,lost:0,dead:false}));sites.forEach((p,i)=>siteUp(i,true));flares=8;tgt=null;for(const h of houses)h.sent=0}
/* ---------- 雷達：誰露出來就追誰；玩家靠得比較近時會被引開 ---------- */
const seesSanta=p=>Math.hypot(SA.p.x-p[0],SA.p.z-p[2])<SANTASEE&&sight(p[0],p[1]+24,p[2],SA.p.x,SA.p.y,SA.p.z);
// 無線電：重要的（now）立刻播，其餘間隔 3.5 秒
function call(k,t,now){if(!now&&T1<SW.say)return;SW.say=T1+3.5;radio(k,t)}
const blind=s=>{for(const r of rockets)if(r.on&&r.site===s&&!r.lure)r.lure={p:r.p.clone().addScaledVector(r.v,3).add(new T.Vector3(0,-120,0)),v:new T.Vector3(),t:30}};
function shutDown(s){const was=s.on&&s.at==='S';s.on=false;s.see='';s.track=0;s.react=0;s.quiet=QUIET;SW.quiets++;blind(s);
 for(const h of harms)if(h.on&&h.site===s){const d=Math.hypot(s.p[0]-h.p.x,s.p[1]+10-h.p.y,s.p[2]-h.p.z),a=Math.random()*6.283;h.err.set(Math.cos(a),0,Math.sin(a)).multiplyScalar(d*.045)}
 if(was)call('w_quiet',bi('rQuiet',nr(s),QUIET))}
function stepRadars(dt){const n=got(),cap=n<2?1:2;SW.gap-=dt;SW.tick-=dt;const look=SW.tick<=0;if(look)SW.tick=.1;let live=SW.s.reduce((k,s)=>k+(s.on&&s.at==='S'?1:0),0),me=0;
 flySanta(dt);
 for(const s of SW.s){if(s.dead)continue;s.cd-=dt;s.quiet-=dt;if(s.react>0&&(s.react-=dt)<=0)shutDown(s);if(s.quiet>0)continue;
  if(look){const a=T1>4&&!SW.over&&seesSanta(s.p),b=T1>4&&seesMe(s.p);s.see=a&&b?(P.distanceTo(X.set(...s.p))<SA.p.distanceTo(X)*.7?'P':'S'):a?'S':b?'P':''}
  if(!s.on){if(s.see&&(s.see==='P'||live<cap)){s.on=true;s.at=s.see;s.track=s.lost=0;if(s.at==='S'){live++;call('w_spike',bi('rSpike',nr(s),octant(s.p)))}}else continue}
  if(s.see&&s.see!==s.at){s.at=s.see;s.track=Math.min(s.track,1)}
  s.lost=s.see?0:s.lost+dt;s.track=clamp(s.track+(s.see?dt:-dt*1.3),0,6);if(s.lost>2.5){s.on=false;continue}
  if(s.at==='P')me=Math.max(me,s.track);aimDish(s.i,dt);
  const you=s.at==='P',busy=rockets.reduce((k,r)=>k+(r.on&&!r.lure&&!r.at===you?1:0),0);
  if(s.see&&s.cd<=0&&SW.gap<=0&&s.track>(you?AIMT.p:AIMT.s)&&busy<(you?1:2)){const r=launch(s.p,you?null:SA);if(r){r.site=s;s.cd=14;SW.gap=4;s.track=1;if(!you)call('w_sam',bi('rSantaSam',nr(s),octant(s.p)),1)}}}
 expo=Math.min(3,me);if(me)seen+=dt;
 if(expo>.15){if(!painted){painted=true;rwrTone('radar')}}else if(!expo)painted=false;
 lockWatch();if(look)SW.tg=pickEmitter();stepRockets(dt);stepHarms(dt);stepParcels(dt);
 if(SA.hp<SANTAHP&&Math.random()<.6)puff(SA.p.x,SA.p.y+1,SA.p.z,0,3,0,SA.hp<1?'#ff8a3c':'#59606e',3.4,1.5,-2);
 for(const s of SW.s)if(s.dead&&Math.random()<.25&&Math.hypot(s.p[0]-P.x,s.p[2]-P.z)<3200)puff(s.p[0]+(Math.random()-.5)*8,s.p[1]+6,s.p[2]+(Math.random()-.5)*8,W.x*.6,12+Math.random()*6,W.z*.6,Math.random()<.2?'#ff8a3c':'#4a4f5c',9,3.2,-1)}
/* ---------- HARM：前方 60 度內、看得到的雷達，照威脅清單的順序挑 ---------- */
const inbound=s=>harms.some(h=>h.on&&h.site===s);
function canLock(s){X.set(s.p[0]-P.x,s.p[1]+20-P.y,s.p[2]-P.z);const d=X.length();return d<HARMR&&X.dot(F)>d*.5&&sight(P.x,P.y,P.z,s.p[0],s.p[1]+24,s.p[2])}
function pickEmitter(){rankThreats();const t=SW.list.find(t=>canLock(t.s));return t?t.s:null}
function magnum(){if(cool>0)return;cool=.5;if(SW.ammo<=0)return radio(null,bi('rNoHarm'));SW.tg=pickEmitter();if(!SW.tg)return radio(null,bi('rNoEmit'));const h=harms.find(h=>!h.on);if(!h)return;
 const r=racks[--SW.ammo];SW.fired++;h.on=true;h.t=0;h.site=SW.tg;h.err.set(0,0,0);h.near=1e9;h.p.copy(r.position).applyQuaternion(q0).add(P);h.v.copy(V).addScaledVector(F,30);h.m.visible=true;h.m.position.copy(h.p);h.m.quaternion.copy(q0);if(!h.site.react)h.site.react=lerp(...REACT,Math.random());
 mark('magnum');whoosh(h.p);buzz(35,[.5,.3,.2]);shake=Math.max(shake,.3);call('w_mag',bi('rMagnum'),1)}
function whoosh(p=P){const s=spot(p,{near:900,min:.6,dur:1.6});tone(420,s.t,.9,.13,'sawtooth',s.in,90);tone(95,s.t,.7,.4,'sine',s.in,45);burst(s,700,3600,.9,.7,.6,'bandpass')}
function stepHarms(dt){for(const h of harms){if(!h.on)continue;h.t+=dt;const s=h.site;A.set(s.p[0],s.p[1]+10,s.p[2]).add(h.err).sub(h.p);const d=A.length();A.y+=d>500?d*.1:0;A.normalize();let v=h.v.length();
  if(h.t>.3){X.copy(h.v).divideScalar(v);const a=Math.acos(clamp(X.dot(A),-1,1)),k=a>1e-4?Math.min(1,1.9*dt/a):1;X.lerp(A,k).normalize();h.v.copy(X).multiplyScalar(v)}
  v=Math.min(620,v+170*dt);h.v.setLength(v);h.p.addScaledVector(h.v,dt);h.m.position.copy(h.p);h.m.lookAt(X.copy(h.p).sub(h.v));
  for(let i=0;i<2;i++)puff(h.p.x-h.v.x*dt*i*.5,h.p.y-h.v.y*dt*i*.5,h.p.z-h.v.z*dt*i*.5,(Math.random()-.5)*3,1,(Math.random()-.5)*3,h.t<.5?'#6a6f7c':h.t<3?'#cbb79a':'#9aa4b8',h.t<.5?1.4:2.6,1.5,0);
  const gone=d>h.near+2&&h.near<120;h.near=Math.min(h.near,d);if(d<14||gone||h.p.y<ground(h.p.x,h.p.z)||h.t>16){h.on=false;h.m.visible=false;boom3(h.p.x,h.p.y,h.p.z);if(!s.dead&&Math.hypot(h.p.x-s.p[0],h.p.y-s.p[1]-10,h.p.z-s.p[2])<27)killSite(s)}}}
const boom3=(x,y,z,n=60)=>{for(let i=0;i<n;i++)puff(x,y+2,z,(Math.random()-.5)*50,Math.random()*42,(Math.random()-.5)*50,['#fff0c0','#ffb03c','#ff5a2c','#5a5f6c'][i%4],7,1.2+Math.random(),14);blast(X.set(x,y,z),1,{near:1500})};
function killSite(s){s.dead=true;s.on=false;s.track=0;blind(s);SW.kills++;siteUp(s.i,false);boom3(s.p[0],s.p[1]+8,s.p[2],130);mark('kill',s.i);call('w_kill',bi('rKill',nr(s),SW.kills,sites.length),1);buzz(40,[.6,.4,.25])}
// 中彈後他會放誘餌：其他正在追他的飛彈失去目標，8 秒內不會再有新的飛彈
function santaHit(r){r.on=false;r.m.visible=false;if(SW.over||got()===houses.length)return;SA.hp--;SW.gap=8;for(const m of rockets)if(m.on&&m.at&&!m.lure)m.lure={p:SA.p.clone().add(new T.Vector3(0,-60,0)),v:new T.Vector3(),t:30};for(let i=0;i<3;i++)stars3.push({p:SA.p.clone(),v:SA.v.clone().multiplyScalar(.35).add(new T.Vector3((i-1)*30,16+i*4,0)),t:3.4});for(let i=0;i<90;i++)puff(r.p.x,r.p.y,r.p.z,(Math.random()-.5)*44+SA.v.x*.5,(Math.random()-.5)*44,(Math.random()-.5)*44+SA.v.z*.5,['#ffd35c','#ff5548','#fff'][i%3],5,1.4,6);blast(r.p,.9,{near:1200});if(SA.hp>0)return call('w_hit',bi('rSantaHit',SA.hp),1);
 SW.over=.01;said.why='xSanta';mark('crash');boom3(SA.p.x,SA.p.y,SA.p.z,160);call('w_lost',bi('rSantaLost'),1)}
/* ---------- 聖誕老人投的禮物：落點一定準，用時間倒推初速 ---------- */
function stepParcels(dt){for(const h of houses){const d=h.s0-SA.s;if(h.sent||SW.over||d>300||d<0)continue;const g=gifts.find(g=>!g.on);if(!g)continue;h.sent=1;const t=g.T=d/SANTAV;g.on=true;g.t=0;g.h=h;g.p.copy(SA.p);g.p.y-=1.5;g.v.set((h.x-g.p.x)/t,(h.y+20*h.s-g.p.y)/t+G*t/2,(h.z-g.p.z)/t);g.m.visible=true}
 for(const g of gifts){if(!g.on)continue;g.t+=dt;g.v.y-=G*dt;g.p.addScaledVector(g.v,dt);g.m.position.copy(g.p);g.m.rotation.x+=dt*4;g.m.rotation.z+=dt*2.6;puff(g.p.x,g.p.y,g.p.z,0,0,0,'#ffd98a',1.8,.8,0);if(g.t<g.T)continue;const h=g.h;g.on=false;g.m.visible=false;h.hit=2;h.miss=0;h.beam.visible=false;mark('hit',{h,g:gifts.indexOf(g)});party(h);supply();SW.ammo=HARMN;chime(X.set(h.x,h.y+14*h.s,h.z));call(null,bi('rSantaGift',got(),houses.length),1)}}
/* ---------- 結束條件：全部送完並飛離最後一間；聖誕老人被擊落、自己墜毀就失敗 ---------- */
function stepWeasel(dt){if(!boosting)fuel=Math.min(1,fuel+dt*.02);if(fuel>.3)said.bingo=0;
 if(SW.over){if((SW.over+=dt)>3)return finish()}
 if(ra<1.2)return crash('xGround');const o=hitObs(P.x,P.y,P.z,2);if(o)return crash('xHouse');const e=edge(P.x,P.z);if(e>4330)return crash('xLost');AR.far=e>3850;
 if(!SW.over&&got()===houses.length&&SA.s>SW.last+500)return finish()}
/* ---------- 計分：送達 48、聖誕老人完好 22、摧毀雷達 20（4 座滿分）、自己完好 10 ---------- */
function weaselScore(){const n=got(),m=houses.length,win=n===m&&!said.why,a=Math.round(48*n/m),b=win?Math.round(22*(SA.hp-1)/(SANTAHP-1)):0,c=Math.min(20,Math.round(SW.kills*20/4)),d=win?Math.max(0,10-AR.hits*5):0;return{a,b,c,d,n,m,all:a+b+c+d,T2:{hit:win?1:0}}}
const weaselRows=q=>[[bi('sGifts'),`${q.n} / ${q.m}`,q.a+' / 48'],[bi('sSanta'),`${Math.max(0,SA.hp)} / ${SANTAHP}`,q.b+' / 22'],[bi('sKills'),bi('vKills',SW.kills,SW.quiets),q.c+' / 20'],[bi('sHurt'),AR.hits,q.d+' / 10']];
/* ---------- 威脅清單：依急迫程度排序，編號 1–8 在清單、HUD、警告器和小地圖都一樣 ----------
   順序：飛彈正飛向聖誕老人 → 快要對他開火 → 針對玩家 → 只是開機；已經有 HARM 飛過去的排最後。
   SW.list 每 0.1 秒更新一次；第一名是 SW.list[0]，HARM 會鎖定清單裡打得到的最前面那座（SW.tg）。 */
const nr=s=>s.i+1,fired=(s,you)=>rockets.some(r=>r.on&&!r.lure&&r.site===s&&!r.at===you);
function rankThreats(){const top=SW.list[0]&&SW.list[0].s;SW.list=SW.s.filter(s=>s.on&&!s.dead).map(s=>{const sam=fired(s,false),you=!sam&&s.at==='P',hit=sam||you&&fired(s,true),harm=inbound(s),eta=Math.max(0,(you?AIMT.p:AIMT.s)-s.track,s.cd,SW.gap);
  return{s,you,hit,harm,eta,k:(sam?0:!s.see?300:you?hit?195:200:100)+(harm?400:0)+(hit?0:eta)-(s===top?.6:0)}}).sort((a,b)=>a.k-b.k)}
// 相對機首的方位：度數（右為正）和八方位（0 正前方，順時針）
const turnTo=p=>wrap(Math.atan2(p[0]-P.x,-(p[2]-P.z))-Math.atan2(V.x,-V.z))/D2,octant=p=>(Math.round(turnTo(p)/45)+8)%8;
function threatList(x0,y0,z,rows){const u=z*.62,lh=z+7;const have=Math.min(rows,SW.list.length||3);g2.fillStyle='rgba(2,18,14,.62)';g2.beginPath();g2.roundRect(x0-5,y0-lh*.62,u*24+10,lh*(have+.24),5);g2.fill();if(!SW.list.length)return[['◆ AIMING AT SANTA',FOES],['◆ AIMING AT YOU',FOE],['□ HARM TARGET','#fff']].slice(0,rows).forEach(([t,c],i)=>tx(t,x0+u*2,y0+lh*i,z,'left',700,c));   // 沒有威脅時顯示圖例

 const show=SW.list.slice(0,rows),aim=SW.list.findIndex(t=>t.s===SW.tg);if(aim>=rows)show[rows-1]=SW.list[aim];   // HARM 要打的那座一定列出來
 show.forEach((t,i)=>{const y=y0+lh*i,s=t.s,a=Math.round(turnTo(s.p)/5)*5,k=t.you?FOE:FOES,c=(v,n,al,col)=>tx(v,x0+u*n,y,z,al,700,col);if(s===SW.tg)c('>',0);c(nr(s),4,'right',k);c(t.you?'YOU':'SANTA',5,'left',k);c(t.harm?'HARM':t.hit?'SAM':!s.see?'SRCH':t.eta>0?Math.ceil(t.eta)+'s':'RDY',11);c((P.distanceTo(X.set(...s.p))/1000).toFixed(1),19,'right');c(a?(a<0?'L':'R')+Math.abs(a):'AHD',20)})}
/* ---------- HUD：聖誕老人的方框、開機雷達的菱形、鎖定框、指向第一名的細線 ---------- */
function weaselHud(bs,blink,cy){const on=p=>p&&p[0]>16&&p[0]<pw-16&&p[1]>30&&p[1]<ph-20,arrow=(p,x,z,l)=>{if(!bs)return;const q=turnTo([x,0,z]),a=p&&Math.abs(q)<25?Math.atan2(p[1]-bs[1],p[0]-bs[0]):q<0?Math.PI-.15:.15;   // 左右和清單的 L／R 一致，不受側傾影響
  ln(bs[0]+Math.cos(a)*14,bs[1]+Math.sin(a)*14,bs[0]+Math.cos(a)*48,bs[1]+Math.sin(a)*48);tx(l,bs[0]+Math.cos(a)*62,bs[1]+Math.sin(a)*62,12,'center')};
 const sp2=SA.p,p=wPt(sp2.x,sp2.y+1,sp2.z),d=P.distanceTo(sp2),km=v=>(v/1000).toFixed(1),top=SW.list[0]&&SW.list[0].s,t=SW.tg;if(on(p)&&p[1]<ph-110){const r=Math.max(9,2400/d*3);pth(c=>{for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){c.moveTo(p[0]+a*r,p[1]+b*r*.45);c.lineTo(p[0]+a*r,p[1]+b*r);c.lineTo(p[0]+a*r*.45,p[1]+b*r)}});tx('SANTA '+km(d),p[0],p[1]+r+11,12,'center')}else if(!top)arrow(p,sp2.x,sp2.z,'S');
 for(const{s}of SW.list){if(s===t)continue;const q=wPt(s.p[0],s.p[1]+20,s.p[2]);if(on(q)){pth(c=>{c.moveTo(q[0],q[1]-11);c.lineTo(q[0]+11,q[1]);c.lineTo(q[0],q[1]+11);c.lineTo(q[0]-11,q[1]);c.closePath()},1.4);tx(nr(s),q[0],q[1]+1,11,'center');if(s===top)tx(km(P.distanceTo(X.set(...s.p)))+' MASKED',q[0],q[1]+20,12,'center')}else if(s===top)arrow(q,s.p[0],s.p[2],nr(s))}
 if(!t)return;const q=wPt(t.p[0],t.p[1]+20,t.p[2]),l=P.distanceTo(X.set(...t.p)),in_=l<KILLD;if(on(q)){pth(c=>c.rect(q[0]-15,q[1]-15,30,30));tx(nr(t),q[0],q[1]+1,14,'center');tx(km(l),q[0],q[1]-25,12,'center');if(SW.ammo>0&&!inbound(t)&&(blink||!in_))tx(in_?'KILL':'SUPPRESS',q[0],q[1]+26,in_?16:13,'center');else if(inbound(t))tx('HARM',q[0],q[1]+26,12,'center')}else if(t===top)arrow(q,t.p[0],t.p[2],nr(t))}
/* ---------- 戰況圖（仿 F/A-18 的 SA 頁面）：這一關取代小地圖和圓形警告器，機首朝上 ----------
   形狀代表是什麼：飛機＝自己、圓圈 S＝聖誕老人、菱形編號＝開機的雷達、尖角＝飛彈（朝飛行方向）、灰色小字＝關機的雷達、叉＝已摧毀、小屋＝下一間。
   顏色代表在打誰：橘＝聖誕老人（FOES）、紅＝你（FOE）、綠＝自己人（含 HARM）。白框＝HARM 會打的那座；虛線圈＝KILLD，兩條淡線之間才鎖得到。 */
const FOES='#ffb02e',FOE='#ff6b5e',SARNG=3000;
function saPage(blink){const small=ph<=480,r=small?clamp((ph-252)/2,44,72):Math.min(118,ph*.165),cx=pw-pad[1]-12-r,cy=pad[0]+(small?60:68)+r,h=Math.atan2(V.x,-V.z),c=Math.cos(h),n=Math.sin(h),k=r/SARNG,q=small?8:10;
 const at=(x,z)=>{x-=P.x;z-=P.z;return[(x*c+z*n)*k,(z*c-x*n)*k]},rim=([x,y],m=q)=>{const l=Math.hypot(x,y),f=l>r-m?(r-m)/l:1;return[x*f,y*f]},line=(a,b,col,w,dash=[])=>{g2.setLineDash(dash);g2.beginPath();g2.moveTo(...a);g2.lineTo(...b);g2.strokeStyle=col;g2.lineWidth=w;g2.stroke();g2.setLineDash([])};
 const top=SW.list[0],near=p=>{const l=Math.hypot(...p),m=q*2+3;return l>=m?p:l<1?[m,0]:[p[0]*m/l,p[1]*m/l]},S0=near(rim(at(SA.p.x,SA.p.z)));   // 太近就往外推一點，才不會和自己疊在一起
 g2.save();g2.translate(cx,cy);g2.beginPath();g2.arc(0,0,r,0,7);g2.fillStyle='rgba(2,18,14,.8)';g2.fill();g2.save();g2.clip();g2.lineJoin='round';
 g2.beginPath();NET.lines[0].forEach(([x,z],i)=>g2[i?'lineTo':'moveTo'](...at(x,z)));g2.strokeStyle='rgba(120,220,150,.2)';g2.lineWidth=Math.max(3,200*k);g2.stroke();
 for(const s of[-1,1])line([0,0],[s*r*.866,-r*.5],'rgba(77,255,124,.22)',1);
 g2.setLineDash([3,5]);g2.beginPath();g2.arc(0,0,KILLD*k,0,7);g2.strokeStyle='rgba(77,255,124,.45)';g2.lineWidth=1;g2.stroke();g2.setLineDash([]);
 for(const s of SW.s){if(s.on&&!s.dead)continue;const[x,y]=at(...[s.p[0],s.p[2]]);if(s.dead){line([x-3,y-3],[x+3,y+3],'rgba(255,255,255,.35)',1.3);line([x+3,y-3],[x-3,y+3],'rgba(255,255,255,.35)',1.3)}else tx(nr(s),x,y,small?9:11,'center',400,'rgba(200,212,220,.6)')}
 g2.restore();
 const next=houses.filter(h=>!h.hit).sort((a,b)=>a.s0-b.s0)[0];if(next){const[x,y]=rim(at(next.x,next.z));g2.beginPath();g2.moveTo(x-5,y+5);g2.lineTo(x-5,y-1);g2.lineTo(x,y-6);g2.lineTo(x+5,y-1);g2.lineTo(x+5,y+5);g2.closePath();g2.strokeStyle='#e8f1ff';g2.lineWidth=1.4;g2.stroke()}
 // 最急的那座：實線連到它在追的人
 if(top){const a=rim(at(top.s.p[0],top.s.p[2]));line(a,top.you?[0,0]:S0,top.you?FOE:FOES,1.6)}
 const dart=(m,v,col,fill,l)=>{const[x,y]=rim(at(m.x,m.z),6),e=Math.atan2(v.x,-v.z)-h;g2.save();g2.translate(x,y);g2.rotate(e);g2.beginPath();g2.moveTo(0,-l);g2.lineTo(l*.6,l*.7);g2.lineTo(0,l*.25);g2.lineTo(-l*.6,l*.7);g2.closePath();g2.lineJoin='round';g2.strokeStyle='rgba(0,14,8,.9)';g2.lineWidth=4;g2.stroke();g2.strokeStyle=col;g2.lineWidth=1.5;g2.stroke();if(fill){g2.fillStyle=col;g2.fill()}g2.restore();return[x,y]};
 for(const t of SW.list.slice().reverse()){const s=t.s,[x,y]=rim(at(s.p[0],s.p[2])),col=t.you?FOE:FOES,a=t.hit&&blink;g2.beginPath();g2.moveTo(x,y-q-2);g2.lineTo(x+q+2,y);g2.lineTo(x,y+q+2);g2.lineTo(x-q-2,y);g2.closePath();g2.fillStyle=a?col:'rgba(2,18,14,.95)';g2.fill();g2.strokeStyle=col;g2.lineWidth=t===top?2.4:1.4;g2.stroke();
  g2.font=`700 ${small?10:12}px "B612 Mono",monospace`;g2.textAlign='center';g2.textBaseline='middle';g2.fillStyle=a?'#06140e':col;g2.fillText(nr(s),x,y+1);if(s===SW.tg){g2.strokeStyle='#fff';g2.lineWidth=1.5;g2.strokeRect(x-q-3,y-q-3,q*2+6,q*2+6)}}
 for(const m of harms)if(m.on)line(dart(m.p,m.v,GN,true,small?5:6),rim(at(m.site.p[0],m.site.p[2])),'rgba(77,255,124,.6)',1,[2,3]);
 g2.beginPath();g2.arc(...S0,q-1,0,7);g2.fillStyle='#fff';g2.fill();g2.font=`700 ${small?10:13}px "B612 Mono",monospace`;g2.textAlign='center';g2.textBaseline='middle';g2.fillStyle='#c01f29';g2.fillText('S',S0[0],S0[1]+1);
 // 自己：俯視的戰機
 g2.beginPath();const w=small?.8:1;[[0,-9],[1.6,-3],[8,3],[8,5],[1.8,3.5],[1.8,6],[4.5,9],[-4.5,9],[-1.8,6],[-1.8,3.5],[-8,5],[-8,3],[-1.6,-3]].forEach(([x,y],i)=>g2[i?'lineTo':'moveTo'](x*w,y*w));g2.closePath();g2.strokeStyle='rgba(0,14,8,.9)';g2.lineWidth=3;g2.stroke();g2.fillStyle=GN;g2.fill();
 for(const m of rockets)if(m.on&&!m.lure){const col=m.at?FOES:FOE;if(m.src&&Math.hypot(m.p.x-m.src[0],m.p.z-m.src[2])*k<q+9)continue;   // 剛離架時先不畫，免得蓋住雷達編號
  line(dart(m.p,m.v,col,m.hot,small?6:8),m.at?S0:[0,0],col,1,[2,3])}
 g2.beginPath();g2.arc(0,0,r,0,7);g2.strokeStyle=GN;g2.lineWidth=1.5;g2.stroke();g2.restore();
 // 清單放在圖的正下方；手機下方是油門和按鈕，改放左邊
 const z=small?12:14,wd=z*.62*24;if(small){const hw=Math.min(268,pw/2-258);threatList(Math.max(pad[3]+8,pw/2-hw-44-wd),pad[0]+122,z,2)}else threatList(pw-pad[1]-12-wd,cy+r+20,z,ph<700?4:5)}
/* ---------- 測試用的自動駕駛：有開機的雷達就對準它，否則守在聖誕老人上方 ---------- */
function weaselHead(la,o){let s=SW.tg||SW.s.filter(s=>s.on&&s.at==='S').sort((a,b)=>Math.hypot(a.p[0]-P.x,a.p[2]-P.z)-Math.hypot(b.p[0]-P.x,b.p[2]-P.z))[0],x,y,z;if(s&&Math.hypot(s.p[0]-P.x,s.p[2]-P.z)>800){x=s.p[0];z=s.p[2];y=s.p[1]+130}else{onRoute(SA.s+500,ra4);x=ra4.x;z=ra4.z;y=ra4.y+230}
 const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz)||1,k=Math.min(1,la/d);o.x=P.x+dx*k;o.z=P.z+dz*k;for(let i=0;i<12;i++)for(const r of[300,600,900])y=Math.max(y,ground(P.x+Math.cos(i*.524)*r,P.z+Math.sin(i*.524)*r)+70);   // 飛在周圍山頂之上
 o.y=lerp(P.y,y,Math.min(1,k*2.2));return o}
