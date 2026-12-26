/* ================= 教學關（LEVELS 裡 school:true 的那一關） =================
   一課一張說明卡（狀態 brief，遊戲停住），按開始後實際操作，做到了就換下一課；撞毀、錯過都只是重來這一課。
   LESSONS：k 是名稱（文字是 i18n.js 的 s_k、d_k、o_k0、o_k1…），at／h／sp 是起點距離、離地高度、速度，end 是飛過頭的距離，
   force 是這一課強制的操控方式（true 輔助、false 真實），keys 是說明卡上列的操作。過關條件寫在 DO。
   飛彈用生存關卡的 flyRocket()，會熄火；無線電字幕在這一關不顯示，避免和任務提示疊在一起。 */
const LESSONS=[
 {k:'steer',at:200,h:70,sp:140,end:3850,force:true,need:3,keys:['turn','climb','dive']},
 {k:'level',at:600,h:200,sp:150,end:6500,force:true,keys:['turn']},
 {k:'roll',at:600,h:200,sp:150,end:6500,force:false,keys:['turn']},
 {k:'gates',at:200,h:70,sp:140,end:3850,force:false,need:3,keys:['turn','climb']},
 {k:'mode'},
 {k:'power',at:600,h:150,sp:140,end:7500,keys:['up','ab','brake']},
 {k:'low',at:600,h:190,sp:150,end:6500,keys:['dive','climb']},
 {k:'bomb',at:4700,h:115,sp:135,end:6900,keys:['drop','turn']},
 {k:'flare',at:1900,h:110,sp:150,end:8600,keys:['flare']},
 {k:'run',at:1900,h:110,sp:160,end:8800,keys:['ab','up']}];
const RINGS=[[1050,0,72],[1850,34,84],[2650,-30,60],[3450,16,95]],RINGR=31;
const SC={n:0,p:0,t:0,hold:0,ok:0,hit:0,bad:'',arg:[],force:null,src:null,shot:0,burn:0,rings:[],next:0,got:0,picked:''};
const lesson=()=>LESSONS[SC.n];
// 這一刻用哪一種操控：教學中的某幾課會強制，其他時候看玩家的設定
const asst=()=>isT()&&SC.force!=null?SC.force:save.assist;
const newbie=()=>!save.school&&!save.best.some(Boolean);
// 沒玩過的人看完或略過開場後，先帶到教學關
function firstStop(){if(newbie()&&lv!==TRAIN){lv=TRAIN;build()}}
function layRings(own){SC.rings=RINGS.map(([d,a,h])=>{const z=-d,g=pathA(z),m=own(new T.Mesh(new T.TorusGeometry(RINGR,1.5,8,48),new T.MeshBasicMaterial({color:'#ffd35c',toneMapped:false,fog:false})));m.position.set(pathX(z)+a*Math.cos(g),floorY(z)+h,z+a*Math.sin(g));m.rotation.y=-g;return m})}
function paintRings(){const on=lesson().need&&st!=='home';SC.rings.forEach((m,i)=>{m.visible=!!on&&i>=SC.next;m.material.color.set(i===SC.next?'#ffd35c':'#8a7a4a')})}
/* ---------- 流程 ---------- */
function schoolStart(){SC.n=0;SC.picked='';$('radio').hidden=true;openLesson()}
function openLesson(bad='',...arg){const L=lesson(),h=houses[0];Object.assign(SC,{p:0,t:0,hold:0,ok:0,hit:0,bad,arg,src:null,shot:0,burn:0,next:0,got:0,force:L.force??null});
 const at=L.at??600;place(-at,L.sp||150);P.y=floorY(-at)+(L.h||150);V.y=0;V.setLength(L.sp||150);q0.setFromEuler(E.set(0,-Math.atan2(V.x,-V.z),0));axes();
 fuel=1;flares=L.k==='run'?0:6;said={};painted=false;lastLaunch=0;toneEnd=0;chk=0;dropped=false;gmax=1;h.hit=0;h.miss=null;h.tried=0;h.beam.visible=true;paintRings();show('brief');paintCard()}
function goLesson(){if(st!=='brief')return;audio();for(const k in key)key[k]=false;ky.x=ky.y=0;zero=null;show('fly')}
function nextLesson(){if(++SC.n>=LESSONS.length)return graduate();openLesson()}
function graduate(){SC.n=LESSONS.length-1;SC.force=null;save.school=true;keep();show('end');hush();play('r_home',.8);panel(()=>[-1,bi('tPass'),[[bi('tLess'),`${LESSONS.length} / ${LESSONS.length}`],[bi('control'),bi(save.assist?'assist':'real')]],'grad'])}
const passed=(wait=1.7)=>{SC.ok=wait;[0,4,7,12].forEach((n,i)=>tone(659*Math.pow(2,n/12),i*.07,.5,.14))};
/* ---------- 每一課的過關條件，回傳 true 就過關 ---------- */
const flyRings=()=>{const r=SC.rings[SC.next];if(r&&P.z<=r.position.z){const d=Math.hypot(P.x-r.position.x,P.y-r.position.y);if(d<RINGR+2){SC.got++;tone(988,0,.3,.16);tone(1319,.08,.4,.14)}else tone(220,0,.3,.14,'triangle');SC.next++;paintRings()}
 if(SC.next<RINGS.length)return false;if(SC.got>=lesson().need)return true;openLesson('fRing',SC.got)};
const held=(c,dt,s)=>(SC.hold=c?SC.hold+dt:0)>=s, step2=()=>{SC.p++;SC.hold=0;tone(988,0,.25,.13)};
const DO={steer:flyRings,gates:flyRings,
 level(dt){const b=Math.abs(phi)/D2,free=Math.abs(inp.x)<.15;if(!SC.p){if(b>30)step2()}else return held(free&&b<5,dt,.6)},
 roll(dt){const b=Math.abs(phi)/D2,free=Math.abs(inp.x)<.15;if(!SC.p){if(b>25)step2()}else if(SC.p===1){if(held(free&&b>20,dt,1.5))step2()}else return held(b<8,dt,.8)},
 power(dt){if(!SC.p){if(boosting)SC.hold+=dt;if(SC.hold>1.8)step2()}else return sp*KT<260&&brake>.3},
 low(dt){if(!SC.p){if(SC.t>1&&!expo)step2()}else return held(ra<61,dt,4)},
 bomb(){const h=houses[0];if(h.hit){SC.ok=0;passed(3.6);return false}if(P.z<h.z-160&&!gifts.some(g=>g.on&&g.h))openLesson(h.miss!=null?'fMiss':'fNone',Math.round(h.miss||0))},
 flare(){const r=rockets.find(r=>r.on);if(!SC.p){if(r)step2()}else if(!r&&!hurt){if(SC.shot>1)return true;openLesson('fAgain')}if(r?.lure)SC.shot=2},
 run(dt){const r=rockets.find(r=>r.on);if(boosting)SC.burn+=dt;if(!SC.p){if(SC.shot)step2()}else if(!r&&!hurt)return true}};
/* ---------- 雷達與飛彈：低空課照高度，飛彈課從後方的 SAM 發射：放誘餌課約 1.1 公里（不放就會被打中），甩飛彈課約 1.5 公里（不加速會被打中） ---------- */
function schoolSam(dt){const k=lesson().k,live=chased();if(SC.ok){expo=Math.max(0,expo-dt*2);locked=0;return stepRockets(dt)}
 if(k==='low'){if(P.y>floorY(P.z)+LEVELS[lv].ceil)expo=Math.min(1.2,expo+dt);else expo=Math.max(0,expo-dt*1.5)}
 else if(k==='flare'||k==='run'){const far=k==='flare'?1130:1450,s=sites.reduce((a,b)=>Math.abs(b[2]-P.z-far)<Math.abs(a[2]-P.z-far)?b:a),d=s[2]-P.z;
  if(!SC.shot){SC.src=s;if(k==='flare'?SC.t>1.5:SC.burn>2.5||SC.t>9)expo=Math.min(1.3,expo+dt);if(expo>1.2&&Math.abs(d-far)<170){launch(s);SC.shot=1}}else expo=live?1:Math.max(0,expo-dt*2);if(k==='flare')flares=Math.max(flares,1)}
 else expo=0;
 if(expo>.15){if(!painted){painted=true;rwrTone('radar')}}else if(!expo)painted=false;
 lockWatch();stepRockets(dt)}
function stepSchool(dt){const L=lesson();SC.t+=dt;
 if(ra<1.2)return crash('xGround');const o=hitObs(P.x,P.y,P.z,1.3);if(o)return crash('xHouse');
 if(SC.ok){if((SC.ok-=dt)<=0){SC.ok=0;return nextLesson()}return paintTask()}
 if(hurt){if((SC.hit+=dt)>1.2)return openLesson('fHit');return paintTask()}
 if(DO[L.k](dt))passed();if(st!=='fly')return;
 if(!SC.ok){if(-P.z>L.end)return openLesson('fEnd');if(Math.abs(across(P.x,P.z))>520||P.y>760||P.z>-L.at+250)return openLesson('fOut')}
 paintTask()}
/* ---------- 畫面：任務提示與說明卡 ---------- */
// 任務提示裡的數字：圈數、剩餘秒數、飛彈距離
function taskArg(){const k=lesson().k;if(lesson().need)return[SC.got,lesson().need];if(k==='low'&&SC.p)return[Math.max(0,4-SC.hold).toFixed(0)];if(k==='flare'||k==='run'){const r=rockets.find(r=>r.on);return[r?Math.round(r.p.distanceTo(P)/50)*50:0,r&&!r.hot]}return[]}
function paintTask(){const k=lesson().k;let id=`o_${k}${lesson().need?0:SC.p}`;if(k==='flare'&&SC.p){const r=rockets.find(r=>r.on);id=!r||r.lure?'o_flare3':r.p.distanceTo(P)<1000?'o_flare2':id}
 const s=`<b>${SC.n+1}/${LESSONS.length}</b>`+(SC.ok?bi('tGood'):hurt?bi('fHit'):bi(id,...taskArg())),e=$('task');if(e.dataset.s!==s){e.dataset.s=s;e.innerHTML=s;e.className=SC.ok?'good':id==='o_flare2'?'now':''}}
// 目前用哪一種裝置，決定說明卡上的按鍵寫法
const device=()=>PAD.on?'pad':coarse?gyro?'tilt':'touch':'keys';
function howTo(c){const d=device(),up=save.inv?'↓':'↑',dn=save.inv?'↑':'↓',st2=en(d==='tilt'?'cTilt':'cStick'),lev=en('cLever');
 return{turn:{keys:'A D',pad:'L stick ← →',x:st2+' ← →'},climb:{keys:save.inv?'W':'S',pad:'L stick '+dn,x:st2+' '+dn},dive:{keys:save.inv?'S':'W',pad:'L stick '+up,x:st2+' '+up},up:{keys:'↑',pad:'R stick ↑',x:lev+' ↑'},
  ab:{keys:'Shift',pad:padName('RT','R2'),x:lev+' ↑↑'},brake:{keys:'B',pad:padName('LT','L2'),x:lev+' ↓↓'},drop:{keys:en('kSpace'),pad:padName('A','✕'),x:en('drop')},flare:{keys:'F',pad:padName('B','○'),x:en('flare')}}[c][d]??{turn:st2+' ← →',climb:st2+' '+dn,dive:st2+' '+up,up:lev+' ↑',ab:lev+' ↑↑',brake:lev+' ↓↓',drop:en('drop'),flare:en('flare')}[c]}
function paintCard(){const L=lesson(),m=L.k==='mode',t=device()==='touch'||device()==='tilt';$('lnum').innerHTML=bi('tNum',SC.n+1,LESSONS.length);$('lttl').innerHTML=bi('s_'+L.k);$('ltxt').innerHTML=bi('d_'+L.k);$('lart').innerHTML=lessonArt(L.k);$('lart').hidden=m;
 $('lbad').hidden=!SC.bad;$('lbad').innerHTML=SC.bad?bi(SC.bad,...SC.arg):'';
 $('lkeys').innerHTML=(L.keys||[]).map(c=>`<li><kbd>${howTo(c)}</kbd>${bi({turn:'cTurn',climb:'cClimb',dive:'cDive',up:'kThr',ab:t?'cAbT':'cAbK',brake:t?'cBrT':'cBrK',drop:'kDrop',flare:'kFlare'}[c])}</li>`).join('');
 $('lcmp').hidden=!m;$('lrow').hidden=m;$('lgo').innerHTML=bi('tGo');$('lskip').innerHTML=bi('tSkip');if(m)$('lcmp').innerHTML=[['1','assist','mA'],['0','real','mR']].map(([v,n,d])=>`<button data-m="${v}"><b>${bi(n)}</b><span>${bi(d)}</span><i>${bi('mUse')}</i></button>`).join('');
 // 晚一點才給焦點，免得還按著投放鍵就把說明卡跳過
 setTimeout(()=>{if(st==='brief'&&!PAD.on&&!coarse)(m?$('lcmp').firstElementChild:$('lgo')).focus({preventScroll:true})},450)}
$('lgo').onclick=goLesson;$('lskip').onclick=nextLesson;
$('lcmp').onclick=e=>{const b=e.target.closest('button');if(!b)return;save.assist=b.dataset.m==='1';save.picked=true;keep();nextLesson()};
// 說明卡的小圖，160×110，用 HUD 的綠色線條
function lessonArt(k){const g='#4dff7c',y='#ffd35c',w='#fff',l=(d,c=g,q='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ${q}/>`,c=(x,y,r,s=g,q='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${s}" stroke-width="2.2" ${q}/>`,t=(x,y,s,f=g,z=11,a='middle')=>`<text x="${x}" y="${y}" fill="${f}" font-size="${z}" text-anchor="${a}">${s}</text>`,fpm=(x,y)=>c(x,y,5)+l(`M${x-15} ${y}h10M${x+5} ${y}h10M${x} ${y-5}v-6`),ship=(x,y,a)=>`<g transform="translate(${x} ${y}) rotate(${a})">${l('M-20 0H-6M6 0H20',w)}${c(0,0,6,w)}${l('M0 -6v-8',w)}</g>`,gd='M4 100h152',mis=(x,y,a,f)=>`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 -8l5 13-5-3-5 3z" fill="${f?g:'none'}" stroke="${g}" stroke-width="1.8"/></g>`,ar=(x,y)=>l(`M${x} ${y}h18m-6 -5l6 5-6 5`,y===0?g:'#9fb0d0');
 const rings=c(92,48,27,y)+c(38,68,12,'#8a7a4a')+fpm(92,48)+l('M44 96Q60 60 84 50',g,'stroke-dasharray="4 5"');
 return`<svg viewBox="0 0 160 110" aria-hidden="true">`+({steer:rings,gates:rings,
  level:ship(38,52,32)+ar(70,52)+ship(120,52,0)+t(38,96,'35°')+t(120,96,'0°'),
  roll:ship(38,52,32)+ar(70,52)+ship(120,52,32)+t(38,96,'35°')+t(120,96,'35°'),
  power:l('M80 12V98','#9fb0d0')+l('M62 44H98',y)+t(106,34,'A/B',y,13,'start')+t(106,62,'MIL',g,13,'start')+t(106,98,'BRAKE',w,11,'start')+`<rect x="66" y="50" width="28" height="13" rx="3" fill="#fff"/>`+l('M48 66V22m-6 8l6-8 6 8',y),
  low:l('M4 96L34 88L60 98L96 92L156 98',w)+l('M4 46H156',g,'stroke-dasharray="6 5"')+t(152,40,'RADAR',g,10,'end')+l('M20 24Q56 26 74 60T132 76m-9 -5l9 5-9 4',y),
  bomb:`<rect x="62" y="56" width="36" height="36" fill="none" stroke="${g}" stroke-width="2.2"/>`+fpm(80,20)+l('M80 26V62')+c(80,74,11)+`<circle cx="80" cy="74" r="2.600" fill="${g}"/>`+t(122,78,'REL',g,15),
  flare:c(56,55,42)+l('M56 13v7M56 90v7M14 55h7M91 55h7M51 55h10M56 49v12')+t(34,82,'6',g,14)+l('M34 66l11 11-11 11-11-11z')+mis(47,65,45,1)+[[112,34],[128,52],[116,74]].map(([x,q])=>`<path d="M${x} ${q-9}l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="${y}"/>`).join(''),
  run:mis(24,80,60,1)+`<path d="M4 92l14 -8" stroke="#ff8a2b" stroke-width="5" stroke-linecap="round"/>`+mis(74,56,72,0)+t(74,82,'COAST',g,10)+l('M88 50L112 38',g,'stroke-dasharray="3 5"')+ship(134,28,0)+t(134,54,'A/B',y,12)}[k]||'')+'</svg>'}
