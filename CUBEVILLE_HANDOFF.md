# CUBEVILLE — передача в новый чат (2026-12-12)

> Новому Claude: прочитай этот файл целиком и работай по нему. Не переисследуй то, что здесь уже решено. Все пути ниже считаются от папки проекта (где лежит этот файл); код — в `video/`.

## 1. Пользователь и правила работы
- Пишет по-русски; видео делает на английском (TikTok/YouTube Shorts, 9:16).
- **Экономь токены**: короткие ответы, команды пачкой, не перечитывай известное; большие файлы — через Headroom.
- **Сценарий — сначала на одобрение**, генерация только после «одобряю».
- **Музыка/звуки только CC0** (без указания авторов).
- **Самый дешёвый путь без потери качества.**
- **Только оригинальные персонажи** (не Roblox/чужие ассеты).
- Пароли/sudo не вводить — пользователь вводит сам. Перед установкой чего-либо — прочитать код.
- Агенты в `~/.claude/agents`: `scout` (Haiku, веб-поиск), `worker` (Sonnet, рутина), `thinker` (Opus, сложный код; у него бывает 5-часовой лимит).
- Скиллы в `~/.claude/skills`: `add-sound` (Openverse CC0), `real-sfx`, `lemo-opuscar`. Также доступны lemo-animi, ElevenLabs-коннектор.

## 2. Железо и инструменты
- Mac **M1, 8 ГБ RAM**, 168 ГБ свободно. Тяжёлые модели (≥3B) не тянет.
- Homebrew; **ffmpeg-full** keg-only: `/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg` (в обычном shell нет в PATH → запускать через `zsh -lc` или полный путь).
- node: `/opt/homebrew/bin/node`; python3.12 и 3.15.
- faster-whisper стоит в `video/tts/.venv` (ставит install.sh). Скрипт: `video/tools/words.py file.mp3` → `file.words.json` (модель small.en).

## 3. Сериал Cubeville (готово: 3 серии + ремейк финала)
Формат по референсу TikTok @larpniverse: «In this town, everybody…», рассказчик-ребёнок, абсурдное правило городка → 3 нарастающих примера → «but not me» → поворот; 45–100 с, склейка каждые 2–3 с, однословные субтитры, блочное low-poly 3D.

**Персонажи** (код `video/render/web/lib.js`, `shots4.js`):
- **Tobi** (на карточке пользователя — «TOBY», возраст 8): оранжевые блочные волосы, круглые чёрные очки, веснушки, жёлтая футболка с красной молнией, синие шорты, красные кроссовки. `makeTobi()`.
- **Тостер** (говорящий, хромированный, лицо спереди, может носить тёмные очки) `makeToaster()`.
- **Бабушка** (седой пучок, очки, розовый кардиган) `makeGrandma()` в shots4.js.
- Мама `makeMom()`, учительница `makeTeacher()`, почтальон `makeMailman()` (усы, кепка), ребёнок `makeKid()`, радио, монстр-тень.

**Готовые файлы** (`video/`):
- `Cubeville_Toaster_Talker.mp4`, `..._v2.mp4` — Часть 1 (концовка «that's NOT your grandma»).
- `Cubeville_Part2_The_Chase.mp4` — Часть 2.
- `Cubeville_Part3_Lights_On.mp4` — Часть 3, 47.5 с, счастливый финал (музыка Blue Sky, Sergmusic CC0).
- `Cubeville_Finale_Remake_LipSync.mp4` — 13 с (34.5–47.5 из Ч.3) с новыми эмоциями и движением рта.
- `Tobi_emotions_sheet.jpg` (12 эмоций), `Tobi_reactions_card.jpg` (радость/грусть/страх/спокойствие × без/с языком).
- `*-CREDITS.md` у каждой серии (всё CC0). Сценарии: `script*.md`.

## 4. Конвейер производства (что работает)
1. **Сценарий** → одобрение.
2. **Озвучка**:
   - ElevenLabs (бесплатный тариф: 10k кредитов/мес; осталось ~3 500): модель `eleven_v4` с эмо-тегами, flow `l1A4TshSxpChPcV7HcN6`, 1 дубль. Голос Tobi/рассказчик **Geno** `cIfkIMSXHGM2ae7ndy9C`; бабушка **Grandma Muffins Oxley** `vFLqXa8bgbofGarf6fZh`. ~710 кредитов на 47 с. Картинки ElevenLabs — лимит ~3/день, не планировать.
   - Второстепенные голоса = тот же голос + ffmpeg-эффекты (`video/tools/vo_p3.py`): тостер +3 полутона (asetrate×1.189) + flanger; радио — полоса + acrusher + vibrato; монстр — ×0.75 + aecho.
   - **Локальная бесплатная озвучка (новое)** — см. раздел 6.
3. **Тайминги слов**: faster-whisper → `*.words.json` (поле `k` = говорящий: N рассказчик, T тостер, R радио, M монстр, G бабушка).
4. **3D-рендер**: three.js сцены в `video/render/web/shots*.js`, рендер headless Chrome через puppeteer:
   `cd video/render && /opt/homebrew/bin/node render.mjs r01 r02 [--stills=0,30]` → `out/<shot>.mp4` (1080×1920, 30 fps; длина = `FRAMES` в render.mjs; стиллы в `frames/`). Новые шоты регистрировать в `FRAMES` и в экспорте `PART3R`/`PART3` (shots.js собирает `SHOTS`).
5. **Субтитры**: ASS, одно слово, Arial Black; цвета: T оранжевый `&H0030A0FF&`, R зелёный, M красный, G розовый `&H00C8A0FF&`, ключевые слова жёлтые; «THE END» в конце. Генераторы `tools/subs*.py`.
6. **Монтаж**: `tools/edit4.py` (Ч.3), `tools/edit_r.py` (ремейк: склейка r01–r04 + аудио из готовой серии + сдвиг субтитров).
7. **Звук**: скилл add-sound через `zsh -lc`: `search --kind music|sfx --query … --license cc0`, `fetch --role … <openverse_ids>` (без --brand), `mix cues.json`, `finish --video --mix --cues --out --mode --brand cubeville`. Мастер −14 LUFS, TP −1 dBTP.

## 5. Система эмоций и липсинк (новое, `video/render/web/face.js`)
- `upgradeFace(R)` — на любого персонажа `makePerson` и на тостер: веки (моргание), зубы, язык, румянец, пот, слёзы, сердечки-глаза, тёмные очки, толстые брови.
- `emote(F, {happy:1}, {override})` — смешивание пресетов: `happy, laugh, surprised, wink, angry, cool, cry, scared, love, thinking, idea, suspicious, guilty, joy, sad, fear, calm, neutral`.
- Язык: `{tongueOn:0}` — без языка; `{tongueOn:1}` — виден во рту; `{tongue:1}` — высунут.
- `talk(F, lipFrame(LIPS, globalTime, 'N'), gain)` — липсинк; `apply(F, t, {blink, headX, shadesDrop})` — каждый кадр после emote/talk.
- Липсинк-дорожка: `python tools/lips.py vo.wav vo.words.json t0 t1 render/web/lips_r.json` (громкость + форма рта по буквам: о/у округляет, м/б/п смыкает). `shots5.js` грузит `lips_r.json` через top-level await.
- Позы в shots5.js `pose(R, name, k, t)`: `cheeks` (страх), `chin` (думает), `idea` (палец вверх + лампочка `bulb()`), `thumbs`, `cheer`, `clap`, `explain`. Пропсы: `question()`, `confetti()`, печенье, крошки.
- Порядок в update: `idle(R,t,{blink:false})` → `pose` → `emote` → `talk` → `apply`.
- Известное: руки иногда за столом/тостером; грусть без языка читается как «надутые губы».

## 6. Локальный TTS вместо ElevenLabs (тест 2026-12-12)
- Окружение: `video/tts/.venv` (python3.12, `mlx-audio[tts]==0.6.10` + `misaki[en]`; код проверен: MIT, сеть только Hugging Face).
- **Обязательно**: `export ESPEAK_DATA_PATH=~/.cache/cubeville-espeak-data` (симлинк на `video/tts/.venv/lib/python3.12/site-packages/espeakng_loader/espeak-ng-data`; espeak ломается от пробела в пути «Application Support»). **Если папка проекта переедет — пересоздать симлинк** (`ln -sfn <новый путь>/espeak-ng-data ~/.cache/cubeville-espeak-data`).
- CLI: `video/tts/.venv/bin/mlx_audio.tts.generate --model <id> --text "…" --voice <v> | --ref_audio ref.wav --output_path . --file_prefix name --audio_format wav`
- **Kokoro** `mlx-community/Kokoro-82M-bf16` — Apache 2.0, ~6 с/реплика, готовые голоса (тест: am_puck — Тоби, am_echo — тостер, bf_alice speed 0.9 — бабушка), без эмоций.
- **Chatterbox Turbo** `mlx-community/chatterbox-turbo-4bit` — MIT, ~11 с/реплика, клон по образцу **≥5 с**, теги `[laugh] [chuckle] [sigh]` работают.
- **Рекомендованная связка**: Kokoro делает 9-сек. «паспорт голоса» персонажа (`video/tts/test/ref_*.wav`) → Chatterbox озвучивает реплики с эмоциями по этому образцу. Бесплатно и без лимитов.
- Qwen3-TTS 1.7B VoiceDesign (Apache 2.0) — на M1 8 ГБ >10 мин, **пользователь сказал бросить**.
- «Cubeville» модели произносят криво → писать фонетически («Cube-ville»).
- Тестовые MP3: `video/voice_test/`. Пользователь ещё не дал оценку на слух.
- Отвергнуты (некоммерческие лицензии): F5-TTS, Higgs Audio, IndexTTS, Fish Speech/OpenAudio, VibeVoice.

## 7. Что дальше (открытые задачи)
- Дождаться оценки голосов Kokoro/Chatterbox; если ок — написать скрипт «сценарий → озвучка по персонажам с тегами эмоций».
- Использовать face.js/липсинк во всех новых сериях; применить эмоции к остальным героям.
- Позы с карточки, ещё не сделанные: бег, джойстик, объятия с котом.
- Мелочи Ч.3: свечение фона в q03/q04, Тоби нет в последнем кадре q18.

## 8. Карта файлов (`video/`)
`render/render.mjs` (рендерер) · `render/web/lib.js` (персонажи, хелперы) · `shots.js` (Ч.1 + реестр SHOTS) · `shots3.js` (Ч.2) · `shots4.js` (Ч.3, бабушка, кухня) · `shots5.js` (ремейк r01–r04, карточки r00/r05) · `face.js` (эмоции/рот) · `tools/` (vo_*, subs*, edit*, lips.py, words.py) · `assets/` (озвучка + words.json) · `music_options/` · `tts/` (локальный TTS) · `build*/` (промежуточное, можно удалить).
