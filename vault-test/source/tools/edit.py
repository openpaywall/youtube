"""Grade every shot identically (whatever engine made it) and cut the film.
python tools/edit.py <quality: still|preview|draft|final> [out.mp4]
Shot order, engines and white balance come from spec.json; frames from out/frames/<shot>/<engine>_<quality>/.
One grade for all engines is what keeps Blender and three.js shots in the same film: white balance per lighting
setup, split toning (cool shadows, warm highlights), soft contrast, restrained saturation, vignette, temporal grain."""
import json, os, sys, subprocess, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPEC = json.load(open(os.path.join(ROOT, 'spec.json'))); G = SPEC['grade']; fps = SPEC['render']['fps']
q = sys.argv[1] if len(sys.argv) > 1 else 'final'
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'out', f'vault_test_{q}.mp4')
FF = os.environ.get('FFMPEG', '/home/user/tools/ff/ffmpeg')
order = SPEC.get('edit', ['s1', 's2', 's3', 's4', 's5', 's6'])
ins, chains = [], []
for i, s in enumerate(order):
    S = SPEC['shots'][s]; eng = S.get('use', S['engine']); n = int(round(S['dur'] * fps))
    tag = q if eng != 'three' else ('still' if q in ('still', 'preview') else 'final')
    d = os.path.join(os.environ.get('EDIT_FRAMES', os.path.join(ROOT, 'out', 'frames')), s, f'{eng}_{tag}')
    fs = sorted(glob.glob(os.path.join(d, '*.png')))
    if len(fs) < n: sys.exit(f'{s}: {len(fs)}/{n} frames in {d}')
    first = int(os.path.basename(fs[0])[:4])
    ins += ['-framerate', str(fps), '-start_number', str(first), '-i', os.path.join(d, '%04d.png')]
    wb = S.get('wb', 6500)
    chains.append(
        f'[{i}:v]trim=end_frame={n},setpts=PTS-STARTPTS,scale=1920:1080:flags=lanczos,format=gbrpf32le,'
        f'colortemperature=temperature={wb}:mix=.85:pl=1,'
        f'colorbalance=rs={-G["lift"][2] * 1.5:.3f}:bs={G["lift"][2] * 2:.3f}:rh={G["gain"][0] - 1:.3f}:bh={G["gain"][2] - 1:.3f},'
        f'eq=contrast={1 + G["contrast"]:.3f}:saturation={G["sat"]:.3f},'
        f'vignette=angle={G["vignette"] * 3.14159 / 1.6:.4f}:mode=forward,format=yuv420p[v{i}]')
cat = ''.join(f'[v{i}]' for i in range(len(order))) + f'concat=n={len(order)}:v=1:a=0[c];' \
      f'[c]noise=alls={int(G["grain"] * 200)}:allf=t,fade=t=in:st=0:d=0.5,fade=t=out:st={sum(SPEC["shots"][s]["dur"] for s in order) - 1:.2f}:d=1[v]'
cmd = [FF, '-y', '-loglevel', 'error'] + ins + ['-filter_complex', ';'.join(chains) + ';' + cat, '-map', '[v]',
       '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-r', str(fps), '-movflags', '+faststart', out]
subprocess.run(cmd, check=True); print('edit', out)
