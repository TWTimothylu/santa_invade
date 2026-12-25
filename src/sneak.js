/* ================= 潛行關卡（LEVELS 裡 dark:true 的那一關） =================
   沿用峽谷的地形與航線。出峽谷之前，高過山谷上緣 ceilY() 或碰到光束就立刻失敗，沒有檢查點；出了峽谷（s>0）就解除限制。
   每盞燈只掃山谷的一部分（使用者指定），其餘是永遠照不到的安全區，導引 way 就放在安全區裡。
   燈都在谷緣的高度，寫在 lights：[距離, 種類, 照哪一邊, 每秒弧度, 起始相位]
     swing 吊在鋼索上，1 只掃右半、-1 只掃左半，從另一半過。
     rim 在一側谷緣，1 只掃上半（從下面過）、-1 只掃下半（從上面過）。twin 是兩側交錯照的 rim，只能用 1，不可以蓋住谷底（使用者指定）。
   光束都在與航線垂直的平面上，part 是 [燈的 x, 燈的 y, 瞄準點函式]，座標是谷底中線起算的公尺。 */
const LIT=[],R0=1.6,RK=.07,SAFE=.85,BEAM=320,TOPW=20;   // 光束半徑 = R0 + 距離*RK；判定只用畫面上半徑的 SAFE 倍
const isS=()=>!!LEVELS[lv].dark, inDark=()=>isS()&&-P.z<LEVELS[lv].len;
// 高度上限＝山谷上緣：左右兩側的谷緣取低的那一邊，算法和 rawGround() 裡的 rim 相同
const ceilY=z=>{const L=LEVELS[lv];return Math.max(floorY(z)+70,L.rim*(.86+.3*Math.min(noise(z/600+4,1),noise(z/600+4,7))))};
const headroom=()=>ceilY(P.z)-P.y;
const beamMat=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color('#ffe9a8')},len:{value:BEAM}},
 vertexShader:'varying float y;varying vec3 n,v;uniform float len;void main(){y=-position.y/len;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=m.xyz;gl_Position=projectionMatrix*m;}',
 fragmentShader:'varying float y;varying vec3 n,v;uniform float len;uniform vec3 c;void main(){float e=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*(.12+.4*e)*mix(1.,.6,y)*(1.-smoothstep(.8,1.,y)),1.);}'});
// 山壁在哪裡升到谷緣：回傳 [離中線的距離, 那裡的地面高度]，side 是 1 或 -1
function rimAt(o,side,top){let a=halfW(o.z)*.8;const h=a=>ground(o.x+side*a*o.c,o.z+side*a*o.n)-o.y,far=halfW(o.z)+LEVELS[lv].wall+50;while(a<far&&h(a)<top-14)a+=3;return[a,h(a)]}
function layLights(L,stand){LIT.length=0;for(const[d,type,k,w,ph]of L.lights){const z=-d,[g,put]=stand(z),P2=[],gl=[],o={z,type,x:pathX(z),y:floorY(z),c:Math.cos(pathA(z)),n:Math.sin(pathA(z)),parts:[],g,way:[z+60,0,85],way2:[z-150,0,85]};
  const H=o.H=ceilY(z)-o.y,R=[-1,1].map(s=>rimAt(o,s,H));
  if(type==='swing'){P2.push(part(tube([[-R[0][0]-6,R[0][1]+4,0],[0,H+2,0],[R[1][0]+6,R[1][1]+4,0]],.6,30),'#20303a'));o.ang=t=>k*(.3+.22*Math.sin(t*w+ph));o.way[1]=-k*20;o.parts.push([0,H-4,t=>{const q=o.ang(t);return[Math.sin(q)*100,H-4-Math.cos(q)*100]}])}
  // 谷緣的燈：俯角照上半是 6 到 43 度，照下半是 49 到 66 度；twin 是兩邊對稱
  else{const mid=k>0?.425:1,amp=k>0?.325:.15;o.ang=t=>mid+amp*Math.sin(t*w+ph);o.side=Math.sin(ph*7)>0?1:-1;for(const s of type==='twin'?[-1,1]:[o.side]){const[a,y]=R[s>0?1:0],x=s*a,Y=y+9;P2.push(part(cyl(1.2,2,18),'#39435c',[x,Y-9,0]));o.parts.push([x,Y,t=>{const q=o.ang(t);return[x-s*Math.cos(q)*100,Y-Math.sin(q)*100]}])}}
  // 安全高度：光束掃到最靠近安全區的那一刻，再留 16 公尺
  if(type!=='swing'){const x0=type==='twin'?0:-o.side*12,[x,y]=o.parts[0],q=k>0?.75:.85,l=Math.abs(x-x0),r=(R0+RK*l/Math.cos(q)+16)/Math.cos(q),m=y-l*Math.tan(q);o.way[1]=x0;o.way[2]=k>0?Math.min(75,m-r):Math.min(m+r,H-34)}
  o.way2[1]=o.way[1];o.way2[2]=o.way[2];
  for(const[x,y]of o.parts){P2.push(part(box(6,5,6),'#c23a2e',[x,y+1,0]));gl.push([x,y-1,0,'#fff3c4',18])}
  put(new T.Mesh(merge(P2),matte));{const q=lamps(gl);q.userData.own=true;g.add(q)}
  o.mesh=o.parts.map(()=>{const m=put(new T.Mesh(new T.CylinderGeometry(R0,R0+BEAM*RK,BEAM,26,1,true).translate(0,-BEAM/2,0),beamMat()));m.frustumCulled=false;return m});
  movers.push(t=>aimLights(o,t));guides.push(o.way,o.way2);   // 過了燈再維持 150 公尺，導引才不會提早轉回來
  LIT.push(o)}}
const DOWN=new T.Vector3(0,-1,0),aimV=new T.Vector3();
// 被發現之後，所有燈都轉過來照著雪橇
function aimLights(o,t){const hot=st==='crash'&&said.spot;o.parts.forEach(([x,y,f],i)=>{if(hot){aimV.copy(craft.position);o.g.worldToLocal(aimV)}else{const a=f(t);aimV.set(a[0],a[1],0)}
 const m=o.mesh[i];m.position.set(x,y,0);aimV.sub(m.position).normalize();if(hot){Q2.setFromUnitVectors(DOWN,aimV);m.quaternion.slerp(Q2,.12)}else m.quaternion.setFromUnitVectors(DOWN,aimV)})}
// 世界座標的一點在時間 t 是否在光束裡，m 是額外的距離
function litAt(p,t,m=0){for(const o of LIT){const dx=p.x-o.x,dz=p.z-o.z,f=dx*o.n-dz*o.c;if(Math.abs(f)>22+m)continue;const X0=dx*o.c+dz*o.n,Y0=p.y-o.y;
  for(const[lx,ly,aim]of o.parts){const[a,b]=aim(t),l=Math.hypot(a-lx,b-ly),ux=(a-lx)/l,uy=(b-ly)/l,s=(X0-lx)*ux+(Y0-ly)*uy;if(s<0)continue;if(Math.hypot((X0-lx)*uy-(Y0-ly)*ux,f)<(R0+s*RK)*SAFE+m)return o}}return null}
function siren(){for(let i=0;i<3;i++){tone(520,i*.62,.34,.16,'sawtooth',BUS.warn,900);tone(900,i*.62+.31,.34,.16,'sawtooth',BUS.warn,520)}}
function spotted(why){if(st!=='fly')return;mark('crash','spot');show('crash');endT=0;Object.assign(said,{why,spot:1});hush();siren();say('warning',1);buzz([200,80,200],[.7,.9,.7]);shake=.6}
let topBeep=0;
function stepSneak(){if(!inDark()){if(!said.clear){said.clear=1;radio('r_hot',bi('rClear'))}return}
 const h=headroom();if(h<0)return spotted('xHigh');if(litAt(P,T0))return spotted('xLit');
 if(h<TOPW&&film.t>=topBeep){topBeep=film.t+.45;rwrTone('track')}}
/* ---------- 計分：走完峽谷 60、投進目標 25、時間 15 ---------- */
function sneakScore(){const T2=houses[houses.length-1],go=clamp(-P.z/LEVELS[lv].len,0,1),out=go>=1&&!said.why,a=out?(T2.hit===2?25:T2.hit?20:0):0,b=Math.floor(60*go),c=out?Math.round(15*clamp(1-Math.max(0,-left)/30,0,1)):0;return{a,b,c,go,n:0,m:0,T2,all:a+b+c}}
const sneakRows=q=>[[bi('sCanyon'),Math.floor(q.go*100)+'%',q.b+' / 60'],[bi('sTarget'),q.a?bi('vErr',q.T2.miss.toFixed(1)):q.T2.miss!=null?bi('vMiss',Math.round(q.T2.miss)):bi('vNone'),q.a+' / 25'],[bi('sTime'),left>=0?bi('vLeft',left.toFixed(1)):bi('vOver',(-left).toFixed(1)),q.c+' / 15']];
