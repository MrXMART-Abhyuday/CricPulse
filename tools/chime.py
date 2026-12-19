"""Generate a short, two-note PCM chime for Firefox's media player."""
import io
import math
import struct
import wave


def wav():
    result = io.BytesIO()
    with wave.open(result, 'wb') as sound:
        rate = 24000
        sound.setparams((1, 2, rate, 0, 'NONE', ''))
        samples = []
        for index in range(int(rate * .55)):
            v = 0.0
            for delay, hz in [(0, 740), (.12, 1108)]:
                t = index / rate - delay
                if 0 <= t < .4:
                    envelope = min(1, t / .015) * math.exp(-20 * max(0, t - .015))
                    v += .2 * math.sin(t * hz * 2 * math.pi) * envelope
            samples.append(struct.pack('<h', round(v * 32767)))
        sound.writeframes(b''.join(samples))
    return result.getvalue()
