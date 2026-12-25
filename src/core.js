const $=id=>document.getElementById(id), T=window.THREE;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, ease=(r,dt)=>1-Math.exp(-r*dt);
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, coarse=matchMedia('(pointer:coarse)').matches;
// Screen size and pointer position as the player sees them. side: the page is upright, so the game is turned by 90 degrees.
let side=false,film_=false;const VW=()=>side?innerHeight:innerWidth, VH=()=>side?innerWidth:innerHeight, at2=e=>side?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY};
function turnPage(){side=coarse&&innerHeight>innerWidth&&!film_;const c=$('root').classList;c.toggle('side',side);c.toggle('short',VH()<=480);c.toggle('narrow',VW()<=760);c.toggle('thin',VW()<620)}
/* ---------- browsers built into other apps get no gyroscope: say so and point to the real browser ---------- */
const PAGE=location.hostname.endsWith('github.io')?location.origin+location.pathname:'https://claude.ai/artifact/7Wf73SU14ENqwRcGcD2HF9';
function inApp(u=navigator.userAgent){
 for(const[r,n]of[[/Barcelona/i,'Threads'],[/Instagram/i,'Instagram'],[/MessengerForiOS|MessengerLite|Orca-Android|FB_IAB\/(MESSENGER|Orca)/i,'Messenger'],[/FBAN|FBAV|FB_IAB|FBIOS/i,'Facebook'],[/\bLine\//i,'LINE'],[/MicroMessenger/i,'WeChat'],[/musical_ly|BytedanceWebview|TikTok|trill_/i,'TikTok'],[/Twitter|TwitterAndroid/i,'X'],[/Snapchat/i,'Snapchat'],[/LinkedInApp/i,'LinkedIn'],[/Pinterest/i,'Pinterest'],[/KAKAOTALK/i,'KakaoTalk'],[/Discord/i,'Discord'],[/Slack/i,'Slack'],[/\bGSA\//,'Google App'],[/Claude/i,'Claude App']])if(r.test(u))return n;
 // unnamed web views: Android marks them "wv"; on iPhone they lack the word Safari
 if(/Android/.test(u)&&/;\s*wv\)/.test(u))return'App';
 if(/iPhone|iPad|iPod/.test(u)&&/AppleWebKit/.test(u)&&!/Safari\//.test(u))return'App';
 return''}
let noticeBack=null;
function appNotice(name){const ios=/iPhone|iPad|iPod/.test(navigator.userAgent);
 $('wbt').innerHTML=bi('wTitle');$('wbp').innerHTML=bi('wBody',name==='App'?'':name||'');$('wb3').innerHTML=bi('w3',ios?'Safari':'Chrome');$('wbu').textContent=PAGE;$('wbc').innerHTML=bi('wCopy');noticeBack=document.activeElement;$('wb').hidden=false;$('wbc').focus({preventScroll:true})}
const closeNotice=()=>{$('wb').hidden=true;noticeBack?.focus?.({preventScroll:true})};
$('wbx').onclick=closeNotice;
$('wbc').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(PAGE);ok=true}catch(e){try{const s=getSelection();s.selectAllChildren($('wbu'));ok=document.execCommand('copy')}catch(q){}}$('wbc').innerHTML=bi(ok?'wCopied':'wHold')};
$('wb').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')closeNotice();if(e.key==='Tab'){e.preventDefault();(document.activeElement===$('wbc')?$('wbx'):$('wbc')).focus()}});
if(coarse&&inApp())appNotice(inApp());

const KT=1.944, FT=3.281, G=9.81, D2=Math.PI/180;

/* ---------- missions: names and briefings are m0..m2 and b0..b2 in i18n.js ---------- */
// The canyon runs towards -z from z=0 to the ridge at z=-len; the target basin and the escape wall lie beyond it.
// turns: [distance of this stretch, track angle at its end in degrees]. w: half width of the floor.
// obs: [distance, type, a, b]. houses: [distance, sideways offset]. ceil: height above the floor where radar sees you.
const LEVELS=[
 {par:70,len:7000,w:74,rim:185,wall:95,ridge:170,far:260,ceil:135,mt:170,sams:1,wind:3,gust:.7,snow:1,
  turns:[[700,0],[800,22],[750,22],[800,-18],[700,-30],[700,-30],[800,18],[800,0]],
  houses:[[2150,-14],[4350,16]],
  obs:[[1100,'bridge',84],[1480,'cable',88,16],[2850,'pillars',34],[3500,'bridge',78],[4850,'cable',80,18],[5500,'arch',40,52]],
  sun:[-.62,.26,.4],top:'#2b4f95',mid:'#8c9fd0',low:'#ffc79b',lit:'#ffd2a0',mist:[-10,46,.3],cloud:.34,fog:.00034,stars:0,night:0,sea:null,rock:'#646a78',wood:'#2a4a3c',pal:['#c9d3e2','#b4bfd2','#7d8494',-150,120],water:['#23365f','#3f5a72'],tree:'pineS'},
 {par:84,len:8600,w:62,rim:215,wall:85,ridge:215,far:320,ceil:118,mt:210,sams:2,wind:-5,gust:1.1,snow:.8,
  turns:[[600,0],[700,30],[750,30],[750,-34],[500,-34],[700,-34],[800,36],[800,-8],[750,-8],[850,30],[700,0]],
  houses:[[1950,12],[3900,-14],[6250,0]],
  obs:[[850,'arch',42,50],[1350,'gondola',62],[2600,'bridge',74],[3150,'cable',74,18],[4550,'canes',26],[5050,'arch',36,46],[5550,'cable',70,16],[6900,'bridge',68]],
  sun:[.5,.6,.35],top:'#071030',mid:'#1c3a6b',low:'#3f7d92',lit:'#bcd8ff',mist:[-10,40,.25],cloud:.12,fog:.00036,stars:1,night:1,aur:1,sea:-1.5,rock:'#4a5670',wood:'#1f3d3c',pal:['#a9bcd8','#8ea3c4','#5b6880',20,140],water:['#0c2342','#3a7f92'],tree:'pineS'},
 {par:98,len:10200,w:52,rim:235,wall:70,ridge:240,far:380,ceil:105,mt:150,sams:3,wind:6,gust:1.7,snow:.35,
  turns:[[450,0],[750,36],[750,36],[750,-42],[750,4],[750,4],[800,46],[350,46],[750,46],[900,-22],[400,-22],[700,-22],[850,10],[400,0]],
  houses:[[1850,-10],[4100,10],[6000,-8],[8000,0]],
  obs:[[800,'bridge',70],[1300,'cable',72,16],[2350,'pillars',31],[2950,'arch',34,44],[3450,'mill',-30],[4500,'cable',70,16],[4850,'bridge',62],[5200,'gondola',54],[5480,'arch',32,42],[6500,'canes',24],[7000,'cable',68,16],[7450,'bridge',64],[8600,'mill',30]],
  sun:[.66,.34,.1],top:'#31508f',mid:'#c48f8c',low:'#ffb27a',lit:'#ffc489',mist:[-10,50,.22],cloud:.3,fog:.00036,stars:0,night:0,sea:null,rock:'#a8694a',wood:'#3b4a30',pal:['#b07a55','#93664a','#7d5139',190,170],water:['#23365f','#3f5a72'],tree:'pine'},
 // 生存關卡：arena 為 true，不走峽谷，地形由 layNet()、peaks() 產生，規則在 arena.js。par 是時間滿分的秒數
 {arena:true,par:330,len:4600,w:150,rim:300,wall:200,ridge:0,far:0,ceil:9999,mt:300,sams:0,wind:4,gust:1.2,snow:1,
  turns:[[4600,0]],houses:[],obs:[],
  sun:[-.55,.36,-.5],top:'#2a2b62',mid:'#8a6f9e',low:'#ff9f78',lit:'#ffc09a',mist:[-10,70,.2],cloud:.3,fog:.00024,stars:0,night:0,sea:null,rock:'#5d6278',wood:'#2a4a3c',pal:['#c6cfe2','#aeb8d0','#737a90',-150,120],water:['#23365f','#3f5a72'],tree:'pineS'},
 // 潛行關卡：dark 為 true，規則和 lights 的寫法在 sneak.js。高度上限是山谷上緣，見 ceilY()
 {dark:true,par:140,len:13700,w:37,rim:240,wall:58,ridge:25,far:300,mt:210,sams:0,wind:2,gust:.5,snow:.45,
  turns:[[600,0],[600,36],[700,-26],[600,30],[500,30],[700,-34],[650,24],[650,-30],[450,-30],[700,32],[650,-28],[700,34],[500,34],[750,-30],[650,26],[650,-32],[600,20],[500,20],[700,-34],[650,26],[550,0],[650,0]],
  houses:[],obs:[[4350,'arch',36,46],[8750,'arch',35,44]],
  lights:[[1200,'swing',1,.6,0],[1900,'rim',1,.5,1],[2700,'twin',1,.6,0],[3700,'swing',-1,.65,2],[5150,'rim',-1,.65,2],[6150,'twin',1,.55,1],[6800,'swing',1,.7,4],[7700,'rim',1,.6,3],[9400,'swing',-1,.7,1],[10050,'twin',1,.7,3],[10650,'rim',-1,.6,5],[11150,'swing',1,.75,5],[11850,'twin',1,.6,2],[12500,'swing',-1,.75,3],[13150,'rim',-1,.7,1]],
  sun:[-.45,.62,-.3],top:'#050a1e',mid:'#16264d',low:'#33507a',lit:'#c4d4ff',mist:[-10,40,.2],cloud:.2,fog:.00042,stars:1,night:1,sea:null,rock:'#4a5470',wood:'#1d3338',pal:['#9fb0d0','#8294b8','#525d78',-150,120],water:['#0c2342','#3a7f92'],tree:'pineS'},
 // 教學關：school 為 true，又寬又直的山谷，課程在 school.js。放在最後面，前面各關的存檔編號才不會變
 {school:true,par:600,len:9600,w:135,rim:130,wall:120,ridge:0,far:200,ceil:122,mt:90,sams:0,wind:1,gust:.25,snow:.5,
  turns:[[2000,0],[800,6],[600,6],[1000,0],[5200,0]],houses:[[6300,0]],obs:[],
  sun:[-.5,.42,.35],top:'#2f62b5',mid:'#8fb4e6',low:'#ffe2bd',lit:'#ffe6c2',mist:[-10,46,.2],cloud:.3,fog:.00026,stars:0,night:0,sea:null,rock:'#6c7488',wood:'#2a4a3c',pal:['#d3dceb','#c0cce0','#868fa2',-150,120],water:['#23365f','#3f5a72'],tree:'pineS'},
 // 壓制防空關卡：arena 加上 sead，玩家開 F/A-18 護航，規則在 weasel.js，山谷路網是下面的 HORNET
 {arena:true,sead:true,par:220,len:4600,w:150,rim:300,wall:200,ridge:0,far:0,ceil:9999,mt:300,sams:0,wind:3,gust:.8,snow:.4,
  turns:[[4600,0]],houses:[],obs:[],
  sun:[-.6,.3,-.42],top:'#16305e',mid:'#5f86b8',low:'#ffc890',lit:'#ffdcb0',mist:[-10,70,.2],cloud:.34,fog:.0002,stars:0,night:0,sea:null,rock:'#5b6473',wood:'#2a4a3c',pal:['#ccd6e6','#b2bfd4','#737d8e',-150,120],water:['#23365f','#3f5a72'],tree:'pineS'}];
const STORY=3,TRAIN=5,isA=()=>!!LEVELS[lv].arena,isT=()=>!!LEVELS[lv].school,isW=()=>!!LEVELS[lv].sead;   // 前三關是主線，結局只看這三關
let lv=0,save={best:[],open:0,assist:true,picked:false,mute:false,vol:{all:1,voice:1,warn:1,music:1,fx:1,amb:1},tilt:true,inv:false,fp:false,won:null,fin:false,school:false,sens:{tr:1,tp:1,sr:1,sp:1,cr:.4,cp:.4}};
try{const s=JSON.parse(localStorage.getItem('sleighStrike1')||'null');if(s&&Array.isArray(s.best)){save={...save,...s,sens:{...save.sens,...s.sens},vol:{...save.vol,...s.vol}};if(s.music===false&&!s.vol)save.vol.music=0;delete save.music}}catch(e){}
// 每一關是否投進過主目標。舊存檔沒有這一欄：沒投進主目標最多 72 分，超過就一定投進過
if(!Array.isArray(save.won))save.won=LEVELS.slice(0,STORY).map((l,i)=>(save.best[i]||0)>72);
const allWon=()=>LEVELS.slice(0,STORY).every((l,i)=>save.won[i]);
const keep=()=>{try{localStorage.setItem('sleighStrike1',JSON.stringify(save))}catch(e){}};

/* ---------- noise ---------- */
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7+lv*17.3+5)*43758.5453;return s-Math.floor(s)};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)};
const fbm=(x,z)=>noise(x,z)*.55+noise(x*2.1+7,z*2.1)*.29+noise(x*4.3,z*4.3+3)*.16;
const rid=(x,z)=>1-Math.abs(noise(x,z)*2-1);
function ridged(x,z){const a=rid(x,z),b=rid(x*2.2+5,z*2.2),c=rid(x*4.7,z*4.7+8);return a*.6+a*b*.3+b*c*.14}
let seed=1;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};

/* ---------- canyon track: position and angle by distance ---------- */
const BACK=900, AHEAD=3300, PS=5; let PX=[],PA=[];
function layTrack(){const L=LEVELS[lv],n=Math.ceil((BACK+L.len+AHEAD)/PS)+2;PX=new Float32Array(n);PA=new Float32Array(n);
 const ang=s=>{let a0=0,d=0;for(const[l,a]of L.turns){if(s<d+l)return s<=d?a0:lerp(a0,a,sm(0,1,(s-d)/l));d+=l;a0=a}return a0};
 let x=0;for(let i=0;i<n;i++){const a=ang(i*PS-BACK)*D2;PA[i]=a;if(i)x+=Math.tan((a+PA[i-1])/2)*PS;PX[i]=x}
 const x0=PX[BACK/PS];for(let i=0;i<n;i++)PX[i]-=x0}
const tab=(A,z)=>{const u=clamp((BACK-z)/PS,0,A.length-1.001),i=Math.floor(u);return lerp(A[i],A[i+1],u-i)};
const pathX=z=>tab(PX,z), pathA=z=>tab(PA,z);
const across=(x,z)=>(x-pathX(z))*Math.cos(pathA(z));          // metres right of the centre line
// height of the canyon floor along the track: level, up to the ridge, down into the basin, then the escape wall
const TGT=1050, floorY=z=>{const L=LEVELS[lv],s=-z-L.len;if(L.arena)return 0;return L.ridge*sm(-1000,-30,s)*(1-sm(40,640,s))+L.far*sm(TGT+330,TGT+880,s)};
const halfW=z=>{const L=LEVELS[lv],s=-z-L.len;if(L.arena)return 4400;return L.w*(.9+.3*noise(z/420,3))*(1-.12*sm(-500,0,s))+430*sm(60,560,s)};

let HG=null,PADS=[];
/* ---------- 生存關卡的地形：環狀山谷加上中間交錯的支谷，其餘是山 ---------- */
// 座標以場地中心為原點，單位公尺，第二個數字往前（-z）為正；場地中心在 z=-3500
const RING=[[0,-2900],[1300,-2350],[2700,-2500],[3000,-900],[2000,100],[2900,1300],[2300,2700],[800,2300],[-500,3000],[-1900,2500],[-2100,1100],[-3100,200],[-2600,-1150],[-2400,-2400],[-1200,-2350]],
 SIDE=[[[2000,100],[700,-300],[-300,500],[-2100,1100]],[[1300,-2350],[600,-1300],[700,-300]],[[800,2300],[400,1400],[-300,500]],[[-2600,-1150],[-1200,-900],[600,-1300]]],
 // 自動駕駛的巡迴路線：沿著山谷經過全部 12 間房子
 TOUR=[...RING.slice(0,8),[400,1400],[-300,500],...RING.slice(10),RING[0],[1300,-2350],[600,-1300],[-1200,-900],[-2600,-1150],[-3100,200],[-2100,1100],[-1900,2500],[-500,3000],[800,2300],[400,1400],[-300,500],[700,-300],[600,-1300],[-1200,-900],[-2600,-1150],[-2400,-2400],[-1200,-2350]],
 // 房子放在彎道之間較直的地方才瞄得準：[第幾條山谷（0 是環狀）, 線上的第幾點，每段 7 點]
 HOMES=[[0,10],[0,17],[0,31],[0,45],[0,59],[0,73],[0,87],[0,101],[2,10],[1,17],[3,3],[4,3]],
 SAMS=[[1900,-1300],[-1900,-300],[1300,1100],[-1300,1900],[-300,-1800],[-600,-300],[3300,300],[-3400,1500],[-2000,-3000],[1500,3200]],
 KNOLL=[[1300,-300,90,150],[-1200,900,80,170],[1000,-1850,70,140],[2150,-2600,80,160],[2600,2000,85,180],[-2320,-1750,80,150]];
// 壓制防空關卡的路網，格式相同。RING 就是聖誕老人的航線，HOMES 要照航線順序排
const FROST={RING,SIDE,TOUR,HOMES,SAMS,KNOLL},LOOP2=[[0,-3000],[1500,-2500],[2650,-1500],[2300,-200],[900,400],[350,1450],[1300,2400],[0,3000],[-1500,2700],[-2600,1750],[-2000,500],[-800,-250],[-1100,-1350],[-2400,-1700],[-1500,-2800]],
 HORNET={RING:LOOP2,TOUR:LOOP2,SIDE:[[[900,400],[0,300],[-800,-250]],[[2650,-1500],[1300,-1100],[-1100,-1350]]],HOMES:[[0,12],[0,24],[0,38],[0,53],[0,67],[0,81]],
  SAMS:[[1700,-1700],[3400,-700],[1300,-600],[2300,1100],[-400,900],[2300,2700],[200,2100],[-1000,1700],[-2900,2900],[-3300,700],[-1900,-500],[-300,-2100]],KNOLL:[[1500,1500,80,150],[-1200,900,80,160]]};
const mapOf=()=>LEVELS[lv].sead?HORNET:FROST;
let NET=null;const edge=(x,z)=>Math.max(Math.abs(x),Math.abs(z+3500));
function layNet(){const{RING,SIDE,TOUR,KNOLL}=mapOf(),cat=(a,b,c,d,t)=>[0,1].map(i=>.5*(2*b[i]+(c[i]-a[i])*t+(2*a[i]-5*b[i]+4*c[i]-d[i])*t*t+(3*b[i]-a[i]-3*c[i]+d[i])*t*t*t)),w=([x,v])=>[x,-3500-v];
 const line=(P,shut,k)=>{const o=[],n=P.length,g=i=>shut?P[(i+n)%n]:P[clamp(i,0,n-1)];for(let i=0;i<(shut?n:n-1);i++)for(let j=0;j<k;j++)o.push(w(cat(g(i-1),g(i),g(i+1),g(i+2),j/k)));if(!shut)o.push(w(P[n-1]));return o};
 const a=line(RING,true,7),L=[[...a,a[0]],...SIDE.map(s=>line(s,false,7))],S=[];for(const l of L)for(let i=0;i<l.length-1;i++)S.push([...l[i],l[i+1][0]-l[i][0],l[i+1][1]-l[i][1]]);
 NET={loop:line(TOUR,true,30),lines:L,segs:S.map(s=>[...s,s[2]*s[2]+s[3]*s[3]])};
 // 岩柱往旁邊推，讓山谷中線一定有路可走
 NET.knoll=KNOLL.map(([a,b,r,k])=>{let x=a,z=-3500-b;for(let i=0;i<40&&netD(x,z)<r*1.5+30;i++){const c=netD(x,z),u=netD(x+8,z)-c,v=netD(x,z+8)-c,l=Math.hypot(u,v)||1;x+=u/l*8;z+=v/l*8}return[x,z,r,k]})}
function netD(x,z){let b=1e18;for(const s of NET.segs){const dx=x-s[0],dz=z-s[1],t=clamp((dx*s[2]+dz*s[3])/s[4],0,1),e=dx-s[2]*t,f=dz-s[3]*t,d=e*e+f*f;if(d<b)b=d}return Math.sqrt(b)}
function peaks(x,z){const n=fbm(x/90,z/90),u=noise(x/340+3,z/340)-.5,v=noise(x/340,z/340+9)-.5,d=netD(x+u*130,z+v*130),w=125+75*noise(x/520,z/520+5),f=95*noise(x/1500+3,z/1500),t=clamp((d-w)/240,0,1),st=t*5+n*.8,step=(Math.floor(st)+sm(.25,.95,st-Math.floor(st))-n*.8)/5;
 let h=f+(n-.4)*6*sm(20,90,d)+(120+ridged(x/640,z/640)*430+ridged(x/230+4,z/230)*70+n*24)*(sm(0,1,t)*.55+clamp(step,0,1)*.45)+sm(3500,4200,edge(x,z))*420;
 for(const[a,b,r,k]of NET.knoll){const q=Math.hypot(x-a,z-b);if(q<r*2)h=Math.max(h,f+k*(1+n*.3)*sm(r*1.5,r*.4,q+n*30))}
 for(const p of PADS){const q=Math.hypot(x-p.x,z-p.z);if(q<p.r*2)h=lerp(p.y,h,sm(p.r,p.r*2,q))}return h}
function rawGround(a,x,z){if(NET)return peaks(x,z);const L=LEVELS[lv],b=Math.abs(a),w=halfW(z),f=floorY(z),n=fbm(x/85,z/85);
 const warp=(fbm(x/70+9,z/70)-.5)*44,t=clamp((b+warp*sm(w-30,w+20,b)-w)/L.wall,0,1),st=t*5+n*.8;
 const step=(Math.floor(st)+sm(.25,.95,st-Math.floor(st))-n*.8)/5, prof=sm(0,1,t)*.45+clamp(step,0,1)*.55;
 const rim=Math.max(f+70,L.rim*(.86+.3*noise(z/600+4,a>0?1:7)));
 let h=f+(n-.4)*5*sm(4,40,b);
 if(L.sea!=null)h-=9*(1-sm(w*.62,w*.95,b))*(1-sm(3,30,f));
 h+=(rim-f)*prof+ridged(x/330+9,z/330)*L.mt*sm(L.wall*.7,620,b-w)+sm(20,200,b-w)*n*14;
 for(const p of PADS){const d=Math.hypot(x-p.x,z-p.z);if(d<p.r*2)h=lerp(p.y,h,sm(p.r,p.r*2,d))}
 return h}
function ground(x,z){if(!HG)return rawGround(across(x,z),x,z);
 const u=clamp((BACK-z)/HG.dz,0,HG.nr-1.001),i=Math.floor(u),f=u-i,a=clamp(across(x,z),-HG.max,HG.max),U=HG.u;let lo=0,hi=U.length-1;
 while(hi-lo>1){const m=(lo+hi)>>1;U[m]<=a?lo=m:hi=m}
 const g=(a-U[lo])/(U[lo+1]-U[lo]),k=i*U.length+lo,H=HG.h,n=U.length;return lerp(lerp(H[k],H[k+1],g),lerp(H[k+n],H[k+n+1],g),f)}
const surf=(x,z)=>Math.max(ground(x,z),LEVELS[lv].sea??-9999);

function boot(){
