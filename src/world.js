/* ---------- speed streaks: snow that stretches with airspeed ---------- */
const NS=620,SB=130,flk=Float32Array.from({length:NS*3},()=>(rnd()-.5)*SB),snowGeo=new T.BufferGeometry();
snowGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(NS*6),3));
const snowMat=new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.5,depthWrite:false,fog:false});
const snow=new T.LineSegments(snowGeo,snowMat);snow.frustumCulled=false;S.add(snow);
/* ---------- aurora ---------- */
const aurMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:skyMat.uniforms.t},vertexShader:'varying vec2 u;uniform float t;void main(){u=uv;vec3 p=position;p.z+=sin(p.x*.0021+t*.12)*260.+sin(p.x*.006-t*.2)*70.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
 fragmentShader:'varying vec2 u;uniform float t;void main(){float r=.55+.45*sin(u.x*70.+t*.5+sin(u.x*23.)*3.);float a=smoothstep(0.,.12,u.y)*pow(1.-u.y,1.7)*smoothstep(0.,.15,u.x)*smoothstep(1.,.85,u.x);gl_FragColor=vec4(mix(vec3(.12,.95,.55),vec3(.55,.25,.95),u.y)*a*r*.6,1.);}'});
const aurora=new T.Group();for(const[x,y,z,r]of[[-300,900,-2300,.1],[500,1150,-2100,-.35]]){const m=new T.Mesh(new T.PlaneGeometry(4200,1100,90,1),aurMat);m.position.set(x,y,z);m.rotation.y=r;aurora.add(m)}sky.add(aurora);sky.traverse(o=>o.renderOrder=-1);

/* ---------- models ---------- */
const bake=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z);
const CABIN=geo('cabin');
const CPANE=merge([[-6.4,4.6,10.1],[6.4,4.6,10.1],[-6.4,4.6,-10.1],[6.4,4.6,-10.1]].map(p=>part(box(4,3.4,.5),'#ffc965',p)).concat([[-10.6,4.6,-4],[10.6,4.6,-4],[-10.6,4.6,4],[10.6,4.6,4]].map(p=>part(box(.5,3.4,4),'#ffc965',p)),[part(box(4.2,.4,4.2),'#ff8a30',[0,20.6,0])]));
const SNOWMAN=geo('snowman'),ROCKET=geo('rocket'),giftGeo=c=>dyed('gift',c);
const gifts=['#d8262f','#2f8f6b','#3a6fd0','#d8262f'].map(c=>{const m=new T.Mesh(giftGeo(c),matte);m.visible=false;S.add(m);return{m,on:false,p:new T.Vector3(),v:new T.Vector3(),t:0,min:1e9,h:null}});
const rockets=Array.from({length:4},()=>{const m=new T.Mesh(ROCKET,matte);m.visible=false;S.add(m);return{m,on:false,p:new T.Vector3(),v:new T.Vector3(),t:0,lure:null}});
const stars3=[]; // decoy stars in the air

/* ---------- world ---------- */
let world=null,movers=[],obs=[],houses=[],sites=[],guides=[],T0=0;
const GAP={x:0,y:0};
// sky, light and haze of the current mission
function applyEnv(){const L=LEVELS[lv];
 skyMat.uniforms.a.value.set(L.top);skyMat.uniforms.b.value.set(L.mid);skyMat.uniforms.c.value.set(L.low);stars.visible=moon.visible=halo.visible=!!L.stars;aurora.visible=!!L.aur;
 sunDir.set(...L.sun).normalize();sun.position.copy(sunDir);sun.intensity=L.stars?2:3;hemi.intensity=L.stars?1.5:1.5;skyMat.uniforms.sc.value.set(L.lit);skyMat.uniforms.cloud.value=L.cloud;skyMat.uniforms.day.value=L.stars?0:1;
 {const q=new T.Color(L.lit).lerp(new T.Color(L.low),L.stars?.7:.35);AT.set([...L.mist,L.stars?.3:.6,sunDir.x,sunDir.y,sunDir.z,0,q.r,q.g,q.b,0])}
 S.fog.color.set(L.low).lerp(tc.set(L.mid),.4);S.fog.density=L.fog;hemi.color.set(L.mid).lerp(tc.set('#fff'),.45);hemi.groundColor.set(L.low).lerp(tc.set('#8fa0d0'),.5);sun.color.set(L.lit);snowMat.opacity=.2+L.snow*.35;}
function build(){
 if(world){S.remove(world);world.traverse(o=>{if(o.userData.own){o.geometry.dispose();o.dispose?.();for(const m of[].concat(o.material))if(m!==lampMat&&m!==waterMat&&m!==matte&&m!==flat)m.dispose()}})}
 const L=LEVELS[lv];world=new T.Group();S.add(world);movers=[];obs=[];houses=[];sites=[];guides=[];PADS=[];HG=NET=null;seed=101+lv*977;layTrack();if(L.arena)layNet();
 const own=o=>{o.userData.own=true;world.add(o);return o},V3=(x,y,z)=>new T.Vector3(x,y,z);
 applyEnv();
 // where things stand, before the ground is shaped around them
 const at=(z,a)=>{const g=pathA(z);return[pathX(z)+a*Math.cos(g),z+a*Math.sin(g)]};
 if(L.arena)mapOf().HOMES.map(([n,u],i)=>{const[x,z]=NET.lines[n][u],l=NET.segs.reduce((b,s)=>Math.hypot(s[0]-x,s[1]-z)<Math.hypot(b[0]-x,b[1]-z)?s:b);return{x,z,y:peaks(x,z)+1,a:i%2?1:-1,d:0,big:false,s:1.2,hit:0,miss:null,tried:0,ang:Math.atan2(l[2],-l[3])}}).forEach(h=>{houses.push(h);PADS.push({x:h.x,y:h.y,z:h.z,r:34})});
 else L.houses.concat([[L.len+TGT,0]]).forEach(([d,a],i,A)=>{const[x,z]=at(-d,a),big=i===A.length-1,y=floorY(z)+(L.sea!=null&&!big?3:1.5);PADS.push({x,y,z,r:big?46:24});houses.push({x,y,z,a,d,big,s:big?1.5:1,hit:0,miss:null,tried:0,ang:pathA(z)})});
 // terrain grid that follows the canyon
 const dz=L.arena?22:12,u=[0];let s=L.arena?22:7;if(L.arena)while(u.length<=200)u.push(u.length*s);else while(u[u.length-1]<900){if(u[u.length-1]>185)s*=1.11;u.push(u[u.length-1]+s)}const U=u.slice(1).reverse().map(v=>-v).concat(u),nc=U.length,nr=Math.floor((BACK+L.len+AHEAD-20)/dz),N=nr*nc,H=new Float32Array(N),XX=new Float32Array(N),nor=new Float32Array(N*3),col=new Float32Array(N*3),mix=new Float32Array(N*4);
 for(let r=0,i=0;r<nr;r++){const z=BACK-r*dz,px=pathX(z),c=Math.cos(pathA(z));for(let k=0;k<nc;k++,i++){XX[i]=px+U[k]/c;H[i]=rawGround(U[k],XX[i],z)}}
 HG={u:U,h:H,nr,dz,max:U[nc-1]-.01};
 const lo=new T.Color(L.pal[0]),hi=new T.Color(L.pal[1]),rk=new T.Color(L.pal[2]),hl=Math.hypot(sunDir.x,sunDir.z),ux=sunDir.x/hl,uz=sunDir.z/hl,up=sunDir.y/hl;
 for(let r=0,i=0;r<nr;r++)for(let k=0;k<nc;k++,i++){const a=i-(k?1:0),b=i+(k<nc-1?1:0),c=i-(r?nc:0),d=i+(r<nr-1?nc:0),z=BACK-r*dz,x=XX[i];
  const ax=XX[b]-XX[a],ay=H[b]-H[a],bx=XX[d]-XX[c],by=H[d]-H[c],bz=-dz*((r?1:0)+(r<nr-1?1:0));   // tangents across and along
  let nx=ay*bz,ny=-(ax*bz),nz=ax*by-ay*bx;const l=Math.hypot(nx,ny,nz)||1;nor[i*3]=nx/l;nor[i*3+1]=ny/l;nor[i*3+2]=nz/l;const st=1-ny/l,y=H[i];
  let sh=1;for(let q=0,t=14;q<11;q++){sh=Math.min(sh,.5+(y+2+up*t-ground(x+ux*t,z+uz*t))/(t*.2));if(sh<=0)break;t*=1.5}
  tc.copy(lo).lerp(hi,clamp(fbm(x/90,z/90)*1.3-.15,0,1)).lerp(rk,sm(.1,.4,st));col[i*3]=tc.r;col[i*3+1]=tc.g;col[i*3+2]=tc.b;
  const wd=sm(.46,.62,fbm(x/210+40,z/210+11))*(L.arena?sm(60,130,y)*sm(420,300,y):sm(halfW(z)+L.wall*.8,halfW(z)+L.wall+60,Math.abs(U[k])));mix[i*4]=wd*.8;mix[i*4+3]=clamp(sh,0,1)}
 const gm=groundMat({...L,urban:0}),CH=60;
 const CW=L.arena?60:nc-1;for(let r0=0;r0<nr-1;r0+=CH)for(let k0=0;k0<nc-1;k0+=CW){const rows=Math.min(CH+1,nr-r0),cols=Math.min(CW+1,nc-k0),n=rows*cols,g=new T.BufferGeometry(),p=new Float32Array(n*3),N2=new Float32Array(n*3),C2=new Float32Array(n*3),M2=new Float32Array(n*4),idx=[];
  for(let r=0,i=0;r<rows;r++)for(let k=0;k<cols;k++,i++){const o=(r0+r)*nc+k0+k;p[i*3]=XX[o];p[i*3+1]=H[o];p[i*3+2]=BACK-(r0+r)*dz;for(let q=0;q<3;q++){N2[i*3+q]=nor[o*3+q];C2[i*3+q]=col[o*3+q]}for(let q=0;q<4;q++)M2[i*4+q]=mix[o*4+q];if(r<rows-1&&k<cols-1)idx.push(i,i+1,i+cols,i+1,i+cols+1,i+cols)}
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(N2,3));g.setAttribute('color',new T.BufferAttribute(C2,3));g.setAttribute('aMix',new T.BufferAttribute(M2,4));g.setIndex(idx);own(new T.Mesh(g,gm))}
 if(L.sea!=null){waterMat.uniforms.deep.value.set(L.water[0]);waterMat.uniforms.fc.value.copy(S.fog.color);waterMat.uniforms.fd.value=L.fog;const w=own(new T.Mesh(new T.PlaneGeometry(9000,26000),waterMat));w.rotation.x=-Math.PI/2;w.position.set(pathX(-L.len/2),L.sea,-L.len/2)}
 const lit=[];
 // frame of reference at a point of the track: +x to the right, -z ahead
 const stand=z=>{const g=new T.Group();g.position.set(pathX(z),floorY(z),z);g.rotation.y=-pathA(z);world.add(g);const own2=o=>{o.userData.own=true;g.add(o);return o};return[g,own2]};
 const add=(z,dz,gx,gy,test,kind)=>{obs.push({z,dz,x:pathX(z),y:floorY(z),c:Math.cos(pathA(z)),n:Math.sin(pathA(z)),test,kind});guides.push([z,gx,gy])};
 const rockGeo=g=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count;g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:n*3},(_,i)=>[rk.r,rk.g,rk.b][i%3]),3));g.setAttribute('aMix',new T.Float32BufferAttribute(Array.from({length:n*4},(_,i)=>i%4===3?1:0),4));return g};
 for(const[d,type,a,b]of L.obs){const z=-d,[g,put]=stand(z),W=halfW(z)+L.wall+12,w=halfW(z),ll=[];
  if(type==='bridge'){const P=[part(box(W*2,3,11),'#6b4a38',[0,a+1.5,0]),part(box(W*2,.5,12),'#f1f5ff',[0,a+3.2,0]),part(box(W*2,1.2,.5),'#8a6248',[0,a+5,5.6]),part(box(W*2,1.2,.5),'#8a6248',[0,a+5,-5.6])],px=w*.8;
   for(const q of[-px,px]){P.push(part(box(9,a+20,9),'#7a7f8c',[q,a/2-10,0]));for(const k of[-1,1])P.push(part(box(3,42,7),'#5c4030',[q+k*13,a-13,0],[0,0,k*-.82]))}
   for(let x=-W;x<W;x+=9)P.push(part(box(.5,3,.5),'#8a6248',[x,a+4.6,5.6]),part(box(.5,3,.5),'#8a6248',[x,a+4.6,-5.6]));
   put(new T.Mesh(merge(P),matte));for(let x=-W;x<=W;x+=8)ll.push([x,a-.6,6,(x/8|0)%2?'#ff4a3c':'#ffd35c',4]);
   const tr=put(new T.Mesh(merge([0,1,2,3,4].flatMap(i=>[part(box(9,5,5.4),i?'#b5272f':'#23303f',[-i*11,a+6.6,0]),part(box(7,1.6,5.6),'#ffcf70',[-i*11,a+7.4,0])])),matte));movers.push(t=>{tr.position.x=((t*22+d)%(W*2+80))-W-20});
   add(z,8,0,a*.52,(x,y,f,m)=>y>a-1-m&&y<a+9.5+m||Math.abs(Math.abs(x)-px)<5+m&&y<a,'obstacle')}
  if(type==='cable'){const Y=(x,h)=>h-b*(1-(x/W)**2),P=[];for(const h of[a,a+9])for(const q of[-1.5,1.5]){P.push(part(tube(Array.from({length:17},(_,i)=>{const x=-W+W*2*i/16;return[x,Y(x,h),q]}),.28,48),'#20303a'));for(let x=-W;x<=W;x+=7)ll.push([x,Y(x,h)-.7,q,['#ff4a3c','#ffd35c','#4fe08a','#6ab4ff'][Math.abs(x/7|0)%4],4.6])}
   for(const x of[-w*.55,0,w*.55])P.push(part(ball(3),x?'#d8262f':'#e2a93a',[x,Y(x,a)-4,0]),part(cyl(.7,.7,1.2),'#ffe9b8',[x,Y(x,a)-.9,0]));put(new T.Mesh(merge(P),matte));
   add(z,4,0,(a-b)*.64,(x,y,f,m)=>{const c=Y(x,a);return y>c-2-m&&y<c+11+m||[-w*.55,0,w*.55].some(q=>Math.hypot(x-q,y-Y(q,a)+4)<3.2+m)},'obstacle')}
  if(type==='arch'){const sh=new T.Shape(),top=L.rim*.82,k=14;sh.moveTo(-W-30,-20);sh.lineTo(W+30,-20);for(let i=0;i<=k;i++){const x=lerp(W+30,-W-30,i/k);sh.lineTo(x,top*(.72+.28*Math.abs(x/W))+(rnd()-.5)*22)}
   const hole=new T.Path();for(let i=0;i<30;i++){const q=i/30*6.283,r=a*(1.02+rnd()*.1);hole[i?'lineTo':'moveTo'](Math.cos(q)*r,b+Math.sin(q)*r)}hole.closePath();sh.holes.push(hole);
   const geo=new T.ExtrudeGeometry(sh,{depth:22,bevelEnabled:true,bevelSize:4,bevelThickness:5,bevelSegments:1});geo.translate(0,0,-11);put(new T.Mesh(rockGeo(geo),groundMat({...L,urban:0,sea:null})));
   for(let i=0;i<34;i++){const q=i/34*6.283;ll.push([Math.cos(q)*a,b+Math.sin(q)*a,16.5,i%2?'#ff4a3c':'#ffffff',4.6])}
   add(z,16,0,b*.98,(x,y,f,m)=>y<top*.78+m&&Math.hypot(x,y-b)>a-m,'obstacle')}
  if(type==='pillars'||type==='canes'){for(const[x,f]of[-a,a*.95,-a*.2].map((x,i)=>[x,(i-1)*150])){const zz=z-f,[g3,put3]=stand(zz),l3=[];
   if(type==='pillars'){const h=125+rnd()*40,pts=[];for(let i=0;i<=9;i++)pts.push(new T.Vector2(11*(1.25-.55*i/9+.14*Math.sin(i*2.2+x)),-12+h*i/9));pts.push(new T.Vector2(0,h+1));const geo=new T.LatheGeometry(pts,11);geo.translate(x,0,0);geo.computeVertexNormals();put3(new T.Mesh(rockGeo(geo),groundMat({...L,urban:0,sea:null})));
    for(let i=0;i<8;i++)for(const y of[25,60])l3.push([x+Math.cos(i*.785)*13,y,Math.sin(i*.785)*13,'#ff4a3c',4]);add(zz,13,x>0?x-a*.95:x<-a*.5?x+a:x+a,48,(X,y,F,m)=>Math.hypot(X-x,F)<12.5+m&&y<h,'obstacle')}
   else{const P=[],h=78,s2=x>0?-1:1;for(let i=0;i<13;i++)P.push(part(cyl(4,4,6.02,14),i%2?'#ffffff':'#d8262f',[x,i*6,0]));for(let i=0;i<11;i++){const q=Math.PI*(1-i/10);P.push(part(ball(4.2,12,8),i%2?'#ffffff':'#d8262f',[x+s2*(12+Math.cos(q)*12),h-3+Math.sin(q)*12,0]))}put3(new T.Mesh(merge(P),matte));
    for(let i=0;i<8;i++)l3.push([x,8+i*9,4.6,i%2?'#ffd35c':'#ff4a3c',5]);add(zz,6,x>0?x-a*.95:x<-a*.5?x+a:x+a,46,(X,y,F,m)=>Math.hypot(X-x,F)<4.6+m&&y<h||y>=h-3&&Math.abs(F)<4.6+m&&Math.abs(Math.hypot(X-x-s2*12,y-h+3)-12)<4.6+m,'obstacle')}
   const o=lamps(l3);o.userData.own=true;g3.add(o)}}
  if(type==='gondola'){const P=[part(tube([[-W,a+34,0],[0,a+22,0],[W,a+34,0]],.4,40),'#20303a')];put(new T.Mesh(merge(P),matte));const cars=[0,1,2].map(i=>{const m=put(new T.Mesh(merge([part(box(9,8,7),['#d8262f','#2f8f6b','#e2a93a'][i],[0,0,0]),part(box(9.3,3,7.3),'#ffe3a0',[0,1,0]),part(box(10,.8,8),'#fff',[0,4.4,0]),part(cyl(.3,.3,20),'#20303a',[0,14,0])]),matte));return m}),X=(i,t)=>Math.sin(t*.42+i*2.1)*w*.95;
   movers.push(t=>cars.forEach((m,i)=>m.position.set(X(i,t),a-(i%2)*4,0)));for(let x=-W;x<=W;x+=10)ll.push([x,a+22+12*(x/W)**2,0,'#ffd35c',4]);
   add(z,6,0,a*.5,(x,y,f,m,t)=>[0,1,2].some(i=>Math.abs(x-X(i,t))<5+m&&y>a-8.5-m&&y<a+24)||Math.abs(y-(a+22+12*(x/W)**2))<1.5+m,'obstacle')}
  if(type==='mill'){const h=72,R0=46;put(new T.Mesh(merge([part(cyl(5,9,h+10,12),'#e9e2d4',[a,h/2-5,-9]),part(new T.ConeGeometry(8,10,12),'#b5272f',[a,h+8,-9]),part(cyl(1.6,1.6,12),'#4a3829',[a,h,-3],[1.57,0,0])]),matte));
   const P=[],tips=[];for(let i=0;i<4;i++){const q=i*Math.PI/2;P.push(part(box(5,R0-4,.7),i%2?'#d8262f':'#fff',[-Math.sin(q)*(R0/2+2),Math.cos(q)*(R0/2+2),0],[0,0,q]));for(let j=1;j<=5;j++)tips.push([-Math.sin(q)*R0*j/5,Math.cos(q)*R0*j/5,1,'#ffd35c',4])}
   const ro=new T.Group();ro.position.set(a,h,3);const rm=new T.Mesh(merge(P),matte);rm.userData.own=true;ro.add(rm,lamps(tips));g.add(ro);const w0=.75;movers.push(t=>ro.rotation.z=t*w0);
   add(z,8,-Math.sign(a)*(w*.42),46,(x,y,f,m,t)=>{const X=x-a,Y=y-h;if(Math.abs(X)<7.5+m&&y<h+8&&f>-2)return true;const r=Math.hypot(X,Y);if(r>R0+m||Math.abs(f+3)>4+m)return false;const q=((Math.atan2(-X,Y)-t*w0)%(Math.PI/2)+Math.PI*2.25)%(Math.PI/2)-Math.PI/4;return Math.abs(Math.sin(q))*r<3+m},'obstacle')}
  if(ll.length){const o=lamps(ll);o.userData.own=true;g.add(o)}}
 if(L.dark)layLights(L,stand);else LIT.length=0;if(L.school)layRings(own);
 // target houses: a wide open chimney, lit windows and a beam to find them by
 for(const h of houses){const m=own(new T.Mesh(CABIN.clone(),matte)),p=own(new T.Mesh(CPANE.clone(),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})));for(const o of[m,p]){o.position.set(h.x,h.y-.4,h.z);o.rotation.y=-h.ang;o.scale.setScalar(h.s)}
  h.beam=own(new T.Mesh(new T.CylinderGeometry(9*h.s,4*h.s,260,20,1,true).translate(0,130,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{k:{value:.3},c:{value:new T.Color(h.big?'#ff5a3c':'#ffc24a')}},vertexShader:'varying float y;varying vec3 n,v;void main(){y=position.y/260.;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'varying float y;varying vec3 n,v;uniform float k;uniform vec3 c;void main(){gl_FragColor=vec4(c*k*(1.-y)*(1.-y)*abs(dot(normalize(n),normalize(v))),1.);}'})));h.beam.position.set(h.x,h.y+12,h.z);
  h.lamp=own(lamps(Array.from({length:26},(_,i)=>{const q=i/26*6.283,c=Math.cos(q)*16*h.s,n=Math.sin(q)*16*h.s;return[h.x+c,h.y+2,h.z+n,i%2?'#ff4a3c':'#ffd35c',4]}).concat([[h.x,h.y+23*h.s,h.z,'#ff9a3c',12*h.s]])));
  guides.push([h.z,h.a,58])}
 // the village around the last house
 {const t=houses[houses.length-1],H2=[];if(L.arena)for(const h of houses)for(let i=0;i<5;i++){const q=i*1.26+h.x,r=62+rnd()*34,x=h.x+Math.cos(q)*r,z=h.z+Math.sin(q)*r;if(Math.abs(ground(x+8,z)-ground(x-8,z))<7)H2.push([x,ground(x,z),z,rnd()*6.28,1+rnd()*.3])}
  else for(let i=0;i<34;i++){const q=i*2.4,r=78+i*7.2,x=t.x+Math.cos(q)*r,z=t.z+Math.sin(q)*r*.8;if(Math.abs(across(x,z))<30&&z>t.z)continue;H2.push([x,ground(x,z),z,rnd()*6.28,1+rnd()*.4])}
  const hm=own(new T.InstancedMesh(geo('house').clone(),matte,H2.length)),pm=own(new T.InstancedMesh(paneGeo.clone(),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),H2.length));H2.forEach((h,i)=>{M.compose(V3(h[0],h[1]-.6,h[2]),Q.setFromEuler(E.set(0,h[3],0)),V3(h[4],h[4],h[4]));hm.setMatrixAt(i,M);pm.setMatrixAt(i,M)})}
 // trees, in stretches so that those behind you are not drawn
 const TR=[];let gd=0;if(L.arena)while(TR.length<4200&&gd++<16000){const s=NET.segs[Math.floor(rnd()*NET.segs.length)],t=rnd(),l=Math.sqrt(s[4]),o=(rnd()<.5?-1:1)*(75+rnd()*300),x=s[0]+s[2]*t-s[3]/l*o,z=s[1]+s[3]*t+s[2]/l*o,y=ground(x,z);if(Math.abs(ground(x+6,z)-y)>5||Math.abs(ground(x,z+6)-y)>5||netD(x,z)<60||PADS.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+12))continue;TR.push([x,y,z,.7+rnd()*1.1])}
 else while(TR.length<2100&&gd++<26000){const z=300-rnd()*(L.len+2300),w=halfW(z),near=rnd()<.62,a=(rnd()<.5?-1:1)*(near?w*.72+rnd()*w*.35:w+L.wall+rnd()*330),x=pathX(z)+a/Math.cos(pathA(z)),y=ground(x,z);if(L.sea!=null&&y<L.sea+1.5)continue;if(!near&&fbm(x/210+40,z/210+11)<.44)continue;if(Math.abs(ground(x+6,z)-y)>6)continue;if(PADS.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+14))continue;TR.push([x,y,z,near?.6+rnd()*.7:1+rnd()*1])}
 if(L.arena){const c=t=>Math.floor((t[0]+4400)/1100)*1e5-t[2];TR.sort((a,b)=>c(a)-c(b))}else TR.sort((a,b)=>b[2]-a[2]);for(let i=0;i<TR.length;i+=300){const c=TR.slice(i,i+300),m=own(new T.InstancedMesh(TREES[L.tree].clone(),flat,c.length));c.forEach((f,j)=>{m.setMatrixAt(j,M.compose(V3(f[0],f[1]-.8,f[2]),Q.setFromEuler(E.set(0,j,0)),V3(f[3],f[3]*1.15,f[3])));m.setColorAt(j,tc.setHSL(.3,.1,.72+(j%6)*.05))});m.computeBoundingSphere()}
 // lanterns along the floor give a sense of speed
 if(L.arena)NET.lines.forEach(l=>{for(let i=0;i<l.length-1;i++)for(const k of[0,.5])for(const o of[-1,1]){const dx=l[i+1][0]-l[i][0],dz=l[i+1][1]-l[i][1],e=Math.hypot(dx,dz)||1,x=l[i][0]+dx*k-dz/e*o*85,z=l[i][1]+dz*k+dx/e*o*85;lit.push([x,ground(x,z)+2.2,z,i%4?'#ffb65a':'#ff5a40',3.6])}});
 else for(let d=-300;d<L.len+500;d+=55)for(const s of[-1,1]){const[x,z]=at(-d,s*halfW(-d)*.86),y=surf(x,z);lit.push([x,y+2.2,z,d%220?'#ffb65a':'#ff5a40',3.4])}
 // snowmen with rocket tubes stand on the rims and around the basin
 if(L.arena)for(const[a,b]of mapOf().SAMS){ // 在附近挑能看到最多山谷的高處
  const O=[];for(const l of NET.lines)for(const[x,z]of l)if(Math.hypot(x-a,z+3500+b)<2000)O.push([x,ground(x,z)+55,z]);let m=null,top=-1;for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const x=a+i*110,z=-3500-b+j*110,y=ground(x,z);if(y<190||netD(x,z)<170)continue;const n=O.reduce((n,q)=>n+(sight(x,y+24,z,...q)?1:0),0)+y*.004;if(n>top){top=n;m=[x,y,z]}}sites.push(m||[a,ground(a,-3500-b),-3500-b])}
 else if(!L.dark)for(let d=700,i=0;d<L.len-500;d+=850,i++){const s=i%2?1:-1,[x,z]=at(-d,s*(halfW(-d)+L.wall+26));sites.push([x,ground(x,z),z])}
 if(!L.arena&&!L.dark)for(const[s,d]of[[-1,1750],[1,1650],[-1,2350],[1,2450]]){const[x,z]=at(-L.len-d,s*(halfW(-L.len-d)*.8+(d>2000?-120:0)));sites.push([x,ground(x,z),z])}
 if(L.sead)layRadars(own);else{const m=own(new T.InstancedMesh(SNOWMAN.clone(),matte,sites.length));sites.forEach((p,i)=>{m.setMatrixAt(i,M.compose(V3(p[0],p[1]-1,p[2]),Q.setFromEuler(E.set(0,Math.atan2(pathX(p[2])-p[0],60),0)),V3(1.5,1.5,1.5)));lit.push([p[0],p[1]+25,p[2],'#ff2a2a',8])});m.computeBoundingSphere()}
 own(lamps(lit));
 for(let d=-300;d<L.len-1100;d+=600)if(!guides.some(g=>Math.abs(g[0]+d)<330))guides.push([-d,0,L.dark?85:50]);
 guides.sort((a,b)=>b[0]-a[0]);if(L.arena)arenaRoute();if(L.sead)santaRoute()}
// where a safe line through the canyon runs: sideways offset and height at z
function guide(z,o={}){const G2=guides;let i=0;while(i<G2.length-1&&G2[i+1][0]>z)i++;const a=G2[i],b=G2[Math.min(i+1,G2.length-1)],t=a===b?0:sm(a[0],b[0],z);
 const s=-z-LEVELS[lv].len;o.a=lerp(a[1],b[1],t);const f=Math.max(floorY(z),floorY(z-130),s>TGT-100?floorY(z-330):0);o.y=f+lerp(a[2],b[2],t)+(s>-500&&s<250?6:0);o.x=pathX(z)+o.a*Math.cos(pathA(z));o.z=z+o.a*Math.sin(pathA(z));return o}
function hitObs(x,y,z,m){for(const o of obs){if(!o.test||Math.abs(z-o.z)>o.dz+m+90)continue;const dx=x-o.x,dz=z-o.z,f=dx*o.n-dz*o.c;if(Math.abs(f)>o.dz+m)continue;if(o.test(dx*o.c+dz*o.n,y-o.y,f,m,T0))return o}
 for(const h of houses){const dx=x-h.x,dz=z-h.z;if(Math.hypot(dx,dz)<14*h.s+m&&y<h.y+16*h.s+m)return h}return null}
