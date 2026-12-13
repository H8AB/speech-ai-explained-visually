"""Optional source for the demo audio. Writes to generated-audio/ in the current directory."""
from ctypes import *
import espeakng_loader as en
import numpy as np, wave, pathlib, json
e=CDLL(str(en.get_library_path()))
sr=e.espeak_Initialize(2,0,str(pathlib.Path(en.get_data_path()).parent).encode(),0)
print(sr,e.espeak_SetVoiceByName(b'cmn'))
chunks=[]
@CFUNCTYPE(c_int,POINTER(c_short),c_int,c_void_p)
def cb(data,size,ev):
 if size:chunks.append(string_at(data,size*2))
 return 0
e.espeak_SetSynthCallback(cb)
e.espeak_SetParameter(1,155,0)
e.espeak_TextToPhonemes.restype=c_char_p
def speak(s):
 chunks.clear()
 st=s.encode('utf8')
 print(e.espeak_TextToPhonemes(byref(c_char_p(st)),1,0))
 assert e.espeak_Synth(st,len(st)+1,0,1,0,1,0,0)==0
 raw=np.frombuffer(b''.join(chunks),dtype='<i2')
 nz=np.where(abs(raw)>90)[0]
 return raw[nz[0]:nz[-1]+1]
a=speak("明天上午")
b=speak("十点提醒我开会")
print(len(a)/sr,len(b)/sr)
audio=np.concatenate((a,np.zeros(int(sr*0.6)),b,np.zeros(int(sr*1.15)))).astype('<i2')
path=pathlib.Path('generated-audio')
path.mkdir(exist_ok=True)
with wave.open(str(path/'reminder.wav'),'wb') as f:
 f.setparams((1,2,sr,0,'NONE','not compressed'))
 f.writeframes(audio.tobytes())
(path/'audio.json').write_text(json.dumps({'sample_rate':sr,'first_end':len(a),'second_start':len(a)+int(sr*.6),'second_end':len(a)+int(sr*.6)+len(b),'frames':len(audio)},indent=2)+'\n')
