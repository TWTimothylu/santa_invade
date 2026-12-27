/* ---------- 手把（Xbox、PlayStation 等標準對應） ----------
   padFrame() 每格讀一次，飛行和所有選單共用；readInput() 只拿結果 PAD.x、PAD.y。
   瀏覽器要等玩家按過任一鍵才會交出手把，而且第 0 格可能是空的或被別的裝置占走，所以取「最近有動作」的那一支。 */
const PAD={on:false,i:-1,x:0,y:0,ps:false,was:[],seen:{},layer:null,wait:0,dir:'',rep:0};
function padPick(){let l=[];try{l=[...(navigator.getGamepads?.()||[])].filter(g=>g&&g.connected!==false)}catch(e){}
 for(const g of l){const now=[...g.buttons.map(b=>b.pressed||b.value>.5?1:0),...g.axes],old=PAD.seen[g.index];PAD.seen[g.index]=now;
  // 第一次看到時只認按鍵：有些裝置的軸靜止時就停在 -1
  if(old?now.some((v,i)=>Math.abs(v-(old[i]||0))>(i<g.buttons.length?.5:.08)&&Math.abs(v)>.3):now.slice(0,g.buttons.length).some(v=>v)){PAD.i=g.index;if(!PAD.on){padShow(true,g);PAD.layer=null}}}   // 叫醒手把的那一下只亮出焦點，不會按到東西
 return l.find(g=>g.index===PAD.i)||l.find(g=>g.mapping==='standard')||l[0]||null}
function padShow(on,g){PAD.on=on;if(g)PAD.ps=/playstation|dualsense|dualshock|054c/i.test(g.id);if(!on)padRing();if(!$('set').hidden)drawSet();if(st==='home')menu()}
const padName=(x,p)=>PAD.ps?p:x;
const padKeys=()=>[['L stick','kSteer'],['R stick ↕','kThr'],[padName('A','✕'),isW()?'kHarm':'kDrop'],[padName('B','○'),'kFlare'],[padName('RT','R2'),'kBoost'],[padName('LT','L2'),'kBrake'],[padName('Y','△'),'kView'],[padName('☰','Options'),'kPause']];
// 目前在最上層的畫面，以及裡面看得到、可以選的東西
function padLayer(){if(!$('wb').hidden)return $('wb');for(const k of['splash','set'])if(!$(k).hidden)return $(k);return{home:$('home'),pause:$('panel'),end:$('panel'),brief:$('lesson'),replay:$('mrep'),intro:$('intro')}[st]||null}
const padItems=e=>[...e.querySelectorAll('button,.sl')].filter(b=>!b.disabled&&b.getClientRects().length);
const padFirst=(e,l)=>l.find(b=>b.matches(e.id==='lesson'?'.go,#lcmp button':e.id==='splash'?'#ask .top':e.id==='set'?'#stabs [aria-selected=true]':e.id==='wb'?'#wbx':e.id==='mrep'?'#rplay':'.go'))||l[0];
// 外框用 .pf 標示，不靠 :focus，視窗沒有取得焦點時也看得到
const padFocus=b=>{b?.focus({preventScroll:true});padRing()};
function padRing(){const a=PAD.on?document.activeElement:null;for(const b of document.querySelectorAll('.pf'))if(b!==a)b.classList.remove('pf');if(a?.matches('button,.sl')&&!a.classList.contains('pf'))a.classList.add('pf')}
// 往指定方向找最近的按鈕；直拿轉橫時用 at2 換回遊戲自己的方向
function padMove(e,d){const l=padItems(e),a=document.activeElement;if(!l.includes(a))return padFocus(padFirst(e,l));
 if(a.classList.contains('sl')&&(d==='Left'||d==='Right')){a.dispatchEvent(new KeyboardEvent('keydown',{key:'Arrow'+d,bubbles:true,cancelable:true}));return}
 const box=b=>{const r=b.getBoundingClientRect(),p=at2({clientX:r.left,clientY:r.top}),q=at2({clientX:r.right,clientY:r.bottom});return[Math.min(p.x,q.x),Math.min(p.y,q.y),Math.max(p.x,q.x),Math.max(p.y,q.y)]};
 const h=d==='Left'||d==='Right'?0:1,s=d==='Right'||d==='Down'?1:-1,m=box(a);let best=null,low=1e9;
 for(const b of l){if(b===a)continue;const r=box(b),go=((r[h]+r[h+2])-(m[h]+m[h+2]))/2*s;if(go<4)continue;const o=1-h,gap=Math.max(0,r[o]-m[o+2],m[o]-r[o+2]),near=Math.max(0,s>0?r[h]-m[h+2]:m[h]-r[h+2]);
  if(!h&&gap>0)continue;   // 左右只在同一列裡移動
  const c=near+gap*3+Math.abs(r[o]-m[o])*.1;if(c<low){low=c;best=b}}
 padFocus(best)}
function padHit(e){const l=padItems(e),a=document.activeElement;if(!l.includes(a))return padFocus(padFirst(e,l));const i=l.indexOf(a);a.click();
 // 有些按鈕按下後會整排重畫，焦點要接回同一個位置
 if(!a.isConnected&&padLayer()===e&&!e.contains(document.activeElement))padFocus(padItems(e)[i])}
/* 震動：撞擊類用 padKick() 加一下並漸弱，後燃器、失速、大 G 和頂住 A/B 卡點則持續輕震。
   每 0.08 秒送一次、每次只有 0.16 秒，所以切走分頁或當掉時會自己停。 */
const RUM={s:0,w:0,t:0,d:1,next:0,live:false};
function padKick(s,w,d){const k=RUM.t/RUM.d;RUM.s=Math.max(s,RUM.s*k);RUM.w=Math.max(w,RUM.w*k);RUM.t=RUM.d=d;RUM.next=0}
function padSend(g,s,w){try{const v=g.vibrationActuator;if(v?.playEffect)v.playEffect('dual-rumble',{startDelay:0,duration:160,strongMagnitude:s,weakMagnitude:w})?.catch?.(()=>{});else g.hapticActuators?.[0]?.pulse?.(Math.max(s,w),160)?.catch?.(()=>{})}catch(e){}}
function padRumble(g,dt){let s=0,w=0;if(RUM.t>0){const k=RUM.t/RUM.d;s=RUM.s*k;w=RUM.w*k;RUM.t=Math.max(0,RUM.t-dt)}else RUM.s=RUM.w=0;
 if(st==='fly'&&!auto){if(boosting){s=Math.max(s,.1);w=Math.max(w,.08+.14*abk)}if(aoa>19*D2){s=Math.max(s,.3);w=Math.max(w,.55)}w=Math.max(w,clamp((nz-6)*.1,0,.3),Math.abs(gate)/GATE*.4)}
 else if(st!=='crash')s=w=RUM.t=0;
 if((RUM.next-=dt)>0)return;const on=PAD.on&&(s>.02||w>.02);if(on||RUM.live){RUM.next=on?.08:0;padSend(g,on?clamp(s,0,1):0,on?clamp(w,0,1):0);RUM.live=on}}
function padFrame(dt){const g=padPick();
 if(!g){if(PAD.i>=0||PAD.on){PAD.i=-1;PAD.x=PAD.y=0;PAD.was=[];PAD.seen={};key.gp=key.gb=false;key.ty=0;if(PAD.on){padShow(false);doPause()}}return}
 const ax=i=>g.axes[i]||0,B=i=>!!g.buttons[i]&&(g.buttons[i].pressed||g.buttons[i].value>.3),was=PAD.was,hit=i=>B(i)&&!was[i];
 PAD.x=ax(0);PAD.y=ax(1);key.gp=B(5)||B(7);key.gb=B(4)||B(6);key.ty=Math.abs(ax(3))>.2?ax(3):0;
 const any=g.buttons.some((b,i)=>hit(i)),e=padLayer();if(any&&ac&&ac.state!=='running'&&st!=='pause')ac.resume?.();
 // 換畫面後先等一下，免得還在連按投放或誘餌就誤觸按鈕
 if(e!==PAD.layer){PAD.layer=e;PAD.wait=.35;PAD.dir='';if(PAD.on&&e&&e.id!=='intro')padFocus(padFirst(e,padItems(e)))}else PAD.wait-=dt;
 if(PAD.on&&e&&e.id!=='intro'){const l=padItems(e);if(l.length&&!l.includes(document.activeElement))padFocus(padFirst(e,l))}
 if(!e){if(st==='fly'){if(hit(0))drop();if(hit(1))flare();if(hit(3)||hit(8))$('view').click();if(hit(9))doPause()}}
 else if(PAD.wait<=0){
  // 靈敏度分頁的左搖桿留給試手感，只用十字鍵移動；LB、RB 換分頁
  if(e.id==='set'&&(hit(4)||hit(5)))turnTab(hit(5)?1:-1);
  const s=e.id==='set'&&setPg==='sens'?0:1,x=ax(0)*s,y=ax(1)*s,d=B(12)||y<-.6?'Up':B(13)||y>.6?'Down':B(14)||x<-.6?'Left':B(15)||x>.6?'Right':'';
  if(!d)PAD.dir='';else if(e.id!=='intro'){if(d!==PAD.dir){PAD.dir=d;PAD.rep=.4;padMove(e,d)}else if((PAD.rep-=dt)<=0){PAD.rep=.11;padMove(e,d)}}
  if(e.id==='intro'){if(hit(0)||hit(1)||hit(9))$('iskip').click()}
  else if(hit(0))padHit(e);
  else if(hit(1)){const b={wb:'wbx',set:'sdone',mrep:'rclose'}[e.id]||(st==='pause'?'main':'');if(b)$(b).click()}
  else if(hit(9)){const b={set:'sdone',home:'go',panel:'main',lesson:'lgo'}[e.id];if(b&&$(b).getClientRects().length)$(b).click()}}
 if(PAD.on)padRing();padRumble(g,dt);PAD.was=g.buttons.map((b,i)=>B(i))}
addEventListener('gamepadconnected',()=>{PAD.seen={}});
for(const n of['pointerdown','keydown'])addEventListener(n,e=>{if(e.isTrusted&&PAD.on)padShow(false)},true);

