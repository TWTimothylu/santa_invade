/* ---------- Blender 模型：資料由 tools/export_models.py 產生，build.py 放進 MODELS ---------- */
const geo=name=>{const m=MODELS[name];if(m.g)return m.g;
 const raw=atob(m.d),n=m.n,D=new Uint8Array(raw.length);for(let i=0;i<D.length;i++)D[i]=raw.charCodeAt(i);let o=0;
 // 每個分量各自存成與前一個頂點的差，16 位元的先放低位元組再放高位元組
 const s16=k=>{const a=new Int16Array(k);let v=0;for(let i=0;i<k;i++)a[i]=v=(v+D[o+i]+D[o+k+i]*256)&65535;o+=k*2;return a},s8=()=>{const a=new Uint8Array(n);let v=0;for(let i=0;i<n;i++)a[i]=v=(v+D[o+i])&255;o+=n;return a};
 const P=[s16(n),s16(n),s16(n)],N=[s8(),s8(),s8()],C=[s8(),s8(),s8()],F=[s8(),s8(),s8()],ix=new Uint16Array(s16(m.i).buffer);
 const p=new Float32Array(n*3),q=new Float32Array(n*3),c=new Float32Array(n*3),f=new Uint8Array(n*4),k=m.s/32767,L=Float32Array.from({length:256},(_,i)=>{const x=i/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});
 for(let i=0;i<n;i++)for(let j=0;j<3;j++){p[i*3+j]=P[j][i]*k;q[i*3+j]=(N[j][i]<<24>>24)/127;c[i*3+j]=L[C[j][i]];f[i*4+j]=F[j][i]}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(q,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('fin',new T.BufferAttribute(f,4,true));g.setIndex(new T.BufferAttribute(ix,1));
 if(m.m){const u=m.s/16383;g.morphTargetsRelative=true;g.morphAttributes.position=m.m.map(name=>{const D3=[s16(n),s16(n),s16(n)],a=new Float32Array(n*3);for(let i=0;i<n;i++)for(let j=0;j<3;j++)a[i*3+j]=D3[j][i]*u;const b=new T.BufferAttribute(a,3);b.name=name;return b})} // 形狀鍵
 m.d='';return m.g=g};
// 同一個模型換包裝紙的顏色：fin.z 為 1 的頂點乘上 c
const dyed=(name,c)=>{const g=geo(name).clone(),a=g.attributes.color,f=g.attributes.fin,t=new T.Color(c);for(let i=0;i<a.count;i++)if(f.getZ(i)>.9)a.setXYZ(i,a.getX(i)*t.r,a.getY(i)*t.g,a.getZ(i)*t.b);return g};
/* fin = 粗糙度、金屬度、特殊（.5 發光、1 換色）、0。沒有 fin 的幾何（程式做的零件）WebGL 會給 (0,0,0,1)，w=1 就沿用材質原本的值。
   金屬和亮漆的倒影不用環境貼圖，直接拿半球光的天色與地色，每一關的光線會自動跟著變。 */
function lacquer(m){m.onBeforeCompile=s=>{
 s.vertexShader='attribute vec4 fin;varying vec4 vFin;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFin=fin;');
 s.fragmentShader='varying vec4 vFin;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float own=step(vFin.w,.5);float roughnessFactor=mix(roughness,vFin.x,own);')
  .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(metalness,vFin.y,own);')
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*1.6*own*step(.4,vFin.z)*step(vFin.z,.6);')
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
#if NUM_HEMI_LIGHTS>0
{vec3 vd=normalize(vViewPosition),up=hemisphereLights[0].direction;float h=dot(reflect(-vd,normal),up);
 vec3 sk=mix(hemisphereLights[0].groundColor*.55,hemisphereLights[0].skyColor,smoothstep(-.25,.35,h))+hemisphereLights[0].skyColor*.9*smoothstep(.35,.95,h);
 float gl=1.-roughnessFactor,fr=pow(1.-max(dot(normal,vd),0.),5.);
 reflectedLight.indirectSpecular+=own*sk*mix(vec3(.04+.5*fr)*gl*gl,diffuseColor.rgb*(.5+.5*gl),metalnessFactor);}
#endif`)};return m}
