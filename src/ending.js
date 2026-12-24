/* ================= 結尾動畫：三關都投進主目標後解鎖。橫式、38 秒，沿用開場的角色與房間 =================
   插在 intro.js 的 @@ENDING，和它共用同一個作用域。配樂與音效用程式合成，照 ENDEV 的秒數播放。 */
const paperNote=(w,h,lines)=>txt(w,h,(g)=>{g.fillStyle='#fbf7ea';g.fillRect(0,0,w,h);g.strokeStyle='#b9cbe6';g.lineWidth=2;for(let y=170;y<h;y+=110){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}for(const[t,x,y,s,c]of lines){g.fillStyle=c||'#2b3a8c';g.font=s+'px "Patrick Hand"';g.fillText(t,x,y)}});
const present=(c,s)=>{const m=new T.Mesh(giftGeo(c),matte);m.castShadow=m.receiveShadow=true;m.scale.setScalar(s);return m};
const santaHat=r=>mesh([part(new T.TorusGeometry(r*1.02,r*.2,12,32),'#ffffff',[0,r*.62,-r*.08],[1.45,0,0]),part(new T.ConeGeometry(r*1.02,r*1.7,22),'#c81f29',[r*.08,r*1.4,-r*.2],[-.2,0,-.2]),part(new T.ConeGeometry(r*.48,r*1.05,16),'#c81f29',[r*.6,r*1.85,-r*.36],[-.3,0,-1.6]),part(ball(r*.27),'#ffffff',[r*1.12,r*1.75,-r*.36])]);
// 絨毛馴鹿：任務裡的馴鹿縮小版，換上紅鼻子
const plush=s=>{const g=new T.Group(),m=new T.Mesh(deerGeo.clone(),matte);m.castShadow=true;g.add(m,mesh([part(ball(.24),'#e8202a',[0,2.42,-1.62]),...[[-.22,-.5],[.22,-.5],[-.22,.5],[.22,.5]].map(([x,z])=>part(cap(.12,.5),'#a87148',[x,1.05,z]))]));g.scale.setScalar(s);return g};
const indoor={...NIGHT,hi:.6,si:0,stars:0,fog:0};
const ENDING=[
// 1 平安夜，雪橇掠過屋頂，禮物掉向煙囪
[4,()=>{mood({...NIGHT,fog:.0009});cur.world=true;const h=houses[0],s=sledge(),g=present('#d8262f',2.1);G.add(s.g,g);s.g.scale.setScalar(1.5);glow('#ffb050',34,h.x,h.y+8,h.z+12,.5);key('#cfd8ff',900,[h.x+10,h.y+40,h.z+90],[h.x,h.y+48,h.z],false);const tr=[];for(let i=0;i<40;i++)tr.push(glow(i%3?'#ffd98a':'#fff2cc',3,0,-999,0,0));
 const pos=t=>[h.x-95+t*58,h.y+45+(t-1.6)**2*4,h.z-8+t*3];
 return t=>{const p=pos(t),n=pos(t+.05);s.g.position.set(...p);s.h.rotation.set(Math.atan2(n[1]-p[1],n[0]-p[0]),-Math.PI/2,-.12,'YXZ');s.run(t);tr.forEach((d,i)=>{const a=(i+1)*.035,q=pos(t-a);d.position.set(q[0]-4,q[1]+2+Math.sin(i*9)*a*3,q[2]);d.material.opacity=.7*(1-i/40)});
  const a=t-1.5;g.visible=a>0&&a<1.35;if(g.visible){const q=pos(1.5),k=a/1.35;g.position.set(lerp(q[0],h.x,Math.sqrt(k)),lerp(q[1]+2,h.y+24,k*k),lerp(q[2],h.z,k));g.rotation.set(a*3,a*2,0)}
  shot(go([h.x+20,h.y+20,h.z+82],[h.x+14,h.y+24,h.z+70],t/4),[h.x+2,h.y+29,h.z],46)}}],
// 2 壁爐轟的一聲，禮物滾出來
[4.5,()=>{mood(indoor);room();const mia=at(person({...MIA,mouth:'small',look:[.3,.1]}),1.0,0,-1.55,1.05),dad=at(person({...DAD,look:[.3,-.1],lift:.1}),-.35,0,-1.95,1.0);at(new T.Mesh(TREES.snow.clone(),matte),-2.5,0,-2.3,0,.17);key('#ffd9a8',62,[-1.4,4.4,2.8],[1,.8,-1.4]);pt('#7f9cff',4,[-2.6,2.6,-1.2]);
 const g=present('#d8262f',.2);G.add(g);const soot=vapour(34,'#2b2624',.75,(p,t)=>{const a=(t-1.45)-p.s*.25;if(a<0)return[0,-50,0,1,0];return[2.65-a*(.5+p.a*1.1)*Math.exp(-a*.5),.35+p.b*.8+a*.35,-1.2+(p.c-.5)*(1+a*.7),.5+a*.7,Math.exp(-a*1.15)]});
 return t=>{const a=clamp((t-1.4)/.9,0,1),hit=t>1.4?Math.exp(-(t-1.4)*3.2):0,pre=sm(.4,1.3,t)*(t<1.4?1:0);g.visible=t>1.4;g.position.set(lerp(2.75,1.9,sm(0,1,a)),.2+Math.abs(Math.sin(a*Math.PI*2))*.42*(1-a),lerp(-1.2,-.95,a));g.rotation.set(0,.4,-(1-a)*5);soot(t);
  dad.position.y=hit*Math.abs(Math.sin(t*14))*.12;dad.userData.arms.forEach((m,i)=>{const x=i?1:-1,u=sm(1.4,1.55,t)*(1-sm(2.8,3.5,t));m.set(mix3([x*.42,1.18,.05],[x*.55,1.5,.15],u),mix3([x*.36,.9,.2],[x*.5,1.86,.25],u))});dad.userData.say(t>1.4&&t<3?'open':'flat');
  mia.userData.say(t>1.5?(t>2.6?'smile':'open'):'small');mia.position.y=Math.abs(Math.sin(t*8))*.07*sm(2.7,3,t);mia.userData.arms.forEach((m,i)=>{const x=i?1:-1,u=sm(2.6,2.9,t);m.set([x*.33,lerp(.52,.8,u),.12],[x*lerp(.26,.3,u),lerp(.4,1.05,u),lerp(.2,.24,u)])});blink(mia,t);blink(dad,t+1);
  const j=pre*.012+hit*.06;shot(go([-.25,1.25,3.5],[.15,1.15,2.9],t/4.5).map(v=>v+(Math.random()-.5)*(calm?0:j)),[1.15,.98,-1.4],43)}}],
// 3 米亞打開禮物
[4,()=>{mood(indoor);room();const k=at(person({...MIA,nod:.18,mouth:'small',look:[0,-.7],lift:.24,brow:-.5}),0,0,-.5),b=new T.Group(),lid=new T.Group(),toy=plush(.15);b.add(mesh([part(box(.62,.4,.5),'#d8262f',[0,.2,0]),part(box(.1,.41,.51),'#fff3c4',[0,.2,0])]));lid.add(mesh([part(box(.68,.1,.56),'#d8262f'),part(box(.11,.11,.57),'#fff3c4'),part(new T.TorusGeometry(.08,.025,6,14),'#fff3c4',[.07,.1,0],[0,0,.5]),part(new T.TorusGeometry(.08,.025,6,14),'#fff3c4',[-.07,.1,0],[0,0,-.5])]));b.position.set(0,0,.12);G.add(b,lid,toy);
 key('#ffd6a8',36,[-1.6,2.4,2.6],[0,.7,0]);pt('#ff8a45',4,[1.6,1,.4]);const gl=glow('#ffd88a',1.1,0,.42,.05,0),l=new T.PointLight('#ffcf80',0,0,1.4);l.position.set(0,.55,.25);G.add(l);const sp=vapour(26,'#ffe6a0',.95,(p,t)=>{const u=(p.s+t*.35)%1;return[(p.a-.5)*(.5+u*1.3),.45+u*1.2,.2+(p.b-.5)*.5,.02+p.c*.035,Math.sin(u*3.14)*sm(.8,1.2,t)]});
 return t=>{const o=sm(.6,1.05,t),up=sm(1.2,2.1,t);lid.position.set(o*.75,.45+Math.sin(o*Math.PI)*.45-o*.4,.12+o*.15);lid.rotation.z=-o*1.9;gl.material.opacity=.4*o;l.intensity=1.6*o;toy.visible=t>1;toy.position.set(-.5*sm(.35,1,up),lerp(-.02,.44,sm(0,.7,up)),.14);toy.rotation.y=2.5+Math.sin(t*2)*.2;sp(t);
  k.userData.arms.forEach((m,i)=>{const x=i?1:-1;m.set([x*.36,lerp(.55,.6,up),.2],t<1.1?mix3([x*.3,.46,.5],[x*.42,.75,.35],o):mix3([x*.42,.75,.35],i?[.3,.5,.45]:[-.44,.62,.6],up))});k.userData.head.rotation.x=lerp(.2,-.02,up)+Math.sin(t*3)*.02;k.userData.say(t>1.9?'smile':t>.9?'open':'small');blink(k,t);
  shot(go([.12,1.05,3.1],[.05,.98,2.6],t/4),[0,.72,0],33)}}],
// 4 聖誕老人的回信
[5.5,()=>{mood({...NIGHT,hi:.4,si:0,stars:0,fog:0});const P=[part(box(12,.2,6),'#7a4c30',[0,-.1,0])];for(let x=-6;x<6;x+=.5)P.push(part(box(.015,.02,6),'#50301d',[x,.004,0]));G.add(mesh(P));
 const L=card(2.1,1.5,paperNote(1260,900,[['Dear Mia,',90,150,104],['This one is free.',90,300,104],['They are all free.',90,410,104,'#d8262f'],['Love, Santa',650,570,104],['P.S. Nice chimney.',90,790,104,'#1f7a45']]),{roughness:1});L.rotation.set(-Math.PI/2,0,.05);L.position.set(0,.03,0);G.add(L);
 const g=present('#2f8f6b',.13);g.position.set(-1.5,.13,-.35);g.rotation.y=.5;G.add(g);const d=plush(.2);d.position.set(1.38,0,.35);d.rotation.y=.7;G.add(d);
 key('#ffe6b0',34,[-1.6,2.6,-1.4],[0,0,.1]);pt('#ff9a55',2.5,[2.2,1.2,1.4]);return t=>{const k=t/5.5;shot(go([0,2.75,1.05],[.02,2.35,.95],k),go([0,0,.04],[0,0,.1],k),44)}}],
// 5 還有一份給爸爸
[2.5,()=>{mood(indoor);room();const g=present('#2f8f6b',.3);g.position.set(-.35,.3,.1);g.rotation.y=.35;G.add(g);const c=card(.98,.66,paperNote(600,400,[['For Dad.',60,150,130],['No plot.',60,300,130,'#d8262f']]),{roughness:1});c.position.set(.42,.36,.42);c.rotation.set(-.2,-.12,.05);G.add(c);key('#ffd9a8',30,[-1.6,2.6,2.8],[0,.3,.1]);pt('#ff8a45',4,[1.8,.9,.3]);
 return t=>shot(go([.25,.62,2.7],[.2,.56,2.3],t/2.5),[.08,.38,.1],34)}],
// 6 爸爸戴上聖誕帽，還想板著臉
[4.5,()=>{mood(indoor);room();const d=at(person({...DAD,look:[-.3,-.3]}),.42,0,-1,-.12),k=at(person({...MIA,turn:.35,nod:-.25,mouth:'smile',look:[.5,.7],lift:.24,brow:-.5}),-.5,0,-.75,.18),hat=new T.Group();hat.add(santaHat(.27));hat.position.y=.07;d.userData.head.add(hat);const toy=plush(.1);toy.position.set(-.42,.36,-.36);toy.rotation.y=2.6;G.add(toy);at(new T.Mesh(TREES.snow.clone(),matte),-2.4,0,-2.2,0,.17);
 for(const[x,y,c]of[[-2.5,.5,'#ffd35c'],[-2.05,.62,'#ff5548'],[-2.4,.95,'#63e0a0'],[-2.1,1.15,'#7ab4ff'],[-2.24,1.75,'#ffe9a8']])glow(c,.24,x,y,-1.75,.9);key('#ffd9a8',52,[-1.6,3.6,2.8],[0,1.1,-.9]);pt('#ff8a45',5,[2.2,.9,-.6]);pt('#7f9cff',3,[-2.6,2.4,-1]);
 k.userData.arms.forEach((m,i)=>m.set([(i?1:-1)*.33,.55,.12],[(i?.18:-.02),.55,.32]));
 return t=>{const h=d.userData.head,w=sm(2.1,2.7,t);d.userData.say(w>.5?'smile':'flat');h.rotation.set(.12+w*.05,-.15-.3*sm(1.1,1.6,t),w*.08);hat.rotation.z=Math.sin(t*3)*.03;d.userData.arms[0].set(mix3([-.45,1.2,.12],[-.5,1.12,.2],w),mix3([-.1,1.02,.34],[-.66,.98,.28],w));d.userData.arms[1].set(mix3([.45,1.2,.12],[.42,1.18,.05],w),mix3([.12,1.1,.36],[.36,.88,.2],w));k.position.y=Math.abs(Math.sin(t*7))*.05*w;toy.position.y=.36+k.position.y;blink(k,t);blink(d,t+.8);shot(go([-.05,1.3,3.6],[0,1.35,2.95],t/4.5),[0,1.22,-.9],37)}}],
// 7 窗外：父女揮手，雪橇的火光掃過
[4.5,()=>{mood(indoor);room();const d=at(person({...DAD,turn:-.1,nod:-.12,look:[-.2,.6],lift:.14,mouth:'smile'}),.6,0,-.5,-.05),k=at(person({...MIA,nod:-.18,mouth:'open',look:[0,.7],lift:.24,brow:-.5}),-.6,.42,.1);const hat=santaHat(.27);hat.position.y=.07;d.userData.head.add(hat);G.add(mesh([part(box(1.2,.42,.6),'#8a5636',[-.6,.21,.1])]));
 const P=[part(box(3.4,.22,.16),'#e0d3b8',[0,.42,1.5]),part(box(3.4,.16,.16),'#e0d3b8',[0,2.62,1.5]),part(box(.09,2.2,.1),'#e0d3b8',[0,1.5,1.52]),part(box(3.5,.14,.32),'#eef3ff',[0,.58,1.6])];for(const x of[-1,1])P.push(part(box(.16,2.3,.16),'#e0d3b8',[x*1.62,1.5,1.5]));for(let y=-1;y<4.4;y+=.36)if(y>.35&&y<2.6)for(const x of[-1,1])P.push(part(cyl(.18,.18,4.4,10),'#6d4329',[x*3.86,y,1.5],[0,0,1.57]));else P.push(part(cyl(.18,.18,12,10),'#6d4329',[0,y,1.5],[0,0,1.57]));G.add(mesh(P));
 for(let i=0;i<17;i++)glow(['#ffd35c','#ff5548','#63e0a0','#7ab4ff'][i%4],.3,-2+i*.25,2.78-.1*Math.abs(Math.sin(i*.78)),1.75,.95);const l=key('#ffb060',0,[-7,3,5.4],[0,1.2,0],false);pt('#ffb070',6,[1.8,2.2,.6]);pt('#ffb070',3,[-1.8,2,.6]);const sn=vapour(70,'#ffffff',.9,(p,t)=>[(p.a-.5)*7,3.6-((p.s*4.4+t*(.5+p.b*.4))%4.4),2+p.c*1.4,.03+p.b*.03]);
 return t=>{const q=Math.exp(-(((t-1.8)/1.1)**2));l.position.x=-7+t*3.9;l.intensity=25+130*q;k.userData.arms[0].set([-.3,.62,.12],[-.22,.5,.28]);k.userData.arms[1].set([.36,.8,.12],[.4+Math.sin(t*11)*.12,1.12,.2]);d.userData.arms[0].set([-.42,1.2,.1],[-.36,.95,.24]);const u=sm(1.8,2.6,t);d.userData.arms[1].set(mix3([.46,1.2,.1],[.52,1.42,.16],u),mix3([.4,.92,.24],[.5+Math.sin(t*8)*.08*u,1.78,.3],u));const y=lerp(-.4,.4,sm(.7,3,t));k.userData.head.rotation.set(-.2,y,0);d.userData.head.rotation.set(-.12,y*.8,0);k.position.y=.42+Math.abs(Math.sin(t*7))*.05;k.userData.say(t>.4&&t<2.6?'open':'smile');blink(k,t);blink(d,t+1);sn(t);shot(go([-.1,1.45,5.4],[0,1.5,4.9],t/4.5),[0,1.5,0],37)}}],
// 8 飛越月亮，全劇終
[8.5,()=>{mood({...NIGHT,fog:0,cloud:.35,stars:0});const mn=new T.Sprite(new T.SpriteMaterial({map:txt(512,512,g=>{const q=g.createRadialGradient(256,256,0,256,256,256);q.addColorStop(0,'#fffdf2');q.addColorStop(.6,'#fff3d2');q.addColorStop(.63,'rgba(190,200,255,.35)');q.addColorStop(1,'rgba(120,140,230,0)');g.fillStyle=q;g.fillRect(0,0,512,512);g.fillStyle='rgba(205,190,160,.35)';for(const[x,y,r]of[[205,190,34],[300,240,46],[230,315,28],[330,335,20],[180,260,16]]){g.beginPath();g.arc(x,y,r,0,7);g.fill()}}),fog:false,toneMapped:false,depthWrite:false,transparent:true}));mn.scale.set(330,330,1);mn.position.set(20,118,-480);G.add(mn);
 G.add(mesh([part(ball(1,48,24),'#c9d6f2',[-70,-86,-120],[0,0,0],[190,92,90]),part(ball(1,48,24),'#dfe8fb',[90,-72,-70],[0,0,0],[150,80,70])]));for(let i=0;i<34;i++){const L=i%2,cx=L?90:-70,cy=L?-72:-86,cz=L?-70:-120,rx=L?150:190,ry=L?80:92,rz=L?70:90,x=(rnd()-.5)*1.3,z=rnd()*.45-.1,y=Math.sqrt(Math.max(0,1-x*x-z*z));at(new T.Mesh(TREES.snow.clone(),matte),cx+x*rx,cy+y*ry-1,cz+z*rz,rnd()*6,.7+rnd()*.6)}
 const s=sledge();G.add(s.g);s.g.scale.setScalar(2.6);const tr=[];for(let i=0;i<80;i++)tr.push(glow(i%4?'#ffd98a':'#ffffff',6,0,-999,0,0));const sn=vapour(90,'#ffffff',.8,(p,t)=>[(p.a-.5)*60,34-((p.s*40+t*(3+p.b*2))%40),-6-p.c*28,.12+p.b*.14]);
 // 由左下飛進來，從月亮前面經過，打一個滾，再往右上遠去
 const pos=t=>[-150+t*44,24+68*sm(.3,4.2,t)+t*3.4,-165-t*17];
 return t=>{const p=pos(t),n=pos(t+.05),dx=n[0]-p[0],dy=n[1]-p[1],dz=n[2]-p[2];s.g.position.set(...p);s.h.rotation.set(Math.atan2(dy,Math.hypot(dx,dz)),-Math.atan2(dx,-dz),-Math.PI*2*sm(4.6,5.8,t),'YXZ');s.run(t);tr.forEach((d,i)=>{const a=(i+1)*.045,q=pos(t-a);d.position.set(q[0]+Math.sin(i*7)*a*3,q[1]+4+Math.cos(i*5)*a*3-a*a,q[2]);d.material.opacity=.85*(1-i/80)*(.6+.4*Math.sin(t*20+i*3));d.scale.setScalar(6-i*.05)});sn(t);const k=t/8.5;shot(go([0,18,20],[4,22,8],k),go([-14,50,-200],[10,66,-200],k),46)}}]];
const ESUBS=[[12.9,14.5,'Dear Mia, this one is free.'],[14.5,16,'They are all free. Love, Santa.'],[16,17.9,'P.S. Nice chimney.'],[18.2,20.4,'For Dad. No plot.'],[30,33.1,'Mission complete. Merry Christmas, Santa One.']];
const ECARDS=[[.5,3.3,'CHRISTMAS EVE<br>ONE LAST DELIVERY'],[33.6,38.5,'MERRY CHRISTMAS']];
/* 聲音：[秒, 函式(延遲秒數)]。音樂是 Carol of the Bells 的動機，由小調轉成大調。 */
let finG=null,finM=null,evI=0,noiseB=null;
const mhz=m=>440*2**((m-69)/12);
const noiseBuf=()=>{if(!noiseB){noiseB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return noiseB};
function gust(t,d,f,v,q=.8,f2=f){const n=ac.currentTime+t,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf();s.loop=true;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(f2,n+d);g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(v,n+d*.3);g.gain.exponentialRampToValueAtTime(.0001,n+d);s.connect(b);b.connect(g);g.connect(finG);s.start(n);s.stop(n+d+.05)}
const ENDEV=(()=>{const L=[],fx=(t,f)=>L.push([t,f]),n=(t,m,d,v,y='triangle')=>fx(t,a=>tone(mhz(m),a,d,v,y,finM)),ding=(m,a,d,v)=>tone(mhz(m),a,d,v,'sine',finG);
 const bar=(t,q,mot,bass,o)=>{[0,1,1.5,2].forEach((b,i)=>{n(t+b*q,mot[i]+(o.oct||0),.9,o.v);if(o.hi)n(t+b*q,mot[i]+12,.5,o.v*.4,'sine')});n(t,bass,q*3.2,o.v*.9,'sine');for(const c of o.pad||[])n(t,c,q*3.4,.035);if(o.drum)for(const b of[0,1,2])fx(t+b*q,a=>{if(!b)tone(105,a,.22,.3,'sine',finM,42);tone(6900+b*300,a,.04,.03,'square',finM)})};
 const jingle=(a,b,v)=>{for(let t=a;t<b;t+=.21)fx(t,q=>{for(const f of[4100,5350,6720])tone(f*(1+Math.random()*.02),q,.1,v,'sine',finG)})};
 const MI=[70,69,70,67],MA=[71,69,71,67],P=[[43,[55,59,62]],[42,[50,57,62]],[40,[52,55,59]],[36,[48,55,60]]];
 // 鏡頭 1：鈴聲、風、禮物落下
 jingle(.2,3.6,.016);[55,53,51].forEach((b,i)=>bar(.2+i*1.26,.42,MI,b,{v:.11,oct:12}));fx(.7,a=>gust(a,2.2,400,.5,.7,1700));fx(1.6,a=>tone(1500,a,1.2,.05,'sine',finG,420));
 // 鏡頭 2：煙囪隆隆響，禮物落地
 fx(4.4,a=>gust(a,1.5,120,.8,.8,260));fx(5.4,a=>{tone(92,a,.6,.6,'sine',finG,30);gust(a,1.1,700,.7,.5,180)});fx(5.85,a=>tone(120,a,.2,.3,'sine',finG,60));fx(6.3,a=>tone(120,a,.16,.18,'sine',finG,60));
 // 鏡頭 3 起：大調音樂盒，逐段加厚；鏡頭 5 停下來賣關子
 fx(9.3,a=>[79,83,86,91,95].forEach((m,i)=>ding(m,a+i*.07,.9,.07)));
 for(let i=0;i<15;i++){const t=9.9+i*1.26;if(t>17.6&&t<19.4||t>28.4)continue;const[b,p]=P[i%4];bar(t,.42,MA,b+(t<20?12:0),{v:t<18?.085:.1,pad:t>12?p:null,hi:t>20.5,drum:t>25})}
 fx(18.3,a=>ding(74,a,.7,.12));fx(18.65,a=>ding(79,a,1,.12));fx(25.4,a=>gust(a,2.6,350,.7,.7,1500));
 // 鏡頭 8：塔台配音、滿編配樂、收尾和弦
 jingle(29.5,36.2,.013);for(let i=0;i<5;i++){const t=29.5+i*1.14,[b,p]=P[i%4];bar(t,.38,MA,b,{v:t<33.4?.085:.12,pad:p,hi:1,drum:1})}
 fx(30.05,a=>{if(!clips.r_home)return;const s=ac.createBufferSource();s.buffer=clips.r_home;s.connect(finG);s.start(ac.currentTime+a);fizz(1,finG,clips.r_home.duration+.05,a)});fx(33.9,a=>gust(a,1.6,500,.45,.7,2200));
 [43,55,59,62,67,71,79,83].forEach((m,j)=>n(35.25+j*.05,m,2.5,.09));return L.sort((a,b)=>a[0]-b[0])})();
function endSound(){if(!finG)return;while(evI<ENDEV.length&&ENDEV[evI][0]<clock+.3){const[t,f]=ENDEV[evI++];if(t>clock-.15)f(Math.max(0,t-clock))}}
function openSound(){finG=ac.createGain();finG.gain.value=1.8;finG.connect(master);finM=ac.createGain();finM.gain.value=save.music?.85:0;finM.connect(finG);evI=0}
function closeSound(){if(!finG)return;const g=finG;g.gain.setTargetAtTime(0,ac.currentTime,.12);setTimeout(()=>g.disconnect(),900);finG=finM=null}
