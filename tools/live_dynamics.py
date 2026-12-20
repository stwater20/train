"""Build a small level envelope from the final /live MP3s, using ffmpeg or macOS afconvert."""
import base64
import json
import math
import shutil
import subprocess
import tempfile
import wave
from array import array
from pathlib import Path

MUSIC = Path(__file__).resolve().parents[1] / 'live/music'
HZ = 20


def levels(song, dest):
    if shutil.which('ffmpeg'):
        subprocess.run(['ffmpeg', '-v', 'error', '-i', song, '-c:a', 'pcm_s16le', dest], check=True)
    else:
        subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16', song, dest], check=True)
    rms = []
    with wave.open(str(dest)) as f:
        while samples := array('h', f.readframes(f.getframerate() // HZ)):
            rms.append(math.sqrt(sum(x*x for x in samples) / len(samples)))
    peak = sorted(rms)[int(len(rms) * .98)] or 1
    return base64.b64encode(bytes(min(255, round(255*x/peak)) for x in rms)).decode('ascii')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as folder:
        tracks = {p.stem: levels(p, Path(folder) / (p.stem+'.wav')) for p in sorted(MUSIC.glob('*.mp3'))}
    (MUSIC/'dynamics.json').write_text(json.dumps(dict(hz=HZ, tracks=tracks))+'\n')
