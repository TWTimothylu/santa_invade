"""合成開場動畫的配樂與音效，混入 intro_voice/ 的配音，輸出 ../intro.mp3（58.6 秒）。
在 tools/ 資料夾裡執行。需要 ffmpeg，以及 pip install numpy scipy soundfile。
檔案裡的秒數必須和 src/intro.js 的 SHOTS、SUBS 對齊。
"""
import subprocess,os
import numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100;D=58.6;N=int(SR*D);rng=np.random.default_rng(5)
mus=np.zeros((N,2));fx=np.zeros((N,2));vo=np.zeros((N,2))
def put(b,x,t,g=1,pan=0):
    i=int(t*SR);x=x[:max(0,N-i)];b[i:i+len(x),0]+=x*g*(1-max(0,pan));b[i:i+len(x),1]+=x*g*(1+min(0,pan))
def flt(x,k,f):return sosfilt(butter(2,np.array(f)/(SR/2),k,output='sos'),x)
T=lambda d:np.arange(int(SR*d))/SR
def env(n,a,r,p=1):
    e=np.ones(n);a=int(a*SR);r=int(r*SR);e[:a]=np.linspace(0,1,a)
    if r:e[-r:]*=np.linspace(1,0,r)**p
    return e
hz=lambda m:440*2**((m-69)/12)
def saw(f,d,det=0):
    t=T(d);return sum(2*((t*f*(1+k)+rng.random())%1)-1 for k in((-det,0,det) if det else(0,)))/(3 if det else 1)
def noise(d):return rng.standard_normal(int(SR*d))*.3
def boxn(m,d=1.8):t=T(d);f=hz(m);return(np.sin(2*np.pi*f*t)+.35*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*9)+.15*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*18))*np.exp(-t*2.6)
def kick(d=.45,v=1):t=T(d);return v*np.tanh(2.2*np.sin(2*np.pi*(46*t+34*(1-np.exp(-t*26))/8*1.6))*np.exp(-t*7))
def snare():t=T(.4);return flt(noise(.4),'highpass',900)*np.exp(-t*13)*2+np.sin(2*np.pi*190*t)*np.exp(-t*22)*.6
def tom(f):t=T(.8);return np.tanh(1.8*np.sin(2*np.pi*(f*t+f*.5*(1-np.exp(-t*14))/14))*np.exp(-t*4.5))+flt(noise(.8),'lowpass',900)*np.exp(-t*14)*.6
def hat():t=T(.06);return flt(noise(.06),'highpass',7000)*np.exp(-t*60)
def crash(d=2.6):t=T(d);return flt(noise(d),'highpass',3500)*np.exp(-t*1.7)
def gtr(ns,d,drive=7,rel=.05):
    x=sum(saw(hz(n)*(1+rng.uniform(-.002,.002)),d,.003) for n in ns)/len(ns);x=np.tanh(drive*x);return flt(flt(x,'lowpass',3400),'highpass',90)*env(len(x),.006,rel)
def pad(ns,d,cut,a=1.2,r=1.5):
    x=sum(saw(hz(n),d,.005) for n in ns)/len(ns);return flt(x,'lowpass',cut)*env(len(x),a,r)
def bass(m,d):x=saw(hz(m),d)+.6*np.sin(2*np.pi*hz(m-12)*T(d));return flt(np.tanh(1.6*x),'lowpass',700)*env(len(x),.004,.03)
# --- act 1: music box, slow; stops dead at 8.2, comes back thin under the letter
q=.52
def bells(t0,t1,g,oct=0):
    t=t0;k=0
    while t<t1:
        for n,b in((70,0),(69,1),(70,1.5),(67,2)):
            if t+b*q<t1:put(mus,boxn(n+12+oct),t+b*q,g,.25)
        if k%2==0:put(mus,boxn([55,53,51,50][(k//2)%4]+12,3),t,g*.6,-.25)
        t+=3*q;k+=1
bells(.3,7.9,.17)
put(mus,pad([43,50,55,58],4.8,500,1.4,1),12.4,.12);bells(12.7,17.2,.09)
for i in range(9):put(mus,tom(58),12.7+i*.52,.16+.03*i)
put(mus,pad([43,50,58,62],3.6,1600,2.6,.3),16.9,.17)
# --- act 2: dawn. low drone, far-off bell strikes, slow anthem chords (own progression, G minor)
def bellhit(t,g):
    x=T(3.5);f=196;s=sum(a*np.sin(2*np.pi*f*r*x)*np.exp(-x*d) for r,a,d in((1,1,1.1),(2.01,.6,1.6),(2.74,.5,2.2),(4.1,.3,3.4),(5.3,.2,5)));put(mus,s,t,g*.12)
for t,ch in((20,[43,55,62,67]),(23.2,[39,55,58,63]),(26.2,[41,53,60,65]),(28.0,[41,53,57,60]),(31,[43,55,62,70]),(33.05,[39,51,58,67])):
    d={20:3.6,23.2:3.4,26.2:2.1,28.0:3.2,31:2.4,33.05:2.6}[t];put(mus,pad(ch,d,1100 if t<28 else 2000,.25,.7),t,.2)
for t in(20,21.6,23.2,24.8,31,33.05):bellhit(t,1)
t=20.0;b=.4
while t<34.95:
    if not 25.2<t<26.2:put(mus,kick(.5),t,.32);put(mus,bass([43,39,41,41,43,39][min(5,int((t-20)/2.6))]-12+12,.18),t,.16);put(mus,bass([43,39,41,41,43,39][min(5,int((t-20)/2.6))],.14),t+b/2,.13)
    t+=b
for i,tt in enumerate((28,29,30)):put(mus,tom(82-i*12),tt,.75);put(mus,snare(),tt,.4);put(mus,gtr([43,50,55],.5,8,.3),tt,.2)
for i in range(6):put(mus,tom(110-i*9),30.45+i*.09,.35,(-.4+i*.16))
# long guitar notes over the walk
def lead(m,d,g,t,frm=None):
    x=T(d);f=hz(m)*np.ones(len(x));
    if frm:f=hz(frm)*(hz(m)/hz(frm))**np.clip(x/.12,0,1)
    f=f*(1+.007*np.sin(2*np.pi*5.4*x)*np.clip((x-.35)*2,0,1));ph=np.cumsum(f)/SR;s=np.tanh(6*(2*(ph%1)-1+.5*(2*((ph*1.004)%1)-1)));s=flt(flt(s,'lowpass',2800),'highpass',200)*env(len(x),.02,.35);put(mus,s,t,g,.15);put(mus,s,t+.31,g*.32,-.5);put(mus,s,t+.62,g*.15,.5)
lead(67,1.55,.2,31.0,65);lead(70,.45,.19,32.55);lead(74,2.0,.2,33.05,72)
# --- act 3: tension, launch, one second of nothing, release
for i in range(int(6.4/.2)):
    t=35+i*.2;put(mus,bass(43 if i%8<6 else 41,.13),t,.12+.004*i);put(mus,hat(),t,.1+.004*i)
    if i%4==0:put(mus,kick(.4),t,.4)
for i in range(16):put(mus,snare(),39.9+i*.1,.05+.022*i)
def band(t0,t1,lvl=1,m=mus):
    q=60/166;t=t0;bar=0;prog=[43,39,46,41]
    while t<t1-.05:
        r=prog[(bar//1)%4]
        for e in range(8):
            tt=t+e*q/2
            if tt>=t1:break
            put(m,gtr([r,r+7,r+12],q/2*.92 if e%4 else q*.9,9,.03),tt,.15*lvl,-.3);put(m,gtr([r,r+7,r+12],q/2*.92,9,.03),tt+.011,.13*lvl,.35);put(m,bass(r-12+12,q/2*.9),tt,.2*lvl);put(m,hat(),tt,.17*lvl,.3)
            if e in(0,3,5):put(m,kick(),tt,.62*lvl)
            if e in(2,6):put(m,snare(),tt,.5*lvl)
        # the bells motif on top
        for n,bb in((70,0),(69,1),(70,1.5),(67,2),(70,3)):
            if t+bb*q<t1:
                x=saw(hz(n+12),q*.8,.006);put(m,flt(x,'lowpass',5200)*env(len(x),.004,.12),t+bb*q,.1*lvl)
        t+=4*q;bar+=1
put(mus,crash(),41.5,.5);band(41.5,44.0);
put(mus,crash(3),45.0,.6);put(mus,kick(.9),45.0,1);band(45.0,48.0);lead(74,1.4,.16,45.02,70);lead(77,.7,.15,46.45);lead(79,.85,.16,47.15,77)
ins=np.zeros((N,2));band(48.0,53.0,.8,ins)
for c in(0,1):ins[:,c]=flt(ins[:,c],'lowpass',330)
mus+=ins*1.0
put(mus,crash(3),53.0,.45);band(53.0,57.85,.8);lead(74,1.3,.13,53.02,72);lead(70,.7,.12,54.4);lead(67,2.6,.13,55.2,65)
for n in(1,):put(mus,gtr([43,50,55],.7,9,.5),57.85,.3);put(mus,kick(.8),57.85,.9);put(mus,crash(.7),57.85,.4)
# hard silence for the drop off the bow
i0,i1=int(44.02*SR),int(45.0*SR);mus[i0:i1]*=np.linspace(1,0,i1-i0)[:,None]**24
# --- effects
def wind(t0,t1,lo,hi,g):
    d=t1-t0;x=flt(noise(d),'bandpass',[lo,hi]);x*=.6+.4*np.sin(2*np.pi*.31*T(d)[:len(x)]+1);put(fx,x*env(len(x),.5,.4),t0,g)
wind(0,3.2,180,900,.8);wind(17,20.2,300,2500,.7)
def fire(t0,t1,g):
    d=t1-t0;x=flt(noise(d),'lowpass',240)*.6
    for _ in range(int(d*13)):
        i=rng.integers(0,len(x)-400);x[i:i+300]+=rng.standard_normal(300)*np.exp(-np.arange(300)/45)*rng.uniform(.1,.5)
    put(fx,x*env(len(x),.05,.05),t0,g)
fire(3,12.5,.3);fire(12.5,17,.16)
for t in(4.95,6.75):put(fx,tom(150)[:9000],t,.35)          # hand on the board
x=T(.5);put(fx,np.sin(2*np.pi*(180*x+260*x*x))*np.exp(-x*12),3.35,.25)
for i in range(22):                                           # pencil
    d=rng.uniform(.06,.13);put(fx,flt(noise(d),'bandpass',[2200,6000])*env(int(SR*d),.02,.03),12.8+i*.18+rng.uniform(0,.04),.42,.2)
d=2.9;x=T(d);w=flt(noise(d),'bandpass',[500,3800])*np.linspace(.1,1,len(x))**2;put(fx,w*env(len(x),.2,.12),17.05,.9);put(fx,np.sin(2*np.pi*(260*x+190*x*x))*env(len(x),.4,.2)*np.linspace(.2,1,len(x)),17.05,.07)
for i in range(9):put(fx,boxn(86+[0,3,7,10,12,15,19,22,24][i],1),17.2+i*.27,.05,rng.uniform(-.6,.6))
wind(20,35,90,520,.65);
for t in(20.3,22.0,24,27):d=2.2;x=flt(noise(d),'lowpass',900);put(fx,x*np.sin(np.pi*np.linspace(0,1,len(x)))**2,t,.45,rng.uniform(-.5,.5))
for t in(23.25,27.3):d=.35;put(fx,flt(noise(d),'highpass',2600)*env(int(SR*d),.03,.2)*(1+np.sin(2*np.pi*31*T(d))),t,.4)
for i in range(6):t=31.15+i*.65;put(fx,tom(62)[:14000]*env(14000,.001,.1),t,.45);put(fx,flt(noise(.09),'highpass',3000)*env(int(.09*SR),.002,.07),t+.01,.25)
for t in(28,29,30):put(fx,flt(noise(.18),'highpass',3800)*env(int(.18*SR),.002,.15),t,.5)
# turbine: rising whine, then the burner
d=6.5;x=T(d);f=300+900*np.clip(x/2.0,0,1)**1.6+260*np.clip((x-4)/2.5,0,1);ph=2*np.pi*np.cumsum(f)/SR;put(fx,(np.sin(ph)+.5*np.sin(2.02*ph)+.3*np.sin(3.01*ph))*env(len(x),.6,.02)*np.linspace(.25,1,len(x)),35,.045)
def roar(t0,t1,g,a=.05,r=.3):
    d=t1-t0;x=flt(noise(d),'lowpass',420)*2.4+flt(noise(d),'bandpass',[420,2600])*.7;x=np.tanh(x*1.5)*(1+.25*np.sin(2*np.pi*27*T(d)[:len(x)]));put(fx,x*env(len(x),a,r),t0,g,-.1)
roar(36.1,37.2,.42,.08,.2);roar(37.0,41.5,.26,.2,.02);roar(41.5,44.02,.62,.01,.02)
x=T(.9);put(fx,np.tanh(4*np.sin(2*np.pi*(38*x+30*(1-np.exp(-x*9))/9*4)))*np.exp(-x*4),41.5,.8);put(fx,flt(noise(1.6),'highpass',1800)*np.exp(-T(1.6)*2.4),41.5,.6)
put(fx,flt(noise(.9),'bandpass',[250,900])*np.sin(np.pi*np.linspace(0,1,int(.9*SR)))**2,44.08,.35)          # only air
roar(45.0,48.0,.75,.01,.25);
d=1.6;x=T(d);put(fx,flt(noise(d),'bandpass',[700,5000])*np.exp(-((x-.55)/.28)**2),45.2,1.1)
y=flt(noise(4.4),'lowpass',150)*4;put(fx,np.tanh(y)*env(len(y),.6,2.2),48,.5)
for i in range(34):put(fx,boxn(100+rng.integers(0,4),.12),48.5+i*.075+rng.uniform(0,.02),.055*np.sin(np.pi*i/34)+.01,.4)
for i in range(3):
    x=T(.09);put(fx,np.sign(np.sin(2*np.pi*(900+i*300)*x))*env(len(x),.004,.02),55.35+i*.16,.07)
x=T(.35);put(fx,np.sign(np.sin(2*np.pi*1800*x))*env(len(x),.004,.05),55.9,.05)
# --- voices
V=dict(d1=3.7,m1=8.5,d2=10.25,m2=12.95,s1=23.75,e1=35.35,s2=39.15,s3=45.95,m3=48.55,d3=50.95,t1=53.5)
duck=np.ones(N)
for n,t in V.items():
    x,_=sf.read('intro_voice/%s.wav'%n);put(vo,x,t,1.0 if n!='s3' else 1.25);i=int(t*SR);duck[max(0,i-3000):i+len(x)+4000]=.5;print(n,t,'to',round(t+len(x)/SR,2))
duck=np.convolve(duck,np.ones(3500)/3500,'same')
# room
ir=rng.standard_normal(int(1.7*SR))*np.exp(-T(1.7)*4.2);ir=flt(ir,'lowpass',4200);ir/=np.sqrt((ir**2).sum())
wet=np.stack([fftconvolve(mus[:,c],np.roll(ir,c*211))[:N] for c in(0,1)],1);wet[i0+9000:i1]*=.15
m=(mus+wet*.2)*duck[:,None]*.62+fx*(.55+.45*duck[:,None])*.55+vo*.95
m=np.tanh(m*1.12);m*=.93/np.abs(m).max();e=int(.25*SR);m[-e:]*=np.linspace(1,0,e)[:,None]
sf.write('intro.wav',m,SR)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','intro.wav','-b:a','112k','../intro.mp3'],check=True);os.remove('intro.wav')
