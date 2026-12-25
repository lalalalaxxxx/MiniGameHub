"""Original short mechanical and energy effects for the factory level."""
from pathlib import Path
import math
import random
import struct
import wave

DEST = Path(__file__).resolve().parents[1] / 'assets/audio/storm'
RATE = 32000


def effect(name, length, *layers):
    rng = random.Random(name)
    buf = [0.] * round(length * RATE)
    # Each impact is a decaying resonator, noise transient and downward pitch sweep.
    for delay, gain, pitch, bend, life, noise in layers:
        phase = low = 0
        for i in range(round(delay * RATE), len(buf)):
            t = i / RATE - delay
            phase += math.tau * (pitch + bend * math.exp(-t * 86)) / RATE
            low = low * .82 + .18 * rng.uniform(-1, 1)
            tone = math.sin(phase) + .27 * math.sin(phase * 2.32)
            transient = rng.uniform(-1, 1) * math.exp(-45 * t) + low * 2.2
            buf[i] += gain * ((1-noise)*tone + noise*transient) * math.exp(-t / life)
    samples = []
    for i, value in enumerate(buf):
        envelope = min(1, i / 16, (len(buf)-1-i) / 260)
        samples.append(round(math.tanh(value) * 26100 * envelope))
    with wave.open(str(DEST / (name + '.wav')), 'wb') as out:
        out.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        out.writeframes(struct.pack('<%dh' % len(samples), *samples))


if __name__ == '__main__':
    DEST.mkdir(exist_ok=True, parents=True)
    click = (0, .86, 1380, 590, .012, .74)
    effect('rifle', .21, click, (0, 1.27, 112, 710, .037, .49), (.04, .35, 267, 85, .026, .7))
    effect('scatter', .44, click, (0, 1.7, 75, 290, .079, .69),
           (.012, 1.21, 123, 435, .046, .76), (.26, .56, 811, 155, .023, .86))
    effect('sniper', .59, click, (0, 1.57, 89, 530, .081, .38),
           (.026, .36, 790, 1980, .074, .28), (.127, .41, 156, 385, .11, .83))
    effect('pistol', .19, click, (0, 1.37, 192, 854, .029, .39))
    effect('shoot', .31, (0, .98, 314, 1259, .057, .21))
    effect('hit', .2, (0, 1.1, 987, 457, .019, .29), (.009, .48, 2230, 160, .034, .18))
    effect('crash', .56, (0, 1.8, 54, 380, .119, .82), (.056, .86, 109, 121, .082, .76))
    effect('rotate', .46, click, (.12, .78, 1218, 209, .052, .91), (.28, 1.16, 345, 360, .048, .79))
    effect('drop', .22, (0, 1.2, 276, 280, .032, .74), (.042, 1.05, 663, 759, .019, .64))
    effect('merge', .44, (0, 1.2, 286, -221, .123, .22), (.06, .5, 430, -322, .11, .3))
