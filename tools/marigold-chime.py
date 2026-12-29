"""Rebuild the festival marigold impact bell using the original Sol click."""

import argparse
import wave
from pathlib import Path

import numpy as np


ART = Path(__file__).resolve().parents[1] / "current" / "art"
RATE = 44100


def render():
    with wave.open(str(ART / "dreamsong/sounds/sol.wav"), "rb") as source:
        if source.getframerate() != RATE or source.getsampwidth() != 2:
            raise ValueError("Expected a 44.1 kHz, 16-bit Sol sample")
        pcm = np.frombuffer(source.readframes(source.getnframes()), dtype="<i2")
        click = pcm.reshape((-1, source.getnchannels())).mean(axis=1) / 32768

    # Preserve the original partials, but shorten the release for rapid hits.
    t = np.arange(round(RATE * 0.420)) / RATE
    body = np.interp(t * RATE + 16, np.arange(len(click)), click)
    body *= (1 - np.exp(-t / 0.0018)) * np.exp(-t / 0.089)
    attack = 0.047 * np.sin(2 * np.pi * 2352 * t + 0.28)
    body += attack * (1 - np.exp(-t / 0.0009)) * np.exp(-t / 0.023)

    echoes = [
        (0.0193, 0.105), (0.0341, 0.083), (0.0537, 0.058), (0.0818, 0.050),
        (0.1166, 0.036), (0.1533, 0.024), (0.1897, 0.016),
    ]
    bell = body.copy()
    for delay, level in echoes:
        i = round(delay * RATE)
        bell[i:] += level * body[:-i]
    bell *= np.minimum(1, (0.42 - t) / 0.06) ** 2
    bell *= 0.46 / max(abs(bell))
    return np.rint(bell * 32767).astype("<i2").tobytes()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Destination WAV path")
    path = parser.parse_args().output
    frames = render()
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as dest:
        dest.setparams((1, 2, RATE, 0, "NONE", "NONE"))
        dest.writeframes(frames)


if __name__ == "__main__":
    main()
