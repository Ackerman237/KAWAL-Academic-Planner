"""Olah suara unduhan (WAV) menjadi suara aplikasi dan alarm.

Pakai: python scripts/olah-suara.py [folder-wav-sumber]
Tanpa folder, hanya marimba-warn yang dibuat ulang (dari marimba-done).
Nama berkas sumber: <set>-<tap|done|warn>.wav dan alarm_<nama>.wav. Sumbernya: assets/sounds/SUMBER.md.
Hasil: mono 22.05 kHz 16-bit di assets/sounds/ dan android/app/src/main/res/raw/.
"""
import os
import sys
import wave

import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
RATE = 22050
# Puncak per peran: ketukan sengaja jauh lebih pelan daripada berhasil/gagal.
PEAK = {"tap": 0.16, "done": 0.42, "warn": 0.42, "alarm": 0.9}
# Jeda di ujung alarm supaya pengulangannya terasa bernapas, bukan bertabrakan.
ALARM_REST = 0.7


def read(path):
    with wave.open(path, "rb") as w:
        channels, width, rate, frames = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
        raw = w.readframes(frames)
    assert width == 2, f"{path}: harus 16-bit"
    data = np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32768
    return data.reshape(-1, channels).mean(axis=1), rate


def resample(data, rate):
    if rate == RATE:
        return data
    size = int(round(len(data) * RATE / rate))
    spectrum = np.fft.rfft(data)[: size // 2 + 1]
    return np.fft.irfft(spectrum, size) * size / len(data)


def trim(data, floor=0.01):
    loud = np.nonzero(np.abs(data) > floor * np.abs(data).max())[0]
    return data[max(0, loud[0] - int(0.004 * RATE)): loud[-1] + int(0.02 * RATE)]


def fade(data, head, tail):
    out = data.copy()
    a, b = min(len(out), int(head * RATE)), min(len(out), int(tail * RATE))
    out[:a] *= np.linspace(0, 1, a)
    out[len(out) - b:] *= np.linspace(1, 0, b) ** 2
    return out


def process(data, role):
    data = trim(data)
    if role == "alarm":
        data = fade(data, 0.25, 0.9)
        data = np.concatenate([data, np.zeros(int(ALARM_REST * RATE))])
        # Samakan kerasnya antar nada (RMS), lalu batasi puncaknya.
        rms = np.sqrt(np.mean(data ** 2))
        data = data * min(0.2 / rms, PEAK[role] / np.abs(data).max())
    else:
        data = fade(data, 0.002, 0.04)
        data = data * PEAK[role] / np.abs(data).max()
    return data


def save(path, data):
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((np.clip(data, -1, 1) * 32767).astype("<i2").tobytes())


def marimba_warn():
    """Gagal = dua ketukan marimba yang turun, dibuat dari nada "berhasil"."""
    folder = os.path.join(ROOT, "assets", "sounds")
    note = trim(read(os.path.join(folder, "marimba-done.wav"))[0])
    # Kecepatan putar < 1 menurunkan nada: ketukan kedua lebih rendah dari yang pertama.
    first, second = (resample(note, RATE * speed)[: int(0.42 * RATE)] for speed in (0.6, 0.45))
    out = np.zeros(int(0.17 * RATE) + len(second))
    out[: int(0.17 * RATE)] += fade(first, 0.002, 0.04)[: int(0.17 * RATE)]
    out[int(0.17 * RATE):] += second
    out = process(out, "warn")
    save(os.path.join(folder, "marimba-warn.wav"), out)
    print(f"marimba-warn {len(out) / RATE:6.2f} dtk")


def main(source):
    for name in sorted(os.listdir(source)):
        stem, ext = os.path.splitext(name)
        if ext != ".wav":
            continue
        alarm = stem.startswith("alarm_")
        role = "alarm" if alarm else stem.rsplit("-", 1)[1]
        folder = os.path.join(ROOT, "android", "app", "src", "main", "res", "raw") if alarm else os.path.join(ROOT, "assets", "sounds")
        data, rate = read(os.path.join(source, name))
        out = process(resample(data, rate), role)
        save(os.path.join(folder, name), out)
        print(f"{stem:24} {len(out) / RATE:6.2f} dtk  puncak {np.abs(out).max():.2f}")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        main(sys.argv[1])
    marimba_warn()
