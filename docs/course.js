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
    a.hidden=(filter!==0&&Number(s.dataset.s)!==filter)||!( /^\d{1,3}$/.test(q) ? Number(a.querySelector('.num').textContent)===Number(q) : a.dataset.words.toLowerCase().includes(q));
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
 if(params.has('series')){filter=[0,1,2,3,4,5,6].includes(+params.get('series'))?+params.get('series'):0;$('query').value=params.get('q')||'';refresh()}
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
  if(['over','meet','four','back','barge','echoin','echoleft','agent'].includes(c.id)){
   const names=['back','barge','agent'].includes(c.id)?t(['客服','顾客'],['Agent','Caller']):['echoin','echoleft'].includes(c.id)?t(['近端','回声'],['Local','Echo']):t(['甲','乙'],['A','B']);
   for(let j=0;j<2;j++)tracks+='<div class="rail">'+sum(c.spans.map(([a,b],i)=>i%2===j?'<span style="left:'+a/c.samples*100+'%;width:'+(b-a)/c.samples*100+'%">'+names[j]+'</span>':''))+'</div>';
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
 function moreLessons(n){
  const L=s=>s.split('|')[zh?0:1], pc=x=>Number((100*x).toFixed(1))+'%', yuan=x=>'¥'+x.toFixed(2);
  const mark=(a,b,c=0)=>'<div class="stepsbar" aria-hidden="true">'+[a,b,c].map(k=>'<i style="flex:'+k+'"></i>').join('')+'</div>';
  const decisions=(title,cases)=>choose(L(title),cases.map(x=>L(x[0])),i=>p(L(cases[i][1]))+note(L(cases[i][2])));
  const scale=(name,from,to,step,initial,unit,fn)=>slide(L(name),from,to,step,initial,v=>v+L(unit),fn);
  const fixed=(title,arr,extra)=>{lab.innerHTML=head(L(title))+rows(arr.map(([a,b])=>[L(a),L(b)]))+note(L(extra))};
  switch(n){
   case 37:
    return scale('正确字的预测概率|Probability of the target',5,100,5,20,'%|%',v=>mark(v,100-v)+grid([[(v/100).toFixed(2),t('正确字概率','Target probability')],[(-Math.log(v/100)).toFixed(3),t('负对数损失','Negative log loss')]])+note(t('绿色是分给正确字的概率。这里只算一个目标的损失。','Green is the probability assigned to one target.')));
   case 38:
    return decisions('六通电话分两组|Split six calls',[
     ['按片段|Clips','训练 12 段，测试 6 段。每通电话的末段用于测试。|Train on 12 clips. Test on the last clip from each of six calls.','重合的说话人有甲、乙、丙。|All three speakers overlap.'],
     ['按通话|Calls','把甲、乙的第二通电话留出，其余四通训练。|Hold out the second calls from A and B. Train on the remaining four calls.','通话没有重复，甲和乙仍在两边。|No repeated call, but A and B appear in both.'],
     ['按人|Speakers','训练用甲和乙的四通，测试用丙的两通。|Train on the four calls by A and B. Test on both calls by C.','说话人重合为零。|No speaker overlap.']]);
   case 39:
    return decisions('沿着一通电话查用途|Trace one call',[
     ['办理|Service','订单只写入预约号和确认日期。|Only the ID and confirmed date enter the booking.','录音只在本次办理中临时使用。|Audio is temporary in this design.'],
     ['质检|Review','另列谁可以回听、何时删除。|List permitted reviewers and the deletion date.','先查有无对应记录。|Check the agreed scope.'],
     ['训练|Training','本例没有确认训练用途，不复制到训练库。|Training was never agreed here. No copy enters the training set.','即使做了转写，也要核对用途。|Transcripts also need a purpose check.']]);
   case 40:
    return choose(t('同样一个错字','One wrong character'),[t('改错姓名','Name'),t('改错日期','Day')],i=>{
     const q='小林改约到周四',x=i?'小林改约到周三':'小琳改约到周四';
     return sum([q,x].map(r=>'<div class="tray">'+sum([...r].map((b,k)=>'<span class="'+(q[k]===x[k]?'':'diff')+'">'+b+'</span>'))+'</div>'))+grid([['1 ÷ 7',t('一次替换','One edit')],['14.3%',t('字错率','Character error rate')],[i?t('周三','Wed'):t('周四','Thu'),t('订单日期','Saved day')]])+p(i?t('日期提前了一天。','One day early.'):t('本例事先核对过预约号，日期正确。','ID already verified. The day is correct.'))});
   case 41:
    return scale('来自嘈杂处的来电比例|Share of noisy calls',0,100,5,10,'%|%',v=>{
     const rate=(1-v/100)*89/90+v/100*.6;
     return grid([[pc(89/90),t('安静处','Quiet')],['60%',t('嘈杂处','Noisy')],[pc(rate),t('预计成功率','Expected')]])+mark(100-v,v)+note(t('绿色为安静处，橙色为嘈杂处。只改变两组占比。','Green for quiet, orange for noisy. Group rates are fixed.'))});
   case 42:
    return choose(t('预约草稿','Booking draft'),[t('初次请求','Request'),t('听到改口','Correction'),t('确认之后','Confirmed')],i=>rows([[t('日期','Day'),i?t('周四','Thursday'):t('周三','Wednesday')],[t('时段','Time'),t('上午','Morning')],[t('地点','Site'),t('东门店','East branch')],[t('状态','State'),i===2?t('已确认，待写入','Confirmed, pending write'):t('待确认','Unconfirmed')]]));
   case 43:
    return decisions('回执超时以后|After a timeout',[
     ['发出请求|Request','A17 原约周三。C8 请求改为周四。|A17 is on Wednesday. C8 requests Thursday.','请求已发出，尚未得到结果。|Sent, awaiting a result.'],
     ['回执丢失|No reply','处理结果未知。|Outcome unknown.','按同一请求编号查询，先不重复提交。|Look up the request before resubmitting.'],
     ['查回记录|Read back','C8 已完成。A17 为周四上午，东门店。|C8 completed. A17 is Thursday morning, East branch.','核对无误，可以告知来电人。|Confirmed. Report the saved result.']]);
   case 44:
    return slide(t('模拟通话经过时间','Simulated elapsed time'),0,6.5,.1,3.8,v=>v.toFixed(1)+' s',value=>{const v=Math.round(value*10);return mark(v,65-v)+grid([[(v/10).toFixed(1)+' s',t('经过时间','Elapsed')],[L(v<6?'等待|Waiting':v<38?'临时|Partial':v<45?'稳定|Stable':'定稿|Final'),t('转写','Text')],[L(v<62?'待核实|Pending':'周四|Thu'),t('查回订单','Booking')]])+note(t('0.6 秒首字，3.8 秒最后修改，4.5 秒定稿，6.2 秒确认订单。','First text 0.6 s, last edit 3.8 s, final 4.5 s, saved 6.2 s.'))});
   case 45:
    return choose(t('两组来电的错误数','Errors by group'),[t('未加词表','Before'),t('加词表后','After')],i=>grid([[i?'2 / 20':'8 / 20',t('专名错误','Name errors')],[i?'5 / 80':'1 / 80',t('误报店名','False triggers')],[i?'7 / 100':'9 / 100',t('总错误','All errors')]])+note(t('词表修好六通，又引入四通新错误。','Six fixes, four new errors.')));
   case 46:{
    if(c.spans.length===1){
     lab.innerHTML=head(t('听客服读回','Listen to the read-back'))+p(t('周四上午，东门店。用户仍可用语音、文字或人工渠道更正。','Thursday morning, East branch. The caller can still correct it by voice, text or staff support.'))+note(t('换回前两条录音，比较提交时刻。','Switch to the first two clips to compare timers.'));
     return;
    }
    const gap=Math.round((c.spans[1][0]-c.spans[0][1])*1000/c.sr);
    return scale('自动提交的等待时间|Silence timer',200,1600,50,800,' 毫秒| ms',v=>grid([[ms(gap),t('本段停顿','Actual gap')],[gap>v?2:1,t('提交次数','Submissions')]])+p(gap>v?t('先提交周三，后面还要处理改口。','Wednesday goes first. The correction follows.'):t('两句话一起交给下一步。','Both parts stay together.'))+note(t('按键结束可以让用户自己决定。相等时本例优先接收人声。','Manual finish gives control. Ties favor speech.')))}
   case 47:{
    const q=d.items[0];
    return choose(t('听到哪一步再翻译','Wait until the source reveals…'),[t('厅号','Place'),t('否定','Restriction'),t('整句','Full message')],i=>grid([[time(q.spans[i][1]/q.sr),t('中文原声边界','Mandarin cue end')]])+p([t('三号厅…… 方向仍未知。','Hall Three… Direction still unknown.'),t('先别进三号厅。','Do not enter Hall Three.'),t('先别进三号厅，请去二号厅。','Do not enter Hall Three. Go to Hall Two.')][i])+note(t('英语按钮播放另一版完整译意。计算始终采用三段中文原声。','English plays a separate rendering. Timing follows the three Mandarin cues.')))}
   case 48:
    return scale('每次失败回拨成本|Callback cost per failure',0,8,1,0,' 元| yuan',v=>grid([[yuan((90+10*v)/90),t('分步处理','Pipeline')],[yuan((108+4*v)/96),t('直接语音','Direct')]])+note(t('每次原始成功分摊的费用。计入失败回拨支出，不把回拨当成新成功。','Cost per original success including callbacks. Callbacks do not add successes.')));
   case 49:
    return scale('人声振幅，风扇保持不变|Voice amplitude with fan fixed',10,100,5,index===1?50:100,'%|%',v=>{
     const ratio=10*(v/100)**2;
     return mark(ratio,1)+grid([[ratio.toFixed(2)+'×',t('人声与底噪功率比','Voice to fan power')],[(10*Math.log10(ratio)).toFixed(2)+' dB',t('信噪比','SNR')]])+note(t('绿色为人声，橙色为风扇。滑杆只计算比例，切换录音听 100% 与 50% 的对照。','Green for voice, orange for fan. The slider calculates ratios. Listen to the 100% and 50% mixes above.'))});
   case 50:
    return scale('两条路径相差|Path difference',0,34,1,17,' 厘米| cm',v=>grid([[(v/34).toFixed(3)+' ms',t('时间差','Delay')],[(v*16/34).toFixed(2),t('采样间隔数','Sample intervals')]])+note(t('声速按每秒 340 米，采样率 16 千赫。上面的回声是另一项实验。','340 m/s at 16 kHz. The echo clips are a separate example.')));
   case 51:
    return slide(t('一小段的均方根振幅','RMS of one block'),.001,.15,.001,.075,x=>x.toFixed(3),x=>{const v=Math.round(1000*x);
     const gain=v<85?.16:1;
     return grid([[(v/1000).toFixed(3),t('输入','Input')],[pc(gain),t('保留幅度','Gain')],[(v/1000*gain).toFixed(4),t('处理后','Output')]])+note(t('每块 20 毫秒。这里先看调平整段音量之前的变化。','Each block lasts 20 ms. Values precede whole-clip level matching.'))});
   case 52:
    return choose(t('这台电脑已安装离线模型','Offline model installed'),[t('在线','Online'),t('断网','Offline'),t('恢复连接','Reconnect')],i=>rows([[t('本机录音','Capture'),t('可用','Available')],[t('本机字幕','Captions'),t('可用','Available')],[t('团队同步','Team sync'),L(['可用|Available','待上传|Queued','查回末条字幕后确认|Check the last server cue'][i])]]));
   case 53:
    return choose(t('同时收到两段十分钟录音','Two ten-minute files arrive together'),[t('一个处理位置','One worker'),t('两个处理位置','Two workers')],i=>grid([[i?'5 s':'125 s',t('第二段首字','File 2 first text')],[i?'2 min':'4 min',t('全部完成','Finish')],[i?'10×':'5×',t('实时倍数','Throughput')]])+note(t('每段开工五秒出首字，两分钟做完，假设互不争抢资源。','First text after five seconds of work. Two minutes per file, no contention.')));
   case 54:
    return scale('首包到达后再等多久|Wait after first arrival',0,60,2,20,' 毫秒| ms',v=>{
     const a=[30,54,102,104],b=a.map((x,i)=>30+v+i*20);
     return rows(a.map((x,i)=>[t('第 '+(i+1)+' 包','Packet '+(i+1)),x+' → '+b[i]+' ms　'+(x>b[i]?t('迟到 ','Late ')+(x-b[i])+' ms':t('赶上','Ready'))]))+note(t('到达时刻 → 播放时刻。相同时可以播放。','Arrival → playout. Ties are on time.'))});
   case 55:
    return scale('合格成品时长|Accepted duration',0,10,.5,8,' 小时| h',v=>mark(v,10-v)+grid([['¥120',t('固定总费用','Total')],['¥12',t('每输入小时','Per input hour')],[v?yuan(120/v):'—',t('每合格小时','Per usable hour')]])+note(v?t('绿色是通过验收的时长，橙色是未通过的时长。','Green passed review. Orange did not.'):t('没有合格成品，无法计算每小时成品成本。','No accepted output. Unit cost is undefined.')));
   case 56:
    return scale('每个包里的语音时长|Audio per packet',10,60,10,20,' 毫秒| ms',v=>{
     const h=320/v;
     return grid([[3*v+' B',t('音频载荷','Payload')],['40 B',t('包头','Header')],[(24+h).toFixed(2)+' kb/s',t('单向带宽','One-way rate')]])+mark(24,h)+note(t('绿色为音频，橙色为包头。音频恒定 24 kb/s。','Green for 24 kb/s audio, orange for headers.'))});
   case 57:
    return choose(t('每种情况各试十次','Ten trials per condition'),[t('轮流发言','Turns'),t('两人抢话','Overlap')],i=>grid([[i?'4 / 10':'10 / 10',t('近讲话筒','Close mic')],[i?'7 / 10':'9 / 10',t('桌面阵列','Table array')]])+note(t('假设数据，试听的是不同混音。','Hypothetical trial counts. The audio uses simulated mixes.')));
   case 58:
    return scale('假设助手停播的时刻|Assumed playback stop',800,2000,50,1050,' 毫秒| ms',v=>grid([['800 ms',t('用户开口','User onset')],[ms(v-800),t('到停播相隔','Time to stop')]])+p(index===0?t('用户只说了“嗯”，这次停播可能多余。','A brief acknowledgment. Stopping may be unnecessary.'):t('用户要求改期，接下来要处理周四。','A correction. The new date is Thursday.'))+note(t('录音保留完整重叠。','The recording retains the full overlap.')));
   case 59:
    return choose(t('同一份输出，两套评分规则','Same output, two scoring rules'),[t('全段','Full'),t('排除边界','Exclude boundaries')],i=>{
     const a=i?[2,1,5,90]:[4,2,6,100],e=a[0]+a[1]+a[2];
     return grid([[a[0]+' s',t('漏检','Miss')],[a[1]+' s',t('误报','False')],[a[2]+' s',t('混淆','Confused')]])+p('DER = '+e+' ÷ '+a[3]+' = '+pc(e/a[3]))+note(t('分母是保留的参考发言人总秒数。','Divide by retained reference speaker-seconds.'))});
   case 60:
    return scale('每月使用时长|Monthly usage',0,200,5,80,' 小时| h',v=>grid([['¥600',t('端侧','Device')],['¥'+8*v,t('云端','Cloud')],['¥'+(240+4*v),t('混合','Hybrid')]])+note(t('本例中，断网出字幕只有端侧和混合方案满足。','Only device and hybrid designs here provide offline captions.')));
   case 61:
    return decisions('同一句“行吧”|The same word, “fine”',[
     ['能测量|Measure','可以量出两段声音的时长。|Compare the two cue durations.',c.spans.map(u=>time((u[1]-u[0])/c.sr)).join(' · ')+'|'+c.spans.map(u=>time((u[1]-u[0])/c.sr)).join(' · ')],
     ['能观察|Observe','假设三位听者里，两位听出犹豫。|Suppose two of three listeners hear hesitation.','这描述听者的印象。|This describes listeners’ impressions.'],
     ['仍未知|Unknown','本人怎么想？|What did the speaker feel?','这是合成音，没有可核对的个人感受。|These synthetic voices have no feelings to report.']]);
   case 62:
    return scale('每帧用几个码本|Codebooks per frame',1,16,1,8,' 本| books',v=>grid([['50 Hz',t('帧率','Frame rate')],[10*v+' bit',t('每帧编号','Bits per frame')],[500*v+' bit/s',t('编号码率','Index rate')]])+note(t('每个码本有 1024 项。音频中的粗量化另作演示。','1,024 entries per codebook. The audio illustrates a separate scalar quantizer.')));
   case 63:
    return choose(t('同一批样本的两项结果','Two outcomes on one set'),[t('盲听偏好','Preference'),t('识别错误','Errors')],i=>grid([[i?'5%':'2 / 10',t('处理前','Before')],[i?'7%':'8 / 10',t('处理后','After')]])+note(i?t('参考 200 字，错误从 10 变成 14，越少越好。','10 to 14 errors over 200 characters. Lower is better.'):t('十位假想听者，每人只选一个版本。','Ten hypothetical listeners each choose a version.')));
   case 64:
    return choose(t('先看分母','Check the denominator'),[t('附和','Backchannel'),t('明确打断','Interrupt'),t('改约','Task')],i=>grid([[[3,9,8][i]+' / 10',L(['误停|False stops','及时停播|Timely stops','最终正确|Saved correctly'][i])],[['30%','90%','80%'][i],t('比例','Rate')]])+note(t('十次附和与十次明确打断分组。最后一项用全部打断请求作分母。','Ten acknowledgments and ten interruptions. Task success counts every interruption.')));
   case 65:
    return scale('50 段底噪中误出字的段数|False transcripts in 50 noise clips',0,50,1,3,' 段| clips',v=>grid([[pc(v/50),t('片段误报率','False transcript rate')],['—',t('参考字数为零','Zero reference characters')]])+mark(50-v,v)+note(t('橙色为出现无根据文字的片段。','Orange represents clips with unsupported words.')));
   case 66:
    return choose(t('第四段由谁说|Who speaks last?'),[t('全场一致','Consistent'),t('中途换标签','Labels swap')],i=>rows([[t('参考','Reference'),'A　B　A　B'],[t('系统','System'),i?'A　B　B　A':'A　B　A　B'],[t('归属正确','Correct turns'),i?'2 / 4':'4 / 4']])+note(t('全场共用一组标签，按发言段数统计。','One label map across the meeting. Counts are per turn.')));
   case 67:
    return decisions('虚构的展馆使用约定|Example museum agreement',[
     ['馆内导览|In-gallery','本季度，馆内设备，中英文导览。|Current quarter, gallery devices, bilingual tour.','逐项符合本例约定。|Within this fictional agreement.'],
     ['户外广告|Outdoor ad','用途和渠道都改变了。|Purpose and channel changed.','暂停导出，另行核对。|Pause export and review.'],
     ['下季度|Next quarter','超过了原定期限。|Outside the stated term.','核实续期或选择其他音色。|Verify renewal or choose another voice.']]);
   case 68:
    return choose(t('两组错误怎样合并','How to combine errors'),[t('按字数','Pool characters'),t('按组等权','Equal groups')],i=>grid([['5%',t('甲组','Group A')],['25%',t('乙组','Group B')],[i?'15%':'7%',t('合并结果','Combined')]])+mark(i?1:9,1)+p(i?'(5% + 25%) ÷ 2 = 15%':'(45 + 25) ÷ (900 + 100) = 7%')+note(t('绿色与橙色分别表示甲、乙的权重。','Green and orange show the weights for A and B.')));
   case 69:
    return decisions('改口发生在什么时候|Time of correction',[
     ['提交前|Before write','把草稿改成周四，重新确认。|Update the draft to Thursday and confirm.','尚未写入周三。|Wednesday has not been saved.'],
     ['提交后|After write','查到周三，按规则改为周四。|Look up Wednesday and amend it to Thursday.','再查一次，确认只保留一个有效预约。|Verify a single active booking.'],
     ['旧单残留|Duplicate','周四已写入，周三仍有效。|Thursday saved. Wednesday still active.','最后一次调用成功，任务仍失败。|Last call succeeded. Task failed.']]);
   case 70:
    return decisions('把一条线索拿掉|Remove one cue',[
     ['原声|Audio','【十点】开会　／　十点【开会】|Meeting at TEN versus MEETING at ten.','两段同时改变了时长、振幅和音高设置。|Duration, level and pitch settings all change.'],
     ['仅文字|Text','十点开会　／　十点开会|Meeting at ten. / Meeting at ten.','文字里已没有重音提示。|No stress information remains in the words.'],
     ['交叉核对|Control','调换播放顺序，隐藏文件名，再比较。|Shuffle order, hide filenames and repeat.','模型输出要跟着声音变化才有依据。|See whether the answer follows the sound.']]);
   case 71:
    return choose(t('假设两组各十段','Two sets of ten'),[t('已知合成','Synthetic'),t('已知实录','Recorded')],i=>grid([[i?1:8,t('标为合成','Flagged')],[i?9:2,t('未标出','Unflagged')],[i?'10%':'20%',i?t('误报率','False alarms'):t('漏判率','Misses')]])+note(t('表内数据是假设的。听到的两条声音均为合成音。','Fictional table. Both playable clips are synthetic.')));
   case 72:
    return scale('切换服务后用了几个月|Months after switching',0,24,1,6,' 个月| months',v=>{
     const gain=400*v-3600;
     return grid([['¥'+1600*v,t('旧服务','Original')],['¥'+(1200*v+3600),t('新服务含迁移','New plus move')],['¥'+Math.abs(gain),L(gain>0?'累计节省|Saved':gain<0?'仍多支出|Extra cost':'收支相抵|Break-even')]])+note(t('迁移和培训共 3600 元，每月少花 400 元。第九个月持平。','The switch costs 3,600 yuan. Saving 400 a month breaks even in month nine.'))});
   default: throw Error('Unknown lesson '+n);
  }
 }


 function demonstrate(){
 const {lab:mode,index:num}=d;
 if(num>=37)return moreLessons(num);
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
