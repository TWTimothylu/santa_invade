/* ---------- F-16 head-up display ---------- */
const hc=$('hc'),g2=hc.getContext('2d');let pw=0,ph=0,pad=[0,0,0,0];
function sizePfd(){const d=Math.min(devicePixelRatio||1,2);pw=VW();ph=VH();hc.width=pw*d;hc.height=ph*d;g2.setTransform(d,0,0,d,0,0);const q=document.createElement('div');q.style.cssText='position:fixed;padding:var(--t) var(--r) var(--b) var(--l)';$('root').append(q);const c=getComputedStyle(q);pad=[c.paddingTop,c.paddingRight,c.paddingBottom,c.paddingLeft].map(parseFloat);q.remove()}
const GN='#4dff7c',CASE='rgba(0,26,12,.5)';
function pth(f,w=1.7,c=GN){g2.beginPath();f(g2);g2.strokeStyle=CASE;g2.lineWidth=w+2.4;g2.stroke();g2.strokeStyle=c;g2.lineWidth=w;g2.stroke()}
const ln=(...p)=>pth(g=>{for(let i=0;i<p.length;i+=4){g.moveTo(p[i],p[i+1]);g.lineTo(p[i+2],p[i+3])}});
const circ=(x,y,r)=>pth(g=>{g.moveTo(x+r,y);g.arc(x,y,r,0,7)});
function tx(t,x,y,z=14,al='left',b=700,col=GN){g2.font=`${b} ${z}px "B612 Mono","Noto Sans TC",monospace`;g2.textAlign=al;g2.textBaseline='middle';g2.strokeStyle=CASE;g2.lineWidth=3;g2.lineJoin='round';g2.strokeText(t,x,y);g2.fillStyle=col;g2.fillText(t,x,y)}
const D3=new T.Vector3();
const dirPt=(az,el)=>{D3.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).multiplyScalar(1500).add(cam.position).project(cam);return D3.z>1?null:[(D3.x+1)/2*pw,(1-D3.y)/2*ph]};
const wPt=(x,y,z)=>{D3.set(x,y,z).project(cam);return D3.z>1?null:[(D3.x+1)/2*pw,(1-D3.y)/2*ph]};
const two=n=>String(Math.floor(n)).padStart(2,'0'),clock=s=>(s<0?'-':'')+two(Math.abs(s)/60)+':'+two(Math.abs(s)%60);
function hudDraw(){g2.clearRect(0,0,pw,ph);if(st!=='fly'&&!(st==='intro'&&intro.hud))return;
 const L=LEVELS[lv],blink=Math.floor(time*6)%2,wide=pw>ph,cx=pw/2,hw=Math.min(268,pw/2-(wide&&ph<640?258:pw<480?50:62)),hh=Math.min(190,ph*(wide?.31:.23)),cy=ph*(wide?.43:.4),kt=sp*KT,ft=P.y*FT+600,fs=pw<480?13:15;
 if(gLoad>.02){const r=g2.createRadialGradient(cx,ph/2,Math.max(pw,ph)*lerp(.75,.08,gLoad),cx,ph/2,Math.max(pw,ph)*lerp(1,.5,gLoad));r.addColorStop(0,'rgba(8,8,12,0)');r.addColorStop(1,`rgba(8,8,12,${Math.min(.94,gLoad*1.4)})`);g2.fillStyle=r;g2.fillRect(0,0,pw,ph)}
 // --- symbols that lie on the outside world ---
 g2.save();g2.beginPath();g2.rect(cx-hw-8,cy-hh-6,hw*2+16,hh*2+40);g2.clip();
 const az=Math.atan2(V.x,-V.z),hz=[dirPt(az-.2,0),dirPt(az-.035,0),dirPt(az+.035,0),dirPt(az+.2,0)];if(hz.every(Boolean))ln(...hz[0],...hz[1],...hz[2],...hz[3]);
 const mid=Math.round(gam/D2/5)*5;for(let e=mid-15;e<=mid+15;e+=5){if(!e||Math.abs(e)>80)continue;const el=e*D2,k=1/Math.cos(el),u=dirPt(az,el+Math.sign(-e)*.012),o=dirPt(az,el);if(!u||!o)continue;const tk=[u[0]-o[0],u[1]-o[1]];
  for(const s of[-1,1]){const a=dirPt(az+s*.04*k,el),b=dirPt(az+s*.1*k,el);if(!a||!b)continue;if(e<0)g2.setLineDash([6,5]);ln(...a,...b);g2.setLineDash([]);ln(b[0],b[1],b[0]+tk[0],b[1]+tk[1]);tx(Math.abs(e),b[0]+(b[0]-a[0])*.26,b[1]+(b[1]-a[1])*.26,12,'center')}}
 g2.restore();
 const clampIn=p=>p&&[clamp(p[0],cx-hw,cx+hw),clamp(p[1],cy-hh,cy+hh+30)],bs=dirPt(Math.atan2(F.x,-F.z),Math.asin(F.y));if(bs)ln(bs[0]-7,bs[1],bs[0]+7,bs[1],bs[0],bs[1]-7,bs[0],bs[1]+7);
 // flight path marker
 let f=dirPt(az,gam);f=clampIn(f)||[cx,cy];circ(f[0],f[1],7);ln(f[0]-20,f[1],f[0]-7,f[1],f[0]+7,f[1],f[0]+20,f[1],f[0],f[1]-15,f[0],f[1]-7);
 // steering diamond: the way through, about two and a half seconds ahead
 if(!isA()&&(!isT()||lesson().need)){const g=isT()?(SC.rings[SC.next]||SC.rings[3]).position:guide(P.z-clamp(sp*2.4,220,460)*Math.cos(pathA(P.z))),p=clampIn(wPt(g.x,g.y,g.z));if(p)pth(c=>{c.moveTo(p[0],p[1]-9);c.lineTo(p[0]+9,p[1]);c.lineTo(p[0],p[1]+9);c.lineTo(p[0]-9,p[1]);c.closePath()})}
 // target box and continuously computed impact point
 if(!isA())tgt=isT()&&lesson().k!=='bomb'?null:houses.find(h=>!h.hit&&h.z<P.z+10)||null;const dist=tgt?Math.hypot(tgt.x-P.x,tgt.z-P.z):0,ccOn=tgt&&dist<(tgt.big?2300:1500);
 if(ccOn||tgt&&isA()){const p=wPt(tgt.x,tgt.y+11*tgt.s,tgt.z);if(p&&Math.abs(p[0]-cx)<pw/2-20&&p[1]>30&&p[1]<ph-20){const r=Math.max(isA()?8:11,2600/dist*tgt.s*3);pth(c=>c.rect(p[0]-r,p[1]-r,r*2,r*2));tx((dist/1000).toFixed(1),p[0],p[1]-r-10,12,'center')}
  else if(bs){const e=p||[cx+Math.sign(isA()?(tgt.x-P.x)*Rt.x+(tgt.z-P.z)*Rt.z:across(tgt.x,tgt.z)-across(P.x,P.z))*pw,cy+80],a=Math.atan2(e[1]-bs[1],e[0]-bs[0]);ln(bs[0]+Math.cos(a)*12,bs[1]+Math.sin(a)*12,bs[0]+Math.cos(a)*46,bs[1]+Math.sin(a)*46)}
  ccip=ccOn?predict():null;if(ccip){const p2=wPt(ccip.x,ccip.y,ccip.z);if(p2){ln(f[0],f[1]+7,p2[0],p2[1]-12);circ(p2[0],p2[1],12);g2.fillStyle=GN;g2.beginPath();g2.arc(p2[0],p2[1],2.6,0,7);g2.fill();if(ccip.h===tgt){circ(p2[0],p2[1],17);if(blink)tx('REL',p2[0]+24,p2[1],16)}}}}
 else ccip=null;
 if(isW())weaselHud(bs,blink,cy);foeBox();if(!isW())rwrDraw(az,blink);
 // --- scales ---
 const xl=cx-hw,xr=cx+hw,H=hh*.72;
 {const k=H/50;ln(xl,cy-H,xl,cy+H);for(let v=Math.ceil((kt-50)/10)*10;v<=kt+50;v+=10){if(v<0)continue;const y=cy-(v-kt)*k,b=v%50===0;ln(xl-(b?9:5),y,xl,y);if(b&&Math.abs(y-cy)>14)tx(two(v/10),xl-12,y,fs-1,'right')}
  g2.fillStyle='rgba(0,24,10,.6)';g2.fillRect(xl+5,cy-11,40,22);pth(c=>{c.moveTo(xl,cy);c.lineTo(xl+5,cy-6);c.lineTo(xl+5,cy-11);c.rect(xl+5,cy-11,40,22);c.moveTo(xl,cy);c.lineTo(xl+5,cy+6)});tx(Math.round(kt),xl+42,cy+1,fs+1,'right');tx('C',xl+50,cy+1,11)}
 {const k=H/500;ln(xr,cy-H,xr,cy+H);for(let v=Math.ceil((ft-500)/100)*100;v<=ft+500;v+=100){const y=cy-(v-ft)*k,b=v%500===0;ln(xr,y,xr+(b?9:5),y);if(b&&Math.abs(y-cy)>14)tx((v/1000).toFixed(1).replace('.',','),xr+12,y,fs-1)}
  g2.fillStyle='rgba(0,24,10,.6)';g2.fillRect(xr-55,cy-11,50,22);pth(c=>{c.moveTo(xr,cy);c.lineTo(xr-5,cy-6);c.moveTo(xr,cy);c.lineTo(xr-5,cy+6);c.rect(xr-55,cy-11,50,22)});const r=Math.round(ft/10)*10;tx(r<1000?r:Math.floor(r/1000)+','+String(r%1000).padStart(3,'0'),xr-9,cy+1,fs,'right')}
 // 潛行關卡：高度帶上的粗線是高度上限
 if(inDark()){const y=Math.max(cy-H,cy-headroom()*FT*H/500);if(y<cy+H){pth(c=>{c.moveTo(xr-6,y);c.lineTo(xr+26,y);for(let i=0;i<4;i++){c.moveTo(xr+2+i*7,y);c.lineTo(xr+7+i*7,y-6)}},2.6);if(Math.abs(y-cy)>16)tx('CEIL',xr-10,y-1,fs-2,'right')}}
 // heading tape, kept at the top so the pipper has room below
 {const y=cy-hh-4,hd=((az/D2)%360+360)%360,w=Math.min(105,hw*.55),k=w/18;ln(cx,y+8,cx,y+15);for(let d=Math.ceil((hd-18)/5)*5;d<=hd+18;d+=5){const x=cx+(d-hd)*k;ln(x,y+6,x,y+(d%10?2:-1));if(d%10===0)tx(two(((d/10)%36+36)%36),x,y-9,fs-1,'center')}}
 // left block
 const yl=cy+H+16,lh=fs+4;tx(nz.toFixed(1)+' G',xl-6,cy-H-16,fs+1);
 ['M '+(sp/336).toFixed(2),'MAX '+gmax.toFixed(1),isW()?'HARM '+SW.ammo:(ccOn?'CCIP':'NAV')+' ARM','PWR '+Math.round(fuel*100)].forEach((t,i)=>tx(t,xl-34,yl+i*lh,fs-1));
 // right block: radar altimeter, low-altitude setting, range and time
 const al=ra*FT<100;tx('R',xr-46,yl,fs,'right');if(!(al&&blink)){tx(ra*FT>5000?'':Math.round(ra*FT/(ra<30?1:10))*(ra<30?1:10),xr+10,yl,fs+2,'right');pth(c=>c.rect(xr-38,yl-11,52,22))}
 tx('AL 100',xr+12,yl+lh+4,fs-1,'right');tx(tgt?(tgt.big?'TGT':'STPT')+' '+(dist/1000).toFixed(1):isT()?'TRAIN':isW()?'SANTA '+'♥'.repeat(Math.max(0,SA.hp)):'EGRESS',xr+12,yl+lh*2+4,fs-1,'right');tx(isA()?`GIFT ${got()}/${houses.length}`:isT()?`${SC.n+1}/${LESSONS.length}`:'TOT '+clock(left),xr+12,yl+lh*3+4,fs-1,'right');
 tx('CHAFF '+flares,xr+12,cy-H-16,fs-2,'right');
 if(isW())saPage(blink);else if(isA())scope();
 // bank scale
 {const r=hh*.95,y=cy+hh*.12,q=(a,d)=>[cx+Math.sin(a)*(r+d),y+Math.cos(a)*(r+d)];if(!ccOn){for(const d of[-60,-45,-30,-20,-10,0,10,20,30,45,60])ln(...q(d*D2,0),...q(d*D2,d%30?5:10));const b=clamp(-phi,-1.15,1.15),t=q(b,-2),u=q(b-.04,-12),v=q(b+.04,-12);pth(c=>{c.moveTo(...t);c.lineTo(...u);c.lineTo(...v);c.closePath()})}}
 // auto-GCAS chevrons close in as time runs out, then the break X
 if(tHit<2.6&&warn!=='pullup'){const g=lerp(10,hw*.5,clamp((tHit-1.45)/1.15,0,1));for(const s of[-1,1])pth(c=>{c.moveTo(cx+s*(g+26),cy-26);c.lineTo(cx+s*g,cy);c.lineTo(cx+s*(g+26),cy+26)},2.6)}
 if(warn==='pullup'){const s=Math.min(hw,hh)*.6;if(blink)pth(c=>{c.moveTo(cx-s,cy-s);c.lineTo(cx+s,cy+s);c.moveTo(cx+s,cy-s);c.lineTo(cx-s,cy+s)},5);tx('PULL UP',cx,cy-s-14,24,'center')}
 else{const m={terrain:'TERRAIN',obstacle:'OBSTACLE',sink:'SINK RATE',toolow:'TOO LOW',altitude:'ALTITUDE'}[inDark()&&headroom()<TOPW?'':warn]||(inDark()&&headroom()<TOPW?'CEILING':chased()?'BREAK':isA()&&AR.far?'TURN BACK':locked?'SAM LOCK':expo>.15?'SAM SEARCH':gLoad>.55?'G-LOC':slow2?'LOW SPEED':hurt?'WARN':'');if(m&&(blink||warn==='altitude'))tx(m,cx,cy-hh*.62,20,'center')}
 if(brake>.4)tx('BRK',f[0]+26,f[1]-14,13);else if(boosting)tx('AB'+(1+Math.round(clamp((abk-.35)/.65,0,1)*4)),f[0]+26,f[1]-14,13);else if(!auto&&thr>=1)tx('MIL',f[0]+26,f[1]-14,13)}

/* ---------- 雷達警告器（仿 F-16 的 RWR） ----------
   自己在中心，上方＝機首方向。`6` 是照到你的 SAM，菱形＝鎖定中最優先的一座，閃爍的圓圈＝它的飛彈正在追你。
   尖角是飛彈本身，朝飛行方向；空心＝已熄火。真機的遠近代表威脅程度，這裡代表距離（開根號，近的才分得開）。 */
const RWRMAX=3000;
function rwrPos(){if(pw>=1000&&ph>=560)return[pw/2-274,ph-84-pad[2],64];
 const sm_=pw<480,r=sm_?36:ph<=480?46:62,sr=sm_?36:ph<=480?52:74;return[pw-pad[1]-12-r-(isA()?sr*2+8:0),pad[0]+(sm_?60:68)+r,r]}
// 照到你的 SAM：生存關卡是看得到你的那幾座，前三關是準備開火的那一座；再加上飛彈還在追你的發射點
function emitters(){const m=new Map();if(isA())for(const s of AR.s){if(s.track>.15)m.set(s.p,s.track)}else if(expo>.15)m.set(ahead(),expo);
 for(const r of rockets)if(r.on&&!r.lure&&!r.at&&r.src)m.set(r.src,9);return[...m].sort((a,b)=>b[1]-a[1])}
function rwrDraw(az,blink){const[ox,oy,r]=rwrPos(),c=Math.cos(az),n=Math.sin(az),small=r<50,lim=r-(small?7:9);
 const at=(x,z)=>{x-=P.x;z-=P.z;const d=Math.hypot(x,z)||1,k=Math.min(1,Math.sqrt(d/RWRMAX))*lim/d;return[(x*c+z*n)*k,(z*c-x*n)*k]};
 g2.save();g2.translate(ox,oy);g2.beginPath();g2.arc(0,0,r,0,7);g2.fillStyle='rgba(0,24,10,.5)';g2.fill();
 pth(g=>{g.moveTo(r,0);g.arc(0,0,r,0,7);for(let i=0;i<12;i++){const a=i*Math.PI/6,l=i%3?4:8;g.moveTo(Math.cos(a)*r,Math.sin(a)*r);g.lineTo(Math.cos(a)*(r-l),Math.sin(a)*(r-l))}g.moveTo(-5,0);g.lineTo(5,0);g.moveTo(0,-6);g.lineTo(0,5)},1.4);
 g2.setLineDash([2,5]);g2.beginPath();g2.arc(0,0,r*.5,0,7);g2.strokeStyle=GN;g2.lineWidth=1;g2.stroke();g2.setLineDash([]);
 emitters().forEach(([p,t],i)=>{const[x,y]=at(p[0],p[2]),q=small?8:10;tx('6',x,y+1,small?12:14,'center');
  if(!i&&t>LOCK)pth(g=>{g.moveTo(x,y-q-3);g.lineTo(x+q+3,y);g.lineTo(x,y+q+3);g.lineTo(x-q-3,y);g.closePath()},1.4);
  if(t===9&&blink)circ(x,y,q)});
 for(const m of rockets){if(!m.on||m.lure||m.at)continue;const[x,y]=at(m.p.x,m.p.z),h=Math.atan2(m.v.x,-m.v.z)-az,k=small?.85:1;g2.save();g2.translate(x,y);g2.rotate(h);g2.scale(k,k);
  pth(g=>{g.moveTo(0,-7);g.lineTo(4.5,5);g.lineTo(0,2.5);g.lineTo(-4.5,5);g.closePath()},1.4);if(m.hot){g2.fillStyle=GN;g2.fill()}g2.restore()}
 g2.restore()}
// 飛彈進入視野時的細框與距離；生存關卡熄火後加註 COAST
function foeBox(){for(const m of rockets){if(!m.on||m.lure)continue;const p=wPt(m.p.x,m.p.y,m.p.z);if(!p||p[0]<16||p[0]>pw-16||p[1]<16||p[1]>ph-16)continue;
 pth(g=>g.rect(p[0]-11,p[1]-11,22,22));tx(m.at?'> SANTA':'M '+Math.round(m.p.distanceTo(P)/10)*10+(m.hot?'':' COAST'),p[0],p[1]+22,12,'center')}}

/* ---------- drawing ---------- */
const cq=new T.Quaternion(),cp=new T.Vector3(),look=new T.Vector3(),Q2=new T.Quaternion();
const vUp=new T.Vector3();
function draw(dt){
 if(st==='intro'&&!intro.live)return intro.drawFilm();
 const jw=isW(),own1=jw?0:1;   // 壓制防空關卡：craft 是聖誕老人，玩家是 jet
 craft.position.copy(jw?SA.p:P);hull.quaternion.copy(jw?SA.q:q0);if(!jw&&spin>.01&&st!=='fly')hull.rotateX(-spin*.6),hull.rotateZ(spin);
 const pace=8+(jw?.5:n1)*8;team.forEach(d=>{const a=time*pace+d.ph;d.g.position.y=Math.sin(time*2.4+d.z*.4)*.12+Math.abs(Math.sin(a))*.12+clamp(-nz*.03*own1,-.3,.1)*(-d.z*.12);d.g.position.x=d.x-p0*own1*d.z*-.03;d.g.rotation.x=Math.sin(a)*.05;d.legs.forEach((l,i)=>gallop(l,a+(i<2?0:2.4)+(i%2)*.5))});
 {const p=reinGeo.attributes.position;let i=0;const seg=(a,b)=>{p.setXYZ(i++,...a);p.setXYZ(i++,...b)},w=d=>[d.g.position.x,1.75+d.g.position.y,d.g.position.z-.2];for(const s of[0,1]){const x=s?.49:-.49,n=w(team[3+s]),m=w(team[1+s]),f=w(team[0]);seg([x,2.26,-.5],n);seg(n,m);seg(m,f);seg([x*1.8,1.2,-2.4],[n[0],1.3+team[3+s].g.position.y,n[2]+.6])}p.needsUpdate=true}
 const gy=surf(P.x,P.z),alt=Math.max(0,P.y-gy);blob.position.set(P.x+F.x*4,gy+.5,P.z+F.z*4);blob.rotation.set(-Math.PI/2,0,-Math.atan2(F.x,-F.z));const b=1+alt*.012;blob.scale.set((jw?4.5:2.6)*b,8*b,1);blob.material.opacity=.45*(1-sm(20,130,alt));
 for(const m of movers)m(time);
 for(const h of houses)if(!h.hit)h.beam.material.uniforms.k.value=(calm?.34:.3+.1*Math.sin(time*4))*(h===tgt?1.5:.9);
 // powder kicked up when skimming the floor, vapour off the runners under load, boost flame from the lead reindeer's nose
 const live=st!=='replay'||!film.hold;if(live&&(st==='fly'||st==='home'||st==='replay'||st==='intro')){if(alt<22)for(let i=0;i<3;i++)puff(P.x+(Math.random()-.5)*9-V.x*.03,gy+1,P.z+(Math.random()-.5)*9-V.z*.03,(Math.random()-.5)*12+V.x*.2,5+Math.random()*9,(Math.random()-.5)*12+V.z*.2,'#cfdcf6',3.2,.9,12);
  if(nz>4.2||sp>215)for(const s of[-1,1]){X.copy(P).addScaledVector(Rt,s*(jw?5.8:1.2)).addScaledVector(Up,jw?.2:.6).addScaledVector(F,-2);puff(X.x,X.y,X.z,0,0,0,'#c9d6f0',.8,.8,0)}
  X.copy(P).addScaledVector(F,-3).addScaledVector(Up,1.6);if(jw)puff(SA.p.x,SA.p.y+1.6,SA.p.z,(Math.random()-.5)*3,0,(Math.random()-.5)*3,'#ffd98a',1.2,1,0);else puff(X.x,X.y,X.z,V.x*.7+(Math.random()-.5)*3,V.y*.7,V.z*.7+(Math.random()-.5)*3,boosting?'#ff5a2c':'#ffd98a',boosting?3:.7,boosting?.35:.8,0);
  if(hurt)puff(X.x,X.y,X.z,V.x*.3,3,V.z*.3,'#59606e',3,1.2,-2)}
 {const a=parts.geometry.attributes;for(let i=0;i<NP;i++){const p=pv[i];if(p.l<=0){if(a.size.getX(i))a.size.setX(i,0);continue}p.l-=dt;p.y-=p.g*dt;a.position.setXYZ(i,a.position.getX(i)+p.x*dt,a.position.getY(i)+p.y*dt,a.position.getZ(i)+p.z*dt);a.size.setX(i,Math.max(0,p.s*p.l/p.m))}a.position.needsUpdate=a.size.needsUpdate=a.color.needsUpdate=true}
 // camera
 const cock=fp&&st==='fly',inside1=cock||st==='replay'&&film.shot?.k==='cock';santa.visible=jw||!inside1;drawJet(jw&&!inside1);craft.visible=!jw||!SW.over;let fov=VW()<VH()?72:56;fov+=clamp((sp-150)*.06,-3,9);if(st==='home')fov=VW()<VH()?74:52;if(st!=='replay'&&Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*(dt?ease(4,dt):1);cam.updateProjectionMatrix()}
 if(st==='home'){const a=2.75+Math.sin(time*.13)*.5,r=jw?27:17;X.set(Math.sin(a)*r,4.5+Math.sin(time*.21)*2,-4-Math.cos(a)*r).applyAxisAngle(UP,-Math.atan2(F.x,-F.z)).add(P);X.y=Math.max(X.y,surf(X.x,X.z)+3);cam.position.copy(X);look.copy(P).addScaledVector(F,8);look.y-=VW()<VH()?5:3;cam.up.copy(UP);cam.lookAt(look);if(!$('root').classList.contains('thin')){cam.translateX(VH()<=480?-4.6:-3.2);cam.position.y=Math.max(cam.position.y,surf(cam.position.x,cam.position.z)+3)}camSnap=true}
 else if(st==='replay')filmCam(dt);
 else if(st==='crash'||st==='end'){X.copy(P).addScaledVector(F,-24);X.y=Math.max(P.y+9,surf(X.x,X.z)+6);X.addScaledVector(Rt,Math.sin(time*.3)*4);cam.position.lerp(X,ease(2,dt));cam.up.copy(UP);cam.lookAt(P)}
 else{if(cock){cam.quaternion.copy(q0);eye().applyQuaternion(q0).add(P)}
  else{ // the chase view lags the sleigh a little and looks along the flight path
   Q2.copy(q0);if(camSnap)cq.copy(Q2);else cq.slerp(Q2,ease(7.5,dt));vUp.set(0,1,0).applyQuaternion(cq);X.set(0,0,-1).applyQuaternion(cq);
   cam.position.copy(P).addScaledVector(X,(jw?-23:-17)-clamp((sp-150)*.03,-2,4)).addScaledVector(vUp,8);const g=surf(cam.position.x,cam.position.z)+2.2;if(cam.position.y<g)cam.position.y=g;cam.quaternion.copy(cq)}
  camSnap=false}
 shake=Math.max(shake,cock||st!=='fly'?0:0)*Math.exp(-3.5*dt);{const s=(shake+(st==='fly'?sm(170,260,sp)*.05+sm(40,8,ra)*.06+Math.max(0,nz-5)*.012:0))*(calm?0:1);if(s>.004){cam.position.x+=(Math.random()-.5)*s;cam.position.y+=(Math.random()-.5)*s}}
 if(st==='intro')intro.camera();
 cam.updateMatrixWorld();sky.position.copy(cam.position);skyMat.uniforms.t.value=calm?0:time;
 {const a=snowGeo.attributes.position,c=cam.position,C=[c.x,c.y,c.z],w=[W.x,-4,W.z],vv=[V.x,V.y,V.z],n=Math.floor(NS*(.35+.65*LEVELS[lv].snow));for(let i=0;i<n;i++)for(let k=0;k<3;k++){const j=i*3+k;flk[j]+=dt*w[k];let d=flk[j]-C[k];if(d>SB/2||d<-SB/2)flk[j]=C[k]+(((d+SB/2)%SB)+SB)%SB-SB/2;a.array[i*6+k]=flk[j];a.array[i*6+3+k]=flk[j]-(vv[k]-w[k])*.016}snowGeo.setDrawRange(0,n*2);a.needsUpdate=true}
 if(st==='fly'){paintThr();drawJoy();const s=lang2+flares;if($('flare').dataset.n!==s){$('flare').dataset.n=s;$('flare').innerHTML=bi('flare')+`<u>${flares}</u>`}const w=lang2+(jw?SW.ammo:'d');if($('drop').dataset.n!==w){$('drop').dataset.n=w;$('drop').innerHTML=jw?bi('harm')+`<u>${SW.ammo}</u>`:bi('drop')}}
 hudDraw();
 if(ac&&ac.state==='running'){const n=ac.currentTime,on=st==='fly'||st==='crash'||st==='replay'&&!film.hold,k=clamp(sp/220,.2,1.3);windG.gain.setTargetAtTime(on?k*k*.2:st==='home'?.03:0,n,.15);wind.frequency.setTargetAtTime(380+k*900+Math.max(0,nz-1)*60,n,.12);boomG.gain.setTargetAtTime(on?.12+n1*.16+(boosting?.35:0):0,n,.12);boom.frequency.setTargetAtTime(boosting?340:130+n1*80,n,.1);
  soundscape(on,dt,k);const sayNow=time<vEnd;lowSpeedHorn(st==='fly'&&slow2&&!sayNow);musG.gain.setTargetAtTime(sayNow&&save.vol.voice?.2:.46,n,.08);if(st==='fly'){if((bellT-=dt)<0){bellT=.24;bells()}}if(n<mixEnd||st!=='pause'&&st!=='end'&&st!=='intro'&&!(st==='replay'&&film.hold))music()}
 if(st==='intro'){intro.paint(intro.frame());intro.text()}else R.render(S,cam);drawReplay(dt)}
let bellT=0;

/* ---------- replay window: a slow-motion side view of a delivered gift, in the empty strip left of the HUD ---------- */
const rcam=new T.PerspectiveCamera(46,1.6,.5,900),rGift=new T.Mesh(giftGeo('#d8262f'),matte),NC=110;rGift.visible=false;rGift.scale.setScalar(2.8);S.add(rGift);
const conf=lamps(Array.from({length:NC},(_,i)=>[0,-999,0,['#ffd35c','#ff5548','#63e0a0','#7ab4ff'][i%4],3])),cv=Array.from({length:NC},()=>[(Math.random()-.5)*28,14+Math.random()*24,(Math.random()-.5)*28]);conf.visible=false;S.add(conf);
const poseAt=(A,t)=>{let i=A.length-1;while(i>0&&A[i][0]>t)i--;const a=A[i],b=A[Math.min(i+1,A.length-1)],k=b[0]>a[0]?clamp((t-a[0])/(b[0]-a[0]),0,1):0;return a.map((v,j)=>v+(b[j]-v)*k)};
function repBox(){const hw=Math.min(268,pw/2-(pw>ph&&ph<640?258:pw<480?50:62)),x=12+pad[3],room=pw/2-hw-44-x,short=ph<=480,w=room>=120?Math.min(300,room):136,h=Math.round(w*.62);return{x,y:room<120?ph-190-h:short?66+pad[0]:16+pad[0],w,h}}
function drawReplay(dt){const r=replay,e=$('rep');if(!r||st!=='fly'){if(!e.hidden)e.hidden=true;return}
 r.t+=dt*.6;if(r.t>r.hit+1.5){replay=null;e.hidden=true;return}
 const b=repBox(),h=r.h;if(e.hidden||e.dataset.k!==r.text+b.w+b.x){e.hidden=false;e.dataset.k=r.text+b.w+b.x;Object.assign(e.style,{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px'});e.firstElementChild.textContent=r.text}
 // put the scene back to how it was, draw it, then restore the present
 const after=r.t-r.hit,g=poseAt(r.rec,r.t),keepV=[[parts,0],[snow,0],[blob,0],[santa,1],[rGift,after<0?1:0],[conf,after>=0?1:0]].concat(gifts.map(o=>[o.m,0]),rockets.map(o=>[o.m,0])).map(([o,v])=>{const w=o.visible;o.visible=!!v;return[o,w]});
 rGift.position.set(g[1],g[2],g[3]);rGift.rotation.set(r.t*4,0,r.t*2.6);
 if(after>=0){const a=conf.geometry.attributes;for(let i=0;i<NC;i++){a.position.setXYZ(i,h.x+cv[i][0]*after,h.y+20*h.s+cv[i][1]*after-8*after*after,h.z+cv[i][2]*after);a.size.setX(i,3.4*(1-after/1.7))}a.position.needsUpdate=a.size.needsUpdate=true}
 const s=trail.length?poseAt(trail,r.t):null;if(s){craft.position.set(s[1],s[2],s[3]);hull.quaternion.set(s[4],s[5],s[6],s[7]).normalize()}
 const c=Math.cos(h.ang),n=Math.sin(h.ang),sd=h.a>0?-1:1,o=38*h.s,f=26*h.s;X.set(h.x+c*sd*o+n*f,h.y+19*h.s,h.z+n*sd*o-c*f);X.y=Math.max(X.y,surf(X.x,X.z)+6);rcam.position.copy(X);
 look.set(h.x,h.y+12*h.s,h.z);if(after<0){Y3.set(g[1],g[2],g[3]).sub(look);const l=Y3.length();look.addScaledVector(Y3,Math.min(.55,30*h.s/Math.max(l,1)))}rcam.aspect=b.w/b.h;rcam.updateProjectionMatrix();rcam.lookAt(look);rcam.updateMatrixWorld();
 sky.position.copy(rcam.position);sky.scale.setScalar(.25);const k=lampMat.uniforms.k.value;lampMat.uniforms.k.value=b.h*R.getPixelRatio()/(2*Math.tan(23*D2));
 const y=ph-b.y-b.h;R.setViewport(b.x,y,b.w,b.h);R.setScissor(b.x,y,b.w,b.h);R.setScissorTest(true);R.render(S,rcam);R.setScissorTest(false);R.setViewport(0,0,pw,ph);
 lampMat.uniforms.k.value=k;sky.scale.setScalar(1);for(const[o,w]of keepV)o.visible=w}

/* ---------- screens ---------- */
function show(s){st=s;$('home').hidden=s!=='home';$('hud').hidden=!(s==='fly'||s==='crash');$('panel').hidden=!(s==='pause'||s==='end');$('mrep').hidden=s!=='replay';$('intro').hidden=s!=='intro';$('lesson').hidden=s!=='brief';$('task').hidden=!isT();drag=null;lever.on=null;gate=0}
function home(){auto=true;SC.force=null;$('radio').hidden=true;place(-60);thr=.5;show('home');menu()}
const STAR='<path d="M12 2l3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.7l-6.3 3.6 1.5-7.1L1.8 9.4l7.2-.8z"/>';
function menu(){const L=LEVELS[lv];$('brief').innerHTML=bi('b'+lv);$('plan').hidden=false;
 $('miss').innerHTML=[TRAIN,...[...LEVELS.keys()].filter(i=>i!==TRAIN)].map(i=>{if(i===TRAIN)return`<button data-i="${i}" aria-pressed="${i===lv}"><span>${bi('m'+i)}</span><i></i><em class="no">${bi(save.school?'tDone':'tFirst')}</em></button>`;const b=save.best[i]||0,n=b?starsFor(save.won[i],b,i):0;return`<button data-i="${i}" aria-pressed="${i===lv}" aria-label="${en('m'+i)}, ${b?`${n} of 3 stars, best score ${b}`:'not flown yet'}"><span>${bi('m'+i)}</span><i class="pips">${[0,1,2].map(k=>`<svg viewBox="0 0 24 24" class="${k<n?'on':''}">${STAR}</svg>`).join('')}</i><em class="${b?'':'no'}">${b||bi('unflown')}</em></button>`}).join('');
 $('mode').innerHTML=`<span class="${save.assist?'on':''}">${bi('assist')}</span><span class="${save.assist?'':'on'}">${bi('real')}</span>`;$('mode').setAttribute('aria-label',en('control')+': '+en(save.assist?'assist':'real'));
 $('fin').hidden=!allWon();
 $('tmsg').hidden=!tiltMsg;$('tmsg').innerHTML=tiltMsg&&bi(tiltMsg);
 $('keys').innerHTML=(PAD.on&&VH()<=480?'':'<p>'+bi(save.assist?'hAssist':'hReal')+'</p>')+(coarse&&!PAD.on?'<p>'+bi('hTouch')+'</p>':'<ul>'+(PAD.on?padKeys():[['W A S D','kSteerK'],['↑ ↓','kThr'],[en('kSpace'),isW()?'kHarm':'kDrop'],['F','kFlare'],['Shift','kBoost'],['B','kBrake'],['V','kView']]).map(([k,t])=>`<li><kbd>${k}</kbd>${bi(t)}</li>`).join('')+'</ul>');
 for(const b of $('ask').children){const top=(b.dataset.m==='1')===(save.picked?save.assist:true);b.className=top?'top':'';b.lastChild.innerHTML=top?bi(save.picked?'tagLast':'tagRec'):''}
 chart(L)}
// 航線圖：用這一關真正的路線、房屋和障礙位置來畫，左右方向放大一些才看得出彎道
function chart(L){const end=L.len+TGT,r=$('chart').getBoundingClientRect(),W=side?r.height:r.width,H=side?r.width:r.height,w=W||250,h=H||300,pts=[];let a=1e9,b=-1e9;
 if(L.arena){$('chart').setAttribute('viewBox',`0 0 ${w} ${h}`);$('chart').innerHTML=arenaChart(L,w,h);$('pname').innerHTML=bi('m'+lv);
  $('legend').innerHTML=`<span><svg viewBox="0 0 14 14"><path d="M1 12V6l6-5 6 5v6z" fill="#e09a00" stroke="#7a4b00" stroke-width="1"/></svg>${bi('houses',houses.length)}</span><span><svg viewBox="0 0 14 14"><path d="M7 1l6 11H1z" fill="#c01f29"/></svg>${bi('sams',sites.length)}</span>`;
  $('facts').innerHTML=(L.sead?[['area','8.8 km'],['harmN',HARMN],['santaHp',SANTAHP]]:[['area','8.8 km'],['parT',clock(L.par)],['burn',BURN+' s']]).map(([k,v])=>`<div><dt>${bi(k)}</dt><dd>${v}</dd></div>`).join('');return}
 if(L.school){const n=LESSONS.length,q=h/n,two=q>27&&lang2!=='off';$('chart').setAttribute('viewBox',`0 0 ${w} ${h}`);$('chart').innerHTML=LESSONS.map((l,i)=>`<text x="12" y="${(q*(i+(two?.45:.68))).toFixed(1)}" style="font-size:${Math.min(15,q*.8).toFixed(1)}px">${i+1}. ${en('s_'+l.k)}${two?`<tspan class="s" lang="${LANGS[lang2][2]}" x="26" dy="12">${sub2('s_'+l.k)}</tspan>`:''}</text>`).join('');$('pname').innerHTML=bi('m'+lv);$('legend').innerHTML='';
  $('facts').innerHTML=[['tLess',n],['tTime','5 min']].map(([k,v])=>`<div><dt>${bi(k)}</dt><dd>${v}</dd></div>`).join('');return}
 for(let d=0;d<=end;d+=100){const x=pathX(-d);pts.push([x,d]);a=Math.min(a,x);b=Math.max(b,x)}
 const ky=(h-44)/end,kx=Math.min(ky*2.2,(w-90)/Math.max(1,b-a)),X=x=>(w/2+(x-(a+b)/2)*kx).toFixed(1),Y=d=>(h-20-d*ky).toFixed(1),line=pts.map(([x,d],i)=>(i?'L':'M')+X(x)+' '+Y(d)).join(''),p=(d,o=0)=>[+X(pathX(-d))+o,+Y(d)];
 let s=`<path d="${line}" stroke="#b9c8df" stroke-width="15" stroke-linejoin="round"/><path d="${line}" stroke="#2b3a8c" stroke-width="2" stroke-dasharray="6 4"/>`;
 for(const[d]of L.obs){const[x,y]=p(d);s+=`<path d="M${x-7} ${y}h14" stroke="#1a2440" stroke-width="2.5"/>`}
 for(const[d,o]of L.houses){const[x,y]=p(d,o<0?-15:15);s+=`<path d="M${x-6} ${y+5}v-6l6-5 6 5v6z" fill="#e09a00" stroke="#7a4b00"/>`}
 for(const[d]of L.lights||[]){const[x,y]=p(d);s+=`<circle cx="${x}" cy="${y}" r="4.500" fill="#ffd35c" stroke="#7a4b00" stroke-width="1.500"/>`}
 const[tx,ty]=p(end),[sx,sy]=p(0),lab=(x,y,t,c='')=>`<text class="${c}" x="${x>w*.6?x-14:x+14}" y="${y+4}" text-anchor="${x>w*.6?'end':'start'}">${en(t)}<tspan class="s" lang="${LANGS[lang2][2]}" x="${x>w*.6?x-14:x+14}" dy="13">${sub2(t)}</tspan></text>`;
 s+=`<circle cx="${tx}" cy="${ty}" r="8" fill="#fbf7ea" stroke="#c01f29" stroke-width="2.5"/><circle cx="${tx}" cy="${ty}" r="3" fill="#c01f29" stroke="none"/><path d="M${sx} ${sy-7}l6 13-6-3-6 3z" fill="#2b3a8c" stroke="none"/>`+lab(tx,ty,'target','t')+lab(sx,sy-6,'begin');
 $('chart').setAttribute('viewBox',`0 0 ${w} ${h}`);$('chart').innerHTML=s;$('pname').innerHTML=bi('m'+lv);
 $('legend').innerHTML=(L.lights?`<span><svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="5" fill="#ffd35c" stroke="#7a4b00" stroke-width="1.5"/></svg>${bi('lights',L.lights.length)}</span>`:`<span><svg viewBox="0 0 14 14"><path d="M1 12V6l6-5 6 5v6z" fill="#e09a00" stroke="#7a4b00" stroke-width="1"/></svg>${bi('houses',L.houses.length)}</span>`)+`<span><svg viewBox="0 0 14 14"><path d="M0 7h14" stroke="#1a2440" stroke-width="2.5"/></svg>${bi('obstacles',L.obs.length)}</span>`;
 $('facts').innerHTML=[['dist',(end/1000).toFixed(1)+' km'],['limit',L.par+' s'],L.dark?['ceil',Math.round(pts.reduce((m,[,d])=>d<L.len?Math.min(m,ceilY(-d)):m,1e9))+'+ m']:['radar',L.ceil+' m']].map(([k,v])=>`<div><dt>${bi(k)}</dt><dd>${v}</dd></div>`).join('')}
$('miss').onclick=e=>{const b=e.target.closest('button');if(!b)return;lv=+b.dataset.i;build();home();$('miss').querySelector(`[data-i="${lv}"]`).focus({preventScroll:true})};
$('mode').onclick=()=>{save.assist=!save.assist;save.picked=true;keep();menu()};
// where the browser allows it (Android), go full screen and hold the screen in landscape; elsewhere the turned page does the job
let noWide=false;function goWide(){if(!coarse||noWide)return;try{const e=document.documentElement,go=()=>screen.orientation?.lock?.('landscape')?.catch?.(()=>{});if(document.fullscreenElement)go();else e.requestFullscreen?.({navigationUI:'hide'})?.then(go).catch(()=>{})}catch(e){}}
// 選單上的全螢幕按鈕。玩家自己按離開後，出擊時就不再自動進全螢幕（noWide）
const fullEl=()=>document.fullscreenElement||document.webkitFullscreenElement,canFull=!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
function paintFull(){const on=!!fullEl(),k=on?'fullOff':'fullOn';for(const b of document.querySelectorAll('.full')){b.hidden=!canFull;b.title=pl(k);b.setAttribute('aria-label',en(k));b.innerHTML=`<svg viewBox="0 0 24 24"><path d="${on?'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5':'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'}"/></svg>`}if(!$('set').hidden)drawSet()}
async function flipFull(){const d=document,e=d.documentElement;try{if(fullEl()){noWide=true;await(d.exitFullscreen||d.webkitExitFullscreen).call(d)}else{noWide=false;await(e.requestFullscreen?e.requestFullscreen({navigationUI:'hide'}):e.webkitRequestFullscreen())}}catch(q){}}
for(const b of document.querySelectorAll('.full'))b.onclick=flipFull;for(const n of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,paintFull);
let starting=false;$('go').onclick=async()=>{if(starting)return;starting=true;audio();if(coarse&&save.tilt)await enableTilt();goWide();starting=false;start();if(coarse&&save.tilt&&!gyro){menu();setTimeout(()=>st==='fly'&&radio(null,bi('rNoGyro')),3500)}};
// 開關傾斜操控。iOS 要在點擊當下要求權限，enableTilt() 前面不能有 await
async function setTilt(on){if(starting)return;tiltMsg='';if(!on){save.tilt=false;gyro=false;zero=last=null}else{starting=true;save.tilt=true;const p=enableTilt(true);tiltMsg='tiltWait';drawSet();await p;if(tiltMsg==='tiltWait')tiltMsg='';starting=false;if(!gyro&&(inApp()||mState==='unavailable'))appNotice(inApp())}keep();menu();drawSet()}
const setView=v=>{fp=save.fp=v;camSnap=true;keep()};$('view').onclick=()=>setView(!fp);fp=save.fp;
function doPause(){if(st!=='fly')return;prev=st;show('pause');panel(()=>[-1,bi('paused'),[],'play'])}$('pause').onclick=doPause;document.addEventListener('visibilitychange',()=>{if(document.hidden){doPause();ac?.suspend?.()}else ac?.resume?.()});
let pnl=null;function panel(f){if(f)pnl=f;const[n,msg,rows,act]=pnl();$('stars').hidden=n<0;$('stars').innerHTML=[0,1,2].map(i=>`<svg viewBox="0 0 24 24" class="${i<n?'on':''}"><path d="M12 2l3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.7l-6.300 3.600 1.500-7.100L1.800 9.400l7.200-.800z"/></svg>`).join('');$('msg').innerHTML=msg;$('sub').innerHTML=rows.map(r=>'<tr>'+r.map(c=>`<td>${c}</td>`).join('')+'</tr>').join('');const m=$('main');m.dataset.do=act;m.innerHTML=bi(act==='play'?'resume':act);$('again').hidden=act==='again';$('again').innerHTML=bi(!isT()?'refly':act==='play'?'tSkip':'tAgain');$('watch').hidden=act!=='next'&&act!=='again'&&act!=='final'}
$('main').onclick=()=>{const a=$('main').dataset.do;if(a==='play'){zero=null;show('fly')}else if(a==='retry')respawn();else if(a==='final')intro.ending();else{if(a==='next'){lv++;build()}if(a==='grad'){lv=0;build()}start()}};
$('again').onclick=()=>isT()&&st==='pause'?nextLesson():start();$('toHome').onclick=home;

/* ---------- mission replay ---------- */
const CAMS=[['auto','cAuto'],['chase','cChase'],['road','cRoad'],['cock','cCock']],SEQ=['road','chase','road','front','orbit'];
Object.assign(film,{at:0,hold:false,rate:1,cam:0,n:0,shot:null,i:0});
const filmEnd=()=>film.f.length?film.f[film.f.length-1][0]:0;
function openFilm(){if(film.f.length<10)return;film.at=0;film.i=0;film.hold=false;film.rate=1;film.n=0;film.shot=null;hush();show('replay');const D=filmEnd();
 $('seek').innerHTML='<i></i>'+film.ev.filter(e=>e.k==='hit'||e.k==='crash').map(e=>`<s class="${e.k==='crash'?'x':''}" style="left:${e.t/D*100}%"></s>`).join('')+'<u></u>';wipe();stepFilm(0);barDraw()}
function wipe(){for(const p of pv)p.l=0;stars3.length=0;film.shot=null;if(isW())SW.m.forEach((m,i)=>siteUp(i,!film.ev.some(e=>e.k==='kill'&&e.v===i&&e.t<=film.at)));for(const h of houses)h.beam.visible=!film.ev.some(e=>e.k==='hit'&&e.v.h===h&&e.t<=film.at)}
function closeFilm(){film.at=filmEnd();film.i=0;wipe();pose();for(const l of FL())for(const o of l){o.m.visible=false;o.m.scale.setScalar(1)}try{vNow?.stop()}catch(e){}show('end')}
// sets the sleigh, gifts and rockets to the recorded moment film.at
function pose(){const f=film.f;let i=clamp(film.i,0,f.length-2);while(i>0&&f[i][0]>film.at)i--;while(i<f.length-2&&f[i+1][0]<=film.at)i++;film.i=i;const a=f[i],b=f[i+1],cut=Math.hypot(a[2]-b[2],a[3]-b[3],a[4]-b[4])>60,k=cut?0:clamp((film.at-a[0])/(b[0]-a[0]),0,1),m=j=>a[j]+(b[j]-a[j])*k;
 if(cut&&film.i!==film.cut){film.cut=i;film.shot=null}
 time=m(1);T0=time;P.set(m(2),m(3),m(4));q0.set(m(5),m(6),m(7),m(8)).normalize();axes();sp=m(9);nz=m(10);n1=m(11);boosting=!!a[12];hurt=a[13];spin=m(14);if(!cut)V.set(b[2]-a[2],b[3]-a[3],b[4]-a[4]).divideScalar(b[0]-a[0]);
 let j=15;for(const l of FL())for(const o of l){const on=a[j]&&b[j];o.m.visible=!!on;if(on){o.p.set(m(j+1),m(j+2),m(j+3));o.m.position.copy(o.p);if(l!==gifts)o.m.lookAt(a[j+1]*2-b[j+1]+(o.p.x-a[j+1]),a[j+2]*2-b[j+2]+(o.p.y-a[j+2]),a[j+3]*2-b[j+3]+(o.p.z-a[j+3]));else{o.m.scale.setScalar(2);o.m.rotation.set(time*4,0,time*2.6)}}j+=4}
 if(isW()){SA.p.set(m(j),m(j+1),m(j+2));SA.q.set(m(j+3),m(j+4),m(j+5),m(j+6)).normalize()}}
const nearHit=()=>film.cam===0&&film.ev.find(e=>e.k==='hit'&&film.at>e.t-1.5&&film.at<e.t+1.2);
function stepFilm(dt){if(film.hold){return}const D=filmEnd(),was=film.at,r=film.rate*(nearHit()?.45:1);film.at=Math.min(D,was+dt*r);pose();stepStars(dt*r);
 for(const l of FL())for(const o of l)if(o.m.visible)puff(o.p.x,o.p.y,o.p.z,0,l!==gifts?2:0,0,l===rockets?'#ffb36a':l===harms?'#dfe6f2':'#ffd98a',l!==gifts?3.4:1.4,.9,0);
 for(const e of film.ev)if(e.t>was&&e.t<=film.at){if(e.k==='hit'){e.v.h.beam.visible=false;party(e.v.h);blast(gifts[e.v.g].p,.45,{near:1200,min:.5});chime(ctr.set(e.v.h.x,e.v.h.y+14*e.v.h.s,e.v.h.z))}else if(e.k==='crash'&&e.v==='spot'){siren();shake=.6}else if(e.k==='kill'){const p=sites[e.v];siteUp(e.v,false);boom3(p[0],p[1]+8,p[2],130)}else if(e.k==='magnum')whoosh();else if(e.k==='crash'){if(isW()&&said.why==='xSanta')boom3(SA.p.x,SA.p.y,SA.p.z,160);else wreck();thud(1.2);shake=1}else if(e.k==='flare'){throwStars();flarePop()}else if(e.k==='tone'){if(film.rate===1&&ac)ring(e.v,e.at)}else if(e.k==='say'&&film.rate===1){try{vNow?.stop()}catch(q){}vNow=play(e.v,1.1,from('voice',e.at).in)}}
 if(film.at>=D){film.hold=true;film.done=true}else film.done=false}
const clear=(x,y,z)=>{for(let i=1;i<12;i++){const k=i/12,a=lerp(x,P.x,k),b=lerp(y,P.y,k),c=lerp(z,P.z,k);if(b<surf(a,c)+1)return false}return true};
function newShot(){const k=film.cam?CAMS[film.cam][0]:SEQ[film.n++%SEQ.length],s={k,t:0,side:film.n%4<2?1:-1,pos:new T.Vector3()};
 if(k==='road'){let ok=false;for(let d=330;d>120&&!ok;d-=35){if(isA()){const v=Math.hypot(V.x,V.z)||1,i=V.x/v,j=V.z/v;s.pos.set(P.x+i*d-j*40*s.side,0,P.z+j*d+i*40*s.side)}else{const z=P.z-d*Math.cos(pathA(P.z)),g=pathA(z),a=s.side*Math.min(40,halfW(z)*.6);s.pos.set(pathX(z)+a*Math.cos(g),0,z+a*Math.sin(g))}s.pos.y=Math.max(surf(s.pos.x,s.pos.z)+9,P.y-22);ok=!hitObs(s.pos.x,s.pos.y,s.pos.z,8)&&clear(s.pos.x,s.pos.y,s.pos.z)}if(!ok)s.k='chase'}
 return s}
function filmCam(dt){let e=nearHit(),s=film.shot;const fovTo=f=>{if(Math.abs(cam.fov-f)>.02){cam.fov=f;cam.updateProjectionMatrix()}};
 if(e){if(s?.k!=='gift'){s=film.shot={k:'gift',t:0};}const h=e.v.h,c=Math.cos(h.ang),n=Math.sin(h.ang),sd=h.a>0?-1:1;cam.position.set(h.x+c*sd*40*h.s+n*28*h.s,h.y+20*h.s,h.z+n*sd*40*h.s-c*28*h.s);cam.position.y=Math.max(cam.position.y,surf(cam.position.x,cam.position.z)+6);
  look.set(h.x,h.y+13*h.s,h.z);const o=gifts[e.v.g];if(film.at<e.t){Y3.copy(o.p).sub(look);look.addScaledVector(Y3,Math.min(.5,32*h.s/Math.max(1,Y3.length())))}cam.up.copy(UP);cam.lookAt(look);fovTo(50);return}
 if(!film.hold&&s)s.t+=dt;const gone=s&&s.k==='road'&&(P.distanceTo(s.pos)>170&&V.dot(X.copy(P).sub(s.pos))>0||s.t>.5&&!clear(s.pos.x,s.pos.y,s.pos.z)||P.distanceTo(s.pos)>600);
 if(!s||s.k==='gift'||gone||film.cam===0&&s.k!=='road'&&s.t>5||film.cam===2&&s.k==='chase'&&s.t>1.2)s=film.shot=newShot();
 const yaw=Math.atan2(F.x,-F.z);cam.up.copy(UP);
 if(s.k==='road'){cam.position.copy(s.pos);cam.lookAt(P);fovTo(clamp(2*Math.atan(17/P.distanceTo(s.pos))/D2,7.5,68));return}
 if(s.k==='cock'){cam.quaternion.copy(q0);eye().applyQuaternion(q0).add(P);fovTo(60);return}
 const a=s.k==='front'?Math.PI+.5*s.side+s.t*.06:s.k==='orbit'?s.side*(.7+s.t*.32):.28*s.side,r=s.k==='chase'?25:23;
 X.set(Math.sin(a)*r,s.k==='front'?4:8.5,Math.cos(a)*r).applyAxisAngle(UP,-yaw).add(P);X.y=Math.max(X.y,surf(X.x,X.z)+3);cam.position.copy(X);look.copy(P).addScaledVector(F,s.k==='chase'?14:3);look.y+=1.5;cam.lookAt(look);fovTo(54)}
function barDraw(){const D=filmEnd()||1,p=film.at/D*100+'%',e=$('seek');e.querySelector('i').style.width=e.querySelector('u').style.left=p;e.setAttribute('aria-valuenow',Math.round(film.at/D*100));
 const ic=film.hold?'<svg viewBox="0 0 24 24" style="fill:currentColor"><path d="M8 5l11 7-11 7z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>';if($('rplay').dataset.s!==String(film.hold)){$('rplay').dataset.s=film.hold;$('rplay').innerHTML=ic}
 $('rspeed').textContent=film.rate+'×';if($('rcam').dataset.s!==lang2+film.cam){$('rcam').dataset.s=lang2+film.cam;$('rcam').innerHTML=bi(CAMS[film.cam][1])}$('rinfo').textContent=`${clock(film.at)} / ${clock(D)}　${Math.round(sp*KT)} kt　${nz.toFixed(1)} G`}
$('watch').onclick=openFilm;$('rclose').onclick=closeFilm;$('rplay').onclick=()=>{if(film.done){film.at=0;film.i=0;film.done=false;wipe()}film.hold=!film.hold;barDraw()};
$('rspeed').onclick=()=>{film.rate={1:2,2:4,4:.5}[film.rate]||1;barDraw()};$('rcam').onclick=()=>{film.cam=(film.cam+1)%CAMS.length;film.shot=null;barDraw()};
{const e=$('seek');let on=null;const jump=t=>{film.at=clamp(t,0,filmEnd());film.done=film.at>=filmEnd();wipe();pose();barDraw()},go=v=>{const r=e.getBoundingClientRect(),a=at2({clientX:r.left,clientY:side?r.top:r.bottom}),w=side?r.height:r.width;jump(clamp((at2(v).x-a.x)/w,0,1)*filmEnd())};
 e.addEventListener('pointerdown',v=>{on=v.pointerId;e.setPointerCapture?.(on);go(v)});e.addEventListener('pointermove',v=>{if(v.pointerId===on)go(v)});for(const n of['pointerup','pointercancel'])e.addEventListener(n,()=>on=null);
 e.addEventListener('keydown',v=>{const d=v.key==='ArrowRight'?5:v.key==='ArrowLeft'?-5:0;if(d){v.preventDefault();v.stopPropagation();jump(film.at+d)}})}

/* ---------- 設定頁 ----------
   四個分頁：ctl 操控、sens 靈敏度、snd 聲音、dsp 顯示。滑桿都列在 AX，開關類都寫在 drawSet() 的 OPT。
   首頁、暫停和結算都從這裡進來；新增設定時放進適合的分頁，不要另外在首頁加按鈕。 */
const AX=['tr','tp','sr','sp','cr','cp'],VX=Object.keys(save.vol),SMIN=.5,SMAX=2.5,isC=k=>k[0]==='c',isV=k=>VX.includes(k),VMAX=k=>k==='all'?1:1.5;   // cr、cp 是反應曲線，0–100%
const slide=k=>`<div class="ax"><span id="l-${k}" data-t="${isV(k)?'v_'+k:k}"></span><div class="sl${isV(k)&&k!=='all'?' mix':''}" id="s-${k}" role="slider" tabindex="0" aria-labelledby="l-${k}" aria-valuemin="${isC(k)||isV(k)?0:50}" aria-valuemax="${isV(k)?VMAX(k)*100:isC(k)?100:250}"><i></i><u></u></div><b id="v-${k}"></b></div>`;
$('axes').innerHTML=AX.map(slide).join('');$('vols').innerHTML=VX.map(slide).join('');
// 100% sits in the middle of the track
const toPos=s=>s<1?(s-SMIN)/(1-SMIN)/2:.5+(s-1)/(SMAX-1)/2,toSens=p=>p<.5?SMIN+p*2*(1-SMIN):1+(p-.5)*2*(SMAX-1);
// 曲線圖：橫軸是推桿量，縱軸是輸出；圓點是目前的輸入
function crvPath(c){let d='M0 100';for(let i=1;i<=20;i++)d+=`L${i*5} ${(100-soft(i/20,c)*100).toFixed(1)}`;return d}
function crvDot(id,v,c){v=Math.min(1,Math.abs(v));let a=0,b=1;for(let i=0;i<12;i++){const m=(a+b)/2;soft(m,c)<v?a=m:b=m}$(id).setAttribute('cx',v?b*100:0);$(id).setAttribute('cy',100-v*100)}
let setPg='ctl';
const seg=(id,on,l)=>`<div class="seg" data-o="${id}">${l.map(([v,t])=>`<button data-v="${v}" aria-pressed="${String(on)===String(v)}">${bi(t)}</button>`).join('')}</div>`,YN=[[false,'off'],[true,'on']];
const optRow=(t,d,ctl)=>`<div class="opt"><div>${bi(t)}${d?`<p>${bi(d)}</p>`:''}</div>${ctl}</div>`;
// 按鍵表：觸控裝置列觸控和手把，其他列鍵盤和手把。手把還沒接上時，Xbox 和 PlayStation 的名稱都列出來
function keyTable(){const K=(...a)=>a.map(k=>`<kbd>${k}</kbd>`).join(''),hold=h=>h+bi('kHold'),pn=(x,p)=>PAD.on?K(padName(x,p)):K(x)+'/ '+K(p),sp=save.inv?['W','S']:['S','W'],ud=save.inv?'↑ ↓':'↓ ↑',s=bi(gyro?'cTilt':'cStick');
 const rows=[['kTurn',K('A','D'),K('L stick ← →'),s],['kPitch',K(...sp),K('L stick '+ud),s],['kThr',K('↑','↓'),K('R stick ↑ ↓'),bi('cLever')],['kBoost',hold(K('Shift')),hold(pn('RT','R2')),bi('kPast')],['kBrake',hold(K('B')),hold(pn('LT','L2')),bi('kBot')],['kDropH',K(en('kSpace')),pn('A','✕'),bi('drop')],['kFlare',K('F'),pn('B','○'),bi('flare')],['kView',K('V'),pn('Y','△'),bi('kEye')],['kPause',K('P')+'/ '+K('Esc'),pn('☰','Options'),bi('kPIcon')]];
 return`<table id="ktab"><thead><tr><th></th><th>${bi(coarse?'kTch':'kKb')}</th><th>${bi('kPad')}${PAD.on?'':'<small>Xbox / PS</small>'}</th></tr></thead><tbody>${rows.map(([n,k,g,t])=>`<tr><th scope="row">${bi(n)}</th><td>${coarse?t:k}</td><td>${g}</td></tr>`).join('')}</tbody></table>`+(coarse?'':`<p>${bi(save.inv?'kMouseI':'kMouse')}</p>`)}
function drawSet(){for(const b of $('stabs').children)b.setAttribute('aria-selected',b.dataset.p===setPg);for(const p of document.querySelectorAll('#set .page'))p.hidden=p.id!=='p_'+setPg;
 for(const k of['cr','cp'])$('p-'+k).setAttribute('d',crvPath(save.sens[k]));
 for(const k of[...AX,...VX]){const s=isV(k)?save.vol[k]:save.sens[k],p=(isV(k)?s/VMAX(k):isC(k)?s:toPos(s))*100+'%',e=$('s-'+k),t=Math.round(s*100);e.children[0].style.width=e.children[1].style.left=p;e.setAttribute('aria-valuenow',t);$('v-'+k).textContent=t+'%'}
 // 開關會整排重畫，重畫後把焦點接回同一個按鈕
 const a=document.activeElement,o=a?.closest?.('.seg')?.dataset.o,v=a?.dataset?.v;
 $('p_ctl').innerHTML=optRow('control',save.assist?'hAssist':'hReal',seg('assist',save.assist,[[true,'assist'],[false,'real']]))+optRow('inv',save.inv?'invY':'invN',seg('inv',save.inv,YN))+(coarse?optRow('tilt',tiltMsg||(save.tilt?gyro?'tiltY':'tiltAsk':'tiltN'),seg('tilt',save.tilt&&gyro,YN)):'');
 $('p_keys').innerHTML=keyTable();
 $('o_dsp').innerHTML=optRow('camera','camTip',seg('fp',fp,[[false,'cChase'],[true,'cCock']]))+(canFull?optRow('full','',seg('full',!!fullEl(),YN)):'');
 $('o_mute').innerHTML=optRow('sound','',seg('mute',!save.mute,YN));
 $('sreset').hidden=setPg!=='sens'&&setPg!=='snd';
 if(o)$('set').querySelector(`[data-o="${o}"] [data-v="${v}"]`)?.focus({preventScroll:true})}
const OPT={assist:v=>{save.assist=v;save.picked=true},inv:v=>{save.inv=v},tilt:v=>setTilt(v),fp:setView,full:v=>{if(v!==!!fullEl())flipFull()},mute:v=>{save.mute=!v;audio();setMix()}};
$('set').addEventListener('click',e=>{const b=e.target.closest('.seg button');if(!b)return;OPT[b.parentNode.dataset.o](b.dataset.v==='true');keep();menu();drawSet()});
const setPage=k=>{setPg=k;drag=null;zero=null;drawSet()};
$('stabs').onclick=e=>{const b=e.target.closest('button');if(b)setPage(b.dataset.p)};
$('stabs').onkeydown=e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d)turnTab(d)};
function turnTab(d){const l=[...$('stabs').children],i=l.findIndex(b=>b.dataset.p===setPg),b=l[(i+d+l.length)%l.length];setPage(b.dataset.p);b.focus({preventScroll:true})}
/* 調音量時放一小段那一類的聲音；「試聽混音」則全部一起放，暫停時也聽得到配樂 */
let vTest=null,vWait=0;
function hear(k){audio();if(!ac||save.mute)return;const all=k==='all';
 if(k==='music'||all){mu.n=8;mixEnd=ac.currentTime+(all?4.5:2.6)}
 if(k==='voice'||all){try{vTest?.stop()}catch(e){}vTest=play('counter',1.25)}
 if(k==='warn'||all){const t=all?1.3:0,c=phones('lock'),n=ac.currentTime+t;c.src=null;[-1,1].forEach((x,i)=>{c.ear.aim(x,0,-.2,true,n+i*.8);chop(500,.025,.025,.4,t+i*.8,.13,c)})}   // 先左後右，順便確認左右聲道

 if(k==='fx'||all){const t=all?2.7:0;tone(90,t,.6,.42,'sine',BUS.fx,30);[0,4,7,12,16].forEach((n,i)=>tone(784*Math.pow(2,n/12),t+i*.06,.6,.14))}
 if(k==='amb'||all){const n=ac.currentTime,d=all?4:1.8,s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=hiss;s.loop=true;q.type='bandpass';q.frequency.value=950;q.Q.value=.6;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.12,n+.25);g.gain.setValueAtTime(.12,n+d-.4);g.gain.linearRampToValueAtTime(0,n+d);s.connect(q);q.connect(g);g.connect(BUS.amb);s.start();s.stop(n+d);for(let i=0;i<d*4;i++)for(const f of[4100,5350,6720])tone(f*(1+Math.random()*.02),i*.24,.1,.013,'sine',BUS.amb)}}
const hearSoon=k=>{clearTimeout(vWait);vWait=setTimeout(()=>hear(k),260)};
$('vtest').onclick=()=>{if(ac?.currentTime<mixEnd)return;hear('all')};
const setVal=(k,s)=>{s=Math.round(s*20)/20;if(isV(k)){save.vol[k]=clamp(s,0,VMAX(k));setMix()}else save.sens[k]=clamp(s,isC(k)?0:SMIN,isC(k)?1:SMAX);drawSet()};
for(const k of[...AX,...VX]){const e=$('s-'+k);let on=null;const go=v=>{const r=e.getBoundingClientRect(),a=at2({clientX:r.left,clientY:side?r.top:r.bottom}),w=side?r.height:r.width;const p=clamp((at2(v).x-a.x)/w,0,1);setVal(k,isV(k)?p*VMAX(k):isC(k)?p:toSens(p))};
 e.addEventListener('pointerdown',v=>{on=v.pointerId;e.setPointerCapture?.(on);go(v)});e.addEventListener('pointermove',v=>{if(v.pointerId===on)go(v)});for(const n of['pointerup','pointercancel'])e.addEventListener(n,()=>{if(on===null)return;on=null;keep();if(isV(k))hear(k)});
 e.addEventListener('keydown',v=>{const d=/Right|Up/.test(v.key)?1:/Left|Down/.test(v.key)?-1:0;if(d){v.preventDefault();v.stopPropagation();setVal(k,(isV(k)?save.vol:save.sens)[k]+d*.05);keep();if(isV(k))hearSoon(k)}})}
const dot=$('dot');dot.addEventListener('pointerdown',e=>{const p=at2(e);drag={id:e.pointerId,dx:0,dy:0,ox:p.x,oy:p.y};dot.setPointerCapture?.(e.pointerId)});dot.addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.id)push(e)});for(const n of['pointerup','pointercancel'])dot.addEventListener(n,()=>drag=null);
const openSet=()=>{$('panel').hidden=$('home').hidden=true;$('set').hidden=false;zero=null;setPage('ctl');if(!PAD.on&&!coarse)$('stabs').firstElementChild.focus({preventScroll:true})};$('sets').onclick=$('sets2').onclick=openSet;
$('sdone').onclick=()=>{keep();drag=null;zero=null;clearTimeout(vWait);mixEnd=0;$('set').hidden=true;if(st==='home'){$('home').hidden=false;menu()}else{$('panel').hidden=false;panel()}};
$('sreset').onclick=()=>{if(setPg==='snd'){for(const k of VX)save.vol[k]=1;setMix()}else for(const k of AX)save.sens[k]=isC(k)?.4:1;keep();drawSet()};
function tryStick(dt){if($('set').hidden||setPg!=='sens')return;if(st!=='home')readInput(dt);crvDot('d-cr',inp.x,save.sens.cr);crvDot('d-cp',inp.y,save.sens.cp);dot.firstElementChild.style.transform=`translate(${inp.x*(dot.clientWidth/2-10)}px,${(save.inv?-1:1)*inp.y*(dot.clientWidth/2-10)}px)`}

let t0=0,stop=false,slow=0,dpr=Math.min(devicePixelRatio||1,2);
function pace(dt){if(st==='pause'||dt<=0||dt>.09)return;slow=slow*.985+(dt>.024?1:0)*.015;if(slow>.6&&dpr>1){dpr=Math.max(1,dpr-.25);slow=0;R.setPixelRatio(dpr);resize()}}
function loop(t){if(stop)return;requestAnimationFrame(loop);let dt=Math.min(.1,(t-t0)/1000||0);t0=t;pace(dt);padFrame(dt);tryStick(dt);if(st==='replay')barDraw();if(st!=='pause'){let r=dt;while(r>1e-5){const s=Math.min(r,1/60);step(s);r-=s}}draw(st==='pause'?0:dt)}
@@INTRO
// 開始畫面：先選輔助或真實，選了就播開場並出發
$('ask').onclick=async e=>{const b=e.target.closest('button');if(!b||intro.gate)return;save.assist=b.dataset.m==='1';save.picked=true;keep();menu();audio();if(coarse&&save.tilt&&!inApp())await enableTilt();intro.play()};
const toMenu=()=>{film_=false;$('splash').hidden=true;turnPage();resize();firstStop();home()};$('sno').onclick=toMenu;
$('film').onclick=()=>{film_=true;turnPage();resize();intro.play()};$('fin').onclick=()=>intro.ending();$('iskip').onclick=()=>intro.end(false);
// 切換副語言：重畫固定文字、選單，並讓動畫字幕跟著換
const setLang=k=>{lang2=save.lang=k;keep();intro.lang=k==='off'?'en':k;paintText();paintFull();menu();if(!$('set').hidden)drawSet()};
for(const e of document.querySelectorAll('.lang'))e.onclick=v=>{const k=v.target.closest('button')?.dataset.l;if(k){setLang(k);e.querySelector(`[data-l=${k}]`).focus({preventScroll:true})}};
paintText();paintFull();
addEventListener('resize',()=>{resize();if(st==='home')chart(LEVELS[lv])});resize();build();home();
// 每次載入都從開始畫面進開場動畫；要有這一下點擊，瀏覽器才准播聲音、開陀螺儀
film_=true;turnPage();resize();$('home').hidden=true;$('splash').hidden=false;setTimeout(()=>intro.warm(),500);
window.strike={phones,ring,threat,bearing,blast,spot,VO,WCH,cam,rwrTone,AIMT,SA,SW,harms,jet,BUS,get ac(){return ac},setMix,panel,drawSet,setPage,SC,LESSONS,goLesson,nextLesson,idle:dt=>{time+=dt;T0=time},LIT,litAt,headroom,get rwr(){return{locked,chased:chased(),vEnd,toneEnd}},PAD,padFrame,AR,netD,KNOLL,ground,rockets,launch,flyRocket,get net(){return NET},sites:()=>sites,V,P,q0,moveThr,get thr(){return{thr,gate,n1,abk,boosting,fuel}},intro,setLang,RWR,lowSpeedHorn,get slow2(){return slow2},film,openFilm,closeFilm,barDraw,get replay(){return replay},repBox,halt(){stop=true},step,draw,start,drop,flare,log,houses:()=>houses,score,set bot(x){bot=x},set fp(x){fp=x;camSnap=true},inp,key,place,surf,guide,get s(){return{st,T1,left,x:P.x,y:P.y,z:P.z,sp,ra,nz,phi,gam,aoa,beta,tHit,warn,expo,seen,crashes,hurt,ccip,tgt,why:said.why&&en(said.why),mis:missiles(),gLoad,gmax}},tryStick,level(i){lv=i;build();home()},save,R,predict,info:()=>R.info.render};
requestAnimationFrame(loop);
}
try{if(!T)throw 0;boot()}catch(e){console.error(e);$('go').hidden=true;$('brief').innerHTML=bi('no3d')}
}
</script>
</body>
</html>
