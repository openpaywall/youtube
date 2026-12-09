#!/bin/bash
# mux picture + mix, loudness-normalise to -14 LUFS / -1 dBTP (two-pass, linear), make upload copy <400 MiB
set -e; cd "$(dirname "$0")/out"
M=$(ffmpeg -hide_banner -nostats -i mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$M" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
AF="loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000"
ffmpeg -y -hide_banner -loglevel error -i mix.wav -af "$AF" -c:a pcm_s24le mix_master.wav
ffmpeg -y -hide_banner -loglevel error -i picture.mp4 -i mix_master.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -movflags +faststart -shortest ENSHITTIFICATION_Canada_NewsPackage_master.mp4
ffmpeg -y -hide_banner -loglevel error -i picture.mp4 -i mix_master.wav -map 0:v -map 1:a -c:v libx264 -preset slow -b:v 4300k -maxrate 6000k -bufsize 9000k -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart -shortest ENSHITTIFICATION_Canada_NewsPackage.mp4
ls -la *.mp4
ffmpeg -hide_banner -nostats -i ENSHITTIFICATION_Canada_NewsPackage.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -A12 Summary | grep -E "I:|Peak:"
