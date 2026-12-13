"""Reproduce the annotated pause example with integer sample offsets."""
from pathlib import Path
import json
import wave

root=Path(__file__).resolve().parents[1]
a=json.loads((root/'assets/audio.json').read_text(encoding='utf-8'))
b=json.loads((root/'curriculum/blueprint.json').read_text(encoding='utf-8'))['sample']
with wave.open(str(root/b['audio']),'rb') as f:
    rate=f.getframerate()
    pause=a['second_start']-a['first_end']
    f.setpos(a['first_end'])
    assert rate==a['sample_rate'] and not any(f.readframes(pause))
    assert pause*1000==b['pause_ms']*rate

def segment(ms):
    # Equality goes to speech in this example.
    first=a['first_end']/rate+ms/1000
    last=a['second_end']/rate+ms/1000
    if ms*rate<pause*1000:
        return [(first,b['transcript'][0]),(last,b['transcript'][1])]
    return [(last,''.join(b['transcript']))]

if __name__=='__main__':
    assert len(segment(599))==2 and len(segment(600))==1 and len(segment(601))==1
    print(f'句中静音 {pause} 个采样点，共 {1000*pause/rate:.0f} 毫秒。')
    for ms in [400,600,800]:
        print(f'等待 {ms} 毫秒')
        for time,chunk in segment(ms):
            print(f'  {time:.3f} 秒提交「{chunk}」')

