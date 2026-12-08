#!/usr/bin/env bash
# Makes the app's Fairway Background loop from a big drone clip.
# Usage: bash scripts/make-fairway-video.sh "Video Scroll.MP4" mobile/assets/video
# Output: fairway-loop.mp4 (tall 720x1280, slowed, blurred, no sound, seamless loop) + fairway-loop.jpg (first frame).
set -euo pipefail
IN="$1"; OUT="${2:-mobile/assets/video}"
SPEED="${SPEED:-0.25}"  # 0.25 = plays at a quarter of real speed (owner 2026-12-08: smooth and slow)
BLUR=14        # Gaussian blur strength
FADE=2         # seconds the end cross-fades into the start
CRF="${CRF:-30}"  # higher = smaller file
mkdir -p "$OUT"

SRC_LEN=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$IN")
LEN=$(awk "BEGIN{print $SRC_LEN/$SPEED}")       # length after slowing
OFFSET=$(awk "BEGIN{print $LEN-2*$FADE}")        # where the tail starts fading into the head

# Crop the middle to phone shape + shrink, slow down, fill in smooth in-between frames (minterpolate) so the slow
# motion glides instead of stuttering, then blur. Then: body = clip without its first FADE seconds,
# head = first FADE seconds; fade the end of body into head. The result ends on the frame the body starts
# from, so looping is seamless.
ffmpeg -v error -y -i "$IN" -filter_complex "
  [0:v]crop=ih*9/16:ih,scale=720:1280,setpts=PTS/$SPEED,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir,gblur=sigma=$BLUR,format=yuv420p,split[a][b];
  [a]trim=start=$FADE,setpts=PTS-STARTPTS[body];
  [b]trim=end=$FADE,setpts=PTS-STARTPTS[head];
  [body][head]xfade=transition=fade:duration=$FADE:offset=$OFFSET[v]" \
  -map "[v]" -an -c:v libx264 -crf "$CRF" -preset slow -movflags +faststart "$OUT/fairway-loop.mp4"

ffmpeg -v error -y -i "$OUT/fairway-loop.mp4" -frames:v 1 -q:v 4 "$OUT/fairway-loop.jpg"
ls -la "$OUT/fairway-loop.mp4" "$OUT/fairway-loop.jpg"
