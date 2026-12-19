"""Synthesize three sets of short, original launch and combination cues."""
from math import exp, pi, sin
from pathlib import Path
import struct
import wave

RATE = 24000
OUT = Path(__file__).resolve().parents[1] / 'assets' / 'audio'
# Delay, frequency, glide in Hz per second, decay, harmonic strength
SCORES = {
    'critterdrop': {
        'drop': [(0, 460, -1350, 26, .27)],
        'merge': [(0, 523, -18, 12, .35), (.085, 784, 10, 10, .22)],
    },
    'bubblebay': {
        'drop': [(0, 305, 2300, 17, .12)],
        'merge': [(0, 380, 1800, 16, .08), (.068, 560, 2900, 14, .09)],
    },
    'orbitmerge': {
        'drop': [(0, 790, -2750, 17, .18)],
        'merge': [(0, 392, 0, 9, .38), (.062, 587, 0, 10, .3), (.13, 784, 0, 10, .23)],
    },
}


def note(t, frequency, glide, decay, overtone):
    if t <= 0:
        return 0
    phase = 2 * pi * (frequency * t + glide * t ** 2 / 2)
    return min(t * 210, 1) * exp(-decay * t) * (sin(phase) + overtone * sin(2.01 * phase))


for game, cues in SCORES.items():
    folder = OUT / game
    folder.mkdir(exist_ok=True)
    for name, score in cues.items():
        size = int(RATE * (.27 if name == 'drop' else .56))
        samples = [sum(note(i / RATE - delay, *voice) for delay, *voice in score)
                   * min(1, (size - 1 - i) / 300) for i in range(size)]
        gain = 18300 / max(map(abs, samples))
        with wave.open(str(folder / (name + '.wav')), 'wb') as output:
            output.setparams((1, 2, RATE, size, 'NONE', ''))
            output.writeframes(struct.pack('<%dh' % size, *(round(x * gain) for x in samples)))
