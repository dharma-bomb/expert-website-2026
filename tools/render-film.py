"""
Builds the Expert opening film from the real box-opening clip + still keyframes.
Slow camera-style zooms (Ken Burns), smooth cross-blends, and a zoom-through
match cut from the floating polo to the person wearing it.
Outputs: film.mp4 (24 fps) and frames12/ (every 2nd frame, for the website).
"""
import glob, os, subprocess, sys
import numpy as np
from PIL import Image

W, H, FPS = 1280, 720, 24
EDGE = 110  # px (in source) faded to white at left/right of stills

def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)

def ease_in(t):
    t = min(1.0, max(0.0, t)); return t * t * t

def ease_out(t):
    t = min(1.0, max(0.0, t)); return 1 - (1 - t) ** 3

# ---------- sources ----------
def load_still(name):
    im = Image.open(f'src/{name}.png').convert('RGB')
    a = np.array(im).astype(np.float32)
    h, w, _ = a.shape
    ramp = np.ones(w, np.float32)
    x = np.arange(EDGE, dtype=np.float32) / EDGE
    ramp[:EDGE] = smooth_arr(x)
    ramp[-EDGE:] = smooth_arr(x)[::-1]
    a = a * ramp[None, :, None] + 255 * (1 - ramp[None, :, None])
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))

def smooth_arr(x):
    return x * x * (3 - 2 * x)

stills = {k: load_still(k) for k in ['K4', 'K5', 'K6', 'K7', 'K8']}
clip_files = sorted(glob.glob('clip/*.png'))
clip_cache = {}

def clip_frame(i):
    i = max(0, min(len(clip_files) - 1, i))
    if i not in clip_cache:
        a = np.array(Image.open(clip_files[i]).convert('RGB')).astype(np.float32)
        a = (a * 1.06).clip(0, 255)  # lift the clip's light-grey background to match the white stills
        clip_cache[i] = Image.fromarray(a.astype(np.uint8))
    return clip_cache[i]

def place(img, scale, fx, fy, dy=0.0):
    """Fit image to frame height, then zoom by `scale` about focal point (fx, fy) in image coords."""
    iw, ih = img.size
    k = H / ih
    w0, h0 = iw * k, ih * k
    x0, y0 = (W - w0) / 2, (H - h0) / 2
    sx, sy = x0 + fx * w0, y0 + fy * h0          # focal point on screen at scale 1
    w1, h1 = w0 * scale, h0 * scale
    left, top = sx - fx * w1, sy - fy * h1 + dy
    # crop the needed source region, then resize (faster + sharper than resizing whole image)
    src_l = max(0.0, (0 - left) / w1 * iw); src_t = max(0.0, (0 - top) / h1 * ih)
    src_r = min(iw, (W - left) / w1 * iw); src_b = min(ih, (H - top) / h1 * ih)
    dst_l = left + src_l / iw * w1; dst_t = top + src_t / ih * h1
    dst_w = (src_r - src_l) / iw * w1; dst_h = (src_b - src_t) / ih * h1
    canvas = Image.new('RGB', (W, H), (255, 255, 255))
    part = img.resize((max(1, round(dst_w)), max(1, round(dst_h))), Image.LANCZOS,
                      box=(src_l, src_t, src_r, src_b))
    canvas.paste(part, (round(dst_l), round(dst_t)))
    return canvas

# ---------- timeline (seconds) ----------
CLIP_END = len(clip_files) / FPS          # ~6.95 s
T_K4 = (CLIP_END - 0.25, CLIP_END + 3.4)  # products floating
T_K5 = (T_K4[1] - 0.35, T_K4[1] + 3.6)    # person in polo (match cut on white fabric)
T_K6 = (T_K5[1] - 0.8, T_K5[1] + 3.4)     # cap
T_K7 = (T_K6[1] - 0.8, T_K6[1] + 2.6)     # headphones at neck
T_K8 = (T_K7[1] - 0.9, T_K7[1] + 3.4)     # headphones on
TOTAL = T_K8[1]

POLO = (0.31, 0.43)   # white fabric of the floating polo in K4
LOGO = (0.50, 0.66)   # white fabric just below the chest logo in K5

def layers(t):
    """Return list of (image, alpha) bottom→top for time t."""
    out = []
    # 1. real box-opening clip
    if t < T_K4[0] + 0.8:
        i = int(t * FPS)
        f = clip_frame(i)
        z = 1.0 + 0.04 * smooth((t - (CLIP_END - 0.8)) / 0.8)
        if z > 1.0001:
            f = place(f, z, 0.5, 0.45)
        veil = 0.7 * smooth((t - (CLIP_END - 0.6)) / 0.6)
        if veil > 0:
            f = Image.blend(f, Image.new('RGB', (W, H), (255, 255, 255)), veil)
        out.append((f, 1.0))
    # 2. products floating: pull back + rise in, then zoom INTO the polo
    a0, a1 = T_K4
    if a0 <= t < a1:
        p = (t - a0) / (a1 - a0)
        s = 1.12 - 0.12 * ease_out((t - a0) / 2.2)
        into = ease_in((t - (a1 - 1.7)) / 1.35)          # push into the polo fabric, done just before the match cut
        s = s + 3.2 * into
        fx = 0.5 + (POLO[0] - 0.5) * smooth((t - (a1 - 1.6)) / 1.2)
        fy = 0.45 + (POLO[1] - 0.45) * smooth((t - (a1 - 1.6)) / 1.2)
        dy = 30 * (1 - ease_out((t - a0) / 1.4))
        out.append((place(stills['K4'], s, fx, fy, dy), smooth((t - a0) / 0.6)))
    # 3. person in polo: emerge from the chest logo, pull back
    b0, b1 = T_K5
    if b0 <= t < b1:
        s = 3.3 - 2.3 * ease_out((t - b0) / 2.6)          # out of the white fabric, pulling back
        s += 0.06 * smooth((t - (b1 - 1.0)) / 1.0)       # gentle push toward the face at the end
        fx = LOGO[0] + (0.5 - LOGO[0]) * smooth((t - b0) / 2.6)
        fy = LOGO[1] + (0.32 - LOGO[1]) * smooth((t - b0) / 2.6)
        out.append((place(stills['K5'], s, fx, fy), smooth((t - b0) / 0.35)))
    # 4–6. close-ups: slow push-in each, soft blends
    for key, (c0, c1), focal in [('K6', T_K6, (0.5, 0.32)), ('K7', T_K7, (0.5, 0.36)), ('K8', T_K8, (0.5, 0.3))]:
        if c0 <= t < c1 + (0.001 if key == 'K8' else 0):
            s = 1.0 + 0.06 * ((t - c0) / (c1 - c0))
            out.append((place(stills[key], s, *focal), smooth((t - c0) / 0.8)))
    return out

def render(t):
    base = Image.new('RGB', (W, H), (255, 255, 255))
    for img, a in layers(t):
        if a >= 0.999:
            base = img
        elif a > 0.001:
            base = Image.blend(base, img, a)
    return base

if __name__ == '__main__':
    n = int(round(TOTAL * FPS))
    os.makedirs('frames12', exist_ok=True)
    for f in glob.glob('frames12/*'):
        os.remove(f)
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                           '-i', '-', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', 'film.mp4'],
                          stdin=subprocess.PIPE)
    k = 0
    for i in range(n):
        im = render(i / FPS)
        ff.stdin.write(im.tobytes())
        if i % 2 == 0:
            k += 1
            im.save(f'frames12/f{k:03d}.png')
        if i % 48 == 0:
            print(f'{i}/{n}', flush=True)
    ff.stdin.close(); ff.wait()
    print('total seconds', round(TOTAL, 2), 'frames12', k,
          'cuts', {'K4': T_K4, 'K5': T_K5, 'K6': T_K6, 'K7': T_K7, 'K8': T_K8})
