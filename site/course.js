'use strict';
const $=q=>document.getElementById(q), all=q=>[...document.querySelectorAll(q)];
const zh=document.documentElement.lang.startsWith('zh'), t=(a,b)=>zh?a:b;
const ch=zh?'zh':'en', str=(a)=>String(a).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
all('[data-due]').filter(e=>today>=e.dataset.due).forEach(e=>{e.textContent+=t(' · 待复核',' · Review due');e.classList.add('late')});
if($('library')){
 let filter=0;
 function refresh(){
  const q=$('query').value.trim().toLowerCase();
  let count=0;
  all('[data-s]').forEach(s=>{
   let n=0;
   s.querySelectorAll('.card').forEach(a=>{
    a.hidden=(filter!==0&&Number(s.dataset.s)!==filter)||!a.dataset.words.toLowerCase().includes(q);
    if(!a.hidden)n++;
   });
   s.hidden=!n;count+=n;
  });
  $('message').textContent=q?(count?t('找到 '+count+' 课',count+' lessons found'):t('没有匹配的课程，请换个关键词或选择全部。','No match. Try a different term or series.')):'';
  all('.filter').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.filter===filter)));
  $('switch').href='../'+(zh?'en':'zh')+'/index.html?series='+filter+'&q='+encodeURIComponent($('query').value)+'#library';
 }
 all('.filter').forEach(b=>b.onclick=()=>{filter=+b.dataset.filter;refresh()});
 $('query').oninput=refresh;
 const params=new URLSearchParams(location.search);
 if(params.has('series')){filter=[0,1,2,3].includes(+params.get('series'))?+params.get('series'):0;$('query').value=params.get('q')||'';refresh()}
}
if($('data')) startReader();
function startReader(){
 const d=JSON.parse($('data').textContent), a=$('player'), lab=$('lab');
 const opts=new URLSearchParams(location.search);
 let index=Math.min(d.items.length-1,Math.max(0,parseInt(opts.get('clip'))||0)), c, raf=0;
 let timer=400;
 const l=zh?2:3,fmt=n=>n.toFixed(3),time=n=>fmt(n)+' s', ms=n=>n+t(' 毫秒',' ms');
 const sum=x=>x.join(''),head=s=>'<h3>'+s+'</h3>',p=x=>'<p>'+x+'</p>',note=x=>'<p class="small">'+x+'</p>';
 const grid=arr=>'<div class="measures">'+sum(arr.map(([x,y])=>'<div class="measure"><b>'+x+'</b>'+y+'</div>'))+'</div>';
 const rows=arr=>sum(arr.map(([x,y])=>'<div class="labrow"><b>'+x+'</b><span>'+y+'</span></div>'));
 const short=(z,e)=>t(z,e);
 function choose(title,labels,display,def=0){
  lab.innerHTML=head(title)+'<div class="choices">'+sum(labels.map((s,i)=>'<button type="button" class="mini" data-case="'+i+'">'+s+'</button>'))+'</div><div id="readout" aria-live="polite"></div>';
  function select(num){
   all('[data-case]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.case===num)));
   $('readout').innerHTML=display(num);
  }
  all('[data-case]').forEach(b=>b.onclick=()=>select(+b.dataset.case));select(def);
 }
 function slide(title,beg,end,step,initial,label,display){
  lab.innerHTML='<label for="slider" class="labrow"><b>'+title+'</b><output for="slider" id="amount"></output></label><input id="slider" type="range" min="'+beg+'" max="'+end+'" step="'+step+'" value="'+initial+'"><div id="readout" aria-live="polite"></div>';
  function sync(){let n=+$('slider').value;$('amount').textContent=label(n);$('slider').setAttribute('aria-valuetext',label(n));$('readout').innerHTML=display(n)}
  $('slider').oninput=sync;sync();
 }
 function wave(){
  const pt=s=>s*960/c.samples;
  let gaps='',marks='';
  if(d.lab==='pause'){
    const stop=c.spans[0][1],next=c.spans[1][0],last=c.spans[1][1],wait=timer*c.sr/1000;
    gaps='<rect x="'+pt(stop)+'" width="'+pt(next-stop)+'" y="0" height="124" fill="#fcd5a2" opacity=".17"/>';
    for(const x of [timer<600?stop+wait:null,last+wait])if(x!==null)marks+='<path stroke="#ffc181" d="M'+pt(x)+' 0v124" stroke-width="4"/>';
  }
  let path=sum(c.peaks.map((v,i)=>'M'+(4*i+2)+' '+(62-v*.061)+'v'+(v*.122)));
  $('wave').innerHTML=gaps+'<path d="M0 62H960" stroke="#b3e1d8" stroke-width="1.3"/><path stroke-width="3.1" stroke-linecap="round" d="'+path+'" stroke="#9de0c5"/>'+marks;
  let tracks='';
  if(['over','meet','four'].includes(c.id)){
   for(let j=0;j<2;j++)tracks+='<div class="rail">'+sum(c.spans.map(([a,b],i)=>i%2===j?'<span style="left:'+a/c.samples*100+'%;width:'+(b-a)/c.samples*100+'%">'+t(['甲','乙'][j],['A','B'][j])+'</span>':''))+'</div>';
  }
  $('tracks').innerHTML=tracks;
 }
 function update(){
  const v=a.currentTime*c.sr;
  $('needle').style.left=Math.min(100,v*100/c.samples)+'%';
  const current=c.spans.filter(([start,end])=>start<=v&&v<end);
  let label=current.map(s=>s[l]).join('　+　');
  if(!v||a.ended)label=c.spans.map(s=>s[l]).join('　/　');
  if(!label)label=t('停顿','Pause');
  if(d.lab==='pause'&&v>0&&!a.ended){
   const gapStart=c.spans[0][1],second=c.spans[1][0],last=c.spans[1][1];
   if(v>=gapStart&&v<second)label=(v-gapStart)*1000/c.sr>=timer?t('前半句已经提交','First segment sent'):t('句中停顿 · 继续等待','Pause · still listening');
   if(v>=last)label=(v-last)*1000/c.sr>=timer?t('提交完成','Submission complete'):t('句尾等待','Waiting at the end');
  }
  if($('now').textContent!==label)$('now').textContent=label;
  all('.cue').forEach((btn,i)=>btn.classList.toggle('selected',v>0&&current.includes(c.spans[i])));
 }
 function tick(){update();if(!a.paused)raf=requestAnimationFrame(tick)}
 function open(idx){
  index=idx;c=d.items[idx];a.pause();cancelAnimationFrame(raf);
  const stem='../../../audio/'+c.id;
  a.src=stem+'.wav';a.playbackRate=1;$('slow').textContent=t('慢放 · 0.75×','Slow · 0.75×');
  $('wav').href=a.src;$('vtt').href=stem+'.'+ch+'.vtt';
  all('[data-choice]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.choice===idx)));
  $('transcript').innerHTML='<details id="cues"><summary>'+t('时间标注与文字稿','Timed transcript')+' · '+time(c.samples/c.sr)+'</summary>'+sum(c.spans.map((s,i)=>'<button class="cue" data-cue="'+i+'"><b>'+fmt(s[0]/c.sr)+' – '+fmt(s[1]/c.sr)+' s</b> '+str(s[l])+'</button>'))+'</details>';
  all('.cue').forEach(btn=>btn.onclick=()=>{a.currentTime=c.spans[+btn.dataset.cue][0]/c.sr;a.play().catch(()=>{})});
  wave();update();demonstrate();
 }
 a.onplay=()=>{cancelAnimationFrame(raf);tick()};
 a.onpause=a.onended=a.onseeked=a.ontimeupdate=update;
 $('slow').onclick=()=>{a.playbackRate=a.playbackRate===1?.75:1;$('slow').textContent=a.playbackRate===1?t('慢放 · 0.75×','Slow · 0.75×'):t('恢复 · 1×','Normal · 1×')};
 all('[data-choice]').forEach(b=>b.onclick=()=>{let playing=!a.paused;open(+b.dataset.choice);if(playing)a.play().catch(()=>{})});
 const viewer=$('viewer'),fit=$('fit');
 $('zoom').onclick=$('bigger').onclick=()=>{viewer.querySelector('.scroll').classList.remove('actual');fit.textContent=t('原始尺寸','Original size');viewer.showModal()};
 $('close').onclick=()=>viewer.close();
 fit.onclick=()=>{fit.textContent=viewer.querySelector('.scroll').classList.toggle('actual')?t('适合窗口','Fit to window'):t('原始尺寸','Original size')};
 viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
 function linkLanguage(){
  const expanded=all('details[open]').map(x=>x.id);
  const to=new URL($('switch').href);
  to.searchParams.set('clip',index);to.searchParams.set('s',a.currentTime.toFixed(3));
  to.searchParams.set('show',expanded.join(','));to.searchParams.set('wait',timer);
  const inView=all('details[open]').find(e=>e.getBoundingClientRect().top<window.innerHeight*.7&&e.getBoundingClientRect().bottom>=0);
  to.hash=inView?inView.id:($('listen').getBoundingClientRect().top<50?'listen':'main');$('switch').href=to.href;
 }
 $('switch').onclick=linkLanguage;
 function demonstrate(){
 const {lab:mode,index:num}=d;
 if(mode==='pause'){
  slide(t('连续静音多久才提交','Wait for silence'),200,1000,50,timer,ms,v=>{
   timer=v;wave();update();const split=v<600;
   return grid([[split?2:1,t('提交次数','Segments')],[time((split?c.spans[0][1]:c.spans[1][1])/c.sr+v/1000),t('第一次提交','First submission')],[time(c.spans[1][1]/c.sr+v/1000),t('最后一次提交','Last submission')]])+p(split?t('系统先提交前半句。再过 '+(600-v)+' 毫秒，说话人才接着说。','The first part goes through '+(600-v)+' ms before speech resumes.'):t('两段话一起提交。若同时到达，本例优先处理人声。','One complete turn. A tie favors incoming speech in this example.'))+note(t('橙线是提交时刻。按标注模拟，只比较句中的 600 毫秒和句尾等待。','Orange lines mark submissions. Only the annotated 600 ms gap and final wait are simulated.'));
  });
 }else if(mode==='spectra'){
  const sp=d.spectra[c.id],src=atob(sp.values);
  lab.innerHTML=head(t('这段声音的声谱图','Spectrogram of this clip'))+'<canvas id="spec" aria-label="'+t('由当前录音计算，深色表示能量较强','Darker bands indicate greater relative power')+'"></canvas><div class="legend"><span>0 s</span><span>'+t('从下到上 0–4 kHz','Bottom to top · 0–4 kHz')+'</span><span>'+time(c.samples/c.sr)+'</span></div>'+note(t('窗长 25 毫秒，帧移 10 毫秒。每列是一帧，深色代表较强的能量。','25 ms Hann window, 10 ms hop. Darker ink means more power. One column per frame.')+' '+sp.cols+t(' 帧。',' frames.'));
  const can=$('spec');can.width=sp.cols;can.height=sp.rows;
  const ctx=can.getContext('2d'),img=ctx.createImageData(sp.cols,sp.rows);
  for(let i=0;i<src.length;i++){let v=src.charCodeAt(i)/255;img.data.set([249-v*244,246-v*178,237-v*173,255],i*4)}
  ctx.putImageData(img,0,0);
 }else if(mode==='storage'){
  choose(t('未压缩音频 · 16 位','Uncompressed · 16 bit'),[t('单声道','Mono'),t('双声道','Stereo')],i=>{
   let n=i+1;return grid([['16 kHz',t('每声道','Per channel')],[(32000*n).toLocaleString('en-US')+' B',t('每秒','One second')],[(320000*n).toLocaleString('en-US')+' B',t('十秒','Ten seconds')]])+note(t('这里只改计算条件，示例音频仍是单声道。','Only the calculation changes. The clip remains mono.'))});
 }else if(mode==='frames'){
  slide(t('帧移 · 每帧长 25 毫秒','Hop · 25 ms window'),5,25,5,10,ms,v=>{
   const n=Math.floor((c.samples-400)/(v*16))+1;const last=(n-1)*v;
   return grid([[n,t('完整帧','Full frames')],[400-v*16,t('重叠样本','Overlap samples')],[last+' ms',t('末帧起点','Last start')]])+p('⌊('+c.samples+' − 400) ÷ '+v*16+'⌋ + 1 = '+n)+note(t('向下取整后加上第一帧。从零开始，不补零。','Round down and include the first frame. No padding.'))});
 }else if(mode==='meeting'){
  if(c.spans.length<2){lab.innerHTML=p(t('这是混合前保留的独立声轨，可以和重叠版对照。','This source track was kept before mixing. Compare with the overlap.'));return}
  const gap=(c.spans[1][0]-c.spans[0][1])/c.sr;
  lab.innerHTML=head(t('两条声轨的交界','Where the two turns meet'))+grid([[time(c.spans[0][1]/c.sr),t('甲结束','A ends')],[time(c.spans[1][0]/c.sr),t('乙开始','B starts')],[Math.abs(gap*1000)+' ms',gap<0?t('重叠','Overlap'):t('空隙','Gap')]])+note(t('两种混音用同一对原始片段，只改变乙开始的时刻。','Both mixes use the same two clips. Only B’s start changes.'));
 }else if(mode==='cer'){
  choose(t('同一句话，三种错误','One sentence, three errors'),[t('替换','Replace'),t('删除','Delete'),t('插入','Insert')],i=>{
   const ref=i===2?'明天上午十·点开会':'明天上午十点开会',hyp=['明天上午九点开会','明天上午·点开会','明天上午十一点开会'][i];
   return sum([ref,hyp].map(x=>'<div class="tray">'+sum([...x].map((s,j)=>'<span class="'+(ref[j]!==hyp[j]?'diff':'')+'">'+s+'</span>'))+'</div>'))+p('1 ÷ 8 = 12.5%')+note(t('上排为原文，下排为模拟转写。圆点只用于对齐。','Reference above, simulated output below. Dots mark alignment gaps.'))});
 }else if(mode==='ctc'){
  choose(t('按顺序处理标签','Collapse the labels in order'),[t('相邻重复','Neighbors'),t('中间有空白','Blank between')],i=>{
   const seq=i?['人','∅','人']:['人','人'],merged=seq.filter((x,j)=>x!==seq[j-1]);
   return rows([[t('输入','Input'),seq.join('　')],[t('合并重复','Merge repeats'),merged.join('　')],[t('移除空白','Drop blanks'),merged.filter(x=>x!=='∅').join('')]])+note(t('∅ 是模型的空白标签。这里没有运行识别模型。','∅ represents a CTC blank. These are illustrative paths.'))});
 }else if(mode==='cluster'){
  slide(t('连线的距离门槛','Distance cutoff'),.5,6,.25,1.5,v=>v.toFixed(2),v=>{
   const pts=[[1,1],[6,5],[2,1],[6,6]];let paths='';
   const x=p=>24+40*p[0],y=p=>167-23*p[1];
   pts.forEach((p,i)=>pts.slice(i+1).forEach(q=>{if(Math.hypot(q[0]-p[0],q[1]-p[1])<=v)paths+='<line x1="'+x(p)+'" y1="'+y(p)+'" x2="'+x(q)+'" y2="'+y(q)+'" stroke="#5c9183" stroke-width="3"/>'}));
   return '<svg viewBox="0 0 335 180" style="display:block;width:100%" aria-hidden="true">'+paths+sum(pts.map((p,i)=>'<circle cx="'+x(p)+'" cy="'+y(p)+'" r="10" fill="#07594e"/><text x="'+x(p)+'" y="'+(y(p)+4)+'" fill="white" font-size="12" text-anchor="middle">'+(i+1)+'</text>'))+'</svg>'+p(v<1?t('四个独立片段','Four isolated clips'):v<Math.sqrt(32)?t('两组　1 和 3，2 和 4','Two groups · 1 with 3, 2 with 4'):t('跨组连线让四段合为一组','One bridge joins all four clips'))+note(t('教学坐标，按欧氏距离连接。','Illustrative coordinates with Euclidean distances.'))});
 }else if(mode==='receipt'){
  choose(t('模拟日程记录','Simulated calendar check'),[t('听错时间','Wrong time'),t('没有权限','No access'),t('成功写入','Saved')],i=>rows([[t('用户要求','Request'),'12/13 · 10:00'],[t('日程草稿','Draft'),i?'12/13 · 10:00':'12/13 · 09:00'],[t('查回记录','Stored entry'),['R17 · 09:00',t('无','None'),'R17 · 10:00'][i]]])+p([t('记录存在，早了一小时。','Saved one hour too early.'),t('时间对了，提醒仍未保存。','Correct time. No saved reminder.'),t('日期、内容和时间相符。','Date, task and time match.')][i]),num===1?2:0);
 }else secondary(mode);
 }

 function secondary(mode){
  const yes=t('是','Yes'),no=t('否','No');
  if(mode==='align'){
   const onset=q=>q.spans[1][0]/q.sr;
   const delta=Math.round(1000*Math.abs(onset(d.items[0])-onset(d.items[1])));
   lab.innerHTML=head(t('字幕切换时刻','When the direction starts'))+grid(d.items.map(q=>[time(q.spans[1][0]/q.sr),q[ch]]))+note(t('第二段的起点相差约 '+delta+' 毫秒。字幕要对准正在播放的语言。','The onsets differ by about '+delta+' ms. Follow the active soundtrack.'));
  }else if(mode==='code'){
   slide(t('画面停留时间','Shot duration'),2,3.5,.1,2.5,v=>v.toFixed(1)+' s',v=>rows(d.items.map(q=>{const left=v-q.samples/q.sr;return [q[ch],(left<0?t('截去 ','Cuts '):t('剩余 ','Spare '))+time(Math.abs(left))]})));
  }else if(mode==='endpoint'){
   slide(t('模拟序列 · 第几帧','Illustrative sequence · frame'),1,9,1,4,String,i=>'<div class="tray">'+sum(Array.from({length:9},(_,n)=>'<span class="'+(n===i-1?'diff':'')+'">'+(n===3?t('声','S'):'·')+'</span>'))+'</div>'+p(t('连续安静 ','Consecutive quiet time · ')+ms(i<4?i*20:(i-4)*20))+
   note(t('每格 20 毫秒。第 4 格人声清零计时，第 9 格达到 100 毫秒。','Each frame lasts 20 ms. Speech on frame 4 resets the count. Frame 9 reaches 100 ms.')));
  }else if(mode==='fields'){
   choose(t('日程草稿','Calendar draft'),[t('听到前半句','First part'),t('听完整句','Full turn'),t('用户改口','Correction')],i=>rows([[t('日期','Date'),t('12 月 13 日','Dec 13')],[t('时刻','Time'),[t('上午 · 待确认','Morning · pending'),'10:00','11:00'][i]],[t('内容','Task'),i?t('开会','Meeting'):t('待确认','Pending')]])+note(t('假设 12 月 12 日在上海发出请求。','Assume a request on Dec 12 in Shanghai.')));
  }else if(mode==='caption'){
   choose(t('同一段字幕的三个版本','Three revisions of one segment'),[t('开始','Start'),t('暂定','Interim'),t('定稿','Final')],i=>p(['明天上午','明天上午时点','明天上午十点提醒我开会'][i])+note([t('只确定了大致日期。','Only a day and broad period.'),t('同音词选错了。','An ambiguous spelling.'),t('定稿替换暂定文字。','The final version replaces the previous text.')][i]));
  }else if(mode==='vector'){
   choose(t('按任务选分组','Grouping by task'),[t('比较词语','Words'),t('比较发言人','Speakers')],i=>rows(i?[[t('甲','A'),t('开会 · 散会','meet · adjourn')],[t('乙','B'),t('开会','meet')]]:[[t('开会','meet'),t('甲 · 乙','A · B')],[t('散会','adjourn'),t('甲','A')]])+note(t('这里是独立的三句示例，展示任务如何改变分组。','A separate three-utterance example isolates the effect of the task.')));
  }else if(mode==='data'){
   choose(t('每 100 条录音的构成','Mix per 100 recordings'),[t('训练时','Training'),t('使用时','In use')],i=>grid([[i?20:90,t('安静朗读','Studio readings')],[i?80:10,t('远程会议','Remote meetings')]])+note(t('教学假设。分场景核对错误比只看总体成绩更有用。','Hypothetical counts. Compare errors by setting too.')));
  }else if(mode==='wake'){
   choose(t('逐段核对','Inspect the three clips'),[t('电视对白','TV'),t('用户呼叫','User'),t('电视重复','TV repeats')],i=>rows([[t('有人声','Speech'),yes],[t('含唤醒词','Wake phrase'),i?yes:no],[t('用户在叫助手','Intended request'),i===1?yes:no]])+note(t('按制作剧本标注，没有运行检测器。','Labels come from the script. No detector ran.')));
  }else if(mode==='ratings'){
   choose(t('虚构的听众记录','Illustrative listening panel'),[t('偏好','Preference'),t('编号全对','Exact codes')],i=>grid([[i?'16/20 · 80%':'14/20 · 70%',t('版本甲','Version A')],[i?'19/20 · 95%':'6/20 · 30%',t('版本乙','Version B')]])+note(t('两项分别统计。没有真实听众参与，也没有给上面的录音打分。','Separate outcomes. No actual listeners or scores for these clips.')));
  }else if(mode==='vocoder'){
   slide(t('假设每帧 10 毫秒','At 10 ms per frame'),80,180,10,120,v=>v+t(' 帧',' frames'),v=>grid([[(v/100).toFixed(2)+' s',t('时长','Duration')],[v*80,t('特征值','Features')],[v*240,t('样本','Samples')]])+note(t('每帧 80 个特征，输出 24 千赫。与示例录音分开计算。','80 features per frame at 24 kHz output. Separate from the audio above.')));
  }else if(mode==='mix'){
   lab.innerHTML=head(t('前两版的混音设置','First two mixes'))+grid([['×1',t('原配乐增益','Music gain')],['×0.2',t('降低后','Reduced')],['−13.98 dB',t('增益变化','Difference')]])+note(t('旁白增益相同。第三版为混音前的独立旁白。','Narration gain stays fixed in both mixes. The third clip is the separate source.'));
  }else{
   const info={
    pitch:[['150 Hz',t('每 40 毫秒 6 周期','6 cycles in 40 ms')],['225 Hz',t('每 40 毫秒 9 周期','9 cycles in 40 ms')],[t('增强版','Stronger version'),t('振幅约为基准的 1.79 倍','About 1.79 × the reference amplitude')]],
    sample:[['22,050 Hz',t('每秒采样次数','Samples per second')],['13,230 ÷ 22,050','0.600 s']],
    room:[[t('反射多走的路程','Extra path'),'3.4 m'],[t('假设声速','Assumed speed'),'340 m/s'],[t('估算延迟','Estimated delay'),'10 ms']],
    digits:[['10:00',t('十点','Ten o’clock')],['10',t('十号展柜','Case ten')],['010',t('零一零','Zero one zero')]],
    tones:[['mā','222 → 222 Hz'],['má','150 → 226 Hz'],['mǎ','152 → 105 → 171 Hz'],['mà','228 → 113 Hz']],
    identity:[[t('发言片段','Clips'),'1　2　3　4'],[t('临时分组','Local labels'),'A　B　A　B'],[t('姓名','Names'),t('仍需确认','Unconfirmed')]],
    stress:[[t('强调时间','Time'),'【十点】开会'],[t('强调活动','Activity'),'十点【开会】'],[t('中间留白','Phrase gap'),'80 ms']],
    bank:[['银行','yín háng'],['行长','háng zhǎng'],['行走','xíng zǒu']],
    mixed:[[t('展区','Gallery'),'B'],[t('展览主题','Subject'),'AI'],[t('句子主要语言','Main language'),t('普通话','Mandarin')]],
    translate:[[t('禁止进入','Do not enter'),t('三号厅','Hall 3')],[t('请前往','Go to'),t('二号厅','Hall 2')]]
   };
   lab.innerHTML=head(mode==='tones'?t('第二组的合成参数','Second clip · contour settings'):t('图中要点与示例','Example at a glance'))+rows(info[mode]);
  }
 }
 if(opts.has('wait'))timer=Math.min(1000,Math.max(200,Number(opts.get('wait'))||400));
 open(index);
 if(+opts.get('s')>0)a.currentTime=Math.min(c.samples/c.sr,+opts.get('s'));
 const ids=(opts.get('show')||'').split(',');
 all('details').forEach(x=>{if(ids.includes(x.id)||location.hash==='#'+x.id)x.open=true});
 const old=new Set();
 window.addEventListener('beforeprint',()=>all('details:not([open])').forEach(v=>{old.add(v);v.open=true}));
 window.addEventListener('afterprint',()=>{old.forEach(v=>v.open=false);old.clear()});
}
