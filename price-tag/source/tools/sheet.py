import sys, glob, json
from PIL import Image, ImageDraw
d = sys.argv[1]; S = json.load(open(d + '/shots.json')); fs = sorted(glob.glob(d + '/s[0-9]*.jpg'))
per = 12
for p in range(0, len(fs), per):
    im = Image.new('RGB', (3 * 640, 4 * 380), 'black'); dr = ImageDraw.Draw(im)
    for j, f in enumerate(fs[p:p + per]):
        i = int(f.split('/s')[-1][:3]); x, y = (j % 3) * 640, (j // 3) * 380
        im.paste(Image.open(f).resize((640, 360)), (x, y)); s = S[i]
        dr.text((x + 4, y + 362), f"{i} {s['id']} {s['kind']} {s['t0']:.2f}-{s['t1']:.2f}", fill='white')
    im.save(f"{d}/sheet_{p // per:02d}.jpg", quality=80)
