"""產生遊戲語音（F-16 警告與塔台）到 assets/voice/。改完要重新執行 build.py。
在 tools/ 資料夾裡執行。需要 ffmpeg，以及 pip install kokoro-onnx soundfile numpy scipy，
並從 https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 下載
kokoro-v1.0.int8.onnx 和 voices-v1.0.bin 放在 tools/。
"""
import kokoro_onnx,soundfile as sf,subprocess,os
k=kokoro_onnx.Kokoro('kokoro-v1.0.int8.onnx','voices-v1.0.bin')
B='af_kore';M='am_michael'   # B：座艙警告女聲，M：塔台男聲
C={'pullup':(B,'Pull up. Pull up.',1.12),'altitude':(B,'Altitude. Altitude.',1.1),'warning':(B,'Warning. Warning.',1.1),'bingo':(B,'Bingo. Bingo.',1.1),'counter':(B,'Chaff, flare.',1.05),'low':(B,'Low.',1.0),'out':(B,'Out.',1.0),
'r_go':(M,'Santa One, you are cleared into the canyon. Stay low, stay fast.',1.12),'r_hot':(M,'Target in sight. Cleared hot.',1.15),'r_away':(M,'Gift away!',1.1),'r_hit':(M,'Direct hit! Straight through the roof!',1.15),'r_miss':(M,'No joy. Gift is outside the house.',1.15),'r_climb':(M,'Climb, climb! Get out of there!',1.2),'r_home':(M,'Mission complete. Merry Christmas, Santa One.',1.1)}
OUT='../assets/voice/'
for n,(v,t,s) in C.items():
    a,sr=k.create(t,voice=v,speed=s,lang='en-us');sf.write('_tmp.wav',a,sr)
    f='silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
    f+=('highpass=f=260,lowpass=f=5200,acompressor=threshold=-22dB:ratio=5:attack=3:release=60:makeup=5' if v==B else 'highpass=f=480,lowpass=f=2900,acompressor=threshold=-26dB:ratio=9:attack=2:release=50:makeup=9,volume=1.6,asoftclip=type=tanh')+',loudnorm=I=-15:TP=-1.5'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','_tmp.wav','-af',f,'-ar','22050','-ac','1','-b:a','40k',OUT+n+'.mp3'],check=True)
    print(n,round(len(a)/sr,2))
os.remove('_tmp.wav')
