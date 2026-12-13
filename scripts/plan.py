"""Build the portable curriculum preview and check its source files (Python 3.9+)."""
from pathlib import Path
from datetime import date,datetime,timedelta,timezone
import json,base64,wave,struct,sys,argparse

root=Path(__file__).resolve().parents[1]
def read(name):return (root/name).read_text(encoding='utf-8')
B=json.loads(read('curriculum/blueprint.json'))
A=json.loads(read('assets/audio.json'))
tracks=B['tracks']
units={u['id']:u for t in tracks for u in t['units']}
order=[i for s in B['seasons'] for i in s['units']]
records=B['evidence']+B['sources']
def today():
 return datetime.now(timezone(timedelta(hours=8))).date()
def review(d):
 result=[]
 for e in records:
  if date.fromisoformat(e['review_on'])<=d:
   msg=f"{e.get('id',e.get('school'))} | {e['review_on']} | {e['url']} | "+', '.join(e['units'])
   result.append(msg)
 return result
def verify():
 assert len(tracks)==12 and len(units)==len(order)==len(set(order))==72
 assert len(B['seasons'])==6 and all(len(s['units'])==12 for s in B['seasons'])
 assert len(B['pilot'])==12 and [x['unit'] for x in B['pilot']]==order[:12]
 assert set(order)==set(units) and len(B['levels'])==6
 for t in tracks:
  assert [u['id'] for u in t['units']]==[t['id']+'-L'+str(j) for j in range(6)]
  assert set(t['case_ids'])<={c['id'] for c in B['cases']}
 for i,key in enumerate(order):
  u=units[key]
  assert key.endswith(u['level']) and u['sequence']==i+1 and u['season']==1+i//12
  assert set(u['prerequisites'])<=set(order[:i]),key
  assert len(u['prerequisites'])==len(set(u['prerequisites']))
  assert set(u['math_cards'])=={c['id'] for c in B['math_cards'] if key in c['units']}
  assert all(u[k] for k in ('knowledge','visual','title','status'))
 assert all(t['unit'] in units for t in B['topics'])
 for p in B['paths']+B['cases']:
  route=p['with_prerequisites']
  need=set(p.get('focus',p.get('route')))
  for i in reversed(order):
   if i in need:need.update(units[i]['prerequisites'])
  assert route==[i for i in order if i in need]
 for e in records:
  assert set(e['units'])<=set(order) and e['units'] and e['url'].startswith('https://')
  d=date.fromisoformat(e['verified_at'])
  assert d<date.fromisoformat(e['review_on'])
  if e.get('date'):assert date.fromisoformat(e['date'])<=d
 for p in B['pilot']+B['seasons']:
  a=set(p.get('units',[p.get('unit')]))
  assert p['evidence'] and set(p['evidence'])=={e['id'] for e in B['evidence'] if a&set(e['units'])}
  if 'unit' in p:assert units[p['unit']]['title']==p['title']
 assert len({e['id'] for e in B['evidence']})==len(B['evidence'])
 assert (root/B['sample']['poster']).read_bytes().startswith(b'\x89PNG')
 with wave.open(str(root/B['sample']['audio'])) as f:
  assert f.getnchannels()==1 and f.getsampwidth()==2 and f.getframerate()==A['sample_rate']
  n=f.getnframes()
  pcm=struct.unpack(f'<{n}h',f.readframes(n))
 assert n==A['frames'] and 0<A['first_end']<A['second_start']<A['second_end']<n
 gap=pcm[A['first_end']:A['second_start']]
 assert not any(gap) and not any(pcm[A['second_end']:])
 assert max(pcm[:A['first_end']])>0 and max(pcm[A['second_start']:A['second_end']])>0
 assert len(gap)*1000==A['sample_rate']*B['sample']['pause_ms']
 assert B['sample']['thresholds_ms']==[400,800] and B['sample']['pause_ms']==600
 assert n-A['second_end']>=A['sample_rate']
 return pcm

def asset(name,mime):
 return 'data:'+mime+';base64,'+base64.b64encode((root/name).read_bytes()).decode()
def make(pcm):
 template=read('site/index.html')
 peak=max(map(abs,pcm))
 n=len(pcm)
 bins=280
 wav=[round(max(map(abs,pcm[j*n//bins:(j+1)*n//bins]))/peak,4) for j in range(bins)]
 safe=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
 for token,value in [('STYLE',read('site/style.css')),('SCRIPT',read('site/app.js')),
                    ('DATA',safe(B)),('AUDIO_META',safe(dict(**A,peaks=wav))),
                    ('WAV',asset(B['sample']['audio'],'audio/wav')),('POSTER',asset(B['sample']['poster'],'image/png'))]:
  assert '@@'+token+'@@' in template
  template=template.replace('@@'+token+'@@',value)
 return template
def main():
 ap=argparse.ArgumentParser()
 ap.add_argument('--check',action='store_true')
 ap.add_argument('--due',action='store_true')
 ap.add_argument('--as-of',type=date.fromisoformat,default=today())
 args=ap.parse_args()
 pcm=verify()
 html=make(pcm)
 if args.check:
  assert read('docs/plan.html')==html,'Rebuild docs/plan.html'
 else:
  (root/'docs').mkdir(exist_ok=True)
  (root/'docs/plan.html').write_text(html,encoding='utf-8')
 print(f"{len(order)} units / {len(B['pilot'])} pilot briefs / {len(records)} references / 600 ms pause. Checks passed.")
 overdue=review(args.as_of)
 print(f"{len(overdue)} due on {args.as_of} or earlier.")
 for item in overdue:print(item)
 if args.due and overdue:sys.exit(2)
if __name__=='__main__':main()

