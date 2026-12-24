"""產生開場動畫的角色配音到 tools/intro_voice/。改完要再執行 mix_intro.py。
在 tools/ 資料夾裡執行。需要 ffmpeg，以及 pip install kokoro-onnx soundfile numpy scipy，
並從 https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 下載
kokoro-v1.0.int8.onnx 和 voices-v1.0.bin 放在 tools/。
"""
import kokoro_onnx,soundfile as sf,subprocess,numpy as np
k=kokoro_onnx.Kokoro('kokoro-v1.0.int8.onnx','voices-v1.0.bin')
L={'d1':('am_fenrir',"Santa isn't real, kiddo. He's a capitalist plot.",1.12,1.0),'m1':('af_sky',"So... no presents?",.92,1.2),'d2':('am_fenrir',"No presents. We're resisting.",1.08,1.0),
'm2':('af_sky',"Please send help. P.S. We have a chimney.",1.0,1.2),'s1':('am_santa',"Capitalist? I give everything away, for free.",1.0,.92),'e1':('am_puck',"Burners!",1.0,1.28),
's2':('am_santa',"Merry Christmas. Launch me.",.98,.92),'s3':('am_santa',"Hold on to your stockings!",1.1,.92),'m3':('af_sky',"Dad? What's that noise?",1.0,1.2),'d3':('am_fenrir',"That's... the free market.",.95,1.0),
't1':('am_michael',"Santa One, you are cleared into the canyon.",1.1,1.0)}
for n,(v,t,s,p) in L.items():
    a,sr=k.create(t,voice=v,speed=s/p,lang='en-us');sf.write('_tmp.wav',a,sr)
    f='silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,asetrate=%d,aresample=44100,'%(sr*p)
    f+='highpass=f=480,lowpass=f=2900,acompressor=threshold=-26dB:ratio=9:makeup=8,asoftclip=type=tanh,' if n in('t1',) else 'highpass=f=80,acompressor=threshold=-20dB:ratio=3:makeup=3,'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','_tmp.wav','-af',f+'loudnorm=I=-17:TP=-2','-ar','44100','-ac','1','intro_voice/%s.wav'%n],check=True)
    x,r=sf.read('intro_voice/%s.wav'%n);print(n,round(len(x)/r,2))
import os;os.remove('_tmp.wav')
