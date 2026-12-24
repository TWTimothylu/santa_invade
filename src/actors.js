/* ================= 動畫的角色與場景：把 film.blend 的零件組成會動的人 =================
   插在 intro.js 的 @@ACTORS，和它共用同一個作用域。人物腳底在 0、面向 +z；頭部零件的單位是頭的半徑。
   每個角色的 userData：head（可轉的頭）、arms[左, 右]、say(嘴型)、look(x, y)。blink(人, 秒) 每格呼叫一次，負責眨眼、呼吸和表情漸變。 */
const prop=(name,c)=>{const m=new T.Mesh(c?dyed(name,c):geo(name),matte);m.castShadow=m.receiveShadow=true;return m};
const every=f=>(cur.fx||=[]).push(f);   // 這個鏡頭每一格都要做的事
const morph=(m,k,v)=>{const i=m.morphTargetDictionary?.[k];if(i!=null)m.morphTargetInfluences[i]=v};

/* 手臂：一條會彎的袖管加上手。set(手肘, 手) 移動；pose(手勢) 換手；aim、thumb 可指定手指和拇指的方向 */
const RINGS=20,SIDES=14;
function arm({at:A0,r:[r0,r1],color,cuff,fur,hand='hand',skin,size,side}){
 const g=new T.Group(),n=RINGS*SIDES,p=new Float32Array(n*3),q=new Float32Array(n*3),c=new Float32Array(n*3),ix=[],tc=new T.Color(color);
 for(let i=0;i<n;i++)tc.toArray(c,i*3);for(let i=0;i<RINGS-1;i++)for(let j=0;j<SIDES;j++){const a=i*SIDES+j,b=i*SIDES+(j+1)%SIDES;ix.push(a,b,a+SIDES,b,b+SIDES,a+SIDES)}
 const ge=new T.BufferGeometry();ge.setAttribute('position',new T.BufferAttribute(p,3));ge.setAttribute('normal',new T.BufferAttribute(q,3));ge.setAttribute('color',new T.BufferAttribute(c,3));ge.setIndex(ix);
 const sl=new T.Mesh(ge,matte);sl.castShadow=sl.receiveShadow=true;sl.frustumCulled=false;g.add(sl);
 const P=[];if(fur){const t=new T.TorusGeometry(r1*1.0,r1*.42,10,34),a=t.attributes.position;for(let i=0;i<a.count;i++){const j=i%35%34,m=Math.floor(i/35)%10,k=1+.13*(hash(j*3.1,m*5.7)-.5);a.setXYZ(i,a.getX(i)*k,a.getY(i)*k,a.getZ(i)*(.95+.35*hash(j,m+9)))}t.computeVertexNormals();P.push(part(t,'#f7f5ef',[0,0,0],[1.57,0,0]))}else P.push(part(new T.TorusGeometry(r1*.98,r1*.2,8,22),cuff||color,[0,0,0],[1.57,0,0]),part(new T.TorusGeometry(r1*.98,r1*.18,8,22),cuff||color,[0,r1*.24,0],[1.57,0,0]));
 const cf=mesh(P);g.add(cf);const h=prop(hand,skin);h.scale.set(size*side,size,size);g.add(h);
 const A=v3(...A0),B=v3(),C=v3(),d=v3(),e=v3(),W=v3(),X=v3(),Y=v3(),Z=v3(),b1=v3(),b2=v3(),pt0=v3(),tn=v3(),nr=v3(),bn=v3(),M4=new T.Matrix4();
 g.set=(E1,H1)=>{B.set(...E1);C.set(...H1);d.copy(B).sub(A);const l1=d.length()||.001;d.divideScalar(l1);e.copy(C).sub(B);const l2=e.length()||.001;e.divideScalar(l2);
  Y.copy(e);if(g.aim)Y.set(...g.aim).normalize();W.copy(C).addScaledVector(e,-size*.16).addScaledVector(Y,-size*.2);
  const l3=Math.max(.02,l2-size*.36),k=Math.min(l1,l3)*.45;b1.copy(B).addScaledVector(d,-k);b2.copy(B).addScaledVector(e,k);
  nr.set(0,0,1);if(Math.abs(d.z)>.9)nr.set(1,0,0);
  for(let i=0;i<RINGS;i++){let rad,u;if(i<4){const a=i/4*1.5708;pt0.copy(A).addScaledVector(d,-Math.cos(a)*r0*.9);rad=Math.max(.001,Math.sin(a)*r0);tn.copy(d)}
   else if(i<8){u=(i-4)/4;pt0.lerpVectors(A,b1,u);tn.copy(d);rad=r0+(r1-r0)*u*.4}
   else if(i<15){u=(i-8)/6;const v=1-u;pt0.set(0,0,0).addScaledVector(b1,v*v).addScaledVector(B,2*u*v).addScaledVector(b2,u*u);tn.copy(d).multiplyScalar(v).addScaledVector(e,u).normalize();rad=(r0+(r1-r0)*(.4+.25*u))*(1+.045*Math.sin(i*2.6))}
   else{u=(i-14)/5;pt0.copy(b2).addScaledVector(W,0);pt0.lerpVectors(b2,W,u);tn.copy(e);rad=(r0+(r1-r0)*(.65+.35*u))*(1+.03*Math.sin(i*2.1))}
   nr.addScaledVector(tn,-nr.dot(tn)).normalize();bn.crossVectors(tn,nr);
   for(let j=0;j<SIDES;j++){const a=j/SIDES*6.2832,x=Math.cos(a),y=Math.sin(a),o=(i*SIDES+j)*3;for(let m=0;m<3;m++){const v=nr.getComponent(m)*x+bn.getComponent(m)*y;q[o+m]=v;p[o+m]=pt0.getComponent(m)+v*rad}}}
  ge.attributes.position.needsUpdate=ge.attributes.normal.needsUpdate=true;cf.position.copy(W);cf.quaternion.setFromUnitVectors(UP,e);
  // 拇指方向：垂手時朝前、往前伸時朝上、舉高時朝頭
  if(g.thumb)X.set(...g.thumb);else X.set(-side*(Math.max(0,Y.y)+.15),Math.max(0,Y.z)*.9+.1,Math.max(0,-Y.y));
  X.addScaledVector(Y,-X.dot(Y)).normalize().multiplyScalar(side);Z.crossVectors(X,Y);M4.makeBasis(X,Y,Z);h.quaternion.setFromRotationMatrix(M4);h.position.copy(W)};
 let now=hand;g.pose=k=>{if(k!==now){now=k;h.geometry=skin?dyed(k,skin):geo(k)}return g};g.hand=h;return g}

const SKINC='#eba781',RED='#c8182a';
const CAST={
 mia:{hy:.84,r:.27,arm:[.128,.468,0],ar:[.06,.05],L:.165,cuff:'#d9981c',top:'#eeb02e',eye:[.38,.1,.71,.29],iris:'#7a4522',brow:[.4,.5,.83],hair:'#5a3220'},
 dad:{hy:1.632,r:.25,arm:[.2,1.24,0],ar:[.088,.066],L:.215,cuff:'#46552f',top:'#67794a',eye:[.38,.13,.73,.215],iris:'#4f7258',brow:[.4,.56,.9],hair:'#6b3a1e'},
 elf:{hy:.908,r:.21,arm:[.14,.62,0],ar:[.06,.052],L:.165,eye:[.38,.08,.72,.25],iris:'#3f8a4a',brow:[.4,.42,.86],hair:'#a3521f'}};
function person(o){const k=CAST[o.kind],c=o.top,g=new T.Group(),body=prop(o.kind+'_body',o.kind==='elf'?c:null),H=new T.Group(),f=new T.Group();
 const arms=[-1,1].map(x=>{const a=arm({at:[k.arm[0]*x,k.arm[1],k.arm[2]],r:k.ar,color:k.top||c,cuff:k.cuff||'#23262e',hand:o.kind==='elf'?'glove':'hand',skin:o.kind==='elf'?'#2f3542':SKINC,size:k.L,side:x});const w=k.arm[0],s=k.arm[1];a.set([x*(w+.13),s-.3,.03],[x*(w+.1),s-.54,.16]);return a});
 H.position.y=k.hy;H.rotation.set(o.nod||0,o.turn||0,o.tilt||0);f.scale.setScalar(k.r);f.add(prop(o.kind+'_head',o.kind==='elf'?c:null));H.add(f);
 const [ex,ey,ez,er]=k.eye,E=[-1,1].map(x=>{const q=new T.Group(),b=prop('eye',k.iris),u=prop('lid_up',SKINC),l=prop('lid_low',SKINC),gl=prop('glint');q.position.set(x*ex,ey,ez);q.rotation.y=x*.16;q.scale.set(er*.96,er*1.08,er*.86);for(const m of[b,u,l,gl])m.castShadow=false;q.add(b,u,l,gl);f.add(q);return{b,u,l}});
 const W=[-1,1].map(x=>{const b=prop('brow',k.hair);b.castShadow=false;b.scale.x=x;f.add(b);return b}),mo=prop(o.kind+'_mouth');mo.castShadow=false;f.add(mo);
 let want='flat',shut=0,lk=o.look||[0,0],br=o.brow??0,lift=o.lift||0;const mv={};
 const U=g.userData={head:H,arms,r:k.r,body,say(m){want=m==='smirk'?'smile':m},look(x,y){lk=[x,y]},frown(b,l){br=b;lift=l},
  face(t,fast){for(const n in mo.morphTargetDictionary){mv[n]=fast?+(n===want):(mv[n]||0)+((n===want?1:0)-(mv[n]||0))*.38;morph(mo,n,mv[n])}
   const jx=Math.sin(Math.floor(t*1.3)*7.7)*.1,jy=Math.sin(Math.floor(t*1.3)*4.3)*.06,sm1=(mv.smile||0)+(mv.grin||0),op=mv.open||0;
   E.forEach((e,i)=>{e.b.rotation.set(-(lk[1]*.42+jy),lk[0]*.42+jx-(i?.16:-.16),0);e.u.rotation.x=lerp(-.62-lk[1]*.12-op*.1,.3,shut);e.l.rotation.x=lerp(.64-sm1*.24,.3,shut);e.u.rotation.z=(i?1:-1)*(Math.min(0,br)*.45-.13)});
   W.forEach((b,i)=>{const x=i?1:-1;b.position.set(x*k.brow[0],k.brow[1]+lift*.45+op*.035-shut*.03,k.brow[2]-lift*.12);b.rotation.set(-.35,x*.42,x*br*.75)})},
  live(t){const u=(t+g.id*.7)%2.9,b=u<.16?Math.sin(u/.16*Math.PI):0;shut=Math.min(1,b*1.25);U.face(t);const y=Math.sin(t*2.1+g.id);body.scale.set(1+y*.006,1+y*.004,1+y*.012);f.position.y=y*.003}};
 U.say(o.mouth||'flat');U.face(0,true);g.add(body,H,...arms);if(o.arms)arms.forEach((a,i)=>a.set(...o.arms[i]));return g}
const blink=(p,t)=>p.userData.live(t);
const MIA={kind:'mia',brow:-.35,lift:.12},DAD={kind:'dad',brow:.3,mouth:'flat'};
const JERSEY={yellow:'#f0c020',green:'#2f8f52',red:'#cf2b2b',blue:'#2f62b8',white:'#eceff3'};
const elf=(c,o={})=>person({kind:'elf',top:JERSEY[c],brow:.2,mouth:'smirk',...o});

/* 聖誕老人：近景的頭、身體和手套。帽尖自己會晃 */
const santaArm=(x,at=[x*.5,-.74,-.02],k=1)=>arm({at,r:[.2*k,.15*k],color:RED,fur:true,hand:'glove',skin:'#262c36',size:.4*k,side:x});
function capOn(m,k=1){m.onBeforeRender=()=>morph(m,'sway',k*(.25+.3*Math.sin(O.t*2.3+m.id)+.12*Math.sin(O.t*5.1)));return m}
function bust(o={}){const g=new T.Group(),h=new T.Group(),hd=capOn(prop('santa_head'));hd.scale.setScalar(.34);h.add(hd,prop('santa_shades'));
 const arms=[-1,1].map(x=>{const a=santaArm(x);a.set([x*.8,-1.22,.1],[x*.66,-1.6,.36]);return a}),bk=prop('buckle'),body=prop('santa_body');bk.position.set(0,-1.23,.685);
 const pch=card(.25,.25,txt(256,256,g=>{g.fillStyle='#10264c';g.beginPath();g.arc(128,128,124,0,7);g.fill();g.strokeStyle='#ffd35c';g.lineWidth=12;g.stroke();g.fillStyle='#fff';g.textAlign='center';g.font='700 40px "Saira Condensed"';g.fillText('SANTA ONE',128,88);g.fillStyle='#ff4040';g.beginPath();g.arc(128,140,30,0,7);g.fill();g.fillStyle='#ffd35c';g.font='700 30px "Saira Condensed"';g.fillText('VFA-1224',128,208)}),{transparent:true});pch.position.set(.36,-.84,.425);pch.rotation.set(-.22,.52,0);
 g.add(h,body,bk,pch,...arms);let op=0,want=0;g.userData={head:h,arms,body,say(k){want=k==='open'?1:0;op+=(want-op)*.4;morph(hd,'open',op)}};return g}
const santaHat=()=>{const g=new T.Group(),c=capOn(prop('cap'));c.scale.set(.3,.31,.315);c.position.y=.045;g.add(c);return g};
// 絨毛馴鹿和任務裡的馴鹿同尺寸，s 是縮放
const plush=s=>{const m=prop('plush');m.scale.setScalar(s);return m};
const fir=(x,z,s=.2,lit=false)=>{const g=new T.Group();g.add(prop('fir_room'));if(lit)g.add(prop('ornaments'));return at(g,x,0,z,.4,s)};

/* 航艦：船頭朝 -z，甲板在 y=0；甲板面用貼圖 */
function deckTop(){const s=new T.Shape([[-2.5,118],[-11,113],[-20,101],[-28,80],[-28,-115],[28,-115],[28,80],[20,101],[11,113],[2.5,118]].map(a=>new T.Vector2(...a))),g=new T.ShapeGeometry(s),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+28)/56,(p.getY(i)+115)/230);
 const d=new T.Mesh(g,new T.MeshStandardMaterial({map:deckTex(),roughness:.38,metalness:.3}));d.rotation.x=-Math.PI/2;d.position.y=.02;d.receiveShadow=true;return d}
function carrier(){const g=new T.Group();g.add(prop('carrier'),deckTop());
 const n=card(5,5,txt(256,256,g=>{g.fillStyle='#f3f4f6';g.font='700 220px "Saira Condensed"';g.textAlign='center';g.fillText('25',128,205)}),{transparent:true});n.position.set(17.4,5.3,18);n.rotation.y=-Math.PI/2;g.add(n);return g}

function room(festive){G.add(prop('room'));if(festive)G.add(prop('festive'));const f=prop('fire');f.castShadow=false;f.position.set(3.05,.3,-1.2);G.add(f);
 const gl=glow('#ff7a2a',1.6,2.72,.5,-1.2,.7),l=pt('#ff7a30',9,[2.35,.8,-1.1]);every(t=>{const k=1+.13*Math.sin(t*11)+.08*Math.sin(t*23+1);f.scale.set(1,k,1+.1*Math.sin(t*9));f.rotation.x=.06*Math.sin(t*7);l.intensity=9*k;gl.material.opacity=.6*k});
 const wn=card(1.5,1.7,txt(300,340,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#0c1740');q.addColorStop(1,'#4a62a8');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#dfe7fa';g.beginPath();g.moveTo(0,h);g.lineTo(0,h-70);g.quadraticCurveTo(w*.35,h-120,w*.6,h-62);g.quadraticCurveTo(w*.85,h-90,w,h-50);g.lineTo(w,h);g.fill();g.fillStyle='#1b2c55';for(const[x,s]of[[60,70],[215,90],[255,60]]){g.beginPath();g.moveTo(x,h-60-s);g.lineTo(x-s*.32,h-58);g.lineTo(x+s*.32,h-58);g.fill()}g.fillStyle='#fff';for(let i=0;i<60;i++){g.globalAlpha=.4+rnd()*.6;g.beginPath();g.arc(rnd()*w,rnd()*h,1+rnd()*3,0,7);g.fill()}g.globalAlpha=1}),{emissive:'#ffffff',emissiveIntensity:.35});wn.material.emissiveMap=wn.material.map;wn.position.set(-1.95,2.5,-3.07);G.add(wn)}
