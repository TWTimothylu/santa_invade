/* ---------- atmosphere: haze that turns blue with distance, warms towards the sun and pools as mist in valleys ---------- */
const AT=new Float32Array(12); // [mist floor, mist top, mist strength, glow] [sun dir, -] [sun tint, -]
{const C=T.ShaderChunk;C.fog_pars_vertex='#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFW,vFV;\n#endif';
 C.fog_vertex='#ifdef USE_FOG\nvFogDepth=-mvPosition.z;{vec4 fw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nfw=instanceMatrix*fw;\n#endif\nfw=modelMatrix*fw;vFW=fw.xyz;vFV=fw.xyz+transpose(mat3(viewMatrix))*viewMatrix[3].xyz;}\n#endif';
 const fn='vec3 haze(vec3 k,vec3 fc,float dn,vec3 w,vec3 v){float D=length(v);float g=pow(max(dot(v/max(D,.01),uAt[1].xyz),0.),5.)*uAt[0].w;vec3 c=mix(fc*vec3(.84,.94,1.07),uAt[2].xyz,g);float m=uAt[0].z*(1.-smoothstep(uAt[0].x,uAt[0].y,w.y))*(1.-exp(-D*.0017));k=mix(k,mix(fc,vec3(1.),.12),m);return mix(k,c,1.-exp(-dn*dn*D*D));}';
 C.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying vec3 vFW,vFV;uniform float fogDensity;uniform vec4 uAt[3];'+fn+'\n#endif';
 C.fog_fragment='#ifdef USE_FOG\ngl_FragColor.rgb=haze(gl_FragColor.rgb,fogColor,fogDensity,vFW,vFV);\n#endif';C.haze_fn='uniform vec4 uAt[3];'+fn;
 for(const k of['basic','standard','physical','points'])T.ShaderLib[k].uniforms.uAt={value:AT}} // typed array, so all materials share it

/* ---------- renderer ---------- */
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio||1,2));
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.15;
const S=new T.Scene(), cam=new T.PerspectiveCamera(60,1,.5,6000);
cam.rotation.order='YXZ';
const hemi=new T.HemisphereLight(0xffffff,0xffffff,1.5), sun=new T.DirectionalLight(0xffffff,2.2);
S.add(hemi,sun);sun.position.set(-.6,.7,.45);
S.fog=new T.FogExp2(0xffffff,.0009);
function resize(){turnPage();const w=VW(),h=VH();R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();sizePfd();lampMat.uniforms.k.value=h*R.getPixelRatio()/(2*Math.tan(28*Math.PI/180))}
/* ---------- small geometry kit: coloured parts merged into one mesh ---------- */
const E=new T.Euler(),Q=new T.Quaternion(),M=new T.Matrix4();
const part=(g,c,p=[0,0,0],r=[0,0,0],s=[1,1,1])=>({g,c,m:new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...s))});
function merge(parts){
 const pos=[],nor=[],col=[],c=new T.Color();
 for(const p of parts){const g=(p.g.index?p.g.toNonIndexed():p.g.clone()).applyMatrix4(p.m);c.set(p.c);
  for(const v of g.attributes.position.array)pos.push(v);for(const v of g.attributes.normal.array)nor.push(v);
  for(let i=0;i<g.attributes.position.count;i++)col.push(c.r,c.g,c.b)}
 const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(nor,3));o.setAttribute('color',new T.Float32BufferAttribute(col,3));return o}
const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.75});
const flat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true});
const ball=(r,a=16,b=12)=>new T.SphereGeometry(r,a,b), box=(x,y,z)=>new T.BoxGeometry(x,y,z), cyl=(a,b,h,n=12)=>new T.CylinderGeometry(a,b,h,n);
const cap=(r,h)=>new T.CapsuleGeometry(r,h,6,14);
const tube=(pts,r,n=24)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,7);

/* ---------- glowing points ---------- */
const lampMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{k:{value:800}},
 vertexShader:'attribute float size;attribute vec3 color;varying vec3 c;uniform float k;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=size<=0.?0.:clamp(size*k/-m.z,3.5,160.);}',
 fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(c*(a*a*.75+smoothstep(.36,.18,d)),1.);}'});
function lamps(list){ // [x,y,z,colour,size]
 const g=new T.BufferGeometry(),c=new T.Color(),p=[],k=[],s=[];
 for(const l of list){p.push(l[0],l[1],l[2]);c.set(l[3]);k.push(c.r,c.g,c.b);s.push(l[4])}
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(k,3));g.setAttribute('size',new T.Float32BufferAttribute(s,1));
 const o=new T.Points(g,lampMat);o.frustumCulled=false;return o}

/* ---------- sky ---------- */
/* tiling noise texture shared by ground, water and clouds: r soft, g billowy, b fine */
const noiseTex=(()=>{const N=256,d=new Uint8Array(N*N*4),lat=[];for(let o=0;o<4;o++)lat.push(Float32Array.from({length:4096},()=>rnd()));
 const per=(x,y,p,t)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),L=(a,b)=>t[((a%p+p)%p)+((b%p+p)%p)*p];return lerp(lerp(L(i,j),L(i+1,j),u),lerp(L(i,j+1),L(i+1,j+1),u),v)};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,a=per(u*8,v*8,8,lat[0]),b=per(u*16,v*16,16,lat[1]),c=per(u*32,v*32,32,lat[2]),e=per(u*64,v*64,64,lat[3]);const k=(y*N+x)*4;
  d[k]=255*(a*.5+b*.27+c*.15+e*.08);d[k+1]=255*Math.min(1,(1-Math.abs(b*2-1))*.55+(1-Math.abs(c*2-1))*.45);d[k+2]=255*(e*.6+rnd()*.4);d[k+3]=255}
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t})();
const sunDir=new T.Vector3(0,1,0);
const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new T.Color()},b:{value:new T.Color()},c:{value:new T.Color()},t:{value:0},aur:{value:0},uN:{value:noiseTex},sun:{value:sunDir},sc:{value:new T.Color()},cloud:{value:.4},day:{value:1}},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 a,b,c,sun,sc;uniform float t,aur,cloud,day;uniform sampler2D uN;
 float cl(vec2 p){return texture2D(uN,p).r*.6+texture2D(uN,p*2.7+.3).r*.28+texture2D(uN,p*7.1).r*.12;}
 void main(){vec3 n=normalize(d);float h=n.y;vec3 k=mix(c,b,smoothstep(-.02,.2,h));k=mix(k,a,smoothstep(.14,.7,h));
 float sd=max(dot(n,sun),0.);k+=sc*(pow(sd,900.)*6.*day+pow(sd,60.)*.35*day+pow(sd,7.)*.16);
 if(h>.015){vec2 p=n.xz/(h+.09)*.055+vec2(t*.0006,0.);float q=cl(p),q2=cl(p+sun.xz*.012);float m=smoothstep(1.-cloud*.98,1.28-cloud*.8,q+.2)*smoothstep(.015,.14,h);
  vec3 lit=mix(mix(c,b,.45)*.72,mix(vec3(1.),sc,.45)*mix(.55,1.05,day),clamp(.55+(q-q2)*5.+.15,0.,1.));k=mix(k,lit,m*.82);}
 gl_FragColor=vec4(k,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`.replace('#include <tonemapping_fragment>','')});
/* ground: biome colours per vertex, everything finer in the shader */
function groundMat(L){const lin=c=>new T.Color(c),m=new T.MeshStandardMaterial({vertexColors:true,roughness:.96});
 m.onBeforeCompile=q=>{Object.assign(q.uniforms,{uN:{value:noiseTex},uRock:{value:lin(L.rock)},uWood:{value:lin(L.wood)},uSnow:{value:L.pal[3]},uSea:{value:L.sea??-9999},uCell:{value:L.urban||1},uNight:{value:L.night},uTer:{value:L.terrace||0},uShal:{value:lin(L.water[1])},uDeep:{value:lin(L.water[0])},t:skyMat.uniforms.t});
  q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aMix;varying vec4 vMix;varying vec3 vW,vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMix=aMix;vW=(modelMatrix*vec4(position,1.)).xyz;vG=normal;');
  q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vMix;varying vec3 vW,vG;uniform sampler2D uN;uniform vec3 uRock,uWood,uShal,uDeep;uniform float uSnow,uSea,uCell,uNight,uTer,t;
vec3 glow=vec3(0.);vec2 bmp=vec2(0.);float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
{vec3 w=vW,g=normalize(vG);float st=1.-g.y,dist=length(cameraPosition-w),nr=1./(1.+dist*.006);
 vec4 A=texture2D(uN,w.xz*.0037),B=texture2D(uN,w.xz*.021),C=texture2D(uN,w.xz*.11);
 vec3 col=vColor;col=mix(col,col*vec3(1.35,1.16,.72),smoothstep(.42,.68,A.r)*.6);col*=.62+.75*B.r+(C.b-.5)*.35*nr;
 // farmland
 if(vMix.z>.01){vec2 q=mat2(.94,.34,-.34,.94)*w.xz/vec2(27.,15.);q.x+=h1(vec2(floor(q.y),3.))*.9;vec2 id=floor(q),f=fract(q);float r=h1(id),e=min(min(f.x,1.-f.x)*1.8,min(f.y,1.-f.y));
  vec3 fc=r<.3?vec3(.33,.27,.10):r<.55?vec3(.19,.24,.07):r<.8?vec3(.26,.19,.09):vec3(.11,.17,.05);fc*=.8+.35*B.r+.12*sin(f.y*60.)*nr;fc=mix(vec3(.12,.13,.05),fc,smoothstep(.03,.10,e));col=mix(col,fc,vMix.z*smoothstep(.16,.07,st)*.9);}
 if(uTer>0.&&st>.02){float ty=w.y/uTer+(A.r-.5)*1.5,tf=fract(ty);vec3 tc3=mix(vec3(.24,.27,.09),vec3(.33,.28,.12),h1(vec2(floor(ty),floor(w.z/60.))));tc3=mix(tc3,vec3(.13,.10,.07),smoothstep(.80,.93,tf));tc3*=.8+.4*B.r;col=mix(col,tc3,vMix.z*smoothstep(.03,.08,st)*smoothstep(.34,.24,st)*(.35+.65*nr));}
 // forest canopy
 float can=texture2D(uN,w.xz*.045).g,fm=smoothstep(.32,.62,vMix.x+(B.r-.5)*.8)*smoothstep(.62,.4,st);col=mix(col,uWood*(.35+1.15*can*(.7+.6*A.r)),fm*.92);
 // rock faces with strata
 vec2 wt=g.xz*g.xz;wt/=max(wt.x+wt.y,1e-4);vec4 R=texture2D(uN,w.zy*vec2(.013,.034))*wt.x+texture2D(uN,w.xy*vec2(.013,.034))*wt.y,R2=texture2D(uN,w.zy*vec2(.06,.12))*wt.x+texture2D(uN,w.xy*vec2(.06,.12))*wt.y;
 vec3 rk=uRock*(.35+.8*R.r+.45*R2.g*(.4+.6*nr));float rm=smoothstep(.2,.36,st+(B.r-.5)*.22);col=mix(col,rk,rm);
 // snow settles on what is high and not too steep
 float sn=smoothstep(-20.,40.,w.y-uSnow+(A.r-.5)*150.+(B.r-.5)*50.)*(1.-smoothstep(.36,.56,st+(R.r-.5)*.25));col=mix(col,vec3(.86,.91,.98)*(.86+.2*C.r),sn);
 // streets on the block grid
 if(vMix.y>.01){vec2 p=w.xz/uCell,f=abs(fract(p)-.5)*uCell;float av=step(.5,h1(floor(p+.0).yx*0.+1.)),rd=min(f.x,f.y),aa=.6+dist*.004,road=1.-smoothstep(3.2,3.2+aa,rd);
  vec3 pv=mix(vec3(.17,.165,.16),vec3(.12,.15,.09),step(.72,h1(floor(p+.5))))*(.7+.6*B.r);pv=mix(pv,vec3(.045,.047,.055),road);pv=mix(pv,vec3(.5),(1.-smoothstep(.12,.12+aa*.5,rd))*step(.5,fract((f.x<f.y?w.z:w.x)*.12))*nr);
  col=mix(col,pv,vMix.y);float along=f.x<f.y?w.z:w.x,ln=f.x<f.y?floor(p.x):floor(p.y),side=sign(f.x<f.y?fract(p.x)-.5:fract(p.y)-.5);
  float car=smoothstep(.978,.996,sin((along+side*t*11.)*.17+h1(vec2(ln,side))*40.)*.5+.5)*(1.-smoothstep(.35,.95,abs(rd-1.6)));
  glow=vMix.y*uNight*(vec3(1.,.5,.16)*(road*.035+.03*exp(-rd*.3))+car*nr*1.5*(side>0.?vec3(1.,.93,.78):vec3(.9,.06,.04)));}
 if(w.y<uSea+2.5&&uSea>-900.){float dp=uSea-w.y;col=mix(col,vec3(.42,.35,.22)*(.8+.4*B.r),smoothstep(-2.5,-.4,dp)*(1.-rm)*step(vMix.y,.5));if(dp>0.)col=mix(uShal,uDeep,smoothstep(0.,16.,dp));}
 bmp=(vec2(texture2D(uN,w.xz*.05+vec2(.012,0.)).r,texture2D(uN,w.xz*.05+vec2(0.,.012)).r)-texture2D(uN,w.xz*.05).r)*mix(5.,9.,rm)*(1.-vMix.y)*(.25+nr)*smoothstep(.2,.8,g.y);
 col*=1.-(uNight>.01?0.:.36)*smoothstep(.45,.6,texture2D(uN,w.xz*.00042+t*.0011).r+(A.r-.5)*.12);
 diffuseColor.rgb=col*mix(vec3(.55,.61,.76),vec3(1.),vMix.w);}`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal-(viewMatrix*vec4(bmp.x,0.,bmp.y,0.)).xyz);')
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;')};
 return m}
/* water: ripples, sky reflection by angle, sun glitter */
const waterMat=new T.ShaderMaterial({transparent:true,uniforms:{uN:{value:noiseTex},t:skyMat.uniforms.t,sun:{value:sunDir},sc:skyMat.uniforms.sc,a:skyMat.uniforms.b,c:skyMat.uniforms.c,deep:{value:new T.Color()},fc:{value:new T.Color()},fd:{value:.0004},day:skyMat.uniforms.day,uAt:{value:AT}},
 vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:`varying vec3 w;uniform sampler2D uN;uniform vec3 sun,sc,a,c,deep,fc;uniform float t,fd,day;${T.ShaderChunk.haze_fn}
 void main(){vec3 v=cameraPosition-w;float D=length(v);v/=D;vec2 p=w.xz;
 vec2 r=texture2D(uN,p*.018+vec2(t*.006,t*.004)).rg+texture2D(uN,p*.047-vec2(t*.011,-t*.007)).gr+texture2D(uN,p*.0043+t*.0012).rg*.8-vec2(1.28);
 vec3 n=normalize(vec3(r.x*.34,1.,r.y*.34)*vec3(1./(1.+D*.0011),1.,1./(1.+D*.0011)));float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);
 vec3 R=reflect(-v,n);vec3 sk=mix(c,a,smoothstep(0.,.35,abs(R.y)));float g=pow(max(dot(R,sun),0.),mix(90.,260.,day))*mix(.5,2.6,day);
 vec3 k=mix(deep*(.75+.5*r.x+.25),sk,f)+sc*g;k*=1.-.22*day*smoothstep(.46,.6,texture2D(uN,p*.00042+t*.0011).r);float fg=1.-exp(-fd*fd*D*D);
 gl_FragColor=vec4(haze(k,fc,fd,w,-v*D),mix(.72+.28*f,1.,max(fg,smoothstep(200.,900.,D))));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
const sky=new T.Group();sky.add(new T.Mesh(new T.SphereGeometry(3000,32,24),skyMat));
{const l=[];for(let i=0;i<420;i++){const a=rnd()*6.283,y=.12+rnd()*.88,r=Math.sqrt(1-y*y);l.push([Math.cos(a)*r*2800,y*2800,Math.sin(a)*r*2800,rnd()<.2?'#ffe9c4':'#dfe8ff',rnd()*9+3])}
 var stars=lamps(l);sky.add(stars);
 var moon=new T.Mesh(new T.CircleGeometry(105,48),new T.MeshBasicMaterial({color:0xfff6e2,fog:false,toneMapped:false}));moon.position.set(-900,880,-2300);moon.lookAt(0,0,0);sky.add(moon);
 var halo=lamps([[-890,870,-2250,'#8d86a8',900]]);sky.add(halo)}
sky.traverse(o=>o.renderOrder=-1);S.add(sky);
/* ---------- sleigh, Santa, reindeer (all face -z) ---------- */
const craft=new T.Group(), hull=new T.Group(), santa=new T.Group();
S.add(craft);craft.add(hull);hull.rotation.order='YXZ';
{const red='#d3202c',gold='#f2b83c',s=new T.Shape();
 s.moveTo(-1.75,.75);s.bezierCurveTo(-2.3,1.3,-2.2,2.3,-1.75,2.65);s.bezierCurveTo(-1.35,2.6,-1.35,1.75,-.75,1.6);s.bezierCurveTo(.1,1.45,.75,1.35,1.2,1.75);s.bezierCurveTo(1.6,2.15,2.15,2,2.05,1.6);s.bezierCurveTo(1.95,1.05,1.6,.6,1.1,.55);s.lineTo(-1.3,.55);
 const side=new T.ExtrudeGeometry(s,{depth:1.7,bevelEnabled:true,bevelSize:.09,bevelThickness:.1,bevelSegments:3,curveSegments:14});side.translate(0,0,-.85);side.rotateY(Math.PI/2);
 const P=[part(side,red),part(box(1.5,.35,1.25),'#7c1420',[0,1.62,.35]),part(box(1.55,1,.24),'#7c1420',[0,2.1,1.12],[.16,0,0])];
 for(const x of[-.98,.98]){
  P.push(part(tube([[x,1.9,-2.2],[x,1.85,-2.75],[x,1.15,-2.95],[x,.35,-2.45],[x,.08,-1.6],[x,.06,0],[x,.06,2.1]],.075,40),gold));
  for(const z of[-1.1,0,1.2])P.push(part(cyl(.05,.05,.6),gold,[x,.35,z]));
  P.push(part(tube([[x*.98,2.66,1.78],[x*.98,2.35,1.36],[x*.98,1.75,.85],[x*.98,1.5,-.2],[x*.98,1.85,-1.25],[x*.98,2.05,-1.75],[x*.98,1.68,-2.08]],.07,40),gold))}
 // sack and gifts
 P.push(part(ball(1),'#8a5c3a',[0,2.05,1.75],[0,0,0],[.85,.72,.62]),part(cyl(.2,.34,.3),'#a3714c',[0,2.8,1.75]));
 P.push(part(box(.6,.6,.6),'#2f8f6b',[-.66,2.7,1.5],[.2,.4,.1]),part(box(.63,.12,.63),'#ffe9b8',[-.66,2.7,1.5],[.2,.4,.1]),part(box(.5,.5,.5),'#3a6fd0',[.66,2.7,1.55],[0,.7,.2]),part(box(.53,.1,.53),'#fff',[.66,2.7,1.55],[0,.7,.2]));
 hull.add(new T.Mesh(merge(P),matte));
 const Z=[part(cap(.5,.5),red,[0,2.35,.35]),part(new T.TorusGeometry(.5,.09,8,24),'#fff',[0,1.95,.35],[1.57,0,0]),part(ball(.33),'#f2bd9b',[0,3.2,.28]),
  part(ball(.36),'#fff',[0,3.02,.13],[0,0,0],[1,1.05,.8]),part(ball(.08),'#e79a7e',[0,3.2,-.06]),part(new T.TorusGeometry(.32,.09,8,24),'#fff',[0,3.38,.3],[1.45,0,0]),
  part(new T.ConeGeometry(.33,.75,18),red,[0,3.72,.4],[.45,0,0]),part(ball(.13),'#fff',[0,4.03,.6])];
 for(const x of[-1,1])Z.push(part(cap(.15,.6),red,[x*.52,2.45,-.02],[1.15,0,x*.12]),part(ball(.17),'#fff',[x*.5,2.3,-.38]),part(ball(.15),'#2f7d50',[x*.49,2.26,-.5]));
 santa.add(new T.Mesh(merge(Z),matte));hull.add(santa)}
const deerGeo=(()=>{const f='#a87148',d='#6d452b',h='#ead7b0',P=[part(cap(.36,1),f,[0,1.55,0],[1.57,0,0]),part(cap(.2,.6),f,[0,2.05,-.85],[-.6,0,0]),part(ball(.27),f,[0,2.48,-1.2],[0,0,0],[.9,.9,1.25]),part(ball(.17),d,[0,2.4,-1.5]),part(ball(.15),'#fff',[0,1.75,.86]),part(ball(.3),h,[0,1.4,-.35],[0,0,0],[.95,.8,1.4]),
 part(new T.TorusGeometry(.3,.06,8,20),'#d3202c',[0,1.95,-.75],[1.05,0,0]),part(new T.TorusGeometry(.41,.05,8,20),'#d3202c',[0,1.55,-.15])];
 for(const x of[-1,1])P.push(part(new T.ConeGeometry(.09,.3,8),f,[x*.27,2.68,-1.02],[0,0,-x*1.1]),part(tube([[x*.1,2.68,-1.1],[x*.35,3,-1],[x*.45,3.4,-1.05],[x*.3,3.7,-1.2]],.045,14),h),part(tube([[x*.34,3,-1],[x*.5,3.12,-1.25],[x*.5,3.3,-1.4]],.035,8),h),part(tube([[x*.45,3.35,-1.04],[x*.66,3.5,-.95],[x*.7,3.72,-.95]],.035,8),h));
 return merge(P)})();
const legGeo=merge([part(cap(.1,.65),'#a87148',[0,-.42,0]),part(cyl(.09,.11,.2),'#4a2e1d',[0,-.94,0])]);
const team=[[0,-10.6],[-.95,-7.6],[.95,-7.6],[-.95,-4.6],[.95,-4.6]].map(([x,z],i)=>{const g=new T.Group();g.position.set(x,0,z);g.add(new T.Mesh(deerGeo,matte));
 const legs=[[-.22,-.55],[.22,-.55],[-.22,.55],[.22,.55]].map(([a,b])=>{const m=new T.Mesh(legGeo,matte);m.position.set(a,1.3,b);g.add(m);return m});
 hull.add(g);return{g,legs,x,z,ph:i*.9}});
{const nose=new T.Mesh(ball(.13),new T.MeshBasicMaterial({color:0xff2a2a,toneMapped:false}));nose.position.set(0,2.44,-1.68);team[0].g.add(nose);const n=lamps([[0,2.44,-1.75,'#ff2a20',2.4]]);team[0].g.add(n)}
const reinGeo=new T.BufferGeometry();reinGeo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(24*3),3));
const reins=new T.LineSegments(reinGeo,new T.LineBasicMaterial({color:0x7c1420}));reins.frustumCulled=false;hull.add(reins);
const blob=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x0e1740,transparent:true,opacity:.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));S.add(blob);

const NP=900,parts=lamps(Array.from({length:NP},()=>[0,-999,0,'#fff',0]));S.add(parts);const pv=Array.from({length:NP},()=>({x:0,y:0,z:0,l:0,s:0,g:0}));let pi=0;const tc=new T.Color();
function puff(x,y,z,vx,vy,vz,col,size,life,g){const i=pi=(pi+1)%NP,a=parts.geometry.attributes;a.position.setXYZ(i,x,y,z);tc.set(col);a.color.setXYZ(i,tc.r,tc.g,tc.b);Object.assign(pv[i],{x:vx,y:vy,z:vz,l:life,m:life,s:size,g})}
const pine=(a,b,c,s)=>merge([part(cyl(.5,.6,2,7),'#5d4030',[0,1,0]),part(new T.ConeGeometry(3.1,4.4,8),a,[0,3.6,0]),part(new T.ConeGeometry(2.5,3.8,8),b,[0,6,0]),part(new T.ConeGeometry(1.7,3.2,8),c,[0,8.2,0])].concat(s?[part(new T.ConeGeometry(1.95,1.5,8),'#eef4ff',[0,7.35,0]),part(new T.ConeGeometry(1.05,2,8),'#fff',[0,9,0]),part(new T.ConeGeometry(2.6,1.2,8),'#dfe9fb',[0,5,0])]:[]));
const shade=(g,lo,hi,y0,y1,jit)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,c=[],a=new T.Color(lo),b=new T.Color(hi),q=new T.Color();for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+(hash(Math.round(x*50)*.13+y,Math.round(z*50)*.17)-.5)*jit;p.setXYZ(i,x*k,y+(k-1)*1.3,z*k);q.copy(a).lerp(b,clamp((y-y0)/(y1-y0),0,1)*.75+hash(x*3,z*3)*.25);c.push(q.r,q.g,q.b)}g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g};
const fuse=gs=>{const o=new T.BufferGeometry();for(const[k,n]of[['position',3],['normal',3],['color',3]]){const a=[];for(const g of gs)for(const v of g.attributes[k].array)a.push(v);o.setAttribute(k,new T.Float32BufferAttribute(a,n))}return o};
const trunk=(h,r)=>part(cyl(r*.7,r,h,5),'#4a3829',[0,h/2,0]);
const conifer=snowy=>{const G=[merge([trunk(2.4,.42)])];for(let i=0;i<6;i++){const w=2.7-i*.42,h=2.9-i*.14,y=2.4+i*1.35,g=new T.ConeGeometry(w,h,9,1,true).toNonIndexed();g.translate(0,y,0);g.rotateY(i*.7);G.push(shade(g,'#16291d',snowy&&i>0?'#c9d6dc':'#3d5f3c',y-h/2+(snowy?.7:0),y+h*.5,.34))}return fuse(G)};
const broad=()=>{const G=[merge([trunk(3,.5)])];for(const[x,y,z,w]of[[0,5,0,2.5],[1.5,4.4,.5,1.8],[-1.3,4.5,-.7,1.9],[.3,6.5,-.3,1.7],[-.4,4.2,1.4,1.6]]){const g=new T.IcosahedronGeometry(w,1);g.translate(x,y,z);G.push(shade(g,'#1d3620','#5d8244',2.6,7.6,.16))}return fuse(G)};
const TREES={snow:pine('#23584f','#2c6a5d','#367a69',1),pineS:conifer(1),pine:conifer(0),round:broad()};
const gable=(w,h,d)=>{const g=new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-w,0),new T.Vector2(0,h),new T.Vector2(w,0)]),{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return g};
const HOUSES={ // wall, roof, gable height
 orange:merge([part(box(8,6,9),'#fbf4e6',[0,2,0]),part(gable(4.8,2.6,10),'#d9703a',[0,4.8,0]),part(box(1.4,2.4,.2),'#4f7a52',[0,1.2,4.55])]),
 red:merge([part(box(8,6,9),'#ffffff',[0,2,0]),part(gable(4.8,3.4,10),'#c33a35',[0,4.8,0]),part(box(1.4,2.4,.2),'#2f7a55',[0,1.2,4.55])]),
 bhutan:merge([part(box(9,8,10),'#f4ead6',[0,3,0]),part(box(9.5,2.4,10.5),'#8a4a2c',[0,5.6,0]),part(gable(7,2.1,14),'#6d7f77',[0,7.6,0])]),
 blue:merge([part(box(9,7,10),'#c9b79d',[0,2,0]),part(gable(5.4,2.4,11),'#3f78b5',[0,5.4,0]),part(box(1.4,2.4,.2),'#7c4a2c',[0,1.2,5.05])])};
const paneGeo=merge([[-2.4,3,4.6],[2.4,3,4.6],[-2.4,3,-4.6],[2.4,3,-4.6]].map(p=>part(box(1.4,1.5,1),'#ffc965',p)).concat([[-4.1,3,0],[4.1,3,0]].map(p=>part(box(1,1.5,1.6),'#ffc965',p))));
const paneMat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
const treeGeo=TREES.snow;
// lit apartment windows for the two cities
const softTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,8,32,32,32);q.addColorStop(0,'rgba(8,12,28,1)');q.addColorStop(.6,'rgba(8,12,28,.55)');q.addColorStop(1,'rgba(8,12,28,0)');g.fillStyle=q;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
