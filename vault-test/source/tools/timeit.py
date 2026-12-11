"""timeit.py <outfile> cmd...: run cmd, write '<wall seconds> <peak RSS KB of the largest child process>' (like time -f '%e %M')."""
import sys, subprocess, time, resource
t = time.time(); r = subprocess.run(sys.argv[2:]); w = time.time() - t
open(sys.argv[1], 'w').write(f'{w:.1f} {resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss}\n'); sys.exit(r.returncode)
