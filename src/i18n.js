/* ================= 介面文字：英文為主，下方或旁邊附副語言 =================
   每一條是 [英文, 繁中, 日文]，要帶數字的寫成函式。新增文字時三種都要寫。
   bi(key)：雙語 HTML。pl(key)：雙語純文字。en(key)：只有英文（給 aria-label 用）。
   HTML 裡用 data-t="key" 填內容、data-a="key" 填 aria-label，由 paintText() 套用。 */
const TXT={
 title:['SANTA STRIKE','聖誕老人低空突防','サンタ低空突破'],
 m0:['Snowridge Canyon','雪嶺峽谷','雪嶺キャニオン'],m1:['Aurora Fjord','極光冰峽','オーロラ氷峡'],m2:['Gingerbread Gorge','薑餅大峽谷','ジンジャー大峡谷'],m3:['Frostfang Survival','霜牙生存戰','霜牙サバイバル'],m4:['Silent Night Run','靜夜潛行','サイレント潜行'],
 b0:['First sortie. Wide floor, gentle turns. Learn to fly low and drop with the CCIP sight.','第一次出擊。谷底寬、彎道緩，先練貼地飛行和 CCIP 投放。','初出撃。谷は広くカーブも緩やか。低空飛行と CCIP 投下を練習しよう。'],
 b1:['Night run over a frozen fjord. No landmarks to judge height, so watch the radar altimeter.','夜間飛越冰封峽灣。沒有地標判斷高度，請盯緊雷達高度表。','凍った峡湾の夜間飛行。目印がないので電波高度計から目を離すな。'],
 b2:['Tightest turns, most snowmen. Past the ridge you get only seconds to aim.','最窄最急，防空雪人最多。翻過山脊只有幾秒能瞄準。','最も狭く急で、対空雪だるまも最多。尾根を越えたら狙えるのは数秒。'],
 b3:['12 houses, any order. Hide behind ridges and outrun missiles after burnout. Gifts refuel and repair you.','12 間房子順序不限。躲在山稜後，飛彈熄火就能甩掉。送達會補給修復。','家は12軒、順番は自由。尾根に隠れ、失速したミサイルは振り切れ。'],
 b4:['A long, narrow canyon at night. Rise above the rim or touch a searchlight and the mission is over.','夜間穿越又長又窄的峽谷。飛得比谷緣高，或被探照燈照到，任務就失敗。','夜の狭い峡谷。崖の上に出るかライトに触れたら任務失敗。'],
 pick:['Choose a mission','選擇任務','ミッション選択'],unflown:['New','未飛','未飛行'],
 go:['LAUNCH','出擊','出撃'],assist:['Assisted','輔助','アシスト'],real:['Realistic','真實','リアル'],control:['Flight controls','操控方式','操縦モード'],
 sens:['Sensitivity','靈敏度','感度'],musOn:['Music on','配樂開','音楽オン'],musOff:['Music off','配樂關','音楽オフ'],film:['Opening','看開場','オープニング'],fin:['Ending','看結局','エンディング'],
 tiltOn:['Tilt on','傾斜開','傾き操作オン'],tiltOff:['Tilt off','傾斜關','傾き操作オフ'],tiltAsk:['Enable tilt','啟用傾斜','傾き操作を有効に'],tiltWait:['Enabling…','啟用中…','有効化中…'],
 hAssist:['Left and right turn the sleigh. Let go to level off. Gifts steer slightly.','左右就是轉彎，放手自動改平，禮物會微微修正。','左右で旋回。離せば自動で水平に戻り、贈り物も少し誘導される。'],
 hReal:['Left and right set the roll rate. Bank holds, gifts are unguided.','左右控制滾轉率，放手維持坡度，禮物沒有導引。','左右はロール率。離しても傾きは維持、誘導なし。'],
 hTouch:['Tilt the phone or use the left stick. Pull back to climb.','傾斜手機或用左側搖桿，往後拉就是爬升。','端末を傾けるか左スティックで操縦。手前に引くと上昇。'],
 kArrows:['Arrows','方向鍵','矢印'],kSpace:['Space','空白','スペース'],
 kSteer:['Steer','操縱（下＝拉起）','操縦（下で上昇）'],kThr:['Throttle','油門','スロットル'],kDrop:['Drop','投禮物','投下'],kFlare:['Flare','誘餌','フレア'],kBoost:['A/B','後燃器','A/B'],kBrake:['Brake','減速板','ブレーキ'],kView:['View','視角','視点'],kPause:['Pause','暫停','一時停止'],
 plan:['Flight plan','航線圖','飛行計画'],chart:['Canyon route with houses, obstacles and the main target','峽谷航線，標出房屋、障礙和主目標','峡谷の航路図'],
 houses:[n=>`Houses ${n}`,'房屋','家'],sams:[n=>`Launchers ${n}`,'防空飛彈','対空ミサイル'],area:['Area','區域','エリア'],parT:['Par time','目標時間','目標タイム'],burn:['Motor burn','飛彈燃燒','燃焼時間'],obstacles:[n=>`Obstacles ${n}`,'障礙','障害物'],target:['Target','主目標','目標'],begin:['Start','起點','出発点'],
 dist:['Distance','航程','距離'],limit:['Time limit','限時','制限時間'],ceil:['Height limit','高度上限','上限高度'],lights:[n=>`Lights ${n}`,'探照燈','サーチライト'],radar:['Radar floor','雷達高度','レーダー高度'],
 lang:['Second language','副語言','第二言語'],enOnly:['EN only'],
 askMode:['How do you want to fly?','選擇操控方式，馬上出發','操縦モードを選んで出発'],
 pAssist:['The sleigh levels itself and gifts steer slightly. Best for a first flight.','放手自動改平，禮物會微微修正。第一次玩選這個。','離せば水平に戻り、贈り物も少し誘導。初めての方に。'],
 pReal:['You control the roll and hold the bank. Gifts are unguided.','自己控制滾轉和坡度，禮物沒有導引。給想挑戰的人。','ロールと傾きを自分で操作。誘導なしの上級者向け。'],
 tagRec:['Recommended','推薦','おすすめ'],tagLast:['Last used','上次使用','前回使用'],
 skip:['Skip to menu','不看開場，直接進選單','オープニングを飛ばす'],loading:['LOADING…','載入中…','読み込み中…'],
 fullOn:['Full screen','全螢幕','全画面'],fullOff:['Exit full screen','離開全螢幕','全画面を終了'],
 scene:['Santa’s sleigh flying low through a canyon'],view:['Change view','切換視角','視点切替'],pause:['Pause','暫停','一時停止'],stick:['Flight stick','飛行搖桿','操縦スティック'],
 flare:['FLARE','星星誘餌','星フレア'],drop:['DROP','投禮物','投下'],thr:['THR','油門','出力'],mil:['MIL','軍用推力','ミリタリー'],ab:['A/B','後燃器','点火'],rGate:['MIL power. Push harder for A/B.','軍用推力。再用力推，跨過卡點進 A/B。','ミリタリー推力。さらに押し込むと A/B。'],throttle:['Throttle','油門','スロットル'],
 setTitle:['Control sensitivity','操控靈敏度','操作感度'],tr:['Tilt: turn','傾斜左右','傾き・左右'],tp:['Tilt: pitch','傾斜俯仰','傾き・上下'],sr:['Stick: turn','搖桿鍵盤左右','スティック・左右'],sp:['Stick: pitch','搖桿鍵盤俯仰','スティック・上下'],
 cr:['Curve: turn','曲線左右','カーブ・左右'],cp:['Curve: pitch','曲線俯仰','カーブ・上下'],crvTip:['Higher %: softer centre','數值越高，中間越柔和','大きいほど中央がゆるやか'],
 tryIt:['Try it: tilt or drag','試試看：傾斜或拖曳','試す：傾ける・ドラッグ'],invOn:['Invert pitch: on','俯仰反轉：開','上下反転：オン'],invOff:['Invert pitch: off','俯仰反轉：關','上下反転：オフ'],reset:['Reset','恢復預設','初期値に戻す'],done:['Done','完成','完了'],
 playPause:['Play or pause','播放或暫停','再生・一時停止'],progress:['Replay position','重播進度','再生位置'],speed:['Playback speed','播放速度','再生速度'],close:['Close','關閉','閉じる'],
 cAuto:['Auto','自動運鏡','自動'],cChase:['Chase','追尾','追尾'],cRoad:['Trackside','路邊','沿道'],cCock:['Cockpit','座艙','操縦席'],
 paused:['Paused','暫停','一時停止'],resume:['Resume','繼續','再開'],next:['Next mission','下一個任務','次のミッション'],final:['Watch the ending','看結局','エンディングを見る'],again:['Fly again','再飛一次','もう一度飛ぶ'],retry:['Retry from checkpoint','從檢查點再飛','チェックポイントから再開'],
 watch:['Replay','看任務重播','リプレイ'],refly:['Restart','重飛任務','最初から'],toHome:['Missions','選任務','ミッション選択'],sndOn:['Sound on','開聲音','音を出す'],sndOff:['Sound off','關聲音','消音'],
 winBull:['Down the chimney, home safe','正中煙囪，全身而退','煙突に命中、無事帰還'],winHit:['Delivered, home safe','禮物送達，全身而退','配達完了、無事帰還'],lose:['The last gift missed the house','最後一份禮物沒進屋','最後の贈り物は家に届かず'],
 winAll:['Every gift delivered','全部送達，成功生還','全軒に配達、無事生還'],sGifts:['Gifts','送達','配達'],sBull:['Chimney shots','正中煙囪','煙突に命中'],sHurt:['Hits taken','中彈','被弾'],sDodge:['Missiles beaten','躲過飛彈','回避したミサイル'],vOut:[(a,b)=>`${a}, outran ${b}`,(a,b)=>`甩掉 ${b} 枚`,(a,b)=>`振り切り ${b}`],
 sTarget:['Main target','主目標','主目標'],sHouses:['Houses','沿途房屋','途中の家'],sTime:['Time','時間','時間'],sStealth:['Stealth','匿蹤','ステルス'],sCrash:['Crashes','墜毀','墜落'],sTotal:['Total','總分','合計'],
 vErr:[m=>`${m} m off`,'誤差','誤差'],vMiss:[m=>`Missed by ${m} m`,'偏離','外れ'],vNone:['No drop','沒有投放','投下なし'],vLeft:[s=>`${s} s left`,'剩餘','残り'],vOver:[s=>`${s} s over`,'超時','超過'],vSeen:[s=>`${s} s seen`,'曝露','露見'],vNew:['New best','新紀錄','新記録'],vBest:[n=>`Best ${n}`,'最佳','最高'],
 xHigh:['Too high. Radar found you','飛太高，被雷達發現','高すぎてレーダーに発見された'],xLit:['Caught in a searchlight','被探照燈照到','サーチライトに捕まった'],sCanyon:['Canyon','穿越峽谷','峡谷突破'],
 xLost:['Left the delivery zone','飛出配送區','配達区域を離脱'],
 xSam:['Hit by a firework missile','被煙火飛彈擊中','花火ミサイルに被弾'],xIce:['Hit the ice','撞上冰面','氷面に衝突'],xGround:['Hit the ground','撞上地形','地面に衝突'],xHouse:['Hit a house','撞上房子','家に衝突'],xObs:['Hit an obstacle','撞上障礙物','障害物に衝突'],
 rGo:['Santa One, you are cleared into the canyon. Stay low, stay fast.','塔台：聖誕一號，准許進入峽谷。飛低、飛快。','管制：サンタ・ワン、峡谷への進入を許可。低く、速く。'],
 rDark:['Radar and searchlights ahead. Stay below the rim, stay out of the light.','塔台：前方有雷達和探照燈。別飛出谷緣，別碰到光。','管制：前方にレーダーとサーチライト。崖より低く、光を避けろ。'],
 rClear:['You are clear of the lights. Climb if you need to. Cleared hot.','塔台：已脫離探照燈，可以拉高了，准許投放。','管制：サーチライトを突破。上昇してよし、投下を許可。'],
 rHome:['Mission complete. Merry Christmas, Santa One.','塔台：任務完成。聖誕快樂，聖誕一號。','管制：任務完了。メリークリスマス、サンタ・ワン。'],
 rHot:['Target in sight. Cleared hot.','塔台：山脊後就是目標，准許投放。先拉起，再俯衝。','管制：尾根の先が目標、投下を許可。上昇してから降下。'],
 rClimb:['Climb, climb! Get out of there!','塔台：快拉起來，離開那裡！','管制：上昇しろ、離脱だ！'],rLate:['Drop point passed. Climb, climb!','塔台：錯過投放點了，拉起脫離！','管制：投下点を通過。上昇して離脱！'],
 rSurv:['Twelve houses, any order. Stay behind the ridges and keep moving.','塔台：十二間房子，順序不限。躲在山稜後面，別停下來。','管制：家は十二軒、順番は自由。尾根に隠れ、動き続けろ。'],
 rOut:['Missile is out of energy. You outran it!','塔台：飛彈沒力了，你甩掉它了！','管制：ミサイル失速、振り切ったぞ！'],
 rWake:[n=>`Another launcher is awake. ${n} active.`,n=>`又一座 SAM 開機，現在共 ${n} 座。`,n=>`対空ミサイルが追加起動。現在 ${n} 基。`],
 rHurtA:['Sleigh damaged. No A/B until you deliver a gift!','雪橇受損，後燃器失效。送達一份禮物就能修好！','ソリ損傷、A/B 使用不能。配達すれば直る！'],
 rGot:[(n,m)=>`Direct hit! ${n}/${m}. Fuel, flares and repairs on board.`,(n,m)=>`送達 ${n}/${m}！燃料、誘餌已補充，雪橇修復。`,(n,m)=>`配達 ${n}/${m}！燃料とフレアを補給、修理完了。`],
 rHurt:['Sleigh damaged. No A/B. Don’t get hit again!','雪橇受損，後燃器失效，別再被打中！','ソリ損傷、A/B 使用不能。次の被弾に注意！'],
 rHit:[(g,m)=>`${g?'Down the chimney':'Direct hit'}! ${m} m off`,(g,m)=>`${g?'正中煙囪':'送進屋內'}！誤差 ${m} 公尺`,(g,m)=>`${g?'煙突に命中':'家に届いた'}！誤差 ${m} m`],
 rMiss:[m=>`No joy. Missed by ${m} m`,m=>`沒進屋，偏了 ${m} 公尺`,m=>`家を外れた。${m} m ずれ`],
 replay:[(g,m)=>`Replay: ${g?'chimney':'hit'}, ${m} m`,(g,m)=>g?'正中煙囪':'送進屋內',(g,m)=>g?'煙突に命中':'命中'],
 rNoGyro:['No tilt signal. Use the left stick.','沒有陀螺儀訊號，先用左側搖桿','傾きを検出できません。左スティックを使用'],
 tNone:['Tilt isn’t available in this window. Open the page in Safari or Chrome on your phone, or use the left stick.','這個視窗拿不到陀螺儀。請用手機的 Safari 或 Chrome 開啟，或先用左側搖桿。','この画面では傾き操作を使えません。Safari か Chrome で開くか、左スティックを使ってください。'],
 tDeny:['No tilt signal. Allow motion access and try again, or use the left stick.','沒有收到陀螺儀訊號。請允許「動作與方向」權限後再按一次，或先用左側搖桿。','傾きを検出できません。「動作と方向」を許可して再度押すか、左スティックを使ってください。'],
 no3d:['This device can’t show 3D graphics.','此裝置無法顯示 3D 畫面。','この端末では 3D を表示できません。'],
 wTitle:['Tilt may not work here','這裡可能無法用傾斜操控','ここでは傾き操作が使えない場合があります'],
 wBody:[a=>`You’re in ${a?`the ${a} browser`:'an app’s built-in browser'}, which usually blocks the motion sensor. To fly by tilting, open the game in your phone’s own browser:`,a=>`你正在用${a?` ${a} `:'某個 App '}的內建瀏覽器，它通常不開放陀螺儀。要傾斜手機來飛，請改用手機的瀏覽器：`,a=>`${a||'アプリ'}の内蔵ブラウザでは、傾きセンサーを使えないことがあります。端末のブラウザで開いてください：`],
 w1:['Tap the ⋯ or ⋮ menu in the corner.','點畫面角落的「⋯」或「⋮」選單。','画面の隅の「⋯」か「⋮」をタップ。'],w2:['Choose “Open in browser”.','選「在瀏覽器開啟」或「以預設瀏覽器開啟」。','「ブラウザで開く」を選択。'],
 w3:[b=>`Not there? Copy this link into ${b}.`,b=>`找不到的話，複製下面的連結，貼到 ${b}。`,b=>`見つからなければ、下のリンクを ${b} に貼り付け。`],
 wCopy:['Copy link','複製連結','リンクをコピー'],wCopied:['Copied','已複製','コピーしました'],wHold:['Press and hold the link','請長按上方連結複製','リンクを長押ししてコピー'],wPlay:['Play with the stick','先用搖桿玩','スティックで遊ぶ']};
// 副語言：玩家選過就用選的；沒選過就看瀏覽器語言，中文用繁中、日文用日文，其他只顯示英文
const LANGS={zh:['繁中',1,'zh-Hant'],ja:['日本語',2,'ja'],off:['EN only',0,'en']};
let lang2=(()=>{try{const s=JSON.parse(localStorage.getItem('sleighStrike1')||'null')?.lang;if(Object.hasOwn(LANGS,s))return s}catch(e){}
 const l=navigator.languages?.length?navigator.languages:[navigator.language||''];return l.map(x=>x.toLowerCase().split('-')[0]).find(x=>x==='en'||x==='zh'||x==='ja')?.replace('en','off')||'off'})();
const textOf=(k,i,a)=>{const v=TXT[k][i];return typeof v==='function'?v(...a):v||''};
const en=(k,...a)=>textOf(k,0,a), sub2=(k,...a)=>lang2==='off'?'':textOf(k,LANGS[lang2][1],a);
const bi=(k,...a)=>{const s=sub2(k,...a);return`<x-b>${en(k,...a)}${s?` <x-s lang="${LANGS[lang2][2]}">${s}</x-s>`:''}</x-b>`};
const pl=(k,...a)=>{const s=sub2(k,...a);return en(k,...a)+(s?'　'+s:'')};
function paintText(){for(const e of document.querySelectorAll('[data-t]'))e.innerHTML=bi(e.dataset.t);for(const e of document.querySelectorAll('[data-a]'))e.setAttribute('aria-label',en(e.dataset.a));
 for(const e of document.querySelectorAll('.lang'))e.innerHTML=Object.entries(LANGS).map(([k,v])=>`<button data-l="${k}" lang="${v[2]}" aria-pressed="${k===lang2}">${v[0]}</button>`).join('')}
paintText();
