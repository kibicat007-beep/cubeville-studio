#!/bin/zsh
# usage: sheet.sh out.jpg in1.jpg in2.jpg ...  -> horizontal contact sheet (each 360x640)
out=$1; shift; args=(); f=""; i=0
for x in "$@"; do args+=(-i "$x"); f+="[$i:v]scale=360:640[v$i];"; i=$((i+1)); done
s=""; for ((j=0;j<i;j++)); do s+="[v$j]"; done
/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg -y -loglevel error "${args[@]}" -filter_complex "${f}${s}hstack=inputs=$i" -frames:v 1 "$out"
