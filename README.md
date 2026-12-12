# Cubeville Studio

Набор для производства 3D-мультиков **Cubeville** (вертикальные шорты 9:16, английский) с Claude Code на Mac (Apple Silicon).

## Установка одной командой
```bash
curl -fsSL https://raw.githubusercontent.com/kibicat007-beep/cubeville-studio/main/install.sh | bash
```
Ставит: git, node, python 3.12, ffmpeg-full (Homebrew) · проект в `~/Desktop/Cubeville` · агентов `scout / worker / thinker` в `~/.claude/agents` · скиллы `add-sound`, `real-sfx`, `lemo-opuscar` из их оригинальных репозиториев (закреплённые версии) · 3D-рендер (three.js + puppeteer-core) · локальную озвучку (mlx-audio: Kokoro + Chatterbox Turbo) и faster-whisper.
Нужны: Homebrew, Google Chrome. Опции: `CUBEVILLE_DIR=… SKIP_TTS=1 SKIP_SKILLS=1`.

После установки откройте Claude Code в папке проекта и напишите: **«Прочитай CUBEVILLE_HANDOFF.md»** — там вся методика, персонажи, конвейер и команды.

## Что внутри
- `video/render/` — детерминированный рендер three.js → H.264 (`node render.mjs <shots>`).
- `video/render/web/lib.js` — персонажи (Tobi, тостер, мама, учительница, почтальон), `face.js` — 17 эмоций, веки, зубы, язык, липсинк; `shots*.js` — сцены 3 серий и ремейка.
- `video/tools/` — тайминги слов (whisper), липсинк-дорожка, субтитры, монтаж.
- `video/script*.md` — сценарии, `*-CREDITS.md` — CC0-музыка/звуки.
- `agents/` — субагенты Claude Code.
- Карточки эмоций: `video/Tobi_emotions_sheet.jpg`, `video/Tobi_reactions_card.jpg`.

Готовые видео и голосовые дорожки в репозиторий не входят (голоса ElevenLabs бесплатного тарифа не распространяются).

Лицензия кода: MIT. Скиллы третьих сторон — под лицензиями их авторов.
