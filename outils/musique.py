#!/usr/bin/env python3
"""Compose et rend les musiques de Sporée dans jeu/musique/*.mp3. Usage : python3 outils/musique.py [morceau…]   (numpy, scipy, ffmpeg)
Les mélodies sont écrites à la main plus bas : (note, durée en temps). Pour remplacer un morceau, déposer un mp3 du même nom."""
import os, subprocess, sys, wave
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
SR = 44100; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'jeu', 'musique'); rng = np.random.default_rng(7)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n): return 12 * (int(n[-1]) + 1) + NOTE[n[0]] + (n[1] == '#') - (n[1] == 'b')
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(x, f, kind='low', o=2): return sosfilt(butter(o, np.array(f) / (SR / 2), kind, output='sos'), x)
def T(d): return np.arange(int(SR * d)) / SR
def edge(x, a, r):  # attaque et relâche en douceur
    n = len(x); a = min(n // 2, max(1, int(a * SR))); r = min(n // 2, max(1, int(r * SR))); e = np.ones(n); e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2; e[-r:] = np.cos(np.linspace(0, np.pi / 2, r)) ** 2; return x * e
# ---- instruments : (fréquence, durée tenue) -> son
def kalimba(f, d):
    t = T(2.2); x = np.sin(2 * np.pi * f * t) * np.exp(-t * 2.6) + 0.22 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 5) + 0.16 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 16); return edge(x + 0.25 * filt(rng.normal(size=len(t)), 900) * np.exp(-t * 90), 0.002, 0.3)
def marimba(f, d):
    t = T(1.3); return edge(np.sin(2 * np.pi * f * t) * np.exp(-t * 5) + 0.3 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t * 14) + 0.06 * np.sin(2 * np.pi * 9.2 * f * t) * np.exp(-t * 40), 0.002, 0.2)
def cloche(f, d):
    t = T(3.6); return edge(sum(a * np.sin(2 * np.pi * f * r * t + p) * np.exp(-t * k) for r, a, k, p in ((1, 1, 1.3, 0), (2.001, 0.42, 1.9, 1), (3.01, 0.16, 3.2, 2), (4.2, 0.09, 5, 0), (6.8, 0.04, 9, 1))), 0.004, 0.8)
def flute(f, d):
    t = T(d + 0.18); v = 1 + 0.0055 * np.sin(2 * np.pi * 5.1 * t) * np.clip((t - 0.25) * 2.5, 0, 1); p = 2 * np.pi * np.cumsum(f * v * (1 - 0.018 * np.exp(-t * 28))) / SR
    x = np.sin(p) + 0.2 * np.sin(2 * p) + 0.09 * np.sin(3 * p) + 0.02 * np.sin(4 * p); s = filt(rng.normal(size=len(t)), [max(200, f * 0.8), min(9000, f * 3.2)], 'band') * (0.09 + 0.3 * np.exp(-t * 22)); return edge(x * (0.85 + 0.15 * np.sin(2 * np.pi * 5.1 * t - 1)) + s, 0.055, 0.17)
def oud(f, d):  # corde pincée, Karplus-Strong
    n = int(SR * 2.4); L = SR / f; N = int(L + 0.5); b = filt(rng.uniform(-1, 1, N * 2), 3800)[N:]; b -= b.mean(); x = np.zeros(n); x[:N] = b; a = 0.996
    for i in range(N, n, N - 1):
        m = min(N - 1, n - i); s = x[i - N:i - N + m + 1]; x[i:i + m] = a * 0.5 * (s[:m] + s[1:m + 1]) if len(s) > m else a * s[:m]
    r = (N - 0.5) / L; x = np.interp(np.arange(n) * r, np.arange(n), x); return edge(filt(x, [70, 5200], 'band') * 2.2, 0.001, 0.4)
def nappe(f, d):
    t = T(d + 1.4); x = sum(sum(np.sin(2 * np.pi * f * k * (1 + dt) * t + rng.uniform(0, 6)) / k ** 1.9 for k in range(1, 7)) for dt in (-0.0032, 0, 0.0037)) / 3; return edge(filt(x, 150, 'high'), min(1.1, d * 0.5), 1.3) * 0.62
def choeur(f, d):
    t = T(d + 0.7); x = 0
    for dt in (-0.005, 0.0015, 0.006):
        p = 2 * np.pi * np.cumsum(f * (1 + dt) * (1 + 0.004 * np.sin(2 * np.pi * (4.6 + dt * 60) * t + dt * 900))) / SR
        x = x + sum(np.sin(k * p) * (np.exp(-((k * f - 420) / 260) ** 2) + 0.35 * np.exp(-((k * f - 900) / 260) ** 2) + 0.05) for k in range(1, 9))
    return edge(x / 3, 0.22, 0.6)
def basse(f, d):
    t = T(min(d + 0.25, 2.2)); return edge((np.sin(2 * np.pi * f * t) + 0.45 * np.sin(4 * np.pi * f * t) * np.exp(-t * 3) + 0.16 * np.sin(6 * np.pi * f * t) * np.exp(-t * 6)) * np.exp(-t * 1.3), 0.006, 0.2)
def cordes(f, d):
    t = T(d + 0.09); x = sum(((f * (1 + dt) * t + dt * 77) % 1 * 2 - 1) for dt in (-0.004, 0.0, 0.005)) / 3; return edge(filt(x, min(2600, f * 9)), 0.018, 0.08)
def cor(f, d):
    t = T(d + 0.25); p = 2 * np.pi * np.cumsum(f * (1 + 0.003 * np.sin(2 * np.pi * 4.8 * t) * np.clip(t * 2 - 0.6, 0, 1))) / SR; b = 0.35 + 0.65 * np.clip(t * 7, 0, 1); return edge(sum(np.sin(k * p) * b ** k / k ** 1.15 for k in range(1, 8)) * 0.8, 0.045, 0.22)
def tambour(f, d):
    t = T(1.1); return edge(np.sin(2 * np.pi * (f * t + f * 0.09 * (1 - np.exp(-t * 26)))) * np.exp(-t * 5.5) + 0.5 * filt(rng.normal(size=len(t)), 700) * np.exp(-t * 34), 0.001, 0.2)
def daf(f, d):
    t = T(0.5); return edge(0.9 * np.sin(2 * np.pi * 92 * t * (1 + 0.25 * np.exp(-t * 40))) * np.exp(-t * 10) + 0.25 * filt(rng.normal(size=len(t)), [300, 1400], 'band') * np.exp(-t * 30), 0.001, 0.1)
def tak(f, d):
    t = T(0.22); return edge(filt(rng.normal(size=len(t)), [900, 4200], 'band') * np.exp(-t * 42) + 0.3 * np.sin(2 * np.pi * 410 * t) * np.exp(-t * 45), 0.001, 0.05)
def grelot(f, d):
    t = T(0.12); return edge(filt(rng.normal(size=len(t)), 5200, 'high') * np.exp(-t * 48), 0.004, 0.03)
def bois(f, d):
    t = T(0.18); return edge(np.sin(2 * np.pi * f * t) * np.exp(-t * 42) + 0.4 * np.sin(2 * np.pi * 2.7 * f * t) * np.exp(-t * 60), 0.001, 0.04)
class Morceau:
    def __init__(s, bpm, temps, bars, tail=4): s.b = 60 / bpm; s.m = temps; n = int(SR * (s.b * temps * bars + tail)); s.sec = np.zeros((2, n)); s.rev = np.zeros((2, n)); s.len = s.b * temps * bars; s.memo = {}
    def n(s, ins, bar, beat, note, d=1, v=0.5, pan=0.0, r=0.3, jeu=0.008):
        m = midi(note) if isinstance(note, str) else note; key = (ins.__name__, m, round(d, 3), rng.integers(3) if ins in (oud, tak, grelot, kalimba) else 0)
        if key not in s.memo: s.memo[key] = ins(hz(m), d * s.b)
        x = s.memo[key] * v * (1 + rng.uniform(-0.09, 0.09)); i = max(0, int(SR * ((bar * s.m + beat) * s.b + rng.normal() * jeu))); x = x[:s.sec.shape[1] - i]; L, R = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        s.sec[0, i:i + len(x)] += x * L; s.sec[1, i:i + len(x)] += x * R; s.rev[0, i:i + len(x)] += x * L * r; s.rev[1, i:i + len(x)] += x * R * r
    def air(s, ins, bar, notes, v=0.5, pan=0.0, r=0.35, oct=0, leg=0.95):
        p = 0
        for nt, d in notes:
            if nt: s.n(ins, bar, p, midi(nt) + 12 * oct, d * leg, v * (1.12 if p % s.m == 0 else 1), pan, r, 0.012)
            p += d
    def rendu(s, nom, lufs, salle=2.6, clair=5200):
        t = T(salle); ir = np.stack([filt(rng.normal(size=len(t)), clair) * np.exp(-t * 6.9 / salle) * np.clip(t * 60, 0, 1) for _ in range(2)]); ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))
        x = s.sec + np.stack([fftconvolve(s.rev[c], ir[c])[:s.sec.shape[1]] for c in range(2)]); x = np.stack([filt(c, 32, 'high') for c in x]); x = x + np.stack([1.1 * filt(c, 900, 'high', 1) + 0.9 * filt(c, 3000, 'high', 1) for c in x]); x = np.tanh(x / np.percentile(np.abs(x), 99.95) * 0.8); f = int(SR * 0.6); x[:, -f:] *= np.linspace(1, 0, f)
        w = f'/tmp/{nom}.wav'; o = wave.open(w, 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((x.T * 32000 / max(1, np.abs(x).max())).astype('<i2').tobytes()); o.close(); os.makedirs(OUT, exist_ok=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', f'loudnorm=I={lufs}:TP=-1.5:LRA=11', '-ar', '44100', '-c:a', 'libmp3lame', '-q:a', '5', f'{OUT}/{nom}.mp3'], check=True); print(nom, f'{s.len:.2f} s', os.path.getsize(f'{OUT}/{nom}.mp3') // 1024, 'Ko')
ACC = {'Dm': 'D3 F3 A3', 'F': 'C3 F3 A3', 'Bb': 'D3 F3 Bb3', 'C': 'C3 E3 G3', 'Gm': 'D3 G3 Bb3', 'Am': 'C3 E3 A3', 'E': 'B2 E3 G#3', 'FF': 'C3 F3 A3', 'G': 'B2 D3 G3', 'D': 'A2 D3 F#3', 'Em': 'B2 E3 G3', 'Asus': 'A2 D3 E3'}
FOND = {'Dm': 'D2', 'F': 'F2', 'Bb': 'Bb1', 'C': 'C2', 'Gm': 'G2', 'Am': 'A1', 'E': 'E2', 'FF': 'F2', 'G': 'G2', 'D': 'D2', 'Em': 'E2', 'Asus': 'A1'}
# ---- le thème de la tribu, repris partout, et sa réponse plus lumineuse
THEME = [('D4', 1), ('F4', .5), ('G4', .5), ('A4', 2), ('C5', 1), ('A4', 1), ('G4', 2), ('F4', 1), ('G4', .5), ('A4', .5), ('G4', 1), ('F4', 1), ('D4', 3), (None, 1), ('A4', 1), ('C5', .5), ('D5', .5), ('D5', 2), ('C5', 1), ('A4', 1), ('G4', 1), ('F4', 1), ('E4', 1), ('G4', 1), ('F4', .5), ('E4', .5), ('C4', 1), ('D4', 4)]
A_TH = ['Dm', 'F', 'Bb', 'Dm', 'Dm', 'F', 'C', 'Dm']
REPONSE = [('A4', 1.5), ('Bb4', .5), ('C5', 2), ('G4', 1), ('C5', 1), ('E5', 2), ('D5', 1.5), ('C5', .5), ('Bb4', 1), ('F4', 1), ('G4', 3), (None, 1), ('A4', 1), ('C5', 1), ('F5', 2), ('D5', 1), ('Bb4', 1), ('G4', 2), ('A4', 1), ('G4', 1), ('E4', 1), ('G4', 1), ('A4', 4)]
A_RE = ['F', 'C', 'Bb', 'C', 'F', 'Gm', 'Asus', 'Dm']
def nappes(M, bar, acc, v=0.1, ins=nappe):
    for i, a in enumerate(acc):
        for j, q in enumerate(ACC[a].split()): M.n(ins, bar + i, 0, midi(q) + (12 if ins is choeur else 0), M.m, v, (j - 1) * 0.45, 0.5)
def arpege(M, bar, acc, ins, v, oct=1, motif=(0, 2, 1, 2, 3, 2, 1, 2), pan=-0.3, trous=0.12):
    for i, a in enumerate(acc):
        q = [midi(x) for x in ACC[a].split()]; q.append(q[0] + 12)
        for k, z in enumerate(motif[:M.m * 2]):
            if rng.random() > trous or k == 0: M.n(ins, bar + i, k / 2, q[z] + 12 * oct, 0.5, v * (1.15 if k % 4 == 0 else 0.85), pan, 0.4)
def basses(M, bar, acc, v=0.34, pas=(0, 2.5)):
    for i, a in enumerate(acc):
        for p in pas: M.n(basse, bar + i, p, FOND[a], 1.4, v if p == 0 else v * 0.7, 0, 0.08)
def menu():
    M = Morceau(72, 4, 22); nappes(M, 0, ['Dm', 'Dm'], 0.1); arpege(M, 0, ['Dm', 'Dm'], kalimba, 0.17)
    nappes(M, 2, A_TH, 0.1); arpege(M, 2, A_TH, kalimba, 0.14); M.air(flute, 2, THEME, 0.24, 0.15, 0.5, 0)
    nappes(M, 10, A_RE, 0.09); nappes(M, 10, A_RE, 0.05, choeur); arpege(M, 10, A_RE, kalimba, 0.13); basses(M, 10, A_RE, 0.26, (0,)); M.air(flute, 10, REPONSE, 0.23, 0.15, 0.5)
    for b in range(10, 18): M.n(tambour, b, 0, 'A1', 1, 0.17, 0, 0.4)
    nappes(M, 18, ['Bb', 'C', 'Dm', 'Dm'], 0.1); arpege(M, 18, ['Bb', 'C', 'Dm'], kalimba, 0.12); M.air(kalimba, 18, [('D5', 2), ('F5', 2), ('E5', 2), ('C5', 2), ('D5', 4)], 0.2, 0.2, 0.6); M.rendu('menu', -20, 3.4)
def clairiere():
    M = Morceau(88, 4, 44)
    def pouls(a, b, v=1.0):
        for k in range(a, b):
            for p, w in ((0, 0.3), (1.5, 0.13), (2.5, 0.2)): M.n(daf, k, p, 60, 1, w * v, -0.1, 0.2)
            for p in range(8): M.n(grelot, k, p / 2, 60, 1, (0.05 if p % 2 else 0.028) * v, 0.45, 0.15)
            if k % 4 == 3: M.n(tak, k, 3, 60, 1, 0.1 * v, 0.25, 0.3); M.n(tak, k, 3.5, 60, 1, 0.07 * v, 0.25, 0.3)
    arpege(M, 0, ['Dm'] * 4, kalimba, 0.2); nappes(M, 2, ['Dm', 'Dm'], 0.07)
    M.air(marimba, 4, THEME, 0.32, 0.2, 0.3); arpege(M, 4, A_TH, kalimba, 0.14); basses(M, 4, A_TH, 0.3); pouls(8, 12, 0.7)
    M.air(flute, 12, THEME, 0.22, 0.2, 0.45, 1); arpege(M, 12, A_TH, marimba, 0.13, 1, pan=-0.35); nappes(M, 12, A_TH, 0.07); basses(M, 12, A_TH); pouls(12, 20)
    M.air(flute, 20, REPONSE, 0.24, 0.2, 0.45); nappes(M, 20, A_RE, 0.08); nappes(M, 20, A_RE, 0.04, choeur); arpege(M, 20, A_RE, kalimba, 0.15); basses(M, 20, A_RE); pouls(20, 28)
    nappes(M, 28, ['Bb', 'F', 'C', 'Dm'], 0.09); M.air(kalimba, 28, [('F4', 1), ('D5', 1), ('Bb4', 2), ('A4', 1), ('C5', 1), ('F4', 2), ('G4', 1), ('E5', 1), ('C5', 2), ('A4', 4)], 0.24, 0.1, 0.5)
    M.air(marimba, 32, THEME, 0.28, 0.25, 0.3); M.air(flute, 32, [('A4', 4), ('A4', 2), ('C5', 2), ('D5', 4), ('A4', 4), ('F5', 4), ('F5', 2), ('C5', 2), ('E5', 2), ('G4', 2), ('A4', 4)], 0.13, -0.2, 0.55); arpege(M, 32, A_TH, kalimba, 0.13); basses(M, 32, A_TH); pouls(32, 40)
    arpege(M, 40, ['Bb', 'C', 'Dm'], kalimba, 0.15, trous=0.25); nappes(M, 40, ['Bb', 'C', 'Dm', 'Dm'], 0.08); M.n(kalimba, 43, 0, 'D5', 1, 0.2, 0, 0.6); M.rendu('clairiere', -21)
def dunes():
    AIR = [('E4', .5), ('F4', .5), ('G#4', 1), ('A4', 1), ('G#4', 1), ('B4', 1.5), ('A4', .5), ('G#4', .5), ('F4', .5), ('E4', 1), ('A4', .5), ('B4', .5), ('C5', 1), ('B4', 1), ('A4', 1), ('G#4', .5), ('A4', .5), ('G#4', .5), ('F4', .5), ('E4', 2), ('E5', 1.5), ('D5', .5), ('C5', 1), ('B4', 1), ('C5', .5), ('B4', .5), ('A4', 1), ('G#4', 2), ('F4', .5), ('G#4', .5), ('A4', .5), ('G#4', .5), ('F4', 1), ('D4', 1), ('E4', 4)]
    REP = [('B4', 2), ('C5', 1), ('B4', 1), ('A4', 3), (None, 1), ('A4', 1), ('B4', .5), ('A4', .5), ('G#4', 1), ('F4', 1), ('E4', 3), (None, 1), ('E5', 2), ('F5', .5), ('E5', .5), ('D5', 1), ('C5', 1), ('D5', .5), ('C5', .5), ('B4', 1), ('A4', 1), ('G#4', 1), ('B4', 1), ('A4', .5), ('G#4', .5), ('F4', 1), ('E4', 4)]
    A1 = ['E', 'E', 'Am', 'E', 'Am', 'E', 'FF', 'E']; A2 = ['E', 'Am', 'FF', 'E', 'Am', 'FF', 'E', 'E']; M = Morceau(94, 4, 44)
    def pouls(a, b, v=1.0):
        for k in range(a, b):
            for p, w in ((0, 0.34), (2, 0.22), (2.5, 0.12)): M.n(daf, k, p, 60, 1, w * v, -0.05, 0.22)
            for p, w in ((.5, .07), (1, .15), (1.5, .06), (3, .15), (3.5, .08), (3.75, .05)): M.n(tak, k, p, 60, 1, w * v, 0.3, 0.25)
    def bourdon(a, b, v=0.08):
        for k in range(a, b, 2): M.n(nappe, k, 0, 'E3', 8, v * 1.1, -0.2, 0.4); M.n(nappe, k, 0, 'B3', 8, v * 0.7, 0.3, 0.4)
    bourdon(0, 44); M.air(oud, 1, [('E3', 1), ('B3', 1), ('E4', 2), ('F4', .5), ('E4', .5), ('B3', 3)], 0.3, 0, 0.5); M.air(oud, 4, AIR, 0.34, -0.1, 0.35); basses(M, 4, A1, 0.26, (0,)); pouls(8, 12, 0.7)
    M.air(oud, 12, AIR, 0.32, -0.15, 0.35); M.air(oud, 12, AIR, 0.12, 0.3, 0.3, -1); basses(M, 12, A1); pouls(12, 20); M.air(flute, 20, REP, 0.2, 0.25, 0.55); arpege(M, 20, A2, oud, 0.13, 0, (0, 2, 3, 2, 1, 2, 3, 2)); basses(M, 20, A2); pouls(20, 28)
    M.air(flute, 28, [('E5', 3), ('D5', .5), ('C5', .5), ('B4', 4), ('A4', 1), ('C5', 1), ('B4', 1), ('G#4', 1), ('E4', 4)], 0.17, 0.2, 0.7); M.air(oud, 32, AIR, 0.32, -0.15, 0.35); M.air(flute, 32, REP, 0.09, 0.35, 0.6); basses(M, 32, A1); pouls(32, 40); M.air(oud, 40, [('E4', 1), ('F4', .5), ('G#4', .5), ('A4', 1), ('G#4', 1), ('F4', 1), ('D4', 1), ('E4', 2), ('E3', 4)], 0.28, 0, 0.55); M.rendu('dunes', -21)
def eaux():
    AIR = [('B4', 2), ('D5', 1), ('A4', 3), ('G4', 2), ('B4', 1), ('E4', 3), ('E5', 1), ('D5', 1), ('B4', 1), ('D5', 3), ('C5', 1), ('B4', 1), ('A4', 1), ('A4', 3)]; AIR2 = AIR[:-4] + [('A4', 1), ('B4', 1), ('A4', 1), ('G4', 3)]
    A1 = ['G', 'D', 'Em', 'C', 'C', 'G', 'Am', 'D']; A2 = A1[:6] + ['D', 'G']; REP = [('E5', 2), ('F#5', 1), ('G5', 3), ('F#5', 2), ('D5', 1), ('B4', 3), ('C5', 1), ('D5', 1), ('E5', 1), ('D5', 2), ('B4', 1), ('A4', 2), ('B4', 1), ('A4', 3)]; A3 = ['C', 'Em', 'D', 'Em', 'C', 'G', 'Am', 'D']
    M = Morceau(80, 3, 52); m3 = (0, 2, 3, 2, 1, 2)
    nappes(M, 0, ['G', 'G', 'C', 'G'], 0.1); arpege(M, 0, ['G', 'G', 'C', 'G'], cloche, 0.08, 2, m3); nappes(M, 4, A1 + A2, 0.1); M.air(cloche, 4, AIR, 0.26, 0.1, 0.5); arpege(M, 8, A1[4:] + A2, kalimba, 0.11, 1, m3); M.air(cloche, 12, AIR2, 0.24, 0.1, 0.5); M.air(flute, 12, AIR2, 0.12, -0.2, 0.6); basses(M, 12, A2, 0.2, (0,))
    nappes(M, 20, A3 + A3, 0.09); nappes(M, 20, A3 + A3, 0.045, choeur); M.air(flute, 20, REP, 0.2, 0.15, 0.6, 0); arpege(M, 20, A3 + A3, kalimba, 0.12, 1, m3); basses(M, 20, A3 + A3, 0.22, (0,)); M.air(cloche, 28, REP, 0.2, 0.2, 0.5)
    for b in range(20, 44): M.n(tambour, b, 0, 'G1', 1, 0.13 if b % 2 == 0 else 0.07, 0, 0.5); M.n(grelot, b, 1, 60, 1, 0.03, 0.4, 0.3); M.n(grelot, b, 2, 60, 1, 0.045, 0.4, 0.3)
    nappes(M, 36, A2, 0.1); M.air(cloche, 36, AIR2, 0.22, 0.1, 0.5); arpege(M, 36, A2, kalimba, 0.11, 1, m3); nappes(M, 44, ['C', 'G', 'Am', 'D', 'C', 'G', 'G'], 0.09); arpege(M, 44, ['C', 'G', 'Am', 'D', 'C', 'G'], cloche, 0.08, 2, m3, trous=0.3); M.rendu('eaux', -21, 4.2, 6500)
def combat():
    M = Morceau(128, 4, 32, 2.5); acc = (['Dm', 'Dm', 'Bb', 'C'] * 2) + A_TH + A_RE + A_TH
    for b, a in enumerate(acc):
        f = midi(FOND[a]); f += 12 if f < 36 else 0; fort = b >= 8
        for p, w in ((0, .3), (1.5, .21), (3, .24)): M.n(tambour, b, p, 'G1' if p == 0 else 'C2', 1, w, -0.12, 0.25, 0.004)
        if fort or b % 2:
            for p, w in ((.5, .1), (1, .13), (2, .16), (2.5, .1), (3.5, .13)): M.n(tambour, b, p, 'A2', 1, w, 0.3, 0.2, 0.004)
        if b % 8 == 7:
            for p in range(8): M.n(tambour, b, 2 + p / 4, 'E2' if p % 2 else 'C2', 1, 0.12 + p * 0.03, 0.2, 0.2, 0.003)
        for p in range(8): M.n(cordes, b, p / 2, f + 12 * (p in (3, 6)), 0.34, 0.2 if p in (0, 3, 6) else 0.12, -0.2, 0.15, 0.004); M.n(tak, b, p / 2, 60, 1, 0.05 if p % 2 else 0.03, 0.4, 0.12, 0.003)
        M.n(basse, b, 0, f, 1.5, 0.2, 0, 0.05)
    for i, (n, d) in enumerate((('D3', 6), ('F3', 2), ('G3', 4), ('E3', 4))): M.n(cor, 4 + (0, 6, 8, 12)[i] // 4, (0, 6, 8, 12)[i] % 4, n, d, 0.13, 0.1, 0.4)
    M.air(cor, 8, THEME, 0.3, 0.1, 0.35, -1); M.air(flute, 16, REPONSE, 0.24, 0.25, 0.4); M.air(cor, 16, REPONSE, 0.13, -0.1, 0.35, -1); nappes(M, 16, A_RE, 0.05, choeur)
    arpege(M, 16, A_RE, marimba, 0.14, 1, pan=0.35, trous=0.05); M.air(cor, 24, THEME, 0.32, 0.05, 0.35, -1); M.air(flute, 24, THEME, 0.13, 0.25, 0.4, 1); nappes(M, 24, A_TH, 0.055, choeur); M.rendu('combat', -18, 1.8)
if __name__ == '__main__':
    for f in (menu, clairiere, dunes, eaux, combat):
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
