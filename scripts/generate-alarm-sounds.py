"""Membuat 6 suara alarm paket KAWAL (sintesis murni, tanpa lisensi pihak ketiga).

Jalankan dari akar proyek:  python scripts/generate-alarm-sounds.py
Hasil: android/app/src/main/res/raw/alarm_*.wav (mono, 22.05 kHz, 16-bit).
Tiap berkas adalah satu frasa pendek; MediaPlayer mengulangnya sampai alarm dimatikan.
"""
import math
import os
import random
import struct
import wave

RATE = 22050
OUT = os.path.join("android", "app", "src", "main", "res", "raw")
random.seed(7)


def blank(seconds):
    return [0.0] * int(RATE * seconds)


def mix(buf, start_s, samples, gain=1.0):
    i0 = int(start_s * RATE)
    for i, v in enumerate(samples):
        j = i0 + i
        if j >= len(buf):
            break
        buf[j] += v * gain


def tone(freq, dur, partials, decay, attack=0.004):
    """Nada dengan beberapa parsial (rasio, amplitudo) dan peluruhan eksponensial."""
    n = int(RATE * dur)
    out = []
    for i in range(n):
        t = i / RATE
        env = math.exp(-decay * t) * min(1.0, t / attack)
        s = 0.0
        for ratio, amp in partials:
            s += amp * math.sin(2 * math.pi * freq * ratio * t)
        out.append(s * env)
    return out


def square(freq, dur, duty=0.5):
    n = int(RATE * dur)
    out = []
    for i in range(n):
        t = i / RATE
        phase = (t * freq) % 1.0
        env = min(1.0, t / 0.002) * min(1.0, (dur - t) / 0.004)
        out.append((1.0 if phase < duty else -1.0) * env)
    return out


def knock(freq, dur=0.25):
    """Pukulan kayu: sentakan derau singkat + badan kayu yang cepat meluruh."""
    body = tone(freq, dur, [(1, 1.0), (2.3, 0.45), (3.9, 0.2)], decay=26)
    click = [(random.random() * 2 - 1) * math.exp(-t / RATE * 400) for t in range(int(RATE * 0.02))]
    for i, v in enumerate(click):
        body[i] += v * 0.6
    return body


def save(name, buf, peak=0.85):
    m = max(abs(v) for v in buf) or 1.0
    k = peak / m
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name + ".wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v * k)) * 32767)) for v in buf))
    print(f"{path}  {os.path.getsize(path) // 1024} KB")


BELL = [(1, 1.0), (2.76, 0.5), (5.4, 0.25), (8.93, 0.12)]

# Bel Kampus: empat nada naik, volume membesar sedikit demi sedikit.
b = blank(5.0)
for i, f in enumerate([523.25, 659.25, 783.99, 1046.5]):
    mix(b, 0.15 + i * 0.7, tone(f, 2.2, BELL, decay=2.2), gain=0.6 + i * 0.13)
save("alarm_bel_kampus", b)

# Kentongan: pola tok - tok-tok - tok (kayu rongga).
b = blank(3.2)
for t, f, g in [(0.1, 210, 1.0), (0.7, 250, 0.9), (1.0, 250, 0.9), (1.7, 190, 1.0)]:
    mix(b, t, knock(f), gain=g)
for t, f, g in [(2.2, 210, 0.9), (2.5, 250, 0.8)]:
    mix(b, t, knock(f), gain=g)
save("alarm_kentongan", b)

# Marimba Pagi: arpeggio C mayor naik lalu turun, riang.
b = blank(4.0)
notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25]
for i, f in enumerate(notes):
    mix(b, 0.1 + i * 0.32, tone(f, 0.9, [(1, 1.0), (4.0, 0.3), (9.2, 0.08)], decay=7))
save("alarm_marimba_pagi", b)

# Pulse 8-bit: tiga bip persegi tegas, jeda, ulang.
b = blank(2.2)
for i in range(3):
    mix(b, 0.05 + i * 0.22, square(880, 0.13, 0.25), gain=0.7)
for i in range(2):
    mix(b, 1.0 + i * 0.22, square(1174.66, 0.13, 0.25), gain=0.7)
save("alarm_pulse_8bit", b)

# Gong Tegas: satu gong rendah panjang.
b = blank(6.0)
GONG = [(1, 1.0), (1.51, 0.7), (2.0, 0.55), (2.63, 0.4), (3.47, 0.25), (4.2, 0.12)]
mix(b, 0.05, tone(110, 5.8, GONG, decay=0.9, attack=0.02))
save("alarm_gong_tegas", b)

# Mekanik: jam weker klasik, dua nada logam bergetar cepat.
b = blank(3.0)
HIT = [(1, 1.0), (2.4, 0.6), (3.7, 0.4), (5.9, 0.2)]
for i in range(int(1.9 / 0.045)):
    f = 1760 if i % 2 == 0 else 1980
    mix(b, 0.05 + i * 0.045, tone(f, 0.12, HIT, decay=30), gain=0.8)
save("alarm_mekanik", b)
