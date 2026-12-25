"""自動駕駛飛完三關，印出時間、墜毀與分數，並各存一張截圖到 tests/out/。
pip install playwright && playwright install chromium，然後在專案根目錄執行 python tests/autopilot.py
正常結果：第 1、2 關不墜毀，總分約 92；第 3 關常在脫離時被飛彈打中一次，總分約 87。
生存關卡的自動駕駛不會躲，通常送到 7–10 間才被打下來；一開始就撞山才是有問題。
"""
import functools,http.server,pathlib,threading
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
SHOT="(lv)=>{const S=strike;S.level(lv);S.start();S.bot=true;S.place(-1500);for(let i=0;i<60;i++)S.step(1/60);for(let i=0;i<4;i++)S.draw(1/60)}"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1100,'height':640});pg.on('pageerror',lambda e:print('錯誤',e.message))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/');pg.evaluate('strike.halt()');pg.click('#sno')
    for lv in range(3):
        r=pg.evaluate(RUN,lv)[0];print(f"第 {lv+1} 關  {r['t']} 秒  墜毀 {r['cr']}  分數 {r['sc']['all']}")
        pg.evaluate(SHOT,lv);pg.screenshot(path=str(OUT/f'mission{lv+1}.jpg'),type='jpeg')
    for r in pg.evaluate(ARENA):print('生存關',r)
    for r in pg.evaluate(SNEAK):print('潛行關',r)
    b.close()
