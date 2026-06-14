#!/usr/bin/env bash
#
# Re-key every familiar's idle + move clip to transparent VP9 (alpha). The studio
# backdrop is a uniform near-white (#f0f2eb) across every source — sampled from
# the corners of all 14 mp4s — so one key colour is used everywhere.
#
# A familiar's idle and move ALWAYS share the same tolerance, so the two
# animations stay consistent with each other (the thing that previously drifted
# when they were hand-tuned in separate passes). Most coats use the default
# tolerance; the pale / light-spotted breeds below get a tighter key so their
# near-white fur isn't lifted toward the cream background and blown out.
#
# Source of truth: src/assets/familiar-0N-{idle,move}.mp4
# Outputs:         src/assets/familiar-0N-{idle,move}.webm
#
# Re-run this whenever a source clip changes; never key a single clip by hand.

set -euo pipefail

cd "$(dirname "$0")/../src/assets"

KEY=0xf0f2eb       # uniform studio-backdrop colour (sampled from all 14 sources)
FPS=24
IDLE_SIZE=512      # idle loops render small on the canvas
MOVE_SIZE=600      # move clips render larger

# Default tolerance, safe over the cream app bg for the mid/dark coats.
DEF_SIM=0.10
DEF_BLEND=0.08

# Per-familiar overrides for the light coats whose near-white fur/spots sit right
# at the backdrop colour and were reading as overexposed at the default tolerance.
# Tighter similarity keeps that bright fur opaque (so it shows its true value
# instead of fading into the cream); the small blend keeps the floor-shadow halo
# from creeping back in on the grey breeds.
#   01 Spotted Longhair · 02 Cloud Merino · 06 Snowdrift Longhair · 07 Slate Shorthair
sim_for()   { case "$1" in 01) echo 0.07;; 02) echo 0.04;; 06) echo 0.04;; 07) echo 0.07;; *) echo "$DEF_SIM";; esac; }
blend_for() { case "$1" in 01) echo 0.04;; 02) echo 0.01;; 06) echo 0.01;; 07) echo 0.04;; *) echo "$DEF_BLEND";; esac; }

encode() { # <src.mp4> <size> <out.webm> <sim> <blend>
  local src=$1 size=$2 out=$3 sim=$4 blend=$5
  echo "  $src -> $out (${size}², sim=${sim} blend=${blend})"
  ffmpeg -v error -y -i "$src" \
    -vf "fps=${FPS},scale=${size}:${size},colorkey=${KEY}:${sim}:${blend},format=yuva420p" \
    -c:v libvpx-vp9 -pix_fmt yuva420p -auto-alt-ref 0 -crf 32 -b:v 0 \
    -an "$out"
}

for n in 01 02 03 04 05 06 07; do
  sim=$(sim_for "$n"); blend=$(blend_for "$n")
  echo "familiar-$n"
  encode "familiar-$n-idle.mp4" "$IDLE_SIZE" "familiar-$n-idle.webm" "$sim" "$blend"
  encode "familiar-$n-move.mp4" "$MOVE_SIZE" "familiar-$n-move.webm" "$sim" "$blend"
done

echo "done — idle/move share one tolerance per familiar"
