"""Composite the star trail and bilingual title on the Three.js frames."""
from pathlib import Path
import subprocess as sp
import tempfile

import cv2
import numpy as np

root = Path(__file__).resolve().parents[1]
dest = root / 'out'
dest.mkdir(exist_ok=True)
source = dest / 'scene.mp4'
output = dest / 'pianist-pov.mp4'
first = 301
start, end = 9, first + 47
W, H = 712, 392
canvas = (1600, H)
Y, X = np.mgrid[:H, :W].astype('f')
rng = np.random.default_rng(241225)


def smooth(x):
    a = np.clip(x, 0, 1)
    return a * a * (3 - 2 * a)


def bell(x):
    return np.exp(-x * x)


def blur(layer, sigma):
    return cv2.GaussianBlur(layer, (0, 0), sigma)


def field():
    noise = np.zeros((H, W), 'f')
    for n, strength in [(6, .55), (12, .31), (24, .16), (48, .08), (96, .035)]:
        grid = rng.standard_normal((n, n * 2), dtype='f')
        noise += strength * cv2.resize(grid, (W, H), interpolation=cv2.INTER_CUBIC)
    return noise


flow, lace = field(), field()
edge = smooth(X / 65) * smooth(Y / 50) * smooth((H - Y) / 55) * smooth((640-X)/58)
card = cv2.imdecode(np.fromfile(root / 'assets/title-en-zh.png', np.uint8), -1)
ink = np.zeros((H, W), 'f')
ink[122:282, 264:652] = cv2.resize(card[:,:,3].astype('f')/255, (388,160), interpolation=cv2.INTER_AREA)
soft = blur(ink, 4)
halo = blur(ink, 10)
dx = abs(X - 458)
line = bell((Y - 234) / .92) * smooth((dx - 91) / 10) * smooth((133 - dx) / 34) * .81
gold = np.array([1., .71, .37], 'f')
ivory = np.array([1., .965, .90], 'f')
pigment = np.where((Y < 210)[:, :, None], ivory, np.array([1., .865, .65], 'f'))

# Frame measurements of the star, smoothed across its changing silhouette.
track = np.array([(9,918,187),(13,926,189),(17,930,189),(21,917,188),(25,869,181),
                  (29,808,176),(34,704,167),(39,590,162),(44,475,163),(49,377,168),
                  (54,304,176),(58,272,176),(61,269,177),(65,277,171),(70,287,156),
                  (80,312,129),(90,305,132),(100,302,143)])
star_x, star_y = [np.convolve(np.interp(np.arange(110),track[:,0],c),[.1,.24,.32,.24,.1],'same') for c in track.T[1:]]


def offset(f):
    # Let the text come to rest as the pan stops. Make space for the tree on the pullback.
    anchored = star_x[min(f,100)]-120
    locked = 168 + 27*smooth((f-188)/45) + 65*smooth((f-272)/42)
    return anchored + (locked-anchored)*smooth((f-60)/23) - 16*smooth((f-47)/15)*(1-smooth((f-62)/21))


def sparkle(light, x, y, size, power, rays=False):
    radius = int(size * 11 + 2)
    if x < -radius or x > W+radius:
        return
    area = np.s_[max(0, int(y)-radius):int(y)+radius+1, max(0, int(x)-radius):int(x)+radius+1]
    u, v = (X[area] - x) / size, (Y[area] - y) / size
    d = u*u + v*v
    core = np.exp(-d) + .25 * np.exp(-d / 14)
    if rays:
        core += .85 * (bell(u * 2) * bell(v / 5) + bell(v * 2) * bell(u / 3.5))
    light[area] += core * power


def front(t):
    return 120 + 192*t + 27*t*t


def curve(x, y0):
    u = x-120
    return y0 + (199-y0)*smooth(u/270) - 43*np.sin(u*.018)*np.exp(-u/390)


def trail(t, y0):
    distance = front(t) - X
    a = cv2.remap(flow, X-139*t, Y+21*t, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    b = cv2.remap(lace, X-181*t+24*a, Y-11*t+21*a, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    grow = .24 + .76*smooth((X-110)/173)
    h = (Y-curve(X,y0))/grow + 18*a + 9*b
    stream = bell((distance-50)/(111+55*smooth(t))) * smooth((X-107)/44) * smooth((38+distance)/52)
    light = (.20*bell(h/54) + .16*bell(h/24) + .12*bell(h/6))*np.clip(1+.64*b,0,2)
    for i in range(3):
        wave = h + 26*np.sin(X*.024 - t*3.5 + i*1.75) + 14*i - 14
        light += .074*bell(wave/11) + .09*bell(wave/3)
    return blur(light*stream,1.5), distance + 13*a + 10*b - 42*(Y>210)


flakes = rng.random((145, 5))


def dissolve(t, light):
    # Erase from the right edge. Carry the loosened pigment back to the right.
    edge_x = 632 - 365*t
    a = cv2.remap(flow, X-97*t, Y+33*t, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    b = cv2.remap(lace, X-161*t+16*a, Y-13*t+8*a, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    d = X-edge_x + 12*a + 8*b + (Y-198)*.16
    keep = 1-smooth((d+31)/58)
    pulse = smooth(t/.14)*smooth((1.55-t)/.59)
    light *= keep
    light += pulse*bell(d/32)*(.7*soft+1.05*halo)
    # Two drifting filaments follow the baselines, then lift above the piano logo.
    u = np.maximum(0, d)/365
    drift = smooth((d+42)/74)*bell((d-34)/119)*smooth((660-X)/72)
    for y, gain in [(176, 1.), (232, .68)]:
        h = Y-y+84*u+21*a+11*b+15*np.sin(.026*X-6*t+y)
        veil = .22*bell(h/29)+.11*bell(h/11)+.13*bell((h+7*b)/3.6)
        light += gain*pulse*drift*veil*np.clip(1+.55*b,0,1.8)
    for i, (p, q, r, s, j) in enumerate(flakes):
        x = 323+270*p
        age = t-(632-x)/365+.09*(q-.5)
        life = .25+.44*r
        if 0 < age < life:
            y = (175 if i%3 else 233)+34*(j-.5)
            x += age*(105+134*s)
            y -= age*(24+105*q)+7*np.sin(9*age+i)
            power = pulse*np.sin(np.pi*age/life)**2*(.45+q)
            sparkle(light,x,y,.64+s*1.05,power,i%12==0)
    return keep


def frame(f):
    plane = np.zeros((H,canvas[0],4),'uint8')
    if not start <= f < end:
        return plane
    t = (f - start) / 30
    fade = float(smooth((end - f) / 10))
    light = np.zeros_like(ink)
    letters = ink
    y0 = star_y[min(f,100)]
    if t < 2.85:
        mist, dist = trail(t,y0)
        light += mist * smooth(t/.25) * smooth((2.58-t)/.66)
        pulse = bell((t-.245)/.195)*smooth((t+.035)/.17)
        light += pulse * (.33*bell((X-120)/64)*bell((Y-y0)/54) + .31*bell((X-120)/99)*bell((Y-y0)/2.3))
        sparkle(light,120,y0,5.3,pulse*1.42,True)
        focus = smooth((dist-12)/98)
        letters = ink*focus + soft*(1-focus)*smooth((dist+32)/75)
        light += .71 * halo * bell((dist-65)/65)
    trim = smooth((t-1.88)/.52)
    light += line*trim + halo*.27*smooth((t-1.28)/1.1)
    for i, (u, v, w, q, p) in enumerate(flakes):
        birth = u * 1.78
        age = t - birth
        life = .52 + .94 * w
        if 0 < age < life:
            x = front(birth) + age*(44+88*p)
            y = curve(x,y0) + (v-.5)*148*smooth(age*3+.08) - age*(9+18*p)
            power = np.sin(np.pi*age/life)**2 * (.47+.91*q)
            sparkle(light, x, y, .64 + q*1.05, power, i % 9 == 0)
    for side in (-1, 1):
        sparkle(light,458+side*134,234,1.55,trim*1.09,True)
    keep = dissolve((f-first)/30, light) if f > first else 1.
    letters = letters*keep
    # Screen-like highlights in transparent RGBA for the dark piano lacquer.
    light *= edge
    glow = np.minimum(light, 1)
    shadow = np.minimum(1,soft*1.85+halo*.78)*smooth((t-1.44)/.91)*keep
    alpha = letters + (glow+shadow*(1-glow)) * (1 - letters)
    rgb = pigment * letters[:,:,None] + (glow*(1-letters))[:,:,None] * gold
    rgb += (np.maximum(light-1, 0)*.65)[:,:,None]
    x = offset(f)
    premul = cv2.warpAffine(np.dstack((rgb,alpha)),np.float32([[1,0,x-int(x)],[0,1,0]]),(W,H))
    rgba = plane[:,int(x):int(x)+W]
    alpha = premul[:,:,3]
    rgba[:,:,:3] = np.clip(premul[:,:,:3] / np.maximum(alpha[:,:,None], .001) * 255 + .5, 0, 255)
    rgba[:,:,3] = np.clip(alpha * (255 * fade) + .5, 0, 255)
    return plane


def export():
    if output.exists():
        raise FileExistsError(output)
    ff = ['ffmpeg', '-v', 'error', '-xerror', '-n']
    with tempfile.TemporaryDirectory() as tmp:
        head, tail = Path(tmp) / 'head.mp4', Path(tmp) / 'tail.mp4'
        cmd = ff + ['-i', source, '-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', f'{canvas[0]}x{H}',
                    '-framerate', '30', '-i', 'pipe:0', '-filter_complex',
                    '[0:v][1:v]overlay=0:0:eof_action=pass:repeatlast=0', '-an', '-frames:v', '500',
                    '-c:v', 'libx264', '-preset', 'fast', '-crf', '12', '-pix_fmt', 'yuv420p',
                    '-video_track_timescale', '15360', head]
        with sp.Popen(cmd, stdin=sp.PIPE) as proc:
            for f in range(end):
                proc.stdin.write(frame(f).tobytes())
        if proc.returncode:
            raise sp.CalledProcessError(proc.returncode, cmd)
        sp.run(ff + ['-ss', '16.666667', '-i', source, '-an', '-c:v', 'copy', tail], check=True)
        listing = Path(tmp) / 'parts.ffconcat'
        listing.write_text('ffconcat version 1.0\nfile head.mp4\nduration 16.666667\nfile tail.mp4\n', encoding='ascii')
        sp.run(ff + ['-f', 'concat', '-i', listing, '-map', '0:v', '-an',
                     '-c', 'copy', '-movflags', '+faststart', output], check=True)


if __name__ == '__main__':
    export()
