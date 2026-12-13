'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const encode=v=>typeof v==='string'?esc(v):Array.isArray(v)?v.map(encode):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,encode(x)])):v;
const raw=JSON.parse($('blueprint').textContent), b=encode(raw), audio=JSON.parse($('audio-meta').textContent);
const all=b.tracks.flatMap(t=>t.units), units=Object.fromEntries(all.map(u=>[u.id,u]));
const join=(items,render)=>items.map(render).join('');
const html=(id,value)=>$(id).innerHTML=value;
const pad=n=>String(n).padStart(2,'0');
const link=(key,full=false)=>'<button class="link" data-unit="'+key+'">'+(full?key+'　':'')+units[key].title+'</button>';
const links=(arr,full=false)=>'<div class="links">'+join(arr,i=>link(i,full))+'</div>';
const ref=r=>'<a href="'+r.url+'">'+(r.reference||r.course)+' ↗</a>';
const fold=(name,content)=>'<details><summary>'+name+'</summary><div class="body">'+content+'</div></details>';
const cards=(arr,render)=>join(arr,(item,i)=>'<article>'+render(item,i)+'</article>');
const teaser=(text,sub)=>'<span class="desc">'+text+'<small>'+sub+'</small></span>';
const sections=Array.from(document.querySelectorAll('section[data-nav]'));
html('nav',join(sections,(s,i)=>'<a href="#'+s.id+'"><span>'+pad(i+1)+'</span>'+s.dataset.nav+'</a>'));
function setnav(){
 let item=sections.filter(s=>s.getBoundingClientRect().top<160).pop()||sections[0];
 if(window.innerHeight+scrollY>=document.body.scrollHeight-10)item=sections.at(-1);
 document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+item.id));
}
document.addEventListener('scroll',setnav,{passive:true});setnav();
const player=$('clip'), sr=audio.sample_rate, stop=audio.first_end/sr, start=audio.second_start/sr, finish=audio.second_end/sr, total=audio.frames/sr, gap=b.sample.pause_ms;
const sec=n=>n.toFixed(2)+' 秒', pos=n=>(n*1000/total).toFixed(2);
const sound=audio.peaks.map((v,i)=>{const x=((i+.5)*1000/audio.peaks.length).toFixed(2),h=(v*58).toFixed(2);return 'M'+x+' '+(62-h)+'v'+(h*2)}).join('');
function compute(ms){
 const cut=ms<gap;
 return {cut,events:cut?[stop+ms/1000,finish+ms/1000]:[finish+ms/1000]};
}
function renderSound(){
 const ms=Number($('delay').value), {cut,events}=compute(ms);
 $('tval').textContent=ms+' 毫秒';
 $('delay').setAttribute('aria-valuetext',ms+' 毫秒');
 document.querySelectorAll('[data-wait]').forEach(x=>x.setAttribute('aria-pressed',String(Number(x.dataset.wait)===ms)));
 html('wave','<rect x="'+pos(stop)+'" y="0" width="'+pos(gap/1000)+'" height="124" fill="#ffe1aa" opacity=".13"/><path d="M0 62 H1000" stroke="#7fb6a2" stroke-width="1.4"/><path d="'+sound+'" stroke="#93ddc1" stroke-width="2.5" stroke-linecap="round"/>'+join(events,t=>'<path d="M'+pos(t)+' 0v124" stroke="#ffc17b" stroke-width="4"/><path d="M'+pos(t)+' 12l-10 -12h20Z" fill="#ffc17b"/>'));
 $('verdict').textContent=cut?'分两次提交。到 '+sec(events[0])+'，系统先提交“明天上午”。再过 '+(gap-ms)+' 毫秒，后半句才开始。':'整句提交。'+(ms===gap?'本例约定同时发生时先听人声。':'后半句在等待结束前接上。')+'到 '+sec(events[0])+'，系统提交整句语音。';
}
$('delay').oninput=()=>{renderSound();if(player.paused)meter()};
document.querySelectorAll('[data-wait]').forEach(x=>x.onclick=()=>{$('delay').value=x.dataset.wait;renderSound();if(player.paused)meter()});
renderSound();
let frame;
function meter(){
 const now=player.currentTime, ms=Number($('delay').value), result=compute(ms);
 let label='句中停顿 600 毫秒';
 if(now>0&&!player.ended){
  if(now<stop)label='明天上午';
  else if(now<start)label=result.cut&&now>=result.events[0]?'已提交前半句':'停顿 '+Math.floor((now-stop)*1000)+' 毫秒';
  else if(now<finish)label='十点提醒我开会';
  else if(now<result.events.at(-1))label='句尾等待 '+Math.floor((now-finish)*1000)+' 毫秒';
  else label=result.cut?'已提交两段':'已提交整句';
 }
 $('event').textContent=label;
 $('elapsed').textContent=sec(now);
 document.querySelector('.cursor').style.left=Math.min(100,100*now/total)+'%';
 if(!player.paused)frame=requestAnimationFrame(meter);
}
async function play(){try{await player.play()}catch(e){$('elapsed').textContent='请使用支持 WAV 的浏览器'}}
$('play').onclick=()=>player.paused?play():player.pause();
$('replay').onclick=()=>{player.currentTime=0;play()};
player.onplay=()=>{$('play').textContent='Ⅱ　暂停';$('play').setAttribute('aria-pressed','true');cancelAnimationFrame(frame);meter()};
player.onpause=()=>{$('play').textContent='▶　播放';$('play').setAttribute('aria-pressed','false');cancelAnimationFrame(frame);meter()};
player.onended=meter;
html('steps','<strong>等 400 毫秒　·　分成两段</strong><p>停顿达到 400 毫秒后，系统提交“明天上午”。这时离“十点”还有 200 毫秒。</p><strong>等 800 毫秒　·　保留整句</strong><p>停顿到 600 毫秒，你又开口了。系统取消这次等待，听完“开会”再开始计时。</p>');
html('calc','<p>从录音开头算起，前半句在 '+sec(stop)+' 结束，后半句从 '+sec(start)+' 开始，到 '+sec(finish)+' 结束。下表按原始采样点计算后四舍五入。</p>'+join([400,800],ms=>'<p><b>等 '+ms+' 毫秒</b>　'+compute(ms).events.map(sec).join('、')+' 提交。</p>'));
$('download').href=$('poster').src;
$('big').onclick=$('zoom').onclick=()=>{
 const sc=document.querySelector('#view .scroll');
 if(!sc.firstChild){let copy=$('poster').cloneNode();copy.removeAttribute('id');sc.append(copy)}
 sc.classList.remove('actual');$('actual').textContent='按原始尺寸查看';$('view').showModal();
};
$('actual').onclick=()=>{$('actual').textContent=document.querySelector('#view .scroll').classList.toggle('actual')?'适合窗口':'按原始尺寸查看'};
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.addEventListener('click',e=>{if(e.target===d){let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
});
html('levels-content',join(b.levels,l=>'<div class="pair"><b>'+l.id+'　'+l.name+'</b><div><h3>'+l.question+'</h3><p>'+l.knowledge+'</p></div><p>'+l.thread+'</p></div>'));
const options=(id,title,items)=>html(id,'<option value="">'+title+'</option>'+join(items,([key,text])=>'<option value="'+key+'">'+text+'</option>'));
options('track','全部方向',b.tracks.map(t=>[t.id,t.name]));
options('level','全部层次',b.levels.map(l=>[l.id,l.id+' · '+l.name]));
options('season','全部期次',b.seasons.map(s=>[s.id,'第 '+s.id+' 期']));
function matrix(){
 const q=$('q').value.trim().toLowerCase(), track=$('track').value, level=$('level').value, season=$('season').value;
 const levels=b.levels.filter(l=>!level||l.id===level);
 let count=0, table='<div class="matrix-row headrow"><div>课程方向</div>'+join(levels,l=>'<div>'+l.id+' · '+l.name+'</div>')+'</div>';
 b.tracks.filter(t=>!track||t.id===track).forEach(t=>{
  const match=t.units.filter(u=>(!level||u.level===level)&&(!season||String(u.season)===season)&&[t.name,t.en,u.id,u.title,u.knowledge,u.visual,...b.cases.filter(c=>t.case_ids.includes(c.id)).map(c=>c.name)].join(' ').toLowerCase().includes(q));
  if(!match.length)return;
  count+=match.length;
  table+='<div class="matrix-row"><h3><span>'+t.id+'</span>'+t.name+'</h3>'+join(levels,l=>{
   const u=match.find(x=>x.level===l.id);
   return u?'<button class="tile" data-unit="'+u.id+'" data-first="'+(u.season===1)+'"><small>'+u.level+' · 第 '+u.season+' 期</small>'+u.title+'</button>':'<em></em>';
  })+'</div>';
 });
 $('matrix').style.setProperty('--n',levels.length);
 html('matrix',count?table:'<p>这组条件下没有课程。可以换个词，或重置筛选。</p>');
 $('count').textContent='显示 '+count+' / 72 个单元';
}
['q','track','level','season'].forEach(i=>$(i).oninput=matrix);
$('reset').onclick=()=>{['q','track','level','season'].forEach(k=>$(k).value='');matrix()};matrix();
html('printmap',join(all,u=>'<div><b>'+u.id+'　'+u.title+'</b><br>'+u.knowledge+'<br>图解　'+u.visual+'</div>'));
const stack=[];
function openUnit(id,push=true){
 const d=$('unit'),u=units[id],t=b.tracks.find(t=>t.id===id.slice(0,3));
 if(!d.open)stack.splice(0);
 if(push)stack.push(id);
 $('back').style.visibility=stack.length>1?'visible':'hidden';
 const next=all.filter(k=>k.prerequisites.includes(id));
 const refs=b.evidence.filter(e=>e.units.includes(id)), more=b.topics.filter(e=>e.unit===id);
 const math=b.math_cards.filter(c=>u.math_cards.includes(c.id));
 const lines='<div class="kicker">'+id+'　/　第 '+u.season+' 期　·　规划第 '+u.sequence+' 课</div><h2>'+u.title+'</h2><p class="muted">'+t.name+'　·　'+b.levels[+u.level[1]].name+'</p><p>'+u.knowledge+'</p><div class="callout"><b>这张图怎么画</b><br>'+u.visual+'</div>'+
 '<h4>先读什么</h4>'+(u.prerequisites.length?links(u.prerequisites,true):'可以直接开始。')+
 (math.length?'<h4>按需补充</h4>'+join(math,c=>'<p>'+c.id+' · '+c.title+'<br>'+c.example+'</p>'):'')+
 (next.length?'<h4>接着读</h4>'+links(next.map(v=>v.id),true):'')+
 (more.length?'<h4>候选专题</h4>'+join(more,r=>'<p><b>'+r.title+'</b><br>'+r.detail+'</p>'):'')+
 (refs.length?'<h4>关联资料</h4>'+join(refs,r=>'<p>'+ref(r)+'<br>'+r.use+'</p>'):'')+
 '<h4>相关案例</h4>'+b.cases.filter(c=>t.case_ids.includes(c.id)).map(c=>c.name).join('、');
 d.querySelector('.inner').innerHTML=lines;
 if(!d.open)d.showModal();
 d.scrollTop=0;d.querySelector('.close').focus({preventScroll:true});
}
$('back').onclick=()=>{stack.pop();openUnit(stack.at(-1),false)};
document.addEventListener('click',event=>{let btn=event.target.closest('[data-unit]');if(btn)openUnit(btn.dataset.unit)});
html('list',join(b.pilot,p=>fold('<b>'+pad(p.no)+'</b>'+teaser(p.title,p.subtitle)+(p.prototype?'<span class="status">原型</span>':''),'<p><b>分镜</b>　'+p.illustration+'</p><p><b>读完能说明什么</b>　'+p.takeaway+'</p>'+link(p.unit,true)+'　'+(p.prototype?'<a href="#demo">查看原型 ↑</a>':'')+'<p class="mini">关联资料　'+join(p.evidence,e=>'<a href="#'+e+'">'+e+'</a> ')+'</p>')));
html('rest',join(b.seasons.slice(1),s=>fold('<b>第 '+s.id+' 期</b>'+teaser(s.name,s.focus),'<p>'+s.outcome+'</p>'+links(s.units,true))));
html('casegrid',cards(b.cases,c=>'<div class="kicker">'+c.id+'　/　'+c.name+'</div><p class="say">“'+c.sentence+'”</p><p>'+c.question+'</p><p class="muted">保留'+c.evidence+'</p>'+links(c.route)));
html('pathlist',join(b.paths,p=>'<article class="path">'+fold(teaser(p.name,p.goal),'<b>重点选读</b>'+links(p.focus)+'<p class="muted">可以先读感兴趣的图。想深入理解机制时，再按下面的顺序补齐前置知识。</p>'+fold('含前置知识的顺序 · '+p.with_prerequisites.length+' 个单元',links(p.with_prerequisites,true)))+'</article>'));
const pieces=arr=>cards(arr,o=>'<h3>'+o.title+'</h3><p>'+o.text+'</p>');
html('edit',pieces(b.editorial));html('update',pieces(b.updates));
html('math',join(b.math_cards,m=>fold('<b>'+m.id+'</b>'+m.title,'<p>'+m.example+'</p>'+links(m.units))));
html('topics',join(b.topics,r=>fold('<b>'+r.unit+'</b>'+r.title,'<p>'+r.detail+'</p>'+link(r.unit))));
html('use',cards(b.industries,c=>'<h3>'+c.title+'</h3><p>'+c.need+c.choice+'</p><p class="muted">核对指标　'+c.measure+'</p>'));
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const due=r=>r.review_on<=today;
const dueCount=b.evidence.filter(due).length;
$('evstatus').textContent=b.evidence.length+' 条资料　·　'+dueCount+' 条到期需复核　·　按北京时间 '+today+' 计算';
html('refs',join(b.evidence,r=>'<div id="'+r.id+'">'+fold('<b>'+r.id+'　'+(r.date||'动态文档')+'</b>'+teaser(r.title,r.kind+'　·　'+r.reference)+'<span class="status '+(due(r)?'late':'')+'">'+(due(r)?'待复核':'复核日 '+r.review_on)+'</span>','<p>'+r.claim+'</p><p><b>怎么讲</b>　'+r.use+'</p><p><b>适用范围</b>　'+r.limit+'</p>'+ref(r)+'<p class="muted">核对 '+r.verified_at+'　·　复核 '+r.review_on+(due(r)?'　·　待复核':'')+'</p>'+links(r.units))+'</div>'));
function showref(){
 if(/^#R\d\d$/.test(location.hash)){
  const section=$(location.hash.slice(1));if(section){section.querySelector('details').open=true;section.scrollIntoView()}
 }
}
window.addEventListener('hashchange',showref);
$('list').addEventListener('click',e=>{
 const target=e.target.closest('a[href^="#R"]');
 if(target)$(target.hash.slice(1)).querySelector('details').open=true;
});
html('uni',cards(b.sources,s=>'<h3>'+s.school+'</h3>'+ref(s)+'<p class="muted">'+s.term+'</p><p><b>参考内容</b>　'+s.lesson+'</p><p><b>课程安排</b>　'+s.adaptation+'</p>'+links(s.units)+'<small>核对 '+s.verified_at+' · '+(due(s)?'待复核':('复核 '+s.review_on))+'</small>'));
$('budget').textContent=b.capacity;
html('weeks',join(b.roadmap,r=>'<div class="step"><b>'+r.period+'</b><div><h3>'+r.title+'</h3><p>'+r.deliverable+'</p></div></div>'));
const g=b.github;
html('publishing','<p class="callout"><code>'+g.repository+'</code><br>'+g.status+'</p><p>'+g.branch+g.urls+'</p><p>'+g.flow+'</p><p>'+g.licenses+'</p><p>'+b.later_expansion+'</p>');
html('quality',join(b.success_metrics,m=>'<li>'+m+'</li>'));
$('json').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(raw,null,2)+'\n'],{type:'application/json'}));a.download='speech-curriculum-blueprint.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
showref();
const saved=new Set;
window.addEventListener('beforeprint',()=>document.querySelectorAll('details:not([open])').forEach(d=>{saved.add(d);d.open=true}));
window.addEventListener('afterprint',()=>{saved.forEach(d=>d.open=false);saved.clear()});
