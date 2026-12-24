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
 for(const[r,n]of[[/Barcelona/i,'Threads'],[/Instagram/i,'Instagram'],[/MessengerForiOS|MessengerLite|Orca-Android|FB_IAB\/(MESSENGER|Orca)/i,'Messenger'],[/FBAN|FBAV|FB_IAB|FBIOS/i,'Facebook'],[/\bLine\//i,'LINE'],[/MicroMessenger/i,'微信'],[/musical_ly|BytedanceWebview|TikTok|trill_/i,'TikTok'],[/Twitter|TwitterAndroid/i,'X'],[/Snapchat/i,'Snapchat'],[/LinkedInApp/i,'LinkedIn'],[/Pinterest/i,'Pinterest'],[/KAKAOTALK/i,'KakaoTalk'],[/Discord/i,'Discord'],[/Slack/i,'Slack'],[/\bGSA\//,'Google App'],[/Claude/i,'Claude App']])if(r.test(u))return n;
 // unnamed web views: Android marks them "wv"; on iPhone they lack the word Safari
 if(/Android/.test(u)&&/;\s*wv\)/.test(u))return'App';
 if(/iPhone|iPad|iPod/.test(u)&&/AppleWebKit/.test(u)&&!/Safari\//.test(u))return'App';
 return''}
let noticeBack=null;
function appNotice(name){const app=!name||name==='App'?'某個 App 的內建瀏覽器':name+(/App$/.test(name)?' 內建的瀏覽器':' 的內建瀏覽器'),ios=/iPhone|iPad|iPod/.test(navigator.userAgent);
 $('wbt').textContent='這裡可能無法用傾斜操控';$('wbp').textContent=`你正在用${/^[A-Z]/.test(app)?' ':''}${app}，它通常不開放陀螺儀。要傾斜手機來飛，請改用手機的瀏覽器：`;
 $('wb1').textContent='點畫面角落的「⋯」或「⋮」選單。';$('wbn').textContent=ios?'Safari':'Chrome';$('wbu').textContent=PAGE;$('wbc').textContent='複製連結';noticeBack=document.activeElement;$('wb').hidden=false;$('wbc').focus({preventScroll:true})}
const closeNotice=()=>{$('wb').hidden=true;noticeBack?.focus?.({preventScroll:true})};
$('wbx').onclick=closeNotice;
$('wbc').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(PAGE);ok=true}catch(e){try{const s=getSelection();s.selectAllChildren($('wbu'));ok=document.execCommand('copy')}catch(q){}}$('wbc').textContent=ok?'已複製':'請長按上方連結複製'};
$('wb').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')closeNotice();if(e.key==='Tab'){e.preventDefault();(document.activeElement===$('wbc')?$('wbx'):$('wbc')).focus()}});
if(coarse&&inApp())appNotice(inApp());

const KT=1.944, FT=3.281, G=9.81, D2=Math.PI/180;

/* ---------- missions ---------- */
// The canyon runs towards -z from z=0 to the ridge at z=-len; the target basin and the escape wall lie beyond it.
// turns: [distance of this stretch, track angle at its end in degrees]. w: half width of the floor.
// obs: [distance, type, a, b]. houses: [distance, sideways offset]. ceil: height above the floor where radar sees you.
const LEVELS=[
 {name:'雪嶺峽谷',brief:'第一次出擊。谷底寬、彎道緩，先練貼地飛行和 CCIP 投放。',par:70,len:7000,w:74,rim:185,wall:95,ridge:170,far:260,ceil:135,mt:170,sams:1,wind:3,gust:.7,snow:1,
  turns:[[700,0],[800,22],[750,22],[800,-18],[700,-30],[700,-30],[800,18],[800,0]],
  houses:[[2150,-14],[4350,16]],
  obs:[[1100,'bridge',84],[1480,'cable',88,16],[2850,'pillars',34],[3500,'bridge',78],[4850,'cable',80,18],[5500,'arch',40,52]],
  sun:[-.62,.26,.4],top:'#2b4f95',mid:'#8c9fd0',low:'#ffc79b',lit:'#ffd2a0',mist:[-10,46,.3],cloud:.34,fog:.00034,stars:0,night:0,sea:null,rock:'#646a78',wood:'#2a4a3c',pal:['#c9d3e2','#b4bfd2','#7d8494',-150,120],water:['#23365f','#3f5a72'],tree:'pineS'},
 {name:'極光冰峽',brief:'夜間突防。谷底是結冰的峽灣，沒有地標幫你判斷高度，請盯緊雷達高度表。',par:84,len:8600,w:62,rim:215,wall:85,ridge:215,far:320,ceil:118,mt:210,sams:2,wind:-5,gust:1.1,snow:.8,
  turns:[[600,0],[700,30],[750,30],[750,-34],[500,-34],[700,-34],[800,36],[800,-8],[750,-8],[850,30],[700,0]],
  houses:[[1950,12],[3900,-14],[6250,0]],
  obs:[[850,'arch',42,50],[1350,'gondola',62],[2600,'bridge',74],[3150,'cable',74,18],[4550,'canes',26],[5050,'arch',36,46],[5550,'cable',70,16],[6900,'bridge',68]],
  sun:[.5,.6,.35],top:'#071030',mid:'#1c3a6b',low:'#3f7d92',lit:'#bcd8ff',mist:[-10,40,.25],cloud:.12,fog:.00036,stars:1,night:1,aur:1,sea:-1.5,rock:'#4a5670',wood:'#1f3d3c',pal:['#a9bcd8','#8ea3c4','#5b6880',20,140],water:['#0c2342','#3a7f92'],tree:'pineS'},
 {name:'薑餅大峽谷',brief:'最窄、最急、最多防空雪人。限時穿越，翻過山脊只有幾秒能瞄準。',par:98,len:10200,w:52,rim:235,wall:70,ridge:240,far:380,ceil:105,mt:150,sams:3,wind:6,gust:1.7,snow:.35,
  turns:[[450,0],[750,36],[750,36],[750,-42],[750,4],[750,4],[800,46],[350,46],[750,46],[900,-22],[400,-22],[700,-22],[850,10],[400,0]],
  houses:[[1850,-10],[4100,10],[6000,-8],[8000,0]],
  obs:[[800,'bridge',70],[1300,'cable',72,16],[2350,'pillars',31],[2950,'arch',34,44],[3450,'mill',-30],[4500,'cable',70,16],[4850,'bridge',62],[5200,'gondola',54],[5480,'arch',32,42],[6500,'canes',24],[7000,'cable',68,16],[7450,'bridge',64],[8600,'mill',30]],
  sun:[.66,.34,.1],top:'#31508f',mid:'#c48f8c',low:'#ffb27a',lit:'#ffc489',mist:[-10,50,.22],cloud:.3,fog:.00036,stars:0,night:0,sea:null,rock:'#a8694a',wood:'#3b4a30',pal:['#b07a55','#93664a','#7d5139',190,170],water:['#23365f','#3f5a72'],tree:'pine'}];
let lv=0,save={best:[],open:0,assist:true,music:true,tilt:true,inv:false,seen:false,won:null,fin:false,sens:{tr:1,tp:1,sr:1,sp:1}};
try{const s=JSON.parse(localStorage.getItem('sleighStrike1')||'null');if(s&&Array.isArray(s.best))save={...save,...s,sens:{...save.sens,...s.sens}}}catch(e){}
// 每一關是否投進過主目標。舊存檔沒有這一欄：沒投進主目標最多 72 分，超過就一定投進過
if(!Array.isArray(save.won))save.won=LEVELS.map((l,i)=>(save.best[i]||0)>72);
const allWon=()=>LEVELS.every((l,i)=>save.won[i]);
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
const TGT=1050, floorY=z=>{const L=LEVELS[lv],s=-z-L.len;return L.ridge*sm(-1000,-30,s)*(1-sm(40,640,s))+L.far*sm(TGT+330,TGT+880,s)};
const halfW=z=>{const L=LEVELS[lv],s=-z-L.len;return L.w*(.9+.3*noise(z/420,3))*(1-.12*sm(-500,0,s))+430*sm(60,560,s)};

let HG=null,PADS=[];
function rawGround(a,x,z){const L=LEVELS[lv],b=Math.abs(a),w=halfW(z),f=floorY(z),n=fbm(x/85,z/85);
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
