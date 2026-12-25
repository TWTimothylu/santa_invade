/* ================= 生存關卡（LEVELS 裡 arena:true 的那一關） =================
   開放地形、房子任意順序送、山頭上的 SAM 要看得到雪橇才會發射。
   地形和山谷路網在 core.js（layNet、peaks），這裡是規則：SAM 視線、飛彈、補給、計分、小地圖。 */
const BURN=3.5,BOOST=135,DRAGK=2.2e-4,TURNK=1.3e-3,SEE=2700,HIDE=30.5; // 飛彈燃燒秒數、推力加速度、空氣阻力、轉彎耗能；SAM 看得到的距離、貼地隱形高度（100 呎）
const AR={s:[],tick:0,gap:0,hits:0,dodge:0,out:0,done:0,i:0,awake:0};
const got=()=>houses.reduce((n,h)=>n+(h.hit?1:0),0);
const awakeFor=n=>Math.min(sites.length,4+Math.ceil(n*.6));
function arenaStart(){Object.assign(AR,{tick:0,gap:6,hits:0,dodge:0,out:0,done:0,awake:awakeFor(0)});AR.s=sites.map(p=>({p,track:0,cd:0,vis:false}));flares=8;tgt=null}
/* ---------- 自動駕駛的環狀航線（首頁背景和測試用） ---------- */
function arenaRoute(){const L=NET.loop,n=L.length,h=L.map(([x,z],i)=>{const b=L[(i+1)%n],dx=b[0]-x,dz=b[1]-z,l=Math.hypot(dx,dz)||1;let m=-1e9;for(const o of[-35,0,35])m=Math.max(m,ground(x-dz/l*o,z+dx/l*o));return m});
 const top=h.map((_,i)=>{let m=-1e9;for(let k=-2;k<=4;k++)m=Math.max(m,h[(i+k+n)%n]);return m});NET.y=top.map((_,i)=>{let s=0;for(let k=-3;k<=3;k++)s+=top[(i+k+n)%n];return s/7+50})}
function arenaAt(d,o){const L=NET.loop,n=L.length;let i=AR.i,b=1e18;for(let k=-3;k<12;k++){const j=(AR.i+k+n)%n,q=(L[j][0]-P.x)**2+(L[j][1]-P.z)**2;if(q<b){b=q;i=j}}if(b>2.5e5)L.forEach(([x,z],j)=>{const q=(x-P.x)**2+(z-P.z)**2;if(q<b){b=q;i=j}});AR.i=i;
 while(d>0){const a=L[i],c=L[(i+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(d<l){const t=d/l,j=(i+1)%n;o.x=lerp(a[0],c[0],t);o.z=lerp(a[1],c[1],t);o.y=lerp(NET.y[i],NET.y[j],t);return o}d-=l;i=(i+1)%n}
 o.x=L[i][0];o.z=L[i][1];o.y=NET.y[i];return o}
// 測試用的自動駕駛：前方看得到目標就直直飛過去，其餘時間沿著環狀航線
function arenaAim(la,o){arenaHead(la,o);let u=-9;const far=isW()?5.2:2.7,up=isW()?90:30;for(let t=.4;t<far;t+=.4){const x=P.x+V.x*t,z=P.z+V.z*t;u=Math.max(u,(ground(x,z)+up-P.y)/(sp*t))}if(isW()&&bot&&u>.5){const k=la/(Math.hypot(V.x,V.z)||1);o.x=P.x+V.x*k;o.z=P.z+V.z*k}   // 前方有山就先直直拉高，不轉彎
 o.y=Math.max(o.y,P.y+Math.min(u,.9)*Math.hypot(o.x-P.x,o.z-P.z));return o}
function arenaHead(la,o){arenaAt(la,o);if(!bot)return o;if(isW())return weaselHead(la,o);const L=NET.loop,w=houses.find(h=>{if(h.hit)return false;for(let k=2;k<26;k++){const q=L[(AR.i+k)%L.length];if(Math.hypot(q[0]-h.x,q[1]-h.z)<120)return true}});if(!w)return o;const dx=w.x-P.x,dz=w.z-P.z,d=Math.hypot(dx,dz);if(d>1100||d<300||(dx*V.x+dz*V.z)/(d*Math.hypot(V.x,V.z))<.6||!sight(P.x,P.y-25,P.z,w.x,w.y+45,w.z))return o;const k=Math.min(1,la/d);o.x=P.x+dx*k;o.z=P.z+dz*k;o.y=Math.max(ground(o.x,o.z)+45,lerp(P.y,w.y+52,Math.min(1,k*1.6)));return o}
/* ---------- 目標：離得近又在前方的優先，選定後不會一直跳 ---------- */
function pickTgt(){let best=null,b=1e18;const vx=V.x,vz=V.z,v=Math.hypot(vx,vz)||1;for(const h of houses){if(h.hit)continue;const dx=h.x-P.x,dz=h.z-P.z,d=Math.hypot(dx,dz)||1,q=(d+150)*(1.7-(dx*vx+dz*vz)/(d*v))*(h===tgt?.75:1);if(q<b){b=q;best=h}}return best}
/* ---------- SAM：有視線、在射程內、不是貼地飛，才追得到 ---------- */
function sight(x,y,z,a,b,c){const n=Math.ceil(Math.hypot(a-x,c-z)/45);for(let i=1;i<n;i++){const k=i/n;if(ground(x+(a-x)*k,z+(c-z)*k)>y+(b-y)*k)return false}return true}
function seesMe(p){const dx=P.x-p[0],dz=P.z-p[2],d=Math.hypot(dx,dz);if(d>SEE||d>900&&ra<HIDE)return false;return sight(p[0],p[1]+24,p[2],P.x,P.y,P.z)}
function stepSites(dt){const n=got(),aw=awakeFor(n);if(aw>AR.awake){AR.awake=aw;setTimeout(()=>st==='fly'&&radio(null,bi('rWake',aw)),2600)}
 AR.gap-=dt;AR.tick-=dt;const look=AR.tick<=0;if(look)AR.tick=.1;let m=0,any=false;
 for(let i=0;i<AR.s.length;i++){const s=AR.s[i];s.cd-=dt;if(i>=aw||T1<5){s.vis=false;s.track=0;continue}if(look)s.vis=seesMe(s.p);s.track=clamp(s.track+(s.vis?dt:-dt*1.3),0,3);any||=s.vis;m=Math.max(m,s.track)}
 expo=m;if(any)seen+=dt;
 if(expo>.15){if(!painted){painted=true;rwrTone('radar')}}else if(!expo)painted=false;
 lockWatch();
 const cap=n<5?1:n<9?2:3;if(AR.gap<=0&&missiles()<cap){const s=AR.s.filter(s=>s.vis&&s.track>1.9&&s.cd<=0).sort((a,b)=>b.track-a.track)[0];if(s){launch(s.p);s.cd=15;s.track=.6;AR.gap=Math.max(4,9-n*.45)}}}
/* ---------- 飛彈：燒 BURN 秒後熄火，之後只剩慣性，阻力和急轉都會耗掉速度 ---------- */
function flyRocket(r,dt){r.t+=dt;const hot=r.t<BURN;if(r.lure&&r.lure.t<=0)r.lure={p:r.p.clone().addScaledVector(r.v,3),v:new T.Vector3(),t:30};
 const at=r.lure||r.at,tp=at?at.p:P,tv=at?at.v:V;A.copy(tp).sub(r.p);const d=A.length();X.copy(tv).sub(r.v);const vc=-X.dot(A)/Math.max(d,1);let g=0;
 if(r.t>.35){Y3.copy(A).cross(X).divideScalar(d*d);X.copy(Y3).cross(A.normalize()).multiplyScalar(3.6*Math.max(vc,60));X.y+=G;const q=Math.min(1,(r.v.length()/300)**2)*22*G;if(X.length()>q)X.setLength(q);g=X.length();r.v.addScaledVector(X,dt)}
 r.v.y-=G*dt;const v=r.v.length(),dv=(hot?BOOST:0)-DRAGK*v*v-TURNK*g*g*Math.min(4,(300/Math.max(v,60))**2);r.v.multiplyScalar(Math.max(.05,1+dv*dt/v));r.p.addScaledVector(r.v,dt);
 r.d=d;r.hot=hot;r.out=!hot&&vc<0?(r.out||0)+dt:0;return d}
function stepRockets(dt){for(const r of rockets){if(!r.on)continue;const d=flyRocket(r,dt);
  r.m.position.copy(r.p);r.m.lookAt(X.copy(r.p).sub(r.v));if(r.hot){for(let i=0;i<2;i++)puff(r.p.x,r.p.y,r.p.z,(Math.random()-.5)*4,2,(Math.random()-.5)*4,i?'#fff0c0':'#ff8a3c',4.4,1.3,0)}else if(Math.random()<.35)puff(r.p.x,r.p.y,r.p.z,0,1,0,'#8a93a8',1.6,.7,0);
  if(d<8&&!r.lure){if(r.at){santaHit(r);continue}AR.hits++;if(rocketHit(r))return;continue}
  const ran=!r.hot&&(r.out>.9||r.v.length()<130),wall=r.p.y<ground(r.p.x,r.p.z);
  if(ran||wall||r.t>30||r.lure&&d<10){const near=r.p.distanceTo(P)<2500;rocketPop(r);if(r.at)continue;AR.dodge++;if(ran&&!r.lure){AR.out++;if(near)radio('r_outrun',bi('rOut'))}}}}
/* ---------- 送達：補燃料、補熱焰彈、修好雪橇 ---------- */
function supply(){fuel=Math.min(1,fuel+.4);flares=Math.min(8,flares+2);hurt=0}
function stepArena(dt){if(!boosting)fuel=Math.min(1,fuel+dt*.012);if(fuel>.3)said.bingo=0;
 if(ra<1.2)return crash('xGround');const o=hitObs(P.x,P.y,P.z,1.3);if(o)return crash('xHouse');
 tgt=pickTgt();const e=edge(P.x,P.z);if(e>4330)return crash('xLost');AR.far=e>3850;
 if(got()===houses.length&&!gifts.some(g=>g.on)&&(AR.done+=dt)>2.2)return finish()}
/* ---------- 計分：每間 6 分共 72，正中煙囪 10，全部送完才有時間 10 和完好 8 ---------- */
function arenaScore(){const n=got(),m=houses.length,all=n===m,bulls=houses.filter(h=>h.hit===2).length,a=Math.round(72*n/m),b=Math.round(10*bulls/m),c=all?Math.round(10*clamp(1-Math.max(0,-left)/120,0,1)):0,d=all?Math.max(0,8-AR.hits*4):0;return{a,b,c,d,n,m,bulls,all:a+b+c+d,T2:{hit:all?1:0}}}
const arenaRows=q=>[[bi('sGifts'),`${q.n} / ${q.m}`,q.a+' / 72'],[bi('sBull'),q.bulls,q.b+' / 10'],[bi('sTime'),clock(T1),q.c+' / 10'],[bi('sHurt'),AR.hits,q.d+' / 8'],[bi('sDodge'),bi('vOut',AR.dodge,AR.out),'']];
/* ---------- 小地圖：機首朝上，山谷、未送的房子、醒著的 SAM、飛彈 ---------- */
function scope(){const small=pw<480,r=small?36:ph<=480?52:74,cx=pw-pad[1]-12-r,cy=pad[0]+(small?60:68)+r,h=Math.atan2(V.x,-V.z),c=Math.cos(h),n=Math.sin(h),k=r/3000,at=(x,z)=>{x-=P.x;z-=P.z;return[(x*c+z*n)*k,(z*c-x*n)*k]};
 g2.save();g2.translate(cx,cy);g2.beginPath();g2.arc(0,0,r,0,7);g2.fillStyle='rgba(0,24,10,.62)';g2.fill();g2.save();g2.clip();
 g2.beginPath();for(const l of isW()?NET.lines.slice(0,1):NET.lines)l.forEach(([x,z],i)=>g2[i?'lineTo':'moveTo'](...at(x,z)));g2.strokeStyle='rgba(120,220,150,.4)';g2.lineWidth=Math.max(3,240*k);g2.lineJoin='round';g2.stroke();
 if(isW())markRadars(at);else AR.s.forEach((s,i)=>{const[x,y]=at(s.p[0],s.p[2]),on=i<AR.awake;if(on&&s.vis){g2.beginPath();g2.moveTo(0,0);g2.lineTo(x,y);g2.strokeStyle='#ff5a4a';g2.lineWidth=1.5;g2.stroke()}g2.beginPath();g2.moveTo(x,y-5);g2.lineTo(x+5,y+4);g2.lineTo(x-5,y+4);g2.closePath();g2.fillStyle=on?'#ff5a4a':'rgba(255,255,255,.35)';g2.fill()});
 g2.restore();
 for(const b of houses)if(!b.hit){let[x,y]=at(b.x,b.z);const l=Math.hypot(x,y),q=l>r-3?(r-3)/l:1;x*=q;y*=q;g2.fillStyle='#ffd35c';g2.fillRect(x-3,y-3,6,6);if(b===tgt){g2.strokeStyle='#fff';g2.lineWidth=1.5;g2.strokeRect(x-5.5,y-5.5,11,11)}}
 for(const m of rockets)if(m.on){const[x,y]=at(m.p.x,m.p.z);g2.beginPath();g2.arc(x,y,3.4,0,7);g2.fillStyle=m.hot?'#ff9a3c':'#cfd6e6';g2.fill()}
 if(isW())markSanta(at,r);
 g2.beginPath();g2.moveTo(0,-6);g2.lineTo(4,5);g2.lineTo(-4,5);g2.closePath();g2.fillStyle=GN;g2.fill();g2.beginPath();g2.arc(0,0,r,0,7);g2.strokeStyle=GN;g2.lineWidth=1.5;g2.stroke();g2.restore()}
/* ---------- 首頁的地圖 ---------- */
function arenaChart(L,w,h){const k=Math.min(w-16,h-16)/8000,p=(x,z)=>[(w/2+x*k).toFixed(1),(h/2+(z+3500)*k).toFixed(1)],d=NET.lines.map(l=>l.map((q,i)=>(i?'L':'M')+p(...q).join(' ')).join('')).join('');
 let s=`<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${d}" stroke="#b9c8df" stroke-width="13"/><path d="${d}" stroke="#e9eff8" stroke-width="7"/></g>`;
 for(const q of sites){const[x,y]=p(q[0],q[2]).map(Number);s+=`<path d="M${x} ${y-6}l6 10h-12z" fill="#c01f29"/>`}
 for(const b of houses){const[x,y]=p(b.x,b.z).map(Number);s+=`<path d="M${x-6} ${y+5}v-6l6-5 6 5v6z" fill="#e09a00" stroke="#7a4b00"/>`}
 const[x,y]=p(...NET.loop[0]).map(Number);return s+`<path d="M${x-6} ${y-6}l13 6-13 6 3-6z" fill="#2b3a8c"/>`}
