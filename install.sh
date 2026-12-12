#!/usr/bin/env bash
# Cubeville Studio installer (macOS, Apple Silicon).
# Usage: curl -fsSL https://raw.githubusercontent.com/kibicat007-beep/cubeville-studio/main/install.sh | bash
# Options (env): CUBEVILLE_DIR=~/Desktop/Cubeville  SKIP_TTS=1  SKIP_SKILLS=1
set -euo pipefail
REPO="https://github.com/kibicat007-beep/cubeville-studio.git"
DEST="${CUBEVILLE_DIR:-$HOME/Desktop/Cubeville}"
say() { printf '\n\033[1;33m== %s\033[0m\n' "$*"; }

[ "$(uname -s)" = Darwin ] || { echo "macOS only"; exit 1; }
command -v brew >/dev/null || { echo "Install Homebrew first: https://brew.sh"; exit 1; }

say "1/6 System tools (git, node, python 3.12, ffmpeg-full)"
for f in git node python@3.12 ffmpeg-full; do brew list "$f" >/dev/null 2>&1 || brew install "$f"; done
[ -d "/Applications/Google Chrome.app" ] || echo "!! Google Chrome is required for 3D rendering: https://www.google.com/chrome/"
FFBIN="$(brew --prefix ffmpeg-full)/bin"
grep -q "ffmpeg-full/bin" "$HOME/.zprofile" 2>/dev/null || echo "export PATH=\"$FFBIN:\$PATH\"" >> "$HOME/.zprofile"

say "2/6 Project files -> $DEST"
if [ -d "$DEST/.git" ]; then git -C "$DEST" pull --ff-only; else git clone "$REPO" "$DEST"; fi
cd "$DEST"

say "3/6 Claude Code agents (scout / worker / thinker)"
mkdir -p "$HOME/.claude/agents"
for a in agents/*.md; do
  t="$HOME/.claude/agents/$(basename "$a")"
  [ -f "$t" ] && ! cmp -s "$a" "$t" && cp "$t" "$t.bak" && echo "backup: $t.bak"
  cp "$a" "$t"
done

if [ -z "${SKIP_SKILLS:-}" ]; then
  say "4/6 Skills from their original repos (pinned, reviewed versions)"
  mkdir -p "$HOME/.claude/skills"; TMP="$(mktemp -d)"
  skill() { # name repo commit subdir
    local name=$1 repo=$2 rev=$3 sub=$4
    git clone -q --filter=blob:none "https://github.com/$repo.git" "$TMP/$name"
    git -C "$TMP/$name" checkout -q "$rev"
    rm -rf "$HOME/.claude/skills/$name"; cp -R "$TMP/$name/$sub" "$HOME/.claude/skills/$name"
    echo "  $name <- $repo@$rev"
  }
  skill add-sound    Mxx0b10/claude-add-sound-skill e613679 .
  skill real-sfx     Clipwing/skills                edbefcb skills/real-sfx
  skill lemo-opuscar lemomo-ai/lemo-opuscar         439b98a plugin/skills/lemo-opuscar
  rm -rf "$TMP"
fi

say "5/6 3D renderer (three.js + puppeteer-core)"
(cd video/render && npm install --silent)

if [ -z "${SKIP_TTS:-}" ]; then
  say "6/6 Local voice (mlx-audio: Kokoro + Chatterbox) and faster-whisper"
  PY="$(brew --prefix python@3.12)/bin/python3.12"
  "$PY" -m venv video/tts/.venv
  video/tts/.venv/bin/pip install -q -U pip
  video/tts/.venv/bin/pip install -q "mlx-audio[tts]==0.6.10" "misaki[en]" faster-whisper
  mkdir -p "$HOME/.cache"
  ln -sfn "$DEST/video/tts/.venv/lib/python3.12/site-packages/espeakng_loader/espeak-ng-data" "$HOME/.cache/cubeville-espeak-data"
  grep -q ESPEAK_DATA_PATH "$HOME/.zprofile" 2>/dev/null || echo 'export ESPEAK_DATA_PATH="$HOME/.cache/cubeville-espeak-data"' >> "$HOME/.zprofile"
fi

say "Done. Open Claude Code in $DEST and say: Прочитай CUBEVILLE_HANDOFF.md"
