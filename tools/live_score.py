"""Render the original /live scores. Run from the project root with numpy and lameenc installed."""
import functools
from pathlib import Path
import lameenc
import numpy as np

SR = 44100
TAU = np.pi * 2
rng = np.random.default_rng(1215)
folder = Path('live/music')
folder.mkdir(exist_ok=True)


@functools.lru_cache(maxsize=200)
def voice(kind, note):
    t = np.arange(SR * (8 if kind == 'bow' else 5), dtype=np.float32) / SR
    f = 440 * 2 ** ((note - 69) / 12)
    phase = TAU * t * f
    tone = np.zeros_like(t)
    if kind == 'bow':
        for detune in [-.005, -.003, 0, .003, .005]:
            p = phase * (1 + detune) + np.sin(t * (31 + 80 * detune) + rng.uniform(0, TAU)) * .16
            for i, level in enumerate([.38, .145, .088, .055, .025, .015], 1):
                tone += np.sin(p*i + rng.uniform(0, TAU)) * level
        tone *= (1 - np.exp(-t*2.4)) * (.9 + .1*np.sin(t*3.3))
    elif kind == 'bass':
        tone = np.sin(phase + .28*np.exp(-t*13)) + .23*np.sin(2*phase) + .12*np.sin(phase*3)*np.exp(-t*3)
        tone *= (1 - np.exp(-t*48)) * np.exp(-t*.78)
    else:
        # Two slightly detuned strings. Upper partials decay sooner than the fundamental.
        weights = [.72, .39, .21, .145, .072, .052, .043, .027, .018] if kind == 'felt' else [.84, .18, .32, .055, .015]
        for i, amp in enumerate(weights, 1):
            p = phase*i*(1 + .00009*i*i)
            rate = (1 + .43*i + .28*i*i) * (.47 if kind == 'felt' else .63) * (f/440)**.38
            tone += amp * (.55*np.sin(p) + .45*np.sin(p*1.0016)) * np.exp(-t*rate)
        if kind == 'keys':
            tone += .105*np.sin(phase*7.01)*np.exp(-t*15)
        tone *= (1 - np.exp(-t*245))
    return tone


@functools.lru_cache()
def drum(kind):
    t = np.arange(SR, dtype=np.float32) / SR
    air = rng.normal(0, 1, len(t)).astype(np.float32)
    if kind == 'kick':
        return np.sin(TAU*(53*t + 2.6*(1-np.exp(-52*t))))*np.exp(-t*13)
    if kind == 'rim':
        snap = np.sin(TAU*191*t)*.41*np.exp(-38*t)
        return (snap + np.convolve(air, [.17, .36, .28, .12], 'same')*np.exp(-24*t)) * (1-np.exp(-t*560))
    return np.diff(air, prepend=0) * .38 * np.exp(-t*53)


# bass, chord voicing (bottom to top), melody. Each slot in the melody is an eighth.
hills = [
    (38,[54,57,61,64],[78,0,76,74,0,69,0,0]),
    (33,[52,57,59,64],[0,69,73,76,0,0,73,0]),
    (35,[54,57,62,66],[74,0,78,0,81,0,83,0]),
    (30,[49,52,57,61],[0,81,78,76,0,0,0,0]),
    (31,[50,54,59,62],[71,0,74,0,81,0,78,0]),
    (38,[54,57,62,64],[76,0,0,74,0,0,69,0]),
    (28,[50,55,59,64],[67,0,69,71,0,76,0,74]),
    (33,[52,55,59,62],[0,73,0,0,0,69,73,76]),
]
city = [
    (32,[48,55,58,63],[67,0,0,70,0,72,75,0]),
    (34,[50,56,60,65],[74,0,72,0,0,70,0,0]),
    (31,[50,53,58,65],[0,65,67,0,70,0,0,67]),
    (36,[51,55,58,62],[0,63,0,0,0,0,62,0]),
    (29,[48,51,56,60],[65,0,67,68,0,0,70,0]),
    (34,[50,56,60,62],[0,74,0,70,0,0,68,0]),
    (39,[50,55,58,65],[67,0,0,0,65,0,63,0]),
    (36,[52,58,62,67],[0,0,67,0,64,0,0,63]),
]
coast = [
    (33,[52,55,59,60],[76,0,0,0,0,72,0,71]),
    (29,[48,52,55,57],[0,0,69,0,0,0,0,0]),
    (36,[52,55,59,62],[67,0,0,69,0,71,0,0]),
    (31,[50,55,57,59],[0,0,62,0,0,0,0,0]),
    (33,[48,52,55,59],[64,0,0,67,0,0,72,0]),
    (28,[47,50,55,59],[0,71,0,0,67,0,0,0]),
    (29,[48,52,57,60],[65,0,0,0,0,64,0,62]),
    (31,[50,55,57,62],[0,0,67,0,0,0,71,0]),
]


def render(name, bpm, changes):
    beat = 60 / bpm
    city_pop, nocturne = name == 'city', name == 'coast'
    n = round(SR*(128*beat + 5))
    mix = np.zeros((2,n), dtype=np.float32)
    wet = np.zeros((2,n), dtype=np.float32)

    def add(sound, at, volume, pan, length=5, send=.24):
        start = max(0,round((at*beat+.035+rng.normal(0,.009))*SR))
        size = min(n-start, len(sound), int(length*SR))
        if size <= 0:
            return
        src = sound[:size] * (volume*rng.uniform(.88, 1.04))
        tail = min(int(.28*SR),size//3)
        src[-tail:] *= np.linspace(1,0,tail)**2
        for i, gain in enumerate([np.sqrt(1-pan),np.sqrt(1+pan)]):
            mix[i,start:start+size] += src*gain
            wet[i,start:start+size] += src*gain*send

    for bar in range(32):
        b, part, row = 4*bar, bar//8, bar%8
        base, chord, line = changes[row]
        if bar == 31:
            base,chord,line = changes[0]
            line = [chord[2]+12,0,0,0,0,0,0,0]
        if part in (1,2):
            line = [chord[1]+12,0,line[0],chord[2]+12,0,0,chord[3]+12,0] if row%2==0 else line[2:]+[0,0]
        if part == 2 and row < 4:
            line = [0,0,0,0,chord[-2]+12,0,chord[-1]+12,0]
        def slot(i):
            return b + .5*i + (.06 if city_pop and i%2 else 0)
        keys = 'keys' if city_pop or nocturne else 'felt'
        for i, pitch in enumerate(line):
            if pitch:
                add(voice(keys,pitch),slot(i),.206 if not i%2 else .162,.06,2.65,.61)
                if part==2 or (part==3 and row<5):
                    add(voice('felt',pitch+12),slot(i)+.03,.038,-.24,1.8,.74)
        add(voice('bass',base),b,.165 if not city_pop else .235,0,beat*3.85,.06)
        if city_pop and bar<31:
            add(voice('bass',base+7),b+1.75,.14,0,beat*.7,.05)
            add(voice('bass',base+12),b+2.56,.18,0,beat*1.3,.05)
            for i in (0,3,6):
                for j,pitch in enumerate(chord):
                    add(voice('keys',pitch),slot(i)+j*.011,.095 if i==0 else .051,(j-1.5)*.22,.68,.31)
        else:
            pattern=[0,1,2,3,1,2,3,2] if row%2==0 else [0,2,1,3,2,1,3,2]
            for i,j in enumerate(pattern):
                if i and (bar==31 or (nocturne and i%2) or (part==0 and i in (3,6))):
                    continue
                add(voice('felt',chord[j]),slot(i),.091 if i%2==0 else .053,(j-1.6)*.27,2.8,.5)
        for j,pitch in enumerate(chord):
            vol = .028 if city_pop or part==0 else .061
            if j!=1:
                add(voice('bow',pitch),b,vol,(j-1.45)*.48,beat*4+1.05,.72)
        if 4<=bar<30 and (city_pop or part in (1,2)):
            punch = 1 if city_pop else .37 if nocturne else .54
            for i in ([0,3,5] if city_pop else [0,4]):
                add(drum('kick'),slot(i),punch*.32,0,send=.02)
            for i in ([2,6] if city_pop else [4]):
                add(drum('rim'),slot(i)+.028,punch*.132,.14,send=.54)
            for i in range(8):
                add(drum('hat'),slot(i),punch*(.056 if i%2 else .026),-.39 if i%2 else .35,send=.12)
    for i in range(2):
        # Diffuse stereo room and a quiet, beat-synchronised return.
        impulse = rng.normal(0,1,SR*3).astype(np.float32)*np.exp(-np.arange(SR*3)/SR*2.25)
        impulse[:1450]=0
        impulse /= np.linalg.norm(impulse)
        size = 1 << ((n+len(impulse)).bit_length())
        fft = np.fft.rfft(wet[i],size)*np.fft.rfft(impulse,size)
        mix[i] += np.fft.irfft(fft,size)[:n]*.48
        delay = round(SR*beat*(.75 if i else 1.5))
        mix[i,delay:] += wet[1-i,:-delay]*.19
    mix[:,-SR*4:] *= np.linspace(1,0,SR*4)
    mix = np.tanh(mix*1.34)
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(144)
    encoder.set_in_sample_rate(SR)
    encoder.set_channels(2)
    encoder.set_quality(2)
    encoded = encoder.encode((mix.T*30400).astype('<i2').tobytes()) + encoder.flush()
    (folder/(name+'.mp3')).write_bytes(encoded)
    print(name,round(n/SR,1),'seconds',round(10*np.log10(np.mean(mix**2)),1),'dB RMS',len(encoded),flush=True)


if __name__ == '__main__':
    render('hills',82,hills)
    render('city',94,city)
    render('coast',68,coast)
