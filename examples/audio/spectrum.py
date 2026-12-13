"""Generate compact spectrograms for the lesson reader. Requires numpy."""
from pathlib import Path
import base64,json,wave,numpy as np
root=Path(__file__).resolve().parents[2]
D=root/'docs/audio'
data={}
for key in ['vowels','meet']:
    with wave.open(str(D/(key+'.wav')),'rb') as f:
        assert f.getframerate()==16000
        x=np.frombuffer(f.readframes(f.getnframes()),'<i2').astype(float)
    frames=np.lib.stride_tricks.sliding_window_view(x,400)[::160]
    power=np.abs(np.fft.rfft(frames*np.hanning(400),n=512,axis=1))[:,:129]**2
    db=10*np.log10(np.maximum(power/power.max(),1e-6))
    arr=np.flipud(np.round((db.T+60)*255/60).astype('uint8'))
    data[key]=dict(cols=arr.shape[1],rows=arr.shape[0],values=base64.b64encode(arr.tobytes()).decode())
(root/'content/spectra.json').write_text(json.dumps(data,sort_keys=True)+'\n')

