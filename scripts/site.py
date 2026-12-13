"""Compile bilingual static pages, file:// compatible. No dependencies for building."""
from pathlib import Path
from html import escape as h
import json, struct,wave,base64,datetime,shutil,re
ROOT=Path(__file__).resolve().parents[1]
DOC=ROOT/'docs'
def read(p):return json.loads((ROOT/p).read_text(encoding='utf8'))
def write(p,s):
    file=DOC/p
    file.parent.mkdir(exist_ok=True,parents=True)
    file.write_text(s,encoding='utf8')
def render_json(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
def url(a,t,cl=''):return f'<a class="{cl}" href="{h(a)}">{h(t)}</a>'
def join(rows):return ''.join(rows)
def tr(zh,en):return zh if lang=='zh' else en
def season(i):return release['seasons'][i-1][lang]
def episode(i):return tr(f'第 {i} 期',f'Series {i}')
def tile(n):return f'{n:02d}'
release=read('curriculum/releases.json')
meta=read('curriculum/blueprint.json')
L=[read(f'content/lessons/{n:02d}.json') for n in range(1,73)]
byunit={d['unit']:d for d in L}
F=read('content/sources/foundation.json')
N=read('content/sources/radar.json')
clips=read('docs/audio/catalog.json')
spectra=read('content/spectra.json')
for id,clip in clips.items():
    with wave.open(str(DOC/'audio'/(id+'.wav')),'rb') as stream:
        count=stream.getnframes()
        assert count==clip['samples'] and stream.getframerate()==clip['sr']
        x=struct.unpack('<'+str(count)+'h',stream.readframes(count))
    # Common amplitude scale across clips, 240 peak values.
    clip['peaks']=[round(max(map(abs,x[j*count//240:(j+1)*count//240]))/32768*1000) for j in range(240)]
    clip['id']=id
def vtt(sec):
    ms=round(sec*1000)
    return f'00:{ms//60000:02d}:{ms//1000%60:02d}.{ms%1000:03d}'
def span(c,i):
    return c['spans'][i][2 if lang=='zh' else 3]
def caption_files():
    for key,c in clips.items():
        rows=['WEBVTT','']
        for j,(a,b,*_) in enumerate(c['spans']):
            rows.extend([vtt(a/c['sr'])+' --> '+vtt(b/c['sr']),span(c,j),''])
        write(f'audio/{key}.{lang}.vtt','\n'.join(rows)+'\n')
def page_start(title,base,switch,nav=''):
    return f"""<!doctype html>
<html lang="{tr('zh-CN','en')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#f8f6ee"><title>{h(title)} · {tr('图解智能语音','Speech AI, Explained Visually')}</title>
<link rel="stylesheet" href="{base}course.css"><script src="{base}course.js" defer></script></head>
<body><a href="#main" class="skip">{tr('跳到正文','Skip to content')}</a>
<header><div class="wrap bar"><a class="logo" href="{base}{lang}/index.html">
<svg width="35" height="32" viewBox="0 0 35 32" aria-hidden="true"><path fill="none" d="M2 14v4 M8 9v14 M14 3v26 M20 8v16 M26 13v6 M32 6v20" stroke="currentColor" stroke-width="3.1" stroke-linecap="round"/></svg>
{tr('图解智能语音','Speech AI')}<span>{tr('SPEECH AI','EXPLAINED VISUALLY')}</span></a>
<div class="hnav">{nav}<a class="switch" id="switch" href="{switch}" hreflang="{other}">{tr('English','中文')} ⇄</a></div></div></header>"""
def footer(base):
    return f"""<footer><div class="wrap foot"><span>{tr('图解智能语音　·　全六期　/　2026 年 12 月','Speech AI, Explained Visually　·　Series 1–6　/　Dec 2026')}</span><a href="{base}{lang}/index.html#library">{tr('全部课程','Course library')} ↑</a></div></footer></body></html>"""
def series_intro(i):
    return [tr('先听一句话，再查日程里有没有保存正确的提醒。','Follow a spoken request all the way to a saved reminder.'),tr('从一张声谱图读到两个人的分工，找出纪要可能写错的地方。','Read a spectrogram, track two voices and verify who volunteered.'),tr('从元音和重音开始，为一段中英双语导览核对读音、时间和方向。','From vowels to a museum guide. Check names, timing and directions in two languages.'),tr('跟一通改约电话，看看模型学了什么，怎样处理改口，最后写进了哪张单。','Trace a correction from training examples to a confirmed booking.'),tr('听出会议室里的噪声，找出字幕延迟，再算每小时合格成品的费用。','Compare pickup, trace network delays and price an accepted hour of captions.'),tr('拿着模型报告，逐项核对听感、任务结果和适用条件。','Examine what an evaluation can tell you about a product, a voice or a decision.')][i-1]
def home():
    head=page_start(tr('72 课图解与声音示例','72 illustrated lessons'),'../',f'../{other}/index.html',url('#library',tr('课程目录','Library'),'quiet'))
    poster=tr('语音对话中的停顿与断句','Pauses and turn-taking')
    cover=f"""<main id="main" class="wrap"><div class="lead">
<div class="opening"><div class="eyebrow">{tr('开放课程计划　 /　 第 1—6 期','ILLUSTRATED COURSE　 /　 SERIES 1–6')}</div>
<h1>{tr('图解智能语音','Speech AI,<br>Explained Visually')}</h1>
<p class="intro">{tr('“明天上午……十点提醒我开会。”','“Tomorrow morning … remind me about the meeting at ten.”')}</p>
<p>{tr('只停了半秒多，助手怎么就接话了？从一句提醒开始，听懂语音技术的原理，再去会议室、展馆和客服现场看看它怎样工作。','Why would a brief pause end your turn? Start with a reminder, then explore meetings, museum guides and customer calls. See how to test the systems behind them.')}</p>
<div class="actions"><a class="primary" href="lessons/001/index.html">{tr('从第 1 课开始','Start with lesson 1')} →</a><a class="secondary" href="lessons/006/index.html">{tr('试听断句示例','Hear the pause')}</a><a class="secondary" href="lessons/037/index.html">{tr('从第四期读起','Start series 4')}</a></div>
<div class="numbers">{tr('72 课　 /　 144 张中英文图解　 /　 57 段声音','72 lessons　 /　 144 posters　 /　 57 audio clips')}</div></div>
<div class="covers"><a href="lessons/006/index.html" aria-label="{poster}"><img class="side left" alt="" src="../art/16-{lang}.webp"><img class="side right" alt="" src="../art/30-{lang}.webp"><img class="center" alt="{poster}" src="../art/06-{lang}.webp"></a></div></div>
<section id="library"><div class="catalog-head"><h2>{tr('课程目录','Lesson library')}</h2><label class="search"><input type="search" id="query" aria-label="{tr('搜索课程','Search lessons')}" placeholder="{tr('搜索课名、关键词或编号','Search by title, term or number')}"><span aria-hidden="true">⌕</span></label></div>
<nav class="filters" aria-label="{tr('按期次筛选','Filter by series')}"><button class="filter" data-filter="0" aria-pressed="true">{tr('全部 72 课','All 72 lessons')}</button>"""
    for i in range(1,7):
        cover+=f'<button class="filter" aria-pressed="false" data-filter="{i}">0{i}　{season(i)}</button>'
    cover+='</nav><p id="message" role="status"></p>'
    for i in range(1,7):
        cover+=f'<section class="collection" id="s{i}" data-s="{i}"><div class="season"><div><div class="eyebrow">{episode(i)}　 /　{tile((i-1)*12+1)} – {tile(i*12)}</div><h2>{season(i)}</h2></div><p>{series_intro(i)}</p></div><div class="gallery">'
        for d in L[(i-1)*12:i*12]:
            k=d['id'];x=d[lang]
            words=h(' '.join([str(d['number']),k,d['unit'],d['zh']['title'],d['en']['title'],d['zh']['question'],d['en']['question'],d['zh']['mechanism'],d['en']['mechanism'],d['zh']['application'],d['en']['application'],F[d['sources'][0]]['name'],N[d['evidence']]['reference']]))
            cover+=f"""<a class="card" data-words="{words}" href="lessons/0{k}/index.html"><div class="thumb"><img src="../art/{k}-{lang}.webp" loading="lazy" alt=""></div><div class="caption"><span class="num">{k}</span><div><h3>{h(x['title'])}</h3><p>{h(x['question'])}</p></div></div></a>"""
        cover+='</div></section>'
    return head+cover+f"""</section><section class="about"><div><h2>{tr('关于这套课','About this edition')}</h2><p>{tr('每课都有可下载的主图、合成声音、时间标注与完整示例。声音由程序生成，角色和业务结果均为教学设定。听到的中文在英文版保留原音，旁边有英文释义。','Each lesson pairs a downloadable poster with synthesized audio, timed text and a worked example. Voices, characters and task records are illustrative. English pages retain the original sounds with English glosses.')}</p></div><div><h3>{tr('资料更新至 2026 年 12 月 13 日','Source notes updated December 13, 2026')}</h3><p>{tr('各课列出资料的日期和适用范围。六期共 72 课。初版规划保留立项时的状态，可用来查找 12 个方向的知识地图。','All 72 lessons are available. Source notes distinguish product announcements from research. The archived Chinese plan preserves its original planning status.')}</p><a href="https://github.com/H8AB/speech-ai-explained-visually">GitHub ↗</a>　<a href="../plan.html#map">{tr('查看原始课程规划','Original curriculum plan · 中文')} ↗</a></div></section></main>"""+footer('../')
def detail(id,title,body):
    return f'<details id="{id}"><summary>{h(title)}</summary><div class="more">{body}</div></details>'
def audio_block(d):
    keys=d['clips']
    sound=[clips[i] for i in keys]
    id=keys[0]
    payload={'items':sound,'lab':d['demo'],'index':d['number']}
    if d['demo']=='spectra':payload['spectra']={i:spectra[i] for i in keys}
    options=join(f'<button class="choice" data-choice="{j}" aria-pressed="{str(j==0).lower()}">{h(c[lang])}</button>' for j,c in enumerate(sound))
    rows=join(f'<span>{h(span(sound[0],j))}</span>' for j in range(len(sound[0]['spans'])))
    return f"""<div id="listen" class="audio"><div class="p-head"><b>{tr('听声音','Listen')}</b><small>{tr('合成示例','Synthesized audio')}</small></div>
<div class="choices">{options}</div>
<div id="tracks"></div><div class="signal"><svg aria-hidden="true" id="wave" viewBox="0 0 960 124" preserveAspectRatio="none"></svg><i id="needle"></i></div>
<div id="now">{rows}</div>
<audio controls id="player" preload="metadata" src="../../../audio/{id}.wav"></audio>
<div id="engine"></div>
<div class="downloads"><button id="slow">{tr('慢放','Slow')} · 0.75×</button><a id="wav" download href="../../../audio/{id}.wav">{tr('声音','Audio')} ↓</a><a id="vtt" download href="../../../audio/{id}.{lang}.vtt">{tr('字幕','Captions')} ↓</a></div></div>
<div id="transcript"></div><div id="lab"></div>{'<p class="small labnote">'+tr('试听使用合成音频。业务状态、评测成绩和费用为教学示例。','Synthesized clips. Task records, evaluation scores and costs are illustrative.')+'</p>' if d['number']>=37 else ''}
<script id="data" type="application/json">{render_json(payload)}</script>"""
def source_block(d):
    e=N[d['evidence']]
    doc=tr(e,e['en']);dt=e['date'] or tr('动态文档','Living documentation')
    nm=e['reference'] if lang=='zh' else e.get('name_en',e['reference'])
    source=f"""<p class="meta">{doc['kind']} · {dt}</p><p>{url(e['url'],nm+' ↗')}</p><p>{doc['claim']}</p><p>{d[lang]['application']}</p>
<p class="aside">{doc['limit']}</p><p class="meta" data-due="{e['review_on']}">{tr('核对','Checked')} {e['verified_at']} · {tr('复核','Review')} {e['review_on']}</p><h4>{tr('原理和方法','Methods and background')}</h4>"""
    for refid in d['sources']:
        src=F[refid]
        source+=f'<p>{url(src["url"],src["name"]+" ↗")}<br><small data-due="{src["review_on"]}">{tr("核对","Checked")} {src["verified_at"]} · {tr("复核","Review")} {src["review_on"]}</small></p>'
    return source
def course_link(d):
    return url(f"../0{d['id']}/index.html",d['id']+'　'+d[lang]['title'],'related')
def lesson(d):
    k=d['id'];i=d['number'];x=d[lang];img=f'../../../art/{k}-{lang}.webp';s=d['season']
    head=page_start(x['title'],'../../../',f'../../../{other}/lessons/0{k}/index.html',url('../../index.html#s'+str(s),tr('本期目录','This series'),'quiet'))
    t=''.join(x['steps'])+' '+x['gist']
    source=source_block(d)
    extra=''
    if d['prerequisites']:extra+=f'<p class="small">{tr("先读","Background")}</p>'+join(course_link(byunit[r]) for r in d['prerequisites'])
    math=[m for m in meta['math_cards'] if m['id'] in d['math']]
    if math:extra+=f'<p class="small">{tr("数学补充","Math notes")}</p>'+join(f'<p>{m["id"]} · {h(tr(m["title"],mathen[m["id"]][0]))}<br>{h(tr(m["example"],mathen[m["id"]][1]))}</p>' for m in math)
    summary=detail('text',tr('主图文字与声音说明','Poster in words and clip notes'),'<ul>'+join('<li>'+h(st)+'</li>' for st in x['steps'])+'</ul><p>'+h(x['gist'])+'</p><p>'+tr('主图里的曲线是示意，播放器显示每小段录音的峰值。录音由 eSpeak NG 或数学合成产生，便于重复对照。角色、字幕变化和业务状态为教学设定。','The poster uses schematic curves. Player bars show peak amplitudes from the actual file. Clips use eSpeak NG or mathematical synthesis. Speaker roles, caption revisions and task records are teaching examples.')+'</p>')
    summary+=detail('why',tr('原理与完整示例','How it works · worked example'),f'<p>{h(x["mechanism"])}</p><h4>{tr("跟着示例看","Follow the example")}</h4><p>{h(x["example"])}</p><h4>{tr("哪些条件会改变结果","What can change the result")}</h4><p>{h(x["boundary"])}</p>')
    summary+=detail('evidence',tr('实际应用与资料来源','In practice · sources'),source)
    if extra:summary+=detail('related',tr('前置知识与延伸阅读','Background and further reading'),extra)
    prev=course_link(L[i-2]) if i>1 else url('../../index.html',tr('课程首页','Home'),'related')
    nx=course_link(L[i]) if i<72 else url('../../index.html#library',tr('全部课程','Lesson library'),'related')
    return head+f"""<main id="main" class="wrap reader"><div class="eyebrow">{episode(s)}　/　{season(s)}　·　{k} / 72</div>
<h1>{h(x['title'])}</h1><p class="deck">{h(x['question'])}</p>
<div class="spread"><div class="sheet"><button id="zoom" aria-label="{tr('放大主图','Zoom poster')}"><img src="{img}" alt="{h(t)}"></button>
<div class="figuretools"><span>{tr('图中曲线为示意','Schematic illustration')}</span><button id="bigger">{tr('放大主图','Enlarge')} ⤢</button><a href="{img}" download>{tr('下载主图','Download')} ↓</a></div></div>
<div class="notes">{audio_block(d)}<div class="gist">{h(x['gist'])}</div>{summary}<div class="identifier">{d['unit']}　 /　{tr('基础课','Core lesson')}　·　{tr('中英双语','中文 / EN')}</div></div></div>
<nav class="next"><div><small>← {tr('上一页','Back')}</small>{prev}</div><div><small>{tr('接着读','Continue')} →</small>{nx}</div></nav></main>
<dialog id="viewer"><div class="dialogbar"><button id="fit">{tr('原始尺寸','Original size')}</button><button id="close">{tr('关闭','Close')} ×</button></div><div class="scroll"><img alt="{h(t)}" loading="lazy" src="{img}"></div></dialog>"""+footer('../../../')
mathen={
'M01':('Samples and time','At 16 kHz, 10 ms contains 160 samples. A sample index and a duration have different units.'),
'M02':('Power ratios and decibels','When signal power is ten times noise power, the signal-to-noise ratio is 10 dB. For amplitude ratios under equal impedance use 20 log₁₀.'),
'M03':('Windowing and frequency','A longer slice helps separate nearby frequencies, but it obscures the timing of brief changes.'),
'M04':('Time differences','Slide two recordings of a pulse against each other to find the most similar offset.'),
'M05':('Vectors and similarity','Positive multiples of a nonzero vector have cosine similarity one even when their lengths differ.'),
'M06':('Probability and edit distance','Higher probability on a correct label reduces its negative log loss. Edit distance counts errors in the selected output.'),
'M07':('Delay and percentiles','Sort 100 delays. Under the nearest-rank convention, the 95th is the 95th percentile.'),
'M08':('Sampling uncertainty','Eight out of nine and 800 out of 900 give the same proportion with different precision. Track repeated observations per listener.')}
for lang,other in [('zh','en'),('en','zh')]:
    caption_files()
    write(f'{lang}/index.html',home())
    for d in L:write(f'{lang}/lessons/0{d["id"]}/index.html',lesson(d))
for ext in ['js','css']:shutil.copyfile(ROOT/'site'/('course.'+ext),DOC/('course.'+ext))
write('index.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>图解智能语音</title><meta http-equiv="refresh" content="0;url=zh/index.html"><a href="zh/index.html">图解智能语音</a> · <a href="en/index.html">Speech AI</a></html>')
print('Built 144 lesson pages, 2 galleries, 114 caption files.')

