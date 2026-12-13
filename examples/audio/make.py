"""Generate the curated audio pack. Requires numpy and espeakng-loader. Run at repository root."""
import ctypes as C, numpy as np, wave, json, pathlib, espeakng_loader as en, sys
D=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'generated-audio-pack')
D.mkdir(parents=True,exist_ok=True)
base=pathlib.Path(__file__).resolve().parents[2]
lib=C.CDLL(str(en.get_library_path()))
fs=lib.espeak_Initialize(2,0,str(pathlib.Path(en.get_data_path()).parent).encode(),0)
assert fs==22050
chunks=[]
@C.CFUNCTYPE(C.c_int,C.POINTER(C.c_short),C.c_int,C.c_void_p)
def cb(data,size,ev):
    if size:chunks.append(C.string_at(data,size*2))
    return 0
lib.espeak_SetSynthCallback(cb)
lib.espeak_TextToPhonemes.restype=C.c_char_p
R=16000
def silence(s):return np.zeros(round(s*R))
def peak(y,v=.52):return y*v/max(1e-6,np.max(abs(y)))
def fade(y):
    k=min(180,len(y)//4)
    w=np.linspace(0,1,k)
    y[:k]*=w;y[-k:]*=w[::-1]
    return y
def say(s,voice='cmn',speed=155,pitch=50):
    if lib.espeak_SetVoiceByName(voice.encode())!=0:raise ValueError(voice)
    lib.espeak_SetParameter(1,speed,0);lib.espeak_SetParameter(3,pitch,0)
    chunks.clear()
    st=s.encode('utf8')
    print(s,lib.espeak_TextToPhonemes(C.byref(C.c_char_p(st)),1,0))
    if lib.espeak_Synth(st,len(st)+1,0,1,0,1,0,0):raise ValueError(s)
    raw=np.frombuffer(b''.join(chunks),dtype='<i2').astype(float)
    nz=np.where(abs(raw)>75)[0]
    raw=raw[nz[0]:nz[-1]+1]
    n=np.arange(-48,49)
    fc=7100/fs
    fir=2*fc*np.sinc(2*fc*n)*np.hamming(len(n))
    raw=np.convolve(raw,fir/fir.sum(),'same')
    return fade(peak(np.interp(np.arange(round(len(raw)*R/fs))*fs/R,np.arange(len(raw)),raw)))
def cn2(s):return say(s,'cmn',175,73)
def enus(s):return say(s,'en-us',159,51)
def seq(*clips):
    return np.concatenate([silence(x) if isinstance(x,(int,float)) else x for x in clips])
assets={}
def save(key,zh,en,segs,rate=R,custom=None):
    # segments = start in samples, sound, Chinese label, English label
    total=max(i+len(c) for i,c,*args in segs)
    x=np.zeros(total)
    for i,c,*_ in segs:x[i:i+len(c)]+=c
    if custom is not None:x=custom
    if key != 'reminder' and abs(x).max()>.97:x=peak(x,.94)
    pcm=(x*32767).round().astype('<i2')
    with wave.open(str(D/(key+'.wav')),'wb') as f:
        f.setparams((1,2,rate,0,'NONE','not compressed'));f.writeframes(pcm.tobytes())
    assets[key]=dict(zh=zh,en=en,sr=rate,samples=len(pcm),spans=[[int(i),int(i+len(c)),z,e] for i,c,z,e in segs])
    return x
def single(k,z,e,c,txt,trans):
    return save(k,z,e,[(0,c,txt,trans)])
def series(k,z,e,rows,g=.24):
    segs=[];t=0
    for c,txt,trans in rows:
        segs.append((t,c,txt,trans));t+=len(c)+int(R*g)
    return save(k,z,e,segs)
with wave.open(str(base/'assets/reminder.wav')) as f:r=np.frombuffer(f.readframes(f.getnframes()),'<i2').astype(float)/32767
a=json.loads((base/'assets/audio.json').read_text())
save('reminder','日程提醒','Mandarin reminder',[(0,r[:a['first_end']],'明天上午','Tomorrow morning'),(a['second_start'],r[a['second_start']:a['second_end']],'十点提醒我开会','Remind me about the meeting at ten')],fs,r)
rng=np.random.default_rng(802)
def vowel(f0,secs=.80,formants=(750,1200,2600)):
    t=np.arange(round(R*secs))/R
    pitches=np.interp(t,[0,secs/2,secs],f0) if isinstance(f0,list) else np.full(len(t),f0)
    phase=np.cumsum(pitches)*2*np.pi/R
    x=np.zeros_like(t)
    for k in range(1,27):
        ff=k*pitches
        amp=.16/(k**.8)
        for f,bw in zip(formants,[100,135,170]):amp+=np.exp(-.5*((ff-f)/bw)**2)/k**.44
        x+=amp*np.sin(k*phase)
    return fade(peak(x))
low=vowel(150)
high=vowel(225)
series('pitch','音高与强弱','Pitch and level',[(low*.56,'基准 · 150 赫兹','Reference · 150 Hz'),(high*.56,'升高 · 225 赫兹','Higher · 225 Hz'),(low,'增强 · 150 赫兹','Stronger · 150 Hz')])
single('low','基准音','Reference',low*.56,'合成元音 · 150 赫兹','Synthetic vowel · 150 Hz')
single('high','升高音调','Higher pitch',high*.56,'合成元音 · 225 赫兹','Synthetic vowel · 225 Hz')
single('loud','增大振幅','More amplitude',low,'合成元音 · 150 赫兹','Synthetic vowel · 150 Hz')
clean=say('明天上午十点提醒我开会')
def hum(n):
    t=np.arange(n)/R
    raw=rng.normal(0,1,n)
    return fade(peak(np.convolve(raw,np.ones(12)/12,'same')+.18*np.sin(2*np.pi*172*t)+.1*np.sin(2*np.pi*344*t),.34))
name='明天上午十点提醒我开会。';eng='Remind me about the meeting at ten tomorrow morning.'
single('plain','安静版本','Clean voice',clean,name,eng)
single('fan','模拟风扇声','Added fan noise',clean+hum(len(clean)),name+'〔伴有风扇声〕',eng+' [Fan noise]')
ir=rng.normal(size=10000)*np.exp(-np.arange(10000)/1990)*.022
ir[0]=1;ir[510]+=.42;ir[1190]+=.29
single('room','模拟房间反射','Room reflections',peak(np.convolve(clean,ir),.60),name+'〔有混响〕',eng+' [Reverberation]')
series('wake','电视与指令','TV and command',[(cn2('今天有雨'),'电视 · 今天有雨。','TV · Rain today.'),(say('你好小助手'),'用户 · 你好，小助手。','User · Hello, assistant.'),(cn2('你好小助手'),'电视 · 你好，小助手。','TV · Hello, assistant.')],.35)
series('digits','时刻和编号','Time and code',[(say('十点'),'十点','Ten o’clock'),(say('十号展柜'),'十号展柜','Case ten'),(say('零一零'),'零一零','Zero one zero')])
series('mistake','两个提醒时间','Two reminder times',[(say('明天上午十点开会'),'明天上午十点开会。','Meeting tomorrow at ten.'),(say('明天上午九点开会'),'明天上午九点开会。','Meeting tomorrow at nine.')],.45)
series('tones','四个声调','Four Mandarin tones',[(say(s,'cmn',132),s+' · '+p,p+' · '+m) for s,p,m in [('妈','mā','mother'),('麻','má','hemp'),('马','mǎ','horse'),('骂','mà','scold')]],.27)
series('contour','基频轮廓示意','Pitch contours',[(vowel(f,.57),s,t) for f,s,t in [([222,222,222],'高平','High level'),([150,164,226],'上升','Rising'),([152,105,171],'先降后升','Dipping'),([228,178,113],'下降','Falling')]])
single('one','一秒信号','One second',vowel(180,1),'一秒合成元音','One second of synthesized vowel sound')
A=say('我发初稿','cmn',148,35);B=cn2('我来审')
a1=(A,'甲 · 我发初稿。','A · I’ll send the draft.');b1=(B,'乙 · 我来审。','B · I’ll review it.')
series('meet','依次发言','Taking turns',[a1,b1],.32)
series('four','四段发言','Four clips',[a1,b1,(say('今天发','cmn',148,35),'甲 · 今天发。','A · I’ll send it today.'),(cn2('好的'),'乙 · 好的。','B · OK.')])
save('over','重叠发言','Overlap',[(0,*a1),(len(A)-int(.32*R),*b1)])
single('voicea','只听甲','A alone',*a1);single('voiceb','只听乙','B alone',*b1)
slow=say('十点','cmn',108);fast=say('十点','cmn',198)
single('slow','慢读','Slower',slow,'十点','Ten o’clock');single('fast','快读','Faster',fast,'十点','Ten o’clock')
series('person','一个字与两个字','One vs. two',[(say('人'),'人','rén · person'),(say('人人'),'人人','rén rén · everyone')])
series('vowels','同一基频的元音','Vowels at equal pitch',[(vowel(150,.9),'“啊”近似音','Approximation of ah'),(vowel(150,.9,(300,2250,2900)),'“衣”近似音','Approximation of ee')])
left=say('十点','cmn',130,59);right=say('开会','cmn',175,43)
stress1=seq(left,.08,right*.6)
stress2=seq(say('十点','cmn',175,43)*.6,.08,say('开会','cmn',130,59))
series('stress','两处重音','Two emphases',[(stress1,'十点开会。〔强调时间〕','Meeting at TEN.'),(stress2,'十点开会。〔强调活动〕','MEETING at ten.')],.38)
bank=seq(say('银行'),.05,say('行长'),.21,say('今天到访'))
single('bank','银行行长','Bank president',bank,'银行行长，今天到访。','The bank president is visiting today.')
single('left','导览提示','Direction',say('请往左走'),'请往左走。','Please turn left.')
case=seq(say('三号厅'),.28,enus('B'),.06,say('一二展柜'))
single('code','展柜编号','Case code',case,'三号厅，B 一二展柜。','Hall three, case B one two.')
single('codeen','英语播报','English guide',enus('Hall three. Case B one two.'),'英语 · 三号厅，B 一二展柜。','Hall three. Case B one two.')
mixed=seq(say('到'),.02,enus('B'),.06,say('区看'),.04,enus('AI'),.05,say('展'))
single('mixed','字母与中文','Letters and Mandarin',mixed,'到 B 区看 AI 展。','Go to section B for the AI exhibition.')
series('warn','中文导览','Mandarin guide',[(say('别进三号厅'),'别进三号厅。','Do not enter Hall 3.'),(say('请去二号厅'),'请去二号厅。','Please go to Hall 2.')],.32)
series('warnen','英语导览','English guide',[(enus('Do not enter Hall three.'),'英语 · 别进三号厅。','Do not enter Hall 3.'),(enus('Please go to Hall two.'),'英语 · 请去二号厅。','Please go to Hall 2.')],.32)
t=np.arange(len(case))/R;music=np.zeros(len(case))
for ix,f in enumerate([392,523.25,440,329.63,392,523.25,659.26,587.33,440,392,293.66]):
    local=t-ix*.34
    env=np.where(local>=0,(1-np.exp(-150*np.maximum(0,local)))*np.exp(-4*np.maximum(0,local)),0)
    for m in range(1,7):music+=env*np.sin(2*np.pi*f*m*t)/m**.83
music=fade(peak(music,.43))
for key,z,e,gain in [('music','音乐较强','Louder music',1),('duck','音乐减弱','Softer music',.2)]:
    single(key,z,e,case*.67+music*gain,'三号厅，B 一二展柜。〔配乐〕','Hall three, case B one two. [Music]')
# Series 4–6. All roles and service events are fictional.
def phrase(key,z,e,words,meaning,**opts):
    single(key,z,e,say(words,**opts),words+'。',meaning)
wed=say('周三上午，东门店')
thu=say('不，改周四')
parts=[(wed,'周三上午，东门店。','Wednesday morning, East branch.'),(thu,'不，改周四。','Actually, make it Thursday.')]
series('change','中途改口','Correction',parts,.45)
series('hesitate','长停顿','Long pause',parts,1.25)
phrase('receipt','确认结果','Read-back','周四上午，东门店，对吗','Thursday morning, East branch. Correct?',pitch=64)
phrase('order','改约原话','Booking request','小林改约到周四','Move Lin’s booking to Thursday.')
phrase('term','门店名','Branch name','请转海棠路店','Please put me through to the Haitang Road branch.')
phrase('common','普通词','Ordinary phrase','请问海棠花开了吗','Are the crabapple trees in bloom?')
series('gallery','导览原话','Gallery warning',[(say('三号厅'),'三号厅……','Hall Three…'),(say('先别进'),'先别进。','Do not go in yet.'),(say('请去二号厅'),'请去二号厅。','Please go to Hall Two.')],.24)
series('agent','先确认再改约','Confirmation',[(cn2('您是要改到周四吗'),'客服 · 您是要改到周四吗？','Agent · Do you want Thursday?'),(say('是的'),'顾客 · 是的。','Caller · Yes.')],.29)

line=say('下午两点，会议室见')
n=len(line)
def rms(z):return np.sqrt(np.mean(z**2))
air=hum(n)
air=air*rms(line)/(rms(air)*np.sqrt(10))
assert np.max(np.abs(line+air))<.97
def meeting_clip(key,z,e,sound,suffix='',english=''):
    single(key,z,e,sound,'下午两点，会议室见。'+suffix,'See you in the meeting room at two.'+english)
meeting_clip('closemic','近处','Near',line+air,'〔风扇声〕',' [Fan]')
meeting_clip('faraway','远处','Far',.5*line+air,'〔风扇声〕',' [Fan]')
meeting_clip('dry','单独人声','Voice alone',line)
single('onlyfan','单独底噪','Noise only',air,'〔只有风扇声〕','[Fan only]')
# Echo is a delayed copy of the remote channel. Known delays simplify this example.
far=cn2('大家好')
def delayed(x,ms):
    off=int(R*ms/1000)
    return np.pad(x,(off,max(n-len(x)-off,0)))[:n]
echo=delayed(far,110)*.58
def echo_clip(k,z,e,g):
    save(k,z,e,[(0,line,'近端 · 下午两点，会议室见。','Local · See you in the meeting room at two.'),(1760,far,'回声 · 大家好。','Echo · Hello, everyone.')],R,line+echo*g)
echo_clip('echoin','带回声','With echo',1)
echo_clip('echoleft','减去估计回声','After subtraction',.15)
single('farref','播放参考','Playback reference',far,'远端 · 大家好。','Remote · Hello, everyone.')
# Identical numbers at identical offsets. Apply a crude gate, not a neural model.
a14=say('十四')
a40=say('四十')
numvoice=seq(a14,.45,a40)
wind=hum(len(numvoice))*.52
numin=numvoice+wind
numgate=numin.copy()
for i in range(0,len(numgate),320):
    y=numgate[i:i+320]
    if rms(y)<.085:y*=.16
numgate*=rms(numin)/rms(numgate)
for k,z,e,track in [('numbers','原始数字','Clean numbers',numvoice),('gust','加入风声','Wind added',numin),('gate','简单噪声门','Simple gate',numgate)]:
    save(k,z,e,[(0,a14,'十四。','Fourteen.'),(len(a14)+7200,a40,'四十。','Forty.')],R,track)
chop=line.copy()
for off in [6400,6720,7040,13120,13440,19200]:
    chop[off:off+320]=0
meeting_clip('drop','缺失片段','Missing packets',chop,'〔间断〕',' [Dropouts]')
# A controlled overlap with the same assistant turn.
response=cn2('我再核对一下您的预约日期')
for k,z,e,words,meaning in [('back','简短附和','Backchannel','嗯','Mm-hm.'),('barge','打断纠正','Interruption','等等，改周四','Wait, make it Thursday.')]:
    speech=say(words)
    save(k,z,e,[(0,response*.85,'客服 · 我再核对一下您的预约日期。','Agent · Let me check the date again.'),(12800,speech,'顾客 · '+words+'。','Caller · '+meaning)])
series('fine','两种说法','Two readings',[(say('行吧','cmn',175,68),'行吧。〔较快〕','Fine. [Faster]'),(say('行吧','cmn',105,35),'行吧。〔较慢〕','Fine. [Slower]')],.35)
quiet=.10*line+air
meeting_clip('faint','微弱语音','Faint speech',quiet,'〔伴有风扇声〕',' [Fan]')
# Illustrate coarse time-domain quantization only.
meeting_clip('rounded','粗量化','Coarse quantization',np.round(line*16)/16,'〔粗量化〕',' [Coarsely quantized]')


(D/'catalog.json').write_text(json.dumps(assets,ensure_ascii=False,indent=2)+'\n')
print('audio files',len(assets))

