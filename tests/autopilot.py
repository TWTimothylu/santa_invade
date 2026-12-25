"""自動駕駛飛完三關，印出時間、墜毀與分數，並各存一張截圖到 tests/out/。
pip install playwright && playwright install chromium，然後在專案根目錄執行 python tests/autopilot.py
正常結果：第 1、2 關不墜毀，總分約 92；第 3 關常在脫離時被飛彈打中一次，總分約 87。
生存關卡的自動駕駛不會躲，通常送到 7–10 間才被打下來；一開始就撞山才是有問題。
護航關卡的自動駕駛大約一半能過關，偶爾被飛彈打下來或護航失敗；「沒人護航」那一行一定要是聖誕老人被擊落。
只跑一部分：python tests/autopilot.py weasel arena（可用 story、arena、sneak、weasel、school），想快一點可以分開同時跑。
"""
import functools,http.server,pathlib,sys,threading
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent;OUT=ROOT/'tests/out';OUT.mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start()
RUN='''(lv)=>{strike.level(lv);const out=[];for(const assist of [true]){strike.save.assist=assist;strike.start();strike.bot=true;let t=0,mr=1e9,mt=9,w={},cr=[],nzm=0,pc=0;const D=[];
while(t<200){strike.step(1/60);t+=1/60;const s=strike.s;if(s.st==='fly'){mr=Math.min(mr,s.ra);nzm=Math.max(nzm,s.nz);if(s.warn)w[s.warn]=(w[s.warn]||0)+1;
 if(s.z<0){const h=strike.houses().find(h=>!h.hit&&h.z<s.z);if(h&&s.z-h.z<1200){const p=strike.predict();if(p&&(p.h===h||Math.hypot(p.x-h.x,p.z-h.z)<16)&&!h.dd){h.dd=1;strike.drop();D.push([Math.round(s.z-h.z),Math.round(s.sp),Math.round(s.ra)])}}}
 if(s.mis&&!window.fl){window.fl=1;setTimeout(()=>0);strike.flare()}if(!s.mis)window.fl=0}
 if(s.st==='crash'&&!w.c){w.c=1;cr.push([s.why,Math.round(-s.z),+s.sp.toFixed(0),+(s.phi).toFixed(1)])}if(s.st==='end'){if(document.getElementById('main').dataset.do==='retry'&&cr.length<8){w.c=0;document.getElementById('main').click();}else break}}
out.push({t:+t.toFixed(1),mr:+mr.toFixed(1),nzm:+nzm.toFixed(1),w,cr,D,sc:(({T2,...r})=>r)(strike.score()),h:strike.houses().map(h=>[h.hit,h.miss&&+h.miss.toFixed(1)]),seen:+strike.s.seen.toFixed(1),z:Math.round(strike.s.z)});for(const h of strike.houses())h.dd=0}return out}'''
# 生存關卡：沿著 TOUR 巡迴，飛彈靠近就放誘餌，印出送達數、中彈和躲過的飛彈
ARENA='''()=>{const s=strike;s.level(3);const out=[];for(let n=0;n<3;n++){s.start(true);s.bot=true;let t=0,nf=0;const dd=new Map();while(t<420&&s.s.st==='fly'){s.step(1/60);t+=1/60;
const p=s.predict(),h=p&&s.houses().find(h=>!h.hit&&!(dd.get(h)>t)&&Math.hypot(p.x-h.x,p.z-h.z)<38);if(h){dd.set(h,t+6);s.drop()}
for(const r of s.rockets)if(r.on&&!r.lure&&r.d<900&&nf<=t){nf=t+1.2;s.flare()}}const c=s.score();out.push({t:Math.round(t),st:s.s.st,why:s.s.why,n:c.n,all:c.all,hits:s.AR.hits,dodge:s.AR.dodge,out:s.AR.out})}return out}'''
# 潛行關卡：自動駕駛照導引菱形飛，每次讓燈的時間錯開一點，應該都能穿過峽谷並投進目標
SNEAK='''()=>{const s=strike;s.level(4);const out=[];for(let n=0;n<3;n++){s.start(true);s.bot=true;let t=0,hi=99,mr=99,dd=0;s.idle(n*1.7);while(t<220&&s.s.st==='fly'){s.step(1/60);t+=1/60;mr=Math.min(mr,s.s.ra);if(-s.P.z<13700)hi=Math.min(hi,s.headroom());
const h=s.houses()[0],p=!dd&&s.P.z-h.z<1200&&s.predict();if(p&&(p.h===h||Math.hypot(p.x-h.x,p.z-h.z)<16)){dd=1;s.drop()}}
for(let i=0;i<200&&s.s.st==='crash';i++)s.step(1/60);const c=s.score();out.push({t:+t.toFixed(1),st:s.s.st,why:s.s.why,z:Math.round(-s.P.z),all:c.all,hi:+hi.toFixed(1),mr:+mr.toFixed(1),msg:document.getElementById('msg').innerText})}return out}'''
# 教學關：用搖桿和按鍵實際操作每一課。bad 填課名就故意做錯，用來確認會重來而不是過關或卡住
SCHOOL='''(bad)=>{const s=strike,SC=s.SC,out=[],D=Math.PI/180;s.halt();s.bot=false;s.level(5);s.start(true);let last=-1,n=0,guard=0;
while(guard++<60*600){const q=s.s;if(q.st==='end'){out.push('end');break}
 if(q.st==='brief'){const k=s.LESSONS[SC.n].k;out.push(k+(SC.bad?':'+SC.bad+(SC.arg.length?'='+SC.arg:''):''));if(k===bad&&SC.bad)break;for(const i in s.key)s.key[i]=false;s.PAD.x=s.PAD.y=0;n=0;
  if(k==='mode'){document.querySelector('#lcmp button').click();continue}s.goLesson()}
 const k=s.LESSONS[SC.n].k,P=s.P,V=s.V,no=k===bad;n+=1/60;let y=0,b=0;const alt=t=>{const vy=Math.max(-22,Math.min(22,(t-P.y)*.5));return Math.max(-1,Math.min(1,(vy-V.y)*.03))},hdg=Math.atan2(V.x,-V.z);
 const bank=t=>s.PAD.x=Math.max(-1,Math.min(1,SC.force===false?(t-q.phi)*1.2:t/1.2)),line=x=>bank(Math.max(-.9,Math.min(.9,(Math.atan2(x-P.x,420)-hdg)*3)));
 const g=s.guide(P.z-400),r=SC.rings[SC.next];
 if(k==='steer'||k==='gates'){if(no)line(g.x);else if(r){const d=Math.max(60,P.z-r.position.z);bank(Math.max(-.9,Math.min(.9,(Math.atan2(r.position.x-P.x,d)-hdg)*5)));y=alt(r.position.y+(d>200?0:0))}else line(g.x)}
 else if(k==='level'){s.PAD.x=no?0:SC.p?0:.8}
 else if(k==='roll'){if(no)s.PAD.x=0;else SC.p===0?s.PAD.x=.7:SC.p===1?s.PAD.x=0:bank(0)}
 else if(k==='power'){line(g.x);y=alt(120);s.key.Shift=!no&&!SC.p;s.key.b=!!SC.p}
 else if(k==='low'){line(g.x);y=alt(no?190:SC.p?42:90)}
 else if(k==='bomb'){const h=s.houses()[0],p=s.predict();line(h.x);y=alt(h.y+95);if(!no&&p&&p.h===h&&!h.dd){h.dd=1;s.drop()}if(no&&P.z-h.z<1300&&!h.dd){h.dd=1;s.drop()}if(q.ra>1&&P.z<h.z-100)h.dd=0}
 else{line(g.x);y=alt(110);const m=s.rockets.find(m=>m.on);if(k==='flare'&&!no&&m&&!m.lure&&m.p.distanceTo(P)<900)s.flare();if(k==='run')s.key.Shift=!no}
 s.PAD.y=y>=0?Math.sqrt(y):-Math.sqrt(-y);s.step(1/60);if(SC.ok&&last!==SC.n){last=SC.n;out.push(' ok '+n.toFixed(1)+'s')}}
for(const i in s.key)s.key[i]=false;s.PAD.x=s.PAD.y=0;return out.join(' ')+(guard>=36000?' 卡住':'')}'''
# 護航關卡：對正在照射的雷達發射反輻射飛彈。alone 是玩家不在場，聖誕老人應該會被擊落
WEASEL='''([runs,alone])=>{const s=strike;s.level(6);const out=[];for(let n=0;n<runs;n++){s.start(true);s.bot=true;let t=0,nf=0,nh=0;while(t<330&&s.s.st==='fly'){if(alone){s.P.set(4100,2500,0);s.V.set(0,0,-150)}s.step(1/60);t+=1/60;const q=s.SW;
if(!alone&&q.tg&&t>nh&&q.ammo&&!s.harms.some(h=>h.on&&h.site===q.tg)){const d=Math.hypot(q.tg.p[0]-s.P.x,q.tg.p[2]-s.P.z);if(d<1400||q.tg.at==='S'&&q.tg.track>2){nh=t+1;s.drop()}}
for(const r of s.rockets)if(!alone&&r.on&&!r.lure&&!r.at&&r.d<900&&nf<=t){nf=t+1.2;s.flare()}}
for(let i=0;i<200&&s.s.st==='crash';i++)s.step(1/60);const c=s.score();out.push({t:Math.round(t),why:s.s.why,n:c.n,all:c.all,santa:s.SA.hp,fired:s.SW.fired,off:s.SW.quiets,kills:s.SW.kills,hits:s.AR.hits})}return out}'''
SHOT="(lv)=>{const S=strike;S.level(lv);S.start();S.bot=true;S.place(-1500);for(let i=0;i<60;i++)S.step(1/60);for(let i=0;i<4;i++)S.draw(1/60)}"
with sync_playwright() as p:
    try:b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    except Exception:b=p.chromium.launch(channel='chrome',args=['--ignore-gpu-blocklist'])   # 沒裝 playwright 的 chromium 就用電腦上的 Chrome
    only=sys.argv[1:];on=lambda k:not only or k in only
    pg=b.new_page(viewport={'width':1100,'height':640});pg.on('pageerror',lambda e:print('錯誤',e.message))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/');pg.evaluate('strike.halt()');pg.click('#sno')
    for lv in range(3) if on('story') else ():
        r=pg.evaluate(RUN,lv)[0];print(f"第 {lv+1} 關  {r['t']} 秒  墜毀 {r['cr']}  分數 {r['sc']['all']}")
        pg.evaluate(SHOT,lv);pg.screenshot(path=str(OUT/f'mission{lv+1}.jpg'),type='jpeg')
    if on('arena'):
        for r in pg.evaluate(ARENA):print('生存關',r)
    if on('sneak'):
        for r in pg.evaluate(SNEAK):print('潛行關',r)
    if on('weasel'):
        for r in pg.evaluate(WEASEL,[10,False]):print('護航關',r)
        print('沒人護航',pg.evaluate(WEASEL,[1,True])[0])
    for k in ['',*'steer level roll gates power low bomb flare run'.split()] if on('school') else ():print('教學關',k or '全部做對',pg.evaluate(SCHOOL,k))
    b.close()
